"""Contratos usados pelas telas. Execute contra um banco de teste isolado."""

from django.core import mail
from django.core.cache import cache
from django.test import TestCase
from django.utils import timezone
from rest_framework.authtoken.models import Token
from rest_framework.test import APIClient

from .models import Categoria, Movimentacao, Planejamento, Usuario


class IntegracaoTest(TestCase):
    def setUp(self):
        cache.clear()
        self.a = APIClient()
        self.user = Usuario.objects.create_user(
            "a@teste.com", email="a@teste.com", password="Honda-1975-amarela!"
        )
        self.a.force_authenticate(self.user)
        self.pai = Categoria.objects.create(
            usuario=self.user, nome="Casa", tipo="saida"
        )
        self.filha = Categoria.objects.create(
            usuario=self.user, nome="Luz", tipo="saida", pai=self.pai
        )
        self.dados = {
            "descricao": "Conta de luz",
            "data": "2026-02-28",
            "tipo": "saida",
            "categoria_id": self.filha.pk,
            "valor": "30.25",
            "forma": "PIX",
            "banco": "BB",
        }

    def post(self, rota, dados, status=201):
        r = self.a.post("/api/" + rota + "/", dados, format="json")
        self.assertEqual(r.status_code, status, r.content)
        return r.json()

    def test_meses_edicao_e_subtotais(self):
        m = self.post("movimentos", self.dados)
        self.post("movimentos", dict(self.dados, data="2026-03-01", valor="201.00"))
        p = self.a.get("/api/estado/?mes=2026-02-01").json()
        self.assertEqual(len(p["transacoes"]), 1)
        self.assertEqual(p["saldoAcumulado"], "-30.25")
        self.assertEqual(p["subtotais"][0]["total"], "30.25")
        url = f"/api/movimentos/{m['id']}/"
        self.assertEqual(
            self.a.put(url, dict(self.dados, valor="45.30"), format="json").status_code,
            200,
        )
        self.assertEqual(
            self.a.get("/api/movimentos/?tipo=saida&mes=2026-02").json()["resumo"][
                "saldo"
            ],
            "-45.30",
        )
        self.assertEqual(self.a.delete(url).status_code, 400)
        self.assertEqual(
            self.a.delete(url, {"confirmar": True}, format="json").status_code, 204
        )
        self.assertEqual(
            self.a.get("/api/estado/?mes=2026-03").json()["saldoAcumulado"], "-201.00"
        )

    def test_planejamento_e_consolidacao_sem_meta_pai(self):
        self.post(
            "planejamento",
            {"mes": "2026-02-01", "renda_estimada": "3000", "limite_geral": "200"},
            200,
        )
        self.post("movimentos", self.dados)
        meta = self.post(
            "metas",
            {"mes": "2026-02-01", "categoria_id": self.filha.pk, "limite": "25"},
            200,
        )
        p = self.a.get("/api/estado/?mes=2026-02-01").json()
        self.assertEqual(p["planejamento"]["limite_geral"], "200.00")
        self.assertEqual(p["consolidados"][0]["disponivel"], "-5.25")
        self.assertEqual(p["consolidados"][0]["categoria"], "Casa")
        self.assertEqual(p["resumo"]["entradas"], "0.00")
        self.post(
            "metas",
            {"mes": "2026-02-01", "categoria_id": self.pai.pk, "limite": "100"},
            200,
        )
        self.assertEqual(
            self.a.get("/api/estado/?mes=2026-02").json()["limiteDistribuido"], "25.00"
        )
        self.assertEqual(self.a.delete(f"/api/metas/{meta['id']}/").status_code, 400)
        self.assertEqual(
            self.a.delete(
                "/api/planejamento/?mes=2026-02", {"confirmar": True}, format="json"
            ).status_code,
            204,
        )
        self.assertEqual(Movimentacao.objects.count(), 1)
        self.assertFalse(Planejamento.objects.exists())

    def test_categoria_vinculada_e_renomeada(self):
        m = self.post("movimentos", self.dados)
        url = f"/api/categorias/{self.filha.pk}/"
        self.assertEqual(
            self.a.patch(url, {"nome": "Energia"}, format="json").status_code, 200
        )
        self.assertEqual(
            self.a.get(f"/api/movimentos/{m['id']}/").json()["categoria"], "Energia"
        )
        self.assertEqual(self.a.delete(url).status_code, 400)
        self.assertEqual(
            self.a.delete(f"/api/categorias/{self.pai.pk}/").status_code, 400
        )
        self.post(
            "categorias", {"nome": "Água", "tipo": "saida", "pai": self.filha.pk}, 400
        )

    def test_campos_e_isolamento(self):
        b = Usuario.objects.create_user("b@teste.com", email="b@teste.com")
        outra = Categoria.objects.create(usuario=b, nome="Casa", tipo="saida")
        self.post("movimentos", dict(self.dados, categoria_id=outra.pk), 404)
        self.post("metas", {"categoria_id": outra.pk, "limite": "1.00"}, 404)
        for campos in [
            {"forma": "CREDITO_EM_CONTA"},
            {"valor": "0"},
            {"valor": "0.009"},
            {"descricao": " "},
            {"categoria_id": 0},
            {"data": "0999-12-31"},
        ]:
            self.post("movimentos", dict(self.dados, **campos), 400)
        self.assertFalse(Movimentacao.objects.exists())
        self.assertEqual(self.a.get("/api/estado/?mes=2026-13").status_code, 400)

    def test_recuperacao_e_invalidacao(self):
        token = Token.objects.create(user=self.user)
        self.post("auth/recuperar", {"email": self.user.email}, 200)
        codigo = mail.outbox[0].body.strip().split()[-1]
        dados = {
            "email": self.user.email,
            "codigo": codigo,
            "senha": "Queijo-Novo-835!",
        }
        self.post("auth/redefinir", dados, 200)
        self.post("auth/redefinir", dados, 400)
        self.assertFalse(Token.objects.filter(pk=token.pk).exists())

    def test_token_expirado(self):
        t = Token.objects.create(user=self.user)
        Token.objects.filter(pk=t.pk).update(
            created=timezone.now() - timezone.timedelta(days=2)
        )
        c = APIClient()
        c.credentials(HTTP_AUTHORIZATION="Token " + t.key)
        self.assertEqual(c.get("/api/estado/").status_code, 401)

    def test_perfil_e_exclusao_com_vinculos(self):
        self.post("movimentos", self.dados)
        self.post("metas", {"categoria_id": self.filha.pk, "limite": "30"}, 200)
        url = "/api/auth/perfil/"
        self.assertEqual(
            self.a.patch(
                url, {"nome": "Teste", "tamanho_texto": "GRANDE"}, format="json"
            ).status_code,
            200,
        )
        self.assertEqual(
            self.a.delete(
                url, {"confirmar": True, "senha": "errada"}, format="json"
            ).status_code,
            400,
        )
        self.assertEqual(
            self.a.delete(
                url, {"confirmar": True, "senha": "Honda-1975-amarela!"}, format="json"
            ).status_code,
            204,
        )
        self.assertFalse(Movimentacao.objects.exists())
        self.assertFalse(Categoria.objects.exists())

    def test_email_unico_e_senha_com_hash(self):
        senha = "Uma-Teste-Local-1234!"
        conta = {
            "nome": "Testador",
            "email": "ana@teste.com",
            "senha": senha,
            "confirmacao": senha,
        }
        self.post("auth/registro", dict(conta, confirmacao="outra"), 400)
        self.post("auth/registro", conta)
        usuario = Usuario.objects.get(email=conta["email"])
        self.assertNotEqual(usuario.password, senha)
        self.assertTrue(usuario.check_password(senha))
        self.post("auth/registro", dict(conta, email="ANA@teste.com"), 400)
        self.assertEqual(APIClient().get("/api/estado/").status_code, 401)

    def test_bloqueio_identifica_vinculos(self):
        m = self.post("movimentos", self.dados)
        self.post(
            "metas",
            {"categoria_id": self.filha.pk, "limite": "40", "mes": "2026-02-01"},
            200,
        )
        r = self.a.delete(f"/api/categorias/{self.filha.pk}/")
        self.assertEqual(r.status_code, 400)
        self.assertIn(m["id"], r.json()["movimentacoes"])
        self.assertIn("Conta de luz", r.json()["detail"])
        self.assertIn("02/2026", r.json()["detail"])

    def test_resgate_invalido_nao_altera_extrato(self):
        caixa = self.post("caixinhas", {"nome": "Reserva", "objetivoValor": "100.00"})
        rota = "caixinhas/" + caixa["id"] + "/movimentos"
        self.post(rota, {"valor": "3.00", "tipo": "entrada"})
        self.post(rota, {"valor": "3.01", "tipo": "retirada"}, 400)
        self.assertEqual(
            self.a.get("/api/caixinhas/").json()[0]["valorGuardado"], "3.00"
        )
        registro = Movimentacao.objects.get(usuario=self.user)
        self.assertEqual(
            self.a.delete(
                f"/api/movimentos/{registro.pk}/", {"confirmar": True}, format="json"
            ).status_code,
            400,
        )

    def test_json_invalido(self):
        for rota in ("auth/recuperar", "auth/redefinir"):
            self.post(rota, [], 400)
        self.assertEqual(
            self.a.delete("/api/auth/perfil/", [], format="json").status_code, 400
        )
