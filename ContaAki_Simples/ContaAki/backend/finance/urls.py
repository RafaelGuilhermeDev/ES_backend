from django.urls import path
from . import views as v
urlpatterns = [
    path('auth/registro/',v.registrar),path('auth/login/',v.login),path('auth/logout/',v.logout),
    path('auth/perfil/',v.perfil),path('auth/recuperar/',v.recuperar),path('auth/redefinir/',v.redefinir),
    path('estado/',v.estado),path('categorias/',v.categorias),path('categorias/<int:pk>/',v.categoria_detalhe),
    path('movimentos/',v.movimentos),path('movimentos/<int:pk>/',v.movimento_detalhe),
    path('metas/',v.metas),path('metas/<int:pk>/',v.meta_detalhe),path('planejamento/',v.planejamento),
    path('caixinhas/',v.caixinhas),path('caixinhas/<int:pk>/movimentos/',v.caixinha_movimento),
]
