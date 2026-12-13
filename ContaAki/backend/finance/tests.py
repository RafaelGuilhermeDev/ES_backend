"""Cinco testes unitários das funções de domínio e testes de contrato HTTP."""
from decimal import Decimal
from django.test import TestCase
from django.utils import timezone
from rest_framework.exceptions import ValidationError
from rest_framework.test import APIClient
from .models import Usuario, Categoria, Movimentacao, Caixinha, Planejamento, MetaGasto
from . import services as s


class RegrasDeNegocioTest(TestCase):
    def setUp(self):
        self.user = Usuario.objects.create_user(username='teste@example.com', email='teste@example.com', password='Senha-Forte-123!')
        self.cat = Categoria.objects.create(usuario=self.user, nome='Compras', tipo='saida')

    def test_valor_positivo(self):
        self.assertEqual(s.valor_positivo(Decimal('0.01')), Decimal('0.01'))
        for valor in ('0', '-1', 'NaN', 'Infinity', '10000000000'):
            with self.subTest(valor=valor), self.assertRaises(ValidationError):
                s.valor_positivo(Decimal(valor))

    def test_saldo_periodo(self):
        entrada = Categoria.objects.create(usuario=self.user, nome='Bolsa', tipo='entrada')
        for cat, valor in [(entrada,'100.10'), (self.cat,'30.20')]:
            Movimentacao.objects.create(usuario=self.user,categoria=cat,tipo=cat.tipo,descricao='Teste',valor=Decimal(valor))
        self.assertEqual(s.saldo_periodo(Movimentacao.objects.filter(usuario=self.user)), {'entradas':Decimal('100.10'),'saidas':Decimal('30.20'),'saldo':Decimal('69.90')})

    def test_categoria_por_nome(self):
        self.assertEqual(s.categoria_por_nome(self.user,' compras ','saida'), self.cat)
        self.assertEqual(Categoria.objects.filter(usuario=self.user).count(),1)
        self.assertNotEqual(s.categoria_por_nome(self.user,'Compras','entrada'),self.cat)

    def test_excluir_categoria(self):
        Movimentacao.objects.create(usuario=self.user,categoria=self.cat,tipo='saida',descricao='Teste',valor=Decimal('20'))
        with self.assertRaises(ValidationError):
            s.excluir_categoria(self.cat)
        self.assertTrue(Categoria.objects.filter(pk=self.cat.pk).exists())
        livre = Categoria.objects.create(usuario=self.user,nome='Livre',tipo='saida')
        pk = livre.pk
        s.excluir_categoria(livre)
        self.assertFalse(Categoria.objects.filter(pk=pk).exists())

    def test_movimentar_caixinha(self):
        c = Caixinha.objects.create(usuario=self.user,nome='Viagem',objetivo_valor=Decimal('100'))
        s.movimentar_caixinha(self.user,c.pk,Decimal('30'),'entrada')
        s.movimentar_caixinha(self.user,c.pk,Decimal('10'),'retirada')
        with self.assertRaises(ValidationError):
            s.movimentar_caixinha(self.user,c.pk,Decimal('21'),'retirada')
        c.refresh_from_db()
        self.assertEqual(c.valor_guardado,Decimal('20'))
        self.assertEqual(c.transacoes.count(),2)
        self.assertEqual(s.saldo_periodo(Movimentacao.objects.filter(usuario=self.user))['saldo'],Decimal('-20'))


class ContratoApiTest(TestCase):
    def test_fluxo_e_isolamento(self):
        a, b = APIClient(), APIClient()
        for client, email in [(a,'a@example.com'),(b,'b@example.com')]:
            senha = 'Senha-Forte-93@xyz'
            self.assertEqual(client.post('/api/auth/registro/',{'nome':'Pessoa','email':email,'senha':senha,'confirmacao':senha},format='json').status_code,201)
            res = client.post('/api/auth/login/',{'email':email,'senha':senha},format='json')
            self.assertEqual(res.status_code,200)
            client.credentials(HTTP_AUTHORIZATION='Token '+res.data['token'])
        res = a.post('/api/movimentos/',{'tipo':'saida','categoria':'Lanche','valor':'10.15','descricao':'Teste'},format='json')
        self.assertEqual(res.status_code,201,res.data)
        pk = res.data['id']
        self.assertEqual(b.get(f'/api/movimentos/{pk}/').status_code,404)
        self.assertEqual(b.get('/api/estado/').data['transacoes'],[])
        self.assertEqual(a.get('/api/estado/').data['resumo']['saldo'],'-10.15')
        self.assertEqual(a.post('/api/metas/',{'categoria':'Lanche','limite':'50.00'},format='json').status_code,200)
        self.assertEqual(a.get('/api/estado/').data['alvosGastos'][0]['gasto'],'10.15')
        self.assertEqual(a.delete(f'/api/movimentos/{pk}/',{'confirmar':True},format='json').status_code,204)
        self.assertEqual(a.post('/api/auth/logout/').status_code,204)
        self.assertEqual(a.get('/api/estado/').status_code,401)

    def test_meta_consolidada(self):
        u=Usuario.objects.create_user(username='u',email='u@example.com',password='Senha123!')
        p=Planejamento.objects.create(usuario=u,mes=timezone.localdate().replace(day=1))
        pai=Categoria.objects.create(usuario=u,nome='Casa',tipo='saida')
        filha=Categoria.objects.create(usuario=u,nome='Luz',tipo='saida',pai=pai)
        meta=MetaGasto.objects.create(planejamento=p,categoria=pai,limite=Decimal('90'))
        MetaGasto.objects.create(planejamento=p,categoria=filha,limite=Decimal('50'))
        Movimentacao.objects.create(usuario=u,categoria=filha,tipo='saida',descricao='Luz',valor=Decimal('20'))
        self.assertEqual(s.progresso_meta(meta),{'limite':Decimal('50'),'gasto':Decimal('20'),'disponivel':Decimal('30'),'percentual':Decimal('40.00')})
