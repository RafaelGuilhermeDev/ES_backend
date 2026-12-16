"""Consultas do painel. Um único conjunto de lançamentos alimenta todos os totais."""

from calendar import monthrange
from collections import defaultdict

from django.db.models import Prefetch

from .models import (
    Caixinha,
    Categoria,
    MetaGasto,
    Movimentacao,
    MovimentoCaixinha,
    Planejamento,
)
from .regras import ZERO, indicador, limite_consolidado, saldo
from .services import saldo_periodo


def subtotais(movimentos):
    """Agrupa por chave, preservando categorias homônimas de pais diferentes."""
    totais = defaultdict(lambda: ZERO)
    for m in movimentos:
        totais[(m.categoria_id, m.categoria.nome, m.tipo)] += m.valor
    return [
        {"categoria_id": str(pk), "categoria": nome, "tipo": tipo, "total": str(total)}
        for (pk, nome, tipo), total in totais.items()
    ]


def carregar_painel(usuario, mes):
    """O extrato inclui apenas o mês pedido. O acumulado inclui os meses anteriores."""
    categorias = list(Categoria.objects.filter(usuario=usuario).order_by("id"))
    todos = Movimentacao.objects.filter(usuario=usuario)
    fim = mes.replace(day=monthrange(mes.year, mes.month)[1])
    movimentos = list(
        todos.filter(data__range=(mes, fim)).select_related(
            "categoria", "movimento_caixinha"
        )
    )
    anterior = saldo_periodo(todos.filter(data__lt=mes))["saldo"]
    plano = Planejamento.objects.filter(usuario=usuario, mes=mes).first()
    metas = (
        list(
            MetaGasto.objects.filter(planejamento=plano, categoria__usuario=usuario)
            .select_related("categoria")
            .order_by("categoria__nome", "id")
        )
        if plano
        else []
    )
    historico = MovimentoCaixinha.objects.filter(
        extrato__usuario=usuario
    ).select_related("extrato")
    caixas = list(
        Caixinha.objects.filter(usuario=usuario)
        .order_by("-id")
        .prefetch_related(
            Prefetch("transacoes", queryset=historico, to_attr="historico_painel")
        )
    )
    return categorias, movimentos, metas, caixas, plano, anterior


def consolidar(movimentos, metas):
    """Consolida até dois níveis, mesmo se só houver metas nas subcategorias."""
    totais = {"entrada": ZERO, "saida": ZERO}
    gastos = defaultdict(lambda: ZERO)
    filhos = defaultdict(list)
    diretos = {}
    principais = set()
    for m in movimentos:
        totais[m.tipo] += m.valor
        if m.tipo == "saida":
            gastos[m.categoria_id] += m.valor
            if m.categoria.pai_id:
                gastos[m.categoria.pai_id] += m.valor
    for meta in metas:
        pai = meta.categoria.pai_id
        principais.add(pai or meta.categoria_id)
        diretos[meta.categoria_id] = meta.limite
        if pai:
            filhos[pai].append(meta.limite)
    indicadores = {
        cid: indicador(limite_consolidado(diretos.get(cid), filhos[cid]), gastos[cid])
        for cid in principais.union(diretos)
    }
    resumo = {
        "entradas": totais["entrada"],
        "saidas": totais["saida"],
        "saldo": saldo(totais["entrada"], totais["saida"]),
    }
    return resumo, indicadores, principais
