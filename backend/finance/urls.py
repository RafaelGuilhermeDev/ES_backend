from django.urls import path

from .api import categorias, cofrinhos, contas, extrato, orcamento, painel
from .api.saude import saude

urlpatterns = [
    path("saude/", saude),
    path("auth/registro/", contas.registrar),
    path("auth/login/", contas.login),
    path("auth/logout/", contas.logout),
    path("auth/perfil/", contas.perfil),
    path("auth/recuperar/", contas.recuperar),
    path("auth/redefinir/", contas.redefinir),
    path("estado/", painel.estado),
    path("categorias/", categorias.categorias),
    path("categorias/<int:pk>/", categorias.categoria_detalhe),
    path("movimentos/", extrato.movimentos),
    path("movimentos/<int:pk>/", extrato.movimento_detalhe),
    path("metas/", orcamento.metas),
    path("metas/<int:pk>/", orcamento.meta_detalhe),
    path("planejamento/", orcamento.planejamento),
    path("caixinhas/", cofrinhos.caixinhas),
    path("caixinhas/<int:pk>/movimentos/", cofrinhos.caixinha_movimento),
]
