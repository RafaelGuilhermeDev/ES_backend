"""ContaAki: orcamento. Interfaces da API financeira."""

from django.db import transaction
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework.decorators import api_view
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response

from .. import serializers as v
from ..models import MetaGasto, Planejamento
from .comum import bloquear_usuario, confirmar, mes_query, resolver_categoria, validar
from .respostas import meta_json


@api_view(["GET", "POST"])
@transaction.atomic
def metas(request):
    user = request.user
    if request.method == "GET":
        return Response(
            [
                meta_json(m)
                for m in MetaGasto.objects.filter(
                    planejamento__usuario=user, planejamento__mes=mes_query(request)
                )
            ]
        )
    bloquear_usuario(user)
    d = validar(v.MetaEntrada, request.data)
    if not d.get("categoria") and not d.get("categoria_id"):
        raise ValidationError("Categoria obrigatória.")
    c = resolver_categoria(user, d, "saida")
    p, _ = Planejamento.objects.get_or_create(
        usuario=user, mes=d.get("mes", timezone.localdate()).replace(day=1)
    )
    m, _ = MetaGasto.objects.update_or_create(
        planejamento=p, categoria=c, defaults={"limite": d["limite"]}
    )
    return Response(meta_json(m))


@api_view(["DELETE"])
@transaction.atomic
def meta_detalhe(request, pk):
    confirmar(request)
    bloquear_usuario(request.user)
    get_object_or_404(MetaGasto, planejamento__usuario=request.user, pk=pk).delete()
    return Response(status=204)


@api_view(["GET", "POST", "DELETE"])
@transaction.atomic
def planejamento(request):
    user = request.user
    bloquear_usuario(user)
    if request.method == "POST":
        d = validar(v.PlanejamentoEntrada, request.data)
        p, _ = Planejamento.objects.update_or_create(
            usuario=user,
            mes=d["mes"].replace(day=1),
            defaults={
                "renda_estimada": d["renda_estimada"],
                "limite_geral": d["limite_geral"],
            },
        )
    else:
        p = get_object_or_404(Planejamento, usuario=user, mes=mes_query(request))
        if request.method == "DELETE":
            confirmar(request)
            p.delete()
            return Response(status=204)
    return Response(
        {
            "mes": p.mes.isoformat(),
            "renda_estimada": str(p.renda_estimada),
            "limite_geral": str(p.limite_geral),
        }
    )
