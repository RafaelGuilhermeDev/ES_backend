import type { EstadoAPI } from '../domain/financeiro';
import { dataExibicao } from './api';

/** Converte datas e valores somente na fronteira com a interface. */
export function apresentarPainel(estado: EstadoAPI) {
  const transacoes = estado.transacoes.map((t) => ({
    ...t,
    valor: Number(t.valor),
    dataISO: t.data,
    data: dataExibicao(t.data),
  }));
  const alvosGastos = estado.alvosGastos.map((a) => ({
    ...a,
    limite: Number(a.limite),
    gasto: Number(a.gasto),
  }));
  const caixinhas = estado.caixinhas.map((c) => ({
    ...c,
    objetivoValor: Number(c.objetivoValor),
    valorGuardado: Number(c.valorGuardado),
    transacoes: c.transacoes.map((t) => ({
      ...t,
      valor: Number(t.valor),
      data: dataExibicao(t.data),
    })),
  }));
  return { transacoes, alvosGastos, caixinhas };
}
