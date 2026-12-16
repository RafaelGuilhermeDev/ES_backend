"""Testes de serviços com o ORM e contratos HTTP do app."""

from decimal import Decimal

from django.test import TestCase
from django.utils import timezone
from rest_framework.exceptions import ValidationError
from rest_framework.test import APIClient

from . import services as s
from .models import Caixinha, Categoria, MetaGasto, Movimentacao, Planejamento, Usuario


class RegrasDeNegocioTest(TestCase):
    def setUp(self):
        self.user = Usuario.objects.create_user(
            username="teste@example.com",
            email="teste@example.com",
            password="Senha-Forte-123!",
        )
        self.cat = Categoria.objects.create(
            usuario=self.user, nome="Compras", tipo="saida"
        )

    def test_valor_positivo(self):
        self.assertEqual(s.valor_positivo(Decimal("0.01")), Decimal("0.01"))
        for valor in ("0", "-1", "NaN", "Infinity", "10000000000"):
            with self.subTest(valor=valor), self.assertRaises(ValidationError):
                s.valor_positivo(Decimal(valor))

    def test_saldo_periodo(self):
        entrada = Categoria.objects.create(
            usuario=self.user, nome="Bolsa", tipo="entrada"
        )
        for cat, valor in [(entrada, "100.10"), (self.cat, "30.20")]:
            Movimentacao.objects.create(
                usuario=self.user,
                categoria=cat,
                tipo=cat.tipo,
                descricao="Teste",
                valor=Decimal(valor),
            )
        self.assertEqual(
            s.saldo_periodo(Movimentacao.objects.filter(usuario=self.user)),
            {
                "entradas": Decimal("100.10"),
                "saidas": Decimal("30.20"),
                "saldo": Decimal("69.90"),
            },
        )

    def test_categoria_por_nome(self):
        self.assertEqual(
            s.categoria_por_nome(self.user, " compras ", "saida"), self.cat
        )
        self.assertEqual(Categoria.objects.filter(usuario=self.user).count(), 1)
        self.assertNotEqual(
            s.categoria_por_nome(self.user, "Compras", "entrada"), self.cat
        )

    def test_excluir_categoria(self):
        Movimentacao.objects.create(
            usuario=self.user,
            categoria=self.cat,
            tipo="saida",
            descricao="Teste",
            valor=Decimal(20),
        )
        with self.assertRaises(ValidationError):
            s.excluir_categoria(self.cat)
        self.assertTrue(Categoria.objects.filter(pk=self.cat.pk).exists())
        livre = Categoria.objects.create(usuario=self.user, nome="Livre", tipo="saida")
        pk = livre.pk
        s.excluir_categoria(livre)
        self.assertFalse(Categoria.objects.filter(pk=pk).exists())

    def test_movimentar_caixinha(self):
        c = Caixinha.objects.create(
            usuario=self.user, nome="Viagem", objetivo_valor=Decimal(100)
        )
        s.movimentar_caixinha(self.user, c.pk, Decimal(30), "entrada")
        s.movimentar_caixinha(self.user, c.pk, Decimal(10), "retirada")
        with self.assertRaises(ValidationError):
            s.movimentar_caixinha(self.user, c.pk, Decimal(21), "retirada")
        c.refresh_from_db()
        self.assertEqual(c.valor_guardado, Decimal(20))
        self.assertEqual(c.transacoes.count(), 2)
        self.assertEqual(
            s.saldo_periodo(Movimentacao.objects.filter(usuario=self.user))["saldo"],
            Decimal(-20),
        )


class ContratoApiTest(TestCase):
    def test_fluxo_e_isolamento(self):
        a, b = APIClient(), APIClient()
        for client, email in [(a, "a@example.com"), (b, "b@example.com")]:
            senha = "Senha-Forte-93@xyz"
            self.assertEqual(
                client.post(
                    "/api/auth/registro/",
                    {
                        "nome": "Pessoa",
                        "email": email,
                        "senha": senha,
                        "confirmacao": senha,
                    },
                    format="json",
                ).status_code,
                201,
            )
            res = client.post(
                "/api/auth/login/", {"email": email, "senha": senha}, format="json"
            )
            self.assertEqual(res.status_code, 200)
            client.credentials(HTTP_AUTHORIZATION="Token " + res.data["token"])
        res = a.post(
            "/api/movimentos/",
            {
                "tipo": "saida",
                "categoria": "Lanche",
                "valor": "10.15",
                "descricao": "Teste",
            },
            format="json",
        )
        self.assertEqual(res.status_code, 201, res.data)
        pk = res.data["id"]
        self.assertEqual(b.get(f"/api/movimentos/{pk}/").status_code, 404)
        self.assertEqual(b.get("/api/estado/").data["transacoes"], [])
        self.assertEqual(a.get("/api/estado/").data["resumo"]["saldo"], "-10.15")
        self.assertEqual(
            a.post(
                "/api/metas/", {"categoria": "Lanche", "limite": "50.00"}, format="json"
            ).status_code,
            200,
        )
        self.assertEqual(a.get("/api/estado/").data["alvosGastos"][0]["gasto"], "10.15")
        self.assertEqual(
            a.delete(
                f"/api/movimentos/{pk}/", {"confirmar": True}, format="json"
            ).status_code,
            204,
        )
        self.assertEqual(a.post("/api/auth/logout/").status_code, 204)
        self.assertEqual(a.get("/api/estado/").status_code, 401)

    def test_meta_consolidada(self):
        u = Usuario.objects.create_user(
            username="u", email="u@example.com", password="Senha123!"
        )
        p = Planejamento.objects.create(
            usuario=u, mes=timezone.localdate().replace(day=1)
        )
        pai = Categoria.objects.create(usuario=u, nome="Casa", tipo="saida")
        filha = Categoria.objects.create(usuario=u, nome="Luz", tipo="saida", pai=pai)
        meta = MetaGasto.objects.create(
            planejamento=p, categoria=pai, limite=Decimal(90)
        )
        MetaGasto.objects.create(planejamento=p, categoria=filha, limite=Decimal(50))
        Movimentacao.objects.create(
            usuario=u,
            categoria=filha,
            tipo="saida",
            descricao="Luz",
            valor=Decimal(20),
        )
        self.assertEqual(
            s.progresso_meta(meta),
            {
                "limite": Decimal(50),
                "gasto": Decimal(20),
                "disponivel": Decimal(30),
                "percentual": Decimal("40.00"),
            },
        )


class PainelTest(TestCase):
    def setUp(self):
        self.u = Usuario.objects.create_user(username="p", email="p@example.com")
        self.api = APIClient()
        self.api.force_authenticate(user=self.u)

    def test_mudanca_de_ano(self):
        from datetime import date

        cat = Categoria.objects.create(usuario=self.u, nome="Salário", tipo="entrada")
        for dia in [date(2025, 12, 31), date(2026, 1, 1)]:
            Movimentacao.objects.create(
                usuario=self.u,
                categoria=cat,
                tipo=cat.tipo,
                descricao="Teste",
                valor=Decimal("12.35"),
                data=dia,
            )
        painel = self.api.get("/api/estado/?mes=2026-01-15").data
        self.assertEqual(painel["resumo"]["saldo"], "12.35")
        self.assertEqual(painel["saldoAcumulado"], "24.70")

    def test_painel_em_lote(self):
        for nome in ["Viagem", "Estudos", "Reserva"]:
            caixa = self.api.post(
                "/api/caixinhas/", {"nome": nome, "objetivoValor": "500"}, format="json"
            )
            self.assertEqual(caixa.status_code, 201, caixa.data)
            res = self.api.post(
                f"/api/caixinhas/{caixa.data['id']}/movimentos/",
                {"tipo": "entrada", "valor": "15"},
                format="json",
            )
            self.assertEqual(res.status_code, 201, res.data)
            self.api.post(
                "/api/metas/", {"categoria": nome, "limite": "50"}, format="json"
            )
        with self.assertNumQueries(7):
            painel = self.api.get("/api/estado/").data
        self.assertEqual(len(painel["alvosGastos"]), 3)
        self.assertEqual(painel["caixinhas"], self.api.get("/api/caixinhas/").data)
        self.assertEqual(painel["caixinhas"][0]["transacoes"][0]["valor"], "15.00")

    def test_prontidao(self):
        from unittest.mock import patch

        from django.db import DatabaseError

        self.assertEqual(self.client.get("/api/saude/").json(), {"status": "ok"})
        with patch("finance.api.saude.connection.cursor", side_effect=DatabaseError):
            self.assertEqual(self.client.get("/api/saude/").status_code, 503)
