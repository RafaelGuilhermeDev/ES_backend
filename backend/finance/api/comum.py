"""ContaAki: comum. Interfaces da API financeira."""

from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework.exceptions import ValidationError

from .. import services as s
from ..models import Categoria, Usuario
from ..regras import mes_referencia


def validar(classe, dados):
    serializer = classe(data=dados)
    serializer.is_valid(raise_exception=True)
    return serializer.validated_data


def bloquear_usuario(usuario):
    Usuario.objects.select_for_update().get(pk=usuario.pk)


def confirmar(request):
    if request.data.get("confirmar") is not True:
        raise ValidationError("Confirmação explícita obrigatória.")


def mes_query(request):
    raw = request.query_params.get("mes")
    if raw is None:
        return timezone.localdate().replace(day=1)
    try:
        return mes_referencia(raw)
    except ValueError as exc:
        raise ValidationError("Mês inválido. Use AAAA-MM ou uma data válida.") from exc


def resolver_categoria(user, dados, tipo):
    if bool(dados.get("categoria_id")) == bool(dados.get("categoria")):
        raise ValidationError("Informe uma categoria por ID ou nome.")
    if dados.get("categoria_id"):
        return get_object_or_404(
            Categoria, usuario=user, tipo=tipo, pk=dados["categoria_id"]
        )
    return s.categoria_por_nome(user, dados["categoria"], tipo)
