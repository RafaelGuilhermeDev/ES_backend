#!/usr/bin/env bash
set -euo pipefail
cd -- "$(dirname -- "$0")"
modo=${1:-docker}
case "$modo" in
  fisico) arquivo=compose.fisico.yaml ;;
  docker) arquivo=compose.yaml ;;
  *) echo 'Use bash iniciar.sh fisico ou bash iniciar.sh docker'; exit 2 ;;
esac
docker compose version
docker info >/dev/null
docker run --rm -it --user "$(id -u):$(id -g)" -v "$PWD:/projeto" -w /projeto python:3.12-slim-bookworm python configurar.py "$modo"
if ! docker compose -f "$arquivo" up -d --build --wait --wait-timeout 300; then
  docker compose -f "$arquivo" ps -a
  echo 'Consulte os logs e a seção de diagnóstico do README.'
  exit 1
fi
echo 'Abra http://localhost:8081 no navegador.'
