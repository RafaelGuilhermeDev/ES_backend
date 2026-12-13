/** Cliente REST compartilhado. O token permanece apenas em memória (não em texto no dispositivo). */
const base = (process.env.EXPO_PUBLIC_API_URL || 'http://localhost:8000/api').replace(/\/$/, '');
let token: string | null = null;

export function definirToken(valor: string | null) { token = valor; }

export async function api<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const resposta = await fetch(base + path, {
    method,
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      ...(token ? { Authorization: 'Token ' + token } : {}),
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
  if (resposta.status === 204) return undefined as T;
  const dados = await resposta.json().catch(() => null);
  if (!resposta.ok) {
    const mensagem = dados?.detail || (dados ? Object.values(dados).flat().join(' ') : '');
    throw new Error(mensagem || 'Falha na comunicação (' + resposta.status + ').');
  }
  return dados as T;
}

export function dataExibicao(data: string) {
  return new Date(data + 'T12:00:00').toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' });
}
