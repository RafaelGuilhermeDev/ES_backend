/** Evita que "1.200,30" vire 1,20 ou que a remoção do sinal transforme débitos inválidos. */
export function parseValorDecimal(texto: string): number {
  const s = texto.trim().replace(/^R\$\s*/, '');
  if (/^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(s)) {
    return Number(s.replace(/\./g, '').replace(',', '.'));
  }
  return /^\d+([.,]\d{1,2})?$/.test(s) ? Number(s.replace(',', '.')) : NaN;
}

export const reais = (v: string | number) =>
  Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

export function dataBR(iso: string) {
  return iso.split('-').reverse().join('/');
}
export function dataISO(br: string) {
  return br.trim().split('/').reverse().join('-');
}
export function hoje() {
  const d = new Date();
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0'),
  ].join('-');
}
