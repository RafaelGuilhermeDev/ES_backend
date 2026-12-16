"""Entidades do domínio. Valores monetários sempre em Decimal(12,2)."""

from decimal import Decimal

from django.contrib.auth.models import AbstractUser
from django.db import models
from django.db.models import Q
from django.utils import timezone


class Usuario(AbstractUser):
    email = models.EmailField(unique=True)
    telefone = models.CharField(max_length=20, blank=True)
    nascimento = models.DateField(null=True, blank=True)
    tamanho_texto = models.CharField(
        max_length=10,
        choices=[(x, x) for x in ("PEQUENO", "MEDIO", "GRANDE")],
        default="MEDIO",
    )


TIPOS = [("entrada", "Entrada"), ("saida", "Saída")]


class Categoria(models.Model):
    usuario = models.ForeignKey(Usuario, on_delete=models.CASCADE)
    nome = models.CharField(max_length=80)
    tipo = models.CharField(max_length=7, choices=TIPOS)
    pai = models.ForeignKey(
        "self", on_delete=models.RESTRICT, null=True, blank=True, related_name="filhas"
    )

    class Meta:
        indexes = [models.Index(fields=["usuario", "tipo", "nome"])]
        constraints = [
            models.CheckConstraint(
                condition=Q(pai__isnull=True) | Q(tipo="saida"),
                name="subcategoria_de_saida",
            ),
        ]


class Movimentacao(models.Model):
    usuario = models.ForeignKey(Usuario, on_delete=models.CASCADE)
    categoria = models.ForeignKey(Categoria, on_delete=models.RESTRICT)
    tipo = models.CharField(max_length=7, choices=TIPOS)
    descricao = models.CharField(max_length=150)
    valor = models.DecimalField(max_digits=12, decimal_places=2)
    data = models.DateField(default=timezone.localdate)
    forma = models.CharField(max_length=20, default="DINHEIRO")
    banco = models.CharField(max_length=80, blank=True)

    class Meta:
        ordering = ["-data", "-id"]
        indexes = [models.Index(fields=["usuario", "data"])]
        constraints = [
            models.CheckConstraint(condition=Q(valor__gt=0), name="mov_valor_positivo")
        ]


class Planejamento(models.Model):
    usuario = models.ForeignKey(Usuario, on_delete=models.CASCADE)
    mes = models.DateField()  # sempre o primeiro dia do mês
    renda_estimada = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    limite_geral = models.DecimalField(max_digits=12, decimal_places=2, default=0)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["usuario", "mes"], name="planejamento_mes_unico"
            ),
            models.CheckConstraint(
                condition=Q(renda_estimada__gte=0, limite_geral__gte=0),
                name="planejamento_nao_negativo",
            ),
        ]


class MetaGasto(models.Model):
    planejamento = models.ForeignKey(Planejamento, on_delete=models.CASCADE)
    categoria = models.ForeignKey(Categoria, on_delete=models.RESTRICT)
    limite = models.DecimalField(max_digits=12, decimal_places=2)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["planejamento", "categoria"], name="meta_categoria_unica"
            ),
            models.CheckConstraint(
                condition=Q(limite__gt=0), name="meta_limite_positivo"
            ),
        ]


class Caixinha(models.Model):
    usuario = models.ForeignKey(Usuario, on_delete=models.CASCADE)
    nome = models.CharField(max_length=80)
    objetivo_valor = models.DecimalField(max_digits=12, decimal_places=2)
    valor_guardado = models.DecimalField(
        max_digits=12, decimal_places=2, default=Decimal("0.00")
    )
    observacoes = models.TextField(blank=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["usuario", "nome"], name="caixinha_usuario_nome"
            ),
            models.CheckConstraint(
                condition=Q(objetivo_valor__gt=0, valor_guardado__gte=0),
                name="caixinha_valores_validos",
            ),
        ]


class MovimentoCaixinha(models.Model):
    caixinha = models.ForeignKey(
        Caixinha, on_delete=models.CASCADE, related_name="transacoes"
    )
    extrato = models.OneToOneField(
        Movimentacao, on_delete=models.CASCADE, related_name="movimento_caixinha"
    )
    tipo = models.CharField(
        max_length=8, choices=[("entrada", "Guardar"), ("retirada", "Resgatar")]
    )

    class Meta:
        ordering = ["-id"]
