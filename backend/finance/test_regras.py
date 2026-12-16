"""Cinco funções puras. Os testes não usam servidor, rede ou banco."""

from datetime import date
from decimal import Decimal as D
from unittest import TestCase

from . import regras


class RegrasTest(TestCase):
    def test_mes_referencia(self):
        self.assertEqual(regras.mes_referencia("2024-02"), date(2024, 2, 1))
        self.assertEqual(regras.mes_referencia("2024-02-29"), date(2024, 2, 1))
        for valor in ("2023-02-29", "2025-13", "", "2025-2", "0001-01"):
            with self.subTest(valor=valor), self.assertRaises(ValueError):
                regras.mes_referencia(valor)

    def test_saldo(self):
        self.assertEqual(regras.saldo(D("0.30"), D("0.10")), D("0.20"))
        self.assertEqual(regras.saldo(D("5.00"), D("5.01")), D("-0.01"))
        self.assertEqual(regras.saldo(D(0), D(0)), D("0.00"))

    def test_limite_consolidado(self):
        self.assertEqual(regras.limite_consolidado(D(900), []), D(900))
        self.assertEqual(
            regras.limite_consolidado(D(900), [D("10.01"), D(20)]), D("30.01")
        )
        self.assertEqual(regras.limite_consolidado(None, [D("10.01")]), D("10.01"))

    def test_indicador(self):
        self.assertEqual(regras.indicador(D(30), D(32))["disponivel"], D(-2))
        self.assertEqual(regras.indicador(D(30), D(32))["percentual"], D("106.67"))
        self.assertEqual(regras.indicador(D(20), D(20))["percentual"], D(100))
        self.assertIsNone(regras.indicador(D(0), D(20))["percentual"])

    def test_saldo_caixinha(self):
        self.assertEqual(regras.saldo_caixinha(D(1), D("1.10"), "entrada"), D("2.10"))
        self.assertEqual(regras.saldo_caixinha(D(1), D(1), "retirada"), D(0))
        for valor, tipo in [
            ("1.01", "retirada"),
            ("0", "entrada"),
            ("1", "invalido"),
            ("9999999999.99", "entrada"),
        ]:
            with self.subTest(valor=valor, tipo=tipo), self.assertRaises(ValueError):
                regras.saldo_caixinha(D(1), D(valor), tipo)
