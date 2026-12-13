import React from 'react';
import { useFinancas } from './FinancasContext';
export type { Caixinha, TransacaoCaixinha } from './FinancasContext';

/** Mantém a interface original do cofrinho; ambos os contextos usam o mesmo estado da API. */
export function CofrinhoProvider({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
export function useCofrinho() {
  const { caixinhas, adicionarCaixinha, movimentarCaixinha } = useFinancas();
  return { caixinhas, adicionarCaixinha, movimentarCaixinha };
}
