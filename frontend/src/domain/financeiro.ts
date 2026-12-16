/** Contratos da API e tipos usados nas telas. Valores monetários chegam como texto. */
export interface TransacaoFinanceira {
  id: string;
  tipo: 'entrada' | 'saida';
  descricao: string;
  valor: number;
  categoria: string;
  banco: string;
  forma: string;
  cofrinho: boolean;
  data: string;
  dataISO: string;
  categoria_id: string;
}
export interface AlvoGasto {
  limiteDireto: string;
  disponivel: string;
  percentual: string;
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
export interface Categoria {
  id: string;
  nome: string;
  tipo: 'entrada' | 'saida';
  pai: string | null;
}
export interface EstadoAPI {
  mes: string;
  planejamento: Plano | null;
  consolidados: Grupo[];
  limiteDistribuido: string;
  subtotais: { categoria_id: string; categoria: string; tipo: Tipo; total: string }[];
  transacoes: (Omit<TransacaoFinanceira, 'valor' | 'dataISO'> & { valor: string })[];
  categorias: Categoria[];
  alvosGastos: (Omit<AlvoGasto, 'limite' | 'gasto'> & { limite: string; gasto: string })[];
  caixinhas: (Omit<Caixinha, 'objetivoValor' | 'valorGuardado' | 'transacoes'> & {
    objetivoValor: string;
    valorGuardado: string;
    transacoes: (Omit<TransacaoCaixinha, 'valor'> & { valor: string })[];
  })[];
  resumo: { entradas: string; saidas: string; saldo: string };
  saldoAcumulado: string;
}

export interface Perfil {
  nome: string;
  email: string;
  nascimento: string | null;
  telefone: string;
  tamanho_texto: 'PEQUENO' | 'MEDIO' | 'GRANDE';
}
export interface Grupo {
  categoria_id: string;
  categoria: string;
  limite: string;
  disponivel: string;
  gasto: string;
  percentual: string;
}
export interface Plano {
  renda_estimada: string;
  limite_geral: string;
}
export type Tipo = 'entrada' | 'saida';
