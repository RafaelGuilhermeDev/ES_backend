"""Estado do mês consumido pelo Expo após o login e cada gravação."""

from rest_framework.decorators import api_view
from rest_framework.response import Response

from ..consultas import carregar_painel, consolidar, subtotais
from ..regras import ZERO
from .comum import mes_query
from .respostas import caixa_json, cat_json, meta_json, mov_json


@api_view(["GET"])
def estado(request):
    mes = mes_query(request)
    categorias, movimentos, metas, caixas, plano, anterior = carregar_painel(
        request.user, mes
    )
    resumo, progresso, principais = consolidar(movimentos, metas)
    grupos = [
        dict(
            categoria=c.nome,
            categoria_id=str(c.pk),
            **{k: str(v) for k, v in progresso[c.pk].items()},
        )
        for c in categorias
        if c.pk in principais
    ]
    return Response(
        {
            "mes": mes.isoformat(),
            "transacoes": [mov_json(m) for m in movimentos],
            "subtotais": subtotais(movimentos),
            "categorias": [cat_json(c) for c in categorias],
            "alvosGastos": [
                meta_json(m, progresso[m.categoria_id], mes) for m in metas
            ],
            "consolidados": grupos,
            "limiteDistribuido": str(
                sum((progresso[c]["limite"] for c in principais), ZERO)
            ),
            "planejamento": {
                "renda_estimada": str(plano.renda_estimada),
                "limite_geral": str(plano.limite_geral),
            }
            if plano
            else None,
            "caixinhas": [caixa_json(c) for c in caixas],
            "resumo": {k: str(v) for k, v in resumo.items()},
            "saldoAcumulado": str(anterior + resumo["saldo"]),
        }
    )
