"""As escritas da API sempre recebem um objeto JSON por operação."""

from rest_framework.exceptions import ParseError
from rest_framework.parsers import JSONParser


class ObjetoJSON(JSONParser):
    def parse(self, stream, media_type=None, parser_context=None):
        dados = super().parse(stream, media_type, parser_context)
        if not isinstance(dados, dict):
            raise ParseError("Envie um objeto JSON com os campos da operação.")
        return dados
