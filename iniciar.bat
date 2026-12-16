@echo off
setlocal
cd /d "%~dp0"
set "modo=docker"
set "arquivo=compose.yaml"
if /i "%~1"=="fisico" (
  set "modo=fisico"
  set "arquivo=compose.fisico.yaml"
) else if not "%~1"=="" if /i not "%~1"=="docker" (
  echo Use iniciar.bat fisico ou iniciar.bat docker
  exit /b 2
)
docker compose version || goto erro
docker info >nul || goto erro
docker run --rm -it -v "%CD%:/projeto" -w /projeto python:3.12-slim-bookworm python configurar.py %modo% || goto erro
docker compose -f %arquivo% up -d --build --wait --wait-timeout 300 || goto erro
echo Abra http://localhost:8081 no navegador.
start "" "http://localhost:8081"
exit /b 0
:erro
echo Falha na inicializacao. Consulte a secao de diagnostico no README.md.
pause
exit /b 1
