"""Regras determinísticas de período e valores. Não acessam HTTP nem o ORM."""

import re
from datetime import date
from decimal import Decimal

CENTAVO = Decimal("0.01")
ZERO = Decimal("0.00")
MAXIMO = Decimal("9999999999.99")


def mes_referencia(texto: str) -> date:
    """Aceita um mês ou uma data ISO e identifica o período pelo primeiro dia."""
    if not re.fullmatch(r"[1-9][0-9]{3}-[0-9]{2}(-[0-9]{2})?", texto):
        raise ValueError("Use AAAA-MM ou AAAA-MM-DD.")
    return date.fromisoformat(texto + "-01" if len(texto) == 7 else texto).replace(
        day=1
    )


def saldo(entradas: Decimal, saidas: Decimal) -> Decimal:
    """A renda prevista nunca faz parte do saldo realizado."""
    return (entradas - saidas).quantize(CENTAVO)


def limite_consolidado(principal: Decimal | None, filhos: list[Decimal]) -> Decimal:
    """Se há metas filhas, a soma delas substitui o valor direto da categoria."""
    return sum(filhos, ZERO) if filhos else (principal or ZERO)


def indicador(limite: Decimal, gasto: Decimal) -> dict:
    """Diferença negativa indica excesso. Percentual é indefinido para limite zero."""
    return {
        "limite": limite,
        "gasto": gasto,
        "disponivel": saldo(limite, gasto),
        "percentual": (gasto * 100 / limite).quantize(CENTAVO) if limite else None,
    }


def saldo_caixinha(atual: Decimal, valor: Decimal, tipo: str) -> Decimal:
    """Rejeita tanto um saque sem cobertura quanto o estouro do DECIMAL(12,2)."""
    if tipo not in ("entrada", "retirada") or not valor.is_finite() or valor <= 0:
        raise ValueError("Movimentação de cofrinho inválida.")
    resultado = atual + (valor if tipo == "entrada" else -valor)
    if not ZERO <= resultado <= MAXIMO:
        raise ValueError("Saldo insuficiente ou limite monetário excedido.")
    return resultado
