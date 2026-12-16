"""O cliente guarda o token apenas em memória. Uma nova sessão substitui a anterior."""

from datetime import timedelta

from django.utils import timezone
from rest_framework.authentication import TokenAuthentication
from rest_framework.exceptions import AuthenticationFailed


class Sessao(TokenAuthentication):
    def authenticate_credentials(self, key):
        usuario, token = super().authenticate_credentials(key)
        if timezone.now() >= token.created + timedelta(hours=24):
            token.delete()
            raise AuthenticationFailed("Sessão expirada. Entre novamente.")
        return usuario, token
