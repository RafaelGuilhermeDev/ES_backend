"""ContaAki: categorias. Interfaces da API financeira."""

from django.db import transaction
from django.shortcuts import get_object_or_404
from rest_framework import serializers
from rest_framework.decorators import api_view
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response

from .. import serializers as v
from .. import services as s
from ..models import Categoria
from .comum import bloquear_usuario, validar
from .respostas import cat_json


@api_view(["GET", "POST"])
@transaction.atomic
def categorias(request):
    user = request.user
    if request.method == "GET":
        return Response([cat_json(c) for c in Categoria.objects.filter(usuario=user)])
    bloquear_usuario(user)
    d = validar(v.CategoriaEntrada, request.data)
    pai = (
        get_object_or_404(Categoria, usuario=user, pk=d["pai"])
        if d.get("pai")
        else None
    )
    if pai and (pai.pai_id or pai.tipo != "saida" or d["tipo"] != "saida"):
        raise ValidationError("Subcategorias exigem uma categoria principal de saída.")
    if Categoria.objects.filter(
        usuario=user, tipo=d["tipo"], pai=pai, nome__iexact=d["nome"]
    ).exists():
        raise ValidationError("Categoria já existente.")
    return Response(
        cat_json(
            Categoria.objects.create(
                usuario=user, nome=d["nome"], tipo=d["tipo"], pai=pai
            )
        ),
        status=201,
    )


@api_view(["PATCH", "DELETE"])
@transaction.atomic
def categoria_detalhe(request, pk):
    bloquear_usuario(request.user)
    c = get_object_or_404(Categoria, usuario=request.user, pk=pk)
    if request.method == "DELETE":
        s.excluir_categoria(c)
        return Response(status=204)
    nome = serializers.CharField(max_length=80).run_validation(request.data.get("nome"))
    if (
        Categoria.objects.filter(
            usuario=request.user, tipo=c.tipo, pai=c.pai, nome__iexact=nome
        )
        .exclude(pk=pk)
        .exists()
    ):
        raise ValidationError("Categoria já existente.")
    c.nome = nome
    c.save(update_fields=["nome"])
    return Response(cat_json(c))
