import React, { createContext, useContext, useRef, useState } from 'react';
import { Alert } from 'react-native';
import { api, definirToken, dataExibicao } from '../services/api';

export interface TransacaoFinanceira {
  id: string;
  tipo: 'entrada' | 'saida';
  descricao: string;
  valor: number;
  categoria?: string;
  data: string;
  dataISO: string;
  categoria_id: string;
}
export interface AlvoGasto {
  id: string;
  categoria: string;
  limite: number;
  gasto: number;
  categoria_id: string;
}
export interface TransacaoCaixinha {
  id: string;
  descricao: string;
  valor: number;
  tipo: 'entrada' | 'retirada';
  data: string;
}
export interface Caixinha {
  id: string;
  nome: string;
  objetivoValor: number;
  valorGuardado: number;
  observacoes: string;
  transacoes: TransacaoCaixinha[];
}
interface Categoria { id: string; nome: string; tipo: 'entrada' | 'saida'; pai: string | null; }
interface EstadoAPI {
  transacoes: (Omit<TransacaoFinanceira, 'valor' | 'dataISO'> & { valor: string })[];
  categorias: Categoria[];
  alvosGastos: (Omit<AlvoGasto, 'limite' | 'gasto'> & { limite: string; gasto: string })[];
  caixinhas: (Omit<Caixinha, 'objetivoValor' | 'valorGuardado' | 'transacoes'> & { objetivoValor: string; valorGuardado: string; transacoes: (Omit<TransacaoCaixinha, 'valor'> & { valor: string })[] })[];
  resumo: { entradas: string; saidas: string; saldo: string };
  saldoAcumulado: string;
}
interface FinancasContextData {
  transacoes: TransacaoFinanceira[];
  categorias: string[];
  categoriasDetalhes: Categoria[];
  alvosGastos: AlvoGasto[];
  caixinhas: Caixinha[];
  nome: string;
  autenticado: boolean;
  ocupado: boolean;
  resumo: { entradas: number; saidas: number; saldo: number; saldoAcumulado: number };
  entrar: (email: string, senha: string) => Promise<boolean>;
  registrar: (nome: string, email: string, senha: string, confirmacao: string) => Promise<boolean>;
  sair: () => Promise<boolean>;
  adicionarTransacao: (tipo: 'entrada' | 'saida', descricao: string, valor: number, categoria?: string) => Promise<boolean>;
  adicionarAlvoGasto: (categoria: string, limite: number) => Promise<boolean>;
  removerAlvoGasto: (id: string) => Promise<boolean>;
  adicionarCaixinha: (nome: string, objetivoValor: number, observacoes: string) => Promise<boolean>;
  movimentarCaixinha: (id: string, valor: number, tipo: 'entrada' | 'retirada', descricao?: string) => Promise<boolean>;
}

const FinancasContext = createContext<FinancasContextData>({} as FinancasContextData);
const vazio = { transacoes: [], categorias: [], alvosGastos: [], caixinhas: [], resumo: { entradas: '0', saidas: '0', saldo: '0' }, saldoAcumulado: '0' };

export function FinancasProvider({ children }: { children: React.ReactNode }) {
  const [estado, setEstado] = useState<EstadoAPI>(vazio);
  const [nome, setNome] = useState('');
  const [autenticado, setAutenticado] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const bloqueio = useRef(false);

  // Impede requisições duplicadas por toques repetidos e atualizações fora de ordem.
  async function executar(acao: () => Promise<void>): Promise<boolean> {
    if (bloqueio.current) return false;
    bloqueio.current = true;
    setOcupado(true);
    try {
      await acao();
      return true;
    } catch (erro) {
      Alert.alert('ContaAki', erro instanceof Error ? erro.message : 'Não foi possível concluir a operação.');
      return false;
    } finally {
      bloqueio.current = false;
      setOcupado(false);
    }
  }

  async function atualizar() { setEstado(await api<EstadoAPI>('/estado/')); }
  function entrar(email: string, senha: string) {
    return executar(async () => {
      const resultado = await api<{ token: string; perfil: { nome: string } }>('/auth/login/', 'POST', { email: email.trim(), senha });
      definirToken(resultado.token);
      try { await atualizar(); } catch (erro) { definirToken(null); throw erro; }
      setNome(resultado.perfil.nome);
      setAutenticado(true);
    });
  }
  function registrar(nome: string, email: string, senha: string, confirmacao: string) {
    return executar(async () => { await api('/auth/registro/', 'POST', { nome, email, senha, confirmacao }); });
  }
  function sair() {
    return executar(async () => {
      await api('/auth/logout/', 'POST');
      definirToken(null);
      setEstado(vazio);
      setNome('');
      setAutenticado(false);
    });
  }
  function alterar(path: string, method: string, body?: unknown) {
    return executar(async () => {
      await api(path, method, body);
      // A gravação já foi confirmada; não incentive repetir a operação se só a leitura falhar.
      try { await atualizar(); }
      catch { Alert.alert('Registro salvo', 'Não foi possível atualizar a lista. Saia e entre novamente para sincronizar.'); }
    });
  }

  const transacoes = estado.transacoes.map(t => ({ ...t, valor: Number(t.valor), dataISO: t.data, data: dataExibicao(t.data) }));
  const alvosGastos = estado.alvosGastos.map(a => ({ ...a, limite: Number(a.limite), gasto: Number(a.gasto) }));
  const caixinhas = estado.caixinhas.map(c => ({ ...c, objetivoValor: Number(c.objetivoValor), valorGuardado: Number(c.valorGuardado), transacoes: c.transacoes.map(t => ({ ...t, valor: Number(t.valor), data: dataExibicao(t.data) })) }));
  return (
    <FinancasContext.Provider value={{
      transacoes, categorias: [...new Set(estado.categorias.map(c => c.nome))], categoriasDetalhes: estado.categorias, alvosGastos, caixinhas,
      nome, autenticado, ocupado, entrar, registrar, sair,
      resumo: { entradas: Number(estado.resumo.entradas), saidas: Number(estado.resumo.saidas), saldo: Number(estado.resumo.saldo), saldoAcumulado: Number(estado.saldoAcumulado) },
      adicionarTransacao: (tipo, descricao, valor, categoria) => alterar('/movimentos/', 'POST', { tipo, descricao, valor: valor.toFixed(2), categoria }),
      adicionarAlvoGasto: (categoria, limite) => alterar('/metas/', 'POST', { categoria, limite: limite.toFixed(2) }),
      removerAlvoGasto: id => alterar('/metas/' + id + '/', 'DELETE'),
      adicionarCaixinha: (nome, objetivoValor, observacoes) => alterar('/caixinhas/', 'POST', { nome, objetivoValor: objetivoValor.toFixed(2), observacoes }),
      movimentarCaixinha: (id, valor, tipo, descricao) => alterar('/caixinhas/' + id + '/movimentos/', 'POST', { valor: valor.toFixed(2), tipo, descricao }),
    }}>{children}</FinancasContext.Provider>
  );
}

export function useFinancas() { return useContext(FinancasContext); }
