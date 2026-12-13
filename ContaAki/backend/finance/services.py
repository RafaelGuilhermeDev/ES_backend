"""Regras de negócio independentes da interface HTTP."""
from decimal import Decimal
from django.db import transaction
from django.db.models import Sum, Q
from django.utils import timezone
from rest_framework.exceptions import ValidationError
from .models import Categoria, Movimentacao, Planejamento, MetaGasto, Caixinha, MovimentoCaixinha, Usuario


def valor_positivo(valor):
    """Valida valores já convertidos em Decimal pelo serializer."""
    if not valor.is_finite() or valor <= 0 or valor > Decimal('9999999999.99'):
        raise ValidationError('Informe um valor monetário positivo e válido.')
    return valor


def saldo_periodo(movimentos):
    """Calcula totais e saldo com precisão decimal, sem saldo bancário real."""
    totais = movimentos.aggregate(entradas=Sum('valor', filter=Q(tipo='entrada')), saidas=Sum('valor', filter=Q(tipo='saida')))
    entradas = (totais['entradas'] or Decimal('0.00')).quantize(Decimal('0.01'))
    saidas = (totais['saidas'] or Decimal('0.00')).quantize(Decimal('0.01'))
    return {'entradas': entradas, 'saidas': saidas, 'saldo': entradas - saidas}


def categoria_por_nome(usuario, nome, tipo):
    """Reutiliza categoria do usuário e tipo, sem duplicar nomes."""
    nome = nome.strip()
    if not nome:
        raise ValidationError('Categoria obrigatória.')
    categoria = Categoria.objects.filter(usuario=usuario, tipo=tipo, pai__isnull=True, nome__iexact=nome).first()
    return categoria or Categoria.objects.create(usuario=usuario, tipo=tipo, nome=nome)


def excluir_categoria(categoria):
    """Impede a exclusão enquanto houver referências históricas."""
    vinculos = {'movimentacoes': list(categoria.movimentacao_set.values_list('id', flat=True)), 'subcategorias': list(categoria.filhas.values_list('id', flat=True)), 'metas': list(categoria.metagasto_set.values_list('id', flat=True))}
    if any(vinculos.values()):
        raise ValidationError({'detail': 'Reclassifique ou desvincule os registros antes de excluir.', **vinculos})
    categoria.delete()


@transaction.atomic
def movimentar_caixinha(usuario, caixinha_id, valor, tipo, descricao=''):
    """Grava extrato e saldo do cofrinho atomicamente, bloqueando retiradas excessivas."""
    valor_positivo(valor)
    Usuario.objects.select_for_update().get(pk=usuario.pk)
    caixinha = Caixinha.objects.select_for_update().get(usuario=usuario, pk=caixinha_id)
    if tipo not in ('entrada', 'retirada'):
        raise ValidationError('Tipo inválido.')
    novo_saldo = caixinha.valor_guardado + (valor if tipo == 'entrada' else -valor)
    if novo_saldo < 0 or novo_saldo > Decimal('9999999999.99'):
        raise ValidationError('Saldo insuficiente ou limite monetário excedido.')
    tipo_extrato = 'saida' if tipo == 'entrada' else 'entrada'
    categoria = categoria_por_nome(usuario, caixinha.nome, tipo_extrato)
    extrato = Movimentacao.objects.create(usuario=usuario, categoria=categoria, tipo=tipo_extrato, valor=valor, descricao=descricao.strip() or (f'Guardado em {caixinha.nome}' if tipo == 'entrada' else f'Resgatado de {caixinha.nome}'))
    MovimentoCaixinha.objects.create(caixinha=caixinha, extrato=extrato, tipo=tipo)
    caixinha.valor_guardado = novo_saldo
    caixinha.save(update_fields=['valor_guardado'])
    return caixinha


def progresso_meta(meta):
    """Consolida filhos sem somar registros duas vezes; cálculo do mês da meta."""
    categoria = meta.categoria
    filhos = categoria.filhas.all()
    metas_filhas = MetaGasto.objects.filter(planejamento=meta.planejamento, categoria__in=filhos)
    limite = (metas_filhas.aggregate(total=Sum('limite'))['total'] or meta.limite).quantize(Decimal('0.01'))
    mes = meta.planejamento.mes
    gastos = Movimentacao.objects.filter(usuario=meta.planejamento.usuario, tipo='saida', data__year=mes.year, data__month=mes.month).filter(Q(categoria=categoria) | Q(categoria__in=filhos)).aggregate(total=Sum('valor'))['total'] or Decimal('0.00')
    gastos = gastos.quantize(Decimal('0.01'))
    return {'limite': limite, 'gasto': gastos, 'disponivel': limite - gastos, 'percentual': (gastos * 100 / limite).quantize(Decimal('0.01'))}
