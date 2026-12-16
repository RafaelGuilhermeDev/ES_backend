"""ContaAki: extrato. Interfaces da API financeira."""

from django.db import transaction
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import serializers
from rest_framework.decorators import api_view
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response

from .. import serializers as v
from .. import services as s
from ..consultas import subtotais
from ..models import Movimentacao
from .comum import bloquear_usuario, confirmar, mes_query, resolver_categoria, validar
from .respostas import mov_json


def dados_movimento(user, dados):
    d = validar(v.MovimentoEntrada, dados)
    tipo = d["tipo"]
    permitidas = (
        ("DINHEIRO", "CREDITO_EM_CONTA")
        if tipo == "entrada"
        else ("DINHEIRO", "PIX", "TRANSFERENCIA", "DEBITO_EM_CONTA", "CARTAO_CREDITO")
    )
    if d["forma"] not in permitidas:
        raise ValidationError("Forma incompatível com tipo de movimentação.")
    c = resolver_categoria(user, d, tipo)
    return {
        "categoria": c,
        "tipo": tipo,
        "descricao": d["descricao"],
        "valor": d["valor"],
        "data": d.get("data", timezone.localdate()),
        "forma": d["forma"],
        "banco": d.get("banco", ""),
    }


@api_view(["GET", "POST"])
@transaction.atomic
def movimentos(request):
    user = request.user
    if request.method == "POST":
        bloquear_usuario(user)
        m = Movimentacao.objects.create(
            usuario=user, **dados_movimento(user, request.data)
        )
        return Response(mov_json(m), status=201)
    qs = Movimentacao.objects.filter(usuario=user).select_related(
        "categoria", "movimento_caixinha"
    )
    if "mes" in request.query_params:
        mes = mes_query(request)
        qs = qs.filter(data__year=mes.year, data__month=mes.month)
    if request.query_params.get("tipo"):
        tipo = serializers.ChoiceField(choices=["entrada", "saida"]).run_validation(
            request.query_params["tipo"]
        )
        qs = qs.filter(tipo=tipo)
    return Response(
        {
            "transacoes": [mov_json(m) for m in qs],
            "subtotais": subtotais(qs),
            "resumo": {k: str(x) for k, x in s.saldo_periodo(qs).items()},
        }
    )


@api_view(["GET", "PUT", "DELETE"])
@transaction.atomic
def movimento_detalhe(request, pk):
    bloquear_usuario(request.user)
    m = get_object_or_404(Movimentacao, usuario=request.user, pk=pk)
    if request.method == "GET":
        return Response(mov_json(m))
    if hasattr(m, "movimento_caixinha"):
        raise ValidationError(
            "Movimentação vinculada ao cofrinho; gerencie pelo cofrinho."
        )
    if request.method == "DELETE":
        confirmar(request)
        m.delete()
        return Response(status=204)
    for k, val in dados_movimento(request.user, request.data).items():
        setattr(m, k, val)
    m.save()
    return Response(mov_json(m))
