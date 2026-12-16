"""No MySQL já instalado, cria somente o schema escolhido, se estiver ausente."""

import os
import re
import sys
from pathlib import Path

import pymysql
from dotenv import load_dotenv


def preparar():
    load_dotenv(Path(__file__).parent / ".env", interpolate=False)
    if os.getenv("CRIAR_SCHEMA") != "1":
        return  # A imagem oficial do MySQL inicializa o banco do Compose.
    nome = os.getenv("MYSQL_DATABASE", "contaaki_django")
    if not re.fullmatch(r"[A-Za-z0-9_]{1,64}", nome):
        raise SystemExit("Nome de banco inválido.")
    try:
        with (
            pymysql.connect(
                host=os.getenv("MYSQL_HOST", "localhost"),
                port=int(os.getenv("MYSQL_PORT", "3306")),
                user=os.getenv("MYSQL_USER", "root"),
                password=os.getenv("MYSQL_PASSWORD", "NovaSenhaForte123!"),
                charset="utf8mb4",
                connect_timeout=8,
            ) as db,
            db.cursor() as cursor,
        ):
            cursor.execute("SHOW DATABASES")
            if nome not in {linha[0] for linha in cursor.fetchall()}:
                cursor.execute(
                    f"CREATE DATABASE IF NOT EXISTS `{nome}` CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci"
                )
    except pymysql.MySQLError as erro:
        sys.exit(
            f"Falha no MySQL ({erro.args[0]}). Confira o serviço, a rede do host, a senha e as permissões do usuário em backend/.env."
        )


if __name__ == "__main__":
    preparar()
