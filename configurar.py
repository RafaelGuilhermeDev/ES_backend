"""Configura uma instalação local sem sobrescrever segredos existentes."""

import os
import sys
from getpass import getpass
from pathlib import Path
from secrets import token_hex

PASTA = Path(__file__).resolve().parent


def configurar(modo):
    fisico = modo == "fisico"
    destino = (
        PASTA
        / {"fisico": "backend/.env", "docker": ".env", "teste": ".env.teste"}[modo]
    )
    if destino.exists():
        print(f"Mantendo a configuração de {destino.name}.")
        return
    valores = {"DJANGO_SECRET_KEY": token_hex(48)}
    if fisico:
        senha = getpass("Senha do root do MySQL local (não aparece na tela): ")
        if not senha:
            raise SystemExit("Informe a senha do MySQL local ou use o modo docker.")
        # Os dois leitores de .env tratam aspas simples como texto literal.
        segura = senha.replace("\\", "\\\\").replace("'", "\\'")
        valores.update(
            MYSQL_DATABASE="contaaki_django",
            MYSQL_USER="root",
            MYSQL_HOST="localhost",
            MYSQL_PORT="3306",
            MYSQL_PASSWORD=f"'{segura}'",
            CRIAR_SCHEMA="1",
        )
    elif modo == "teste":
        valores = {"CHAVE_TESTE": token_hex(48), "SENHA_MYSQL_TESTE": token_hex(24)}
    else:
        valores.update(
            MYSQL_ROOT_PASSWORD=token_hex(24), MYSQL_APP_PASSWORD=token_hex(24)
        )
    os.umask(0o077)
    with destino.open("x", encoding="utf-8", newline="\n") as arquivo:
        for chave, valor in valores.items():
            arquivo.write(f"{chave}={valor}\n")
    print("Configuração criada. Mantenha o arquivo .env privado.")


if __name__ == "__main__":
    if len(sys.argv) != 2 or sys.argv[1] not in {"fisico", "docker", "teste"}:
        raise SystemExit("Uso: python configurar.py fisico | docker | teste")
    configurar(sys.argv[1])
