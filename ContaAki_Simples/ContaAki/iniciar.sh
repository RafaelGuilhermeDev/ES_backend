#!/usr/bin/env bash
# Inicia o ambiente local sem alterar as configurações da instalação manual.
set -eu
cd "$(dirname "$0")"
if ! docker compose version >/dev/null 2>&1; then
  echo 'Instale Docker com Compose v2 para iniciar o ContaAki.' >&2
  exit 1
fi
docker info >/dev/null || { echo 'Verifique se o Docker está ativo e acessível.' >&2; exit 1; }
umask 077
config=.env.compose.local
if [ ! -e "$config" ]; then
  # As credenciais permanecem estáveis entre reinícios do banco.
  segredo() { od -An -N32 -tx1 /dev/urandom | tr -d ' \n'; }
  (set -C; printf 'DB_PASS=%s\nDB_ROOT=%s\nAPP_KEY=%s\n' "$(segredo)" "$(segredo)" "$(segredo)" > "$config")
fi
echo 'Quando o Expo estiver pronto, abra http://localhost:8081. Para parar, pressione Ctrl+C.'
exec docker compose --env-file "$config" up --build
