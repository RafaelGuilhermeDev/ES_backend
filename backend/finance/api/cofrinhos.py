"""ContaAki: cofrinhos. Interfaces da API financeira."""

from django.db import transaction
from django.shortcuts import get_object_or_404
from rest_framework.decorators import api_view
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response

from .. import serializers as v
from .. import services as s
from ..models import Caixinha
from .comum import bloquear_usuario, validar
from .respostas import caixa_json


@api_view(["GET", "POST"])
@transaction.atomic
def caixinhas(request):
    user = request.user
    if request.method == "GET":
        return Response(
            [
                caixa_json(c)
                for c in Caixinha.objects.filter(usuario=user).order_by("-id")
            ]
        )
    bloquear_usuario(user)
    d = validar(v.CaixinhaEntrada, request.data)
    if Caixinha.objects.filter(usuario=user, nome__iexact=d["nome"]).exists():
        raise ValidationError("Já existe um cofrinho com esse nome.")
    c = Caixinha.objects.create(
        usuario=user,
        nome=d["nome"],
        objetivo_valor=d["objetivoValor"],
        observacoes=d["observacoes"],
    )
    s.categoria_por_nome(user, c.nome, "saida")
    return Response(caixa_json(c), status=201)


@api_view(["POST"])
def caixinha_movimento(request, pk):
    d = validar(v.ResgateEntrada, request.data)
    get_object_or_404(Caixinha, usuario=request.user, pk=pk)
    c = s.movimentar_caixinha(request.user, pk, **d)
    return Response(caixa_json(c), status=201)
