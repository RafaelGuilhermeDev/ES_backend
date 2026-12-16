"""ContaAki: respostas. Interfaces da API financeira."""

from .. import services as s


def cat_json(c):
    return {
        "id": str(c.pk),
        "nome": c.nome,
        "tipo": c.tipo,
        "pai": str(c.pai_id) if c.pai_id else None,
    }


def mov_json(m):
    return {
        "id": str(m.pk),
        "categoria_id": str(m.categoria_id),
        "categoria": m.categoria.nome,
        "tipo": m.tipo,
        "descricao": m.descricao,
        "cofrinho": hasattr(m, "movimento_caixinha"),
        "valor": str(m.valor),
        "data": m.data.isoformat(),
        "forma": m.forma,
        "banco": m.banco,
    }


def meta_json(m, progresso=None, mes=None):
    progresso = progresso or s.progresso_meta(m)
    return {
        "id": str(m.pk),
        "categoria": m.categoria.nome,
        "categoria_id": str(m.categoria_id),
        "mes": (mes or m.planejamento.mes).isoformat(),
        "limiteDireto": str(m.limite),
        **{k: str(val) for k, val in progresso.items()},
    }


def caixa_json(c):
    historico = getattr(c, "historico_painel", None)
    if historico is None:
        historico = c.transacoes.select_related("extrato").all()
    return {
        "id": str(c.pk),
        "nome": c.nome,
        "objetivoValor": str(c.objetivo_valor),
        "valorGuardado": str(c.valor_guardado),
        "observacoes": c.observacoes,
        "transacoes": [
            {
                "id": str(t.pk),
                "descricao": t.extrato.descricao,
                "valor": str(t.extrato.valor),
                "tipo": t.tipo,
                "data": t.extrato.data.isoformat(),
            }
            for t in historico
        ],
    }
