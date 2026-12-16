/** Único estado financeiro da interface. O Django é a fonte dos saldos e permissões. */
import React, { createContext, useContext, useRef, useState } from 'react';
import { api, definirToken, SessaoEncerrada } from '../services/api';
import { apresentarPainel } from '../services/painel';
import { exibirAviso } from '../utils/avisos';
import type { EstadoAPI, Perfil, Categoria } from '../domain/financeiro';
export type {
  TransacaoFinanceira,
  AlvoGasto,
  Caixinha,
  TransacaoCaixinha,
} from '../domain/financeiro';

const vazio: EstadoAPI = {
  mes: '',
  planejamento: null,
  consolidados: [],
  limiteDistribuido: '0',
  subtotais: [],
  transacoes: [],
  categorias: [],
  alvosGastos: [],
  caixinhas: [],
  resumo: { entradas: '0', saidas: '0', saldo: '0' },
  saldoAcumulado: '0',
};

function useDados() {
  const [estado, setEstado] = useState(vazio);
  const [perfil, setPerfil] = useState<Perfil | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const bloqueio = useRef(false);
  function limpar() {
    definirToken(null);
    setEstado(vazio);
    setPerfil(null);
  }
  // Dois toques seguidos durante uma gravação não podem criar duas despesas.
  async function executar(acao: () => Promise<void>): Promise<boolean> {
    if (bloqueio.current) return false;
    bloqueio.current = true;
    setOcupado(true);
    try {
      await acao();
      return true;
    } catch (e) {
      if (e instanceof SessaoEncerrada) limpar();
      exibirAviso(
        'ContaAki',
        e instanceof Error ? e.message : 'Não foi possível concluir a operação.',
      );
      return false;
    } finally {
      bloqueio.current = false;
      setOcupado(false);
    }
  }
  async function atualizar(mes?: string) {
    setEstado(await api<EstadoAPI>('/estado/' + (mes ? '?mes=' + mes : '')));
  }
  function entrar(email: string, senha: string) {
    return executar(async () => {
      const r = await api<{ token: string; perfil: Perfil }>('/auth/login/', 'POST', {
        email: email.trim(),
        senha,
      });
      definirToken(r.token);
      try {
        await atualizar();
        setPerfil(r.perfil);
      } catch (e) {
        limpar();
        throw e;
      }
    });
  }
  function encerrar(senha?: string) {
    return executar(async () => {
      if (senha === undefined) await api('/auth/logout/', 'POST');
      else await api('/auth/perfil/', 'DELETE', { senha, confirmar: true });
      limpar();
    });
  }
  function alterar(rota: string, metodo: string, dados?: unknown, mes = estado.mes) {
    return executar(async () => {
      await api(rota, metodo, dados);
      // Uma falha na releitura não desfaz a gravação confirmada.
      try {
        await atualizar(mes);
      } catch (e) {
        if (e instanceof SessaoEncerrada) throw e;
        exibirAviso(
          'Operação concluída',
          'Falha ao atualizar. Toque no mês para recarregar antes de repetir.',
        );
      }
    });
  }
  const painel = React.useMemo(() => apresentarPainel(estado), [estado]);
  function rotulo(c: Categoria) {
    const pai = estado.categorias.find((x) => x.id === c.pai);
    return pai ? pai.nome + ' / ' + c.nome : c.nome;
  }
  return {
    ...painel,
    estado,
    categoriasDetalhes: estado.categorias,
    rotulo,
    perfil,
    nome: perfil?.nome || '',
    ocupado,
    autenticado: !!perfil,
    entrar,
    alterar,
    executar,
    sair: () => encerrar(),
    excluirConta: (senha: string) => encerrar(senha),
    selecionarMes: (mes: string) => executar(() => atualizar(mes)),
    salvarPerfil: (dados: Partial<Perfil>) =>
      executar(async () => setPerfil(await api<Perfil>('/auth/perfil/', 'PATCH', dados))),
    registrar: (nome: string, email: string, senha: string, confirmacao: string) =>
      executar(async () => {
        await api('/auth/registro/', 'POST', { nome, email, senha, confirmacao });
      }),
    resumo: {
      entradas: Number(estado.resumo.entradas),
      saidas: Number(estado.resumo.saidas),
      saldo: Number(estado.resumo.saldo),
      saldoAcumulado: Number(estado.saldoAcumulado),
    },
    adicionarCaixinha: (nome: string, valor: number, observacoes: string) =>
      alterar('/caixinhas/', 'POST', { nome, objetivoValor: valor.toFixed(2), observacoes }),
    movimentarCaixinha: (
      id: string,
      valor: number,
      tipo: 'entrada' | 'retirada',
      descricao?: string,
    ) =>
      alterar(
        '/caixinhas/' + id + '/movimentos/',
        'POST',
        { valor: valor.toFixed(2), tipo, descricao },
        '',
      ),
  };
}

const Contexto = createContext<ReturnType<typeof useDados> | null>(null);
export function FinancasProvider({ children }: { children: React.ReactNode }) {
  const dados = useDados();
  return <Contexto.Provider value={dados}>{children}</Contexto.Provider>;
}
export function useFinancas() {
  const dados = useContext(Contexto);
  if (!dados) throw new Error('O contexto financeiro precisa do FinancasProvider.');
  return dados;
}
