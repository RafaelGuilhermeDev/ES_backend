"""Banco temporário apenas para testes locais sem servidor MySQL."""

import os

os.environ.setdefault("DJANGO_SECRET_KEY", "chave-de-teste-nao-utilizar-em-producao")
from .settings import *  # noqa: F403

DATABASES = {"default": {"ENGINE": "django.db.backends.sqlite3", "NAME": ":memory:"}}
