"""Contratos de entrada e validação dos dados da API."""

from datetime import date
from decimal import Decimal

from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from django.core.validators import MinValueValidator
from rest_framework import serializers

from .models import TIPOS, Usuario
from .services import valor_positivo


class Registro(serializers.Serializer):
    nome = serializers.CharField(max_length=120)
    email = serializers.EmailField(max_length=150)
    senha = serializers.CharField(write_only=True, trim_whitespace=False)
    confirmacao = serializers.CharField(write_only=True, trim_whitespace=False)
    telefone = serializers.CharField(max_length=20, required=False, allow_blank=True)
    nascimento = serializers.DateField(
        validators=[MinValueValidator(date(1000, 1, 1))],
        required=False,
        allow_null=True,
    )

    def validate(self, dados):
        dados["email"] = dados["email"].lower()
        if dados["senha"] != dados["confirmacao"]:
            raise serializers.ValidationError("As senhas não coincidem.")
        if Usuario.objects.filter(email__iexact=dados["email"]).exists():
            raise serializers.ValidationError("E-mail já cadastrado.")
        usuario = Usuario(
            username=dados["email"], email=dados["email"], first_name=dados["nome"]
        )
        try:
            validate_password(dados["senha"], usuario)
        except DjangoValidationError as exc:
            raise serializers.ValidationError({"senha": list(exc.messages)}) from exc
        return dados


class Login(serializers.Serializer):
    email = serializers.EmailField()
    senha = serializers.CharField(trim_whitespace=False, write_only=True)


class Perfil(serializers.ModelSerializer):
    nascimento = serializers.DateField(
        validators=[MinValueValidator(date(1000, 1, 1))],
        required=False,
        allow_null=True,
    )
    nome = serializers.CharField(source="first_name", max_length=120)

    class Meta:
        model = Usuario
        fields = ["nome", "email", "telefone", "nascimento", "tamanho_texto"]
        read_only_fields = ["email"]


class CategoriaEntrada(serializers.Serializer):
    nome = serializers.CharField(max_length=80)
    tipo = serializers.ChoiceField(choices=TIPOS)
    pai = serializers.IntegerField(
        min_value=1, max_value=9223372036854775807, required=False, allow_null=True
    )


class MovimentoEntrada(serializers.Serializer):
    tipo = serializers.ChoiceField(choices=TIPOS)
    descricao = serializers.CharField(max_length=150)
    valor = serializers.DecimalField(
        max_digits=12, decimal_places=2, validators=[valor_positivo]
    )
    categoria = serializers.CharField(max_length=80, required=False, allow_blank=True)
    categoria_id = serializers.IntegerField(
        min_value=1, max_value=9223372036854775807, required=False
    )
    data = serializers.DateField(
        validators=[MinValueValidator(date(1000, 1, 1))], required=False
    )
    forma = serializers.ChoiceField(
        choices=[
            "DINHEIRO",
            "CREDITO_EM_CONTA",
            "PIX",
            "TRANSFERENCIA",
            "DEBITO_EM_CONTA",
            "CARTAO_CREDITO",
        ],
        default="DINHEIRO",
    )
    banco = serializers.CharField(max_length=80, required=False, allow_blank=True)


class MetaEntrada(serializers.Serializer):
    categoria = serializers.CharField(max_length=80, required=False)
    categoria_id = serializers.IntegerField(
        min_value=1, max_value=9223372036854775807, required=False
    )
    limite = serializers.DecimalField(
        max_digits=12, decimal_places=2, validators=[valor_positivo]
    )
    mes = serializers.DateField(
        validators=[MinValueValidator(date(1000, 1, 1))], required=False
    )


class PlanejamentoEntrada(serializers.Serializer):
    mes = serializers.DateField(
        validators=[MinValueValidator(date(1000, 1, 1))],
    )
    renda_estimada = serializers.DecimalField(
        max_digits=12, decimal_places=2, min_value=Decimal(0)
    )
    limite_geral = serializers.DecimalField(
        max_digits=12, decimal_places=2, min_value=Decimal(0)
    )


class CaixinhaEntrada(serializers.Serializer):
    nome = serializers.CharField(max_length=80)
    objetivoValor = serializers.DecimalField(
        max_digits=12, decimal_places=2, validators=[valor_positivo]
    )
    observacoes = serializers.CharField(max_length=2000, allow_blank=True, default="")


class ResgateEntrada(serializers.Serializer):
    tipo = serializers.ChoiceField(choices=["entrada", "retirada"])
    valor = serializers.DecimalField(
        max_digits=12, decimal_places=2, validators=[valor_positivo]
    )
    descricao = serializers.CharField(max_length=150, allow_blank=True, default="")
