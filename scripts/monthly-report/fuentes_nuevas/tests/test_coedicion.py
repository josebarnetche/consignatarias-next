"""
La co-edición de El Corredor (coedicion.py). Sin red: los lotes, la Banda y las
ruedas se arman acá. Lo que más importa probar es lo primero: sin co-editora el
informe sale igual que antes. La tapa se compara contra la que armaba el código
anterior (fixtures/tapa-sin-coeditora.html, generada con informe_v2.py del commit
20209c06 y los mismos datos de mentira).
"""

import json
import os
import tempfile
import unittest
from datetime import date
from pathlib import Path
from unittest import mock

import coedicion as C
import datos as D
import informe_v2 as I2

AQUI = Path(__file__).resolve().parent
RAIZ_INFORME = AQUI.parent.parent
NOV = D.Mes.de("2026-11")


class _Dia(date):
    @classmethod
    def today(cls):
        return date(2026, 12, 1)


class _P:
    mes = NOV
    ruedas_mes: list = []
    cierre = {"ars": 4079.0, "usd_blue": 2.55, "fecha": "2026-11-27"}

    def mensual(self, campo):
        return [{"valor": 2.0 + i / 20} for i in range(24)]


NUMS = [{"et": "Novillo en dólares", "val": "USD 2,65", "delta": "0,0%", "nota": "promedio de noviembre"},
        {"et": "Hembras operadas", "val": "61,9%", "delta": "+1,0 pp", "nota": "Cañuelas & <otros>"}]


def _x(coeditora=None, firma=None):
    return type("X", (), {"coeditora": coeditora, "firma": firma or {}, "faltantes": []})()


def _tapa(x) -> str:
    with mock.patch.object(I2, "date", _Dia), mock.patch.object(I2, "cuatro_numeros", lambda p, x: NUMS), \
            mock.patch.object(I2, "ruedas_texto", lambda p, x: "19 ruedas"):
        return I2.p_tapa(_P(), x)


def _config(tmp: Path, **cambios) -> Path:
    a = {"slug": "hacienda-ejemplo", "nombre": "Hacienda Ejemplo SA", "mag_id": 7,
         "logo": str(RAIZ_INFORME / "coeditora.example-logo.svg"), "ediciones": ["2026-11", "2026-12"]}
    a.update(cambios)
    p = tmp / "coeditora.json"
    p.write_text(json.dumps(a), encoding="utf-8")
    return p


class SinCoeditoraNadaCambia(unittest.TestCase):
    def test_la_tapa_es_la_de_antes_letra_por_letra(self):
        antes = (AQUI / "fixtures" / "tapa-sin-coeditora.html").read_text(encoding="utf-8")
        self.assertEqual(_tapa(_x()), antes)
        # Un Extra viejo (sin el campo) también da la tapa de antes.
        self.assertEqual(_tapa(None), antes)

    def test_con_coeditora_la_unica_diferencia_es_el_bloque(self):
        co = C.Coeditora(slug="hacienda-ejemplo", nombre="Hacienda <Ejemplo> SA", logo="data:image/svg+xml;base64,AA==",
                         ediciones=["2026-11"])
        con = _tapa(_x(co))
        bloque = I2.coedicion_tapa(_x(co))
        self.assertIn("Co-edición con", bloque)
        self.assertIn("Hacienda &lt;Ejemplo&gt; SA", bloque)   # el nombre va escapado
        self.assertIn('src="data:image/svg+xml;base64,AA=="', bloque)
        self.assertEqual(con.replace(bloque, ""), _tapa(_x()))

    def test_sin_coeditora_no_hay_pagina_de_firma_ni_ausencia_anotada(self):
        x = _x()
        llamadas = []

        def firma(p, x_):
            llamadas.append(1)
            return "<p>firma</p>"

        stub = lambda *_: "<p>pagina</p>"  # noqa: E731
        with mock.patch.multiple(I2, p_tapa=stub, p_resumen=stub, p_metodologia=stub, p_firma=firma,
                                 n_ruedas=lambda p, x: 0, PAGINAS=[]), \
                mock.patch.object(I2.I, "fuentes_embebidas", lambda: ""):
            I2.PAGINAS = [(I2.p_tapa, True), (I2.p_resumen, False), (I2.p_firma, False), (I2.p_metodologia, False)]
            html, sin = I2.construir(_P(), x)
            self.assertEqual(llamadas, [])
            self.assertNotIn("firma", html)
            self.assertEqual(sin, [])
            self.assertEqual(x.faltantes, [])
            # Con co-editora la página entra y, si rompe, rompe la edición.
            x2 = _x(C.Coeditora(slug="a", nombre="A", ediciones=["2026-11"]), {"lotes": 1})
            html2, _ = I2.construir(_P(), x2)
            self.assertIn("<p>firma</p>", html2)

            def rota(p, x_):
                raise ValueError("sin lotes")
            I2.p_firma = rota
            I2.PAGINAS = [(I2.p_tapa, True), (I2.p_resumen, False), (rota, False), (I2.p_metodologia, False)]
            with self.assertRaises(ValueError):
                I2.construir(_P(), x2)

    def test_p_firma_sin_coeditora_es_vacia(self):
        self.assertEqual(I2.p_firma(_P(), _x()), "")


class Configuracion(unittest.TestCase):
    def setUp(self):
        self._tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self._tmp.cleanup)
        self.tmp = Path(self._tmp.name)

    def test_sin_archivo_no_hay_coeditora(self):
        self.assertIsNone(C.cargar_coeditora("2026-11", self.tmp / "no-existe.json"))

    def test_carga_valida_con_logo_embebido(self):
        co = C.cargar_coeditora("2026-11", _config(self.tmp))
        self.assertEqual((co.slug, co.nombre, co.mag_id), ("hacienda-ejemplo", "Hacienda Ejemplo SA", 7))
        self.assertTrue(co.logo.startswith("data:image/svg+xml;base64,"))

    def test_fuera_de_sus_ediciones_no_aparece(self):
        self.assertIsNone(C.cargar_coeditora("2027-01", _config(self.tmp)))

    def test_la_variable_de_entorno_manda(self):
        ruta = _config(self.tmp)
        with mock.patch.dict(os.environ, {"EL_CORREDOR_COEDITORA": str(ruta)}):
            self.assertEqual(C.cargar_coeditora("2026-12").slug, "hacienda-ejemplo")

    def test_slugs_invalidos_rompen(self):
        for malo in ["Hacienda", "../x", "a" * 41, "-a", "a-", "a b", "x;drop", "ñandu", "", None, 3]:
            with self.subTest(slug=malo), self.assertRaises(ValueError):
                C.cargar_coeditora("2026-11", _config(self.tmp, slug=malo))

    def test_slugs_validos(self):
        for bueno in ["a", "xyz", "firma-ejemplo-sa", "a" * 40, "firma-2027"]:
            with self.subTest(slug=bueno):
                self.assertEqual(C.cargar_coeditora("2026-11", _config(self.tmp, slug=bueno)).slug, bueno)

    def test_campos_raros_rompen(self):
        for campo, valor in [("mag_id", True), ("mag_id", "12"), ("mag_id", -1), ("nombre", ""), ("nombre", "x" * 81),
                             ("ediciones", []), ("ediciones", ["2026-13"]), ("ediciones", "2026-11"),
                             ("logo", str(self.tmp / "no-esta.svg")), ("logo", __file__)]:
            with self.subTest(campo=campo, valor=valor), self.assertRaises(ValueError):
                C.cargar_coeditora("2026-11", _config(self.tmp, **{campo: valor}))

    def test_sin_mag_id_ni_logo_es_valida(self):
        co = C.cargar_coeditora("2026-11", _config(self.tmp, mag_id=None, logo=None))
        self.assertIsNone(co.mag_id)
        self.assertIsNone(co.logo)
        self.assertEqual(I2.coedicion_tapa(_x(co)).count("<img"), 0)

    def test_el_ejemplo_del_repo_es_valido_y_la_config_real_esta_ignorada(self):
        co = C.validar(json.loads((RAIZ_INFORME / "coeditora.example.json").read_text(encoding="utf-8")))
        self.assertEqual(co.slug, "hacienda-ejemplo")
        self.assertIsNone(co.mag_id)  # el ejemplo no apunta a ninguna firma real del MAG
        ignorado = (RAIZ_INFORME.parent.parent / ".gitignore").read_text(encoding="utf-8")
        self.assertIn("scripts/monthly-report/coeditora.json", ignorado)
        self.assertIn("scripts/monthly-report/coeditora/", ignorado)


def _lote(dia, firma, cat, precio, cab=10):
    return {"date": dia, "mag_consignataria_id": firma, "category": cat, "price": precio, "head_count": cab}


BANDA = [{"categoria": "NOVILLO", "puntos": [{"fecha": "2026-11-03", "p10": 4000, "mediana": 4300, "p90": 4500}]}]


class ResumenFirma(unittest.TestCase):
    def test_posicion_por_cabezas_con_empate(self):
        lotes = [_lote("2026-11-03", 1, "NOVILLO", 4300, 50), _lote("2026-11-03", 2, "NOVILLO", 4300, 50),
                 _lote("2026-11-03", 3, "NOVILLO", 4300, 100), _lote("2026-11-03", 1, "VAC.MUERTA", 1, 5)]
        r = C.resumen_firma(lotes, 2, BANDA, {"2026-11-03": 500})
        self.assertEqual(r["posicion"], [{"categoria": "NOVILLO", "cabezas": 50, "lotes": 1, "puesto": 2, "firmas": 3,
                                          "share": 25.0}])
        # Las categorías sin Banda (muertos, caídos) no entran ni al ranking ni a los totales.
        self.assertEqual(r["lotes_mercado"], 3)

    def test_precio_se_compara_solo_con_base_suficiente(self):
        mios = [_lote("2026-11-03", 1, "NOVILLO", 4400 + (i % 3)) for i in range(C.MIN_LOTES_FIRMA)]
        otras = [_lote("2026-11-03", 9, "NOVILLO", 4000 + (i % 5)) for i in range(C.MIN_LOTES_OTRAS)]
        r = C.resumen_firma(mios + otras, 1, BANDA, {})
        f = r["precio"][0]
        self.assertTrue(f["comparable"])
        self.assertTrue(f["significativa"])
        self.assertAlmostEqual(f["diff"], 100 * (4401 - 4002) / 4002, places=6)
        # Un lote menos de la firma: se muestra su promedio, sin diferencia.
        r = C.resumen_firma(mios[1:] + otras, 1, BANDA, {})
        self.assertFalse(r["precio"][0]["comparable"])
        self.assertIsNone(r["precio"][0]["diff"])

    def test_diferencia_dentro_del_ruido_no_es_significativa(self):
        mios = [_lote("2026-11-03", 1, "NOVILLO", p) for p in [3000, 5000] * 8]
        otras = [_lote("2026-11-03", 9, "NOVILLO", 3990)] * C.MIN_LOTES_OTRAS
        f = C.resumen_firma(mios + otras, 1, BANDA, {})["precio"][0]
        self.assertTrue(f["comparable"])
        self.assertFalse(f["significativa"])

    def test_cada_lote_en_la_banda_de_su_rueda(self):
        lotes = [_lote("2026-11-04", 1, "NOVILLO", 3999), _lote("2026-11-04", 1, "NOVILLO", 4000),
                 _lote("2026-11-04", 1, "NOVILLO", 4300), _lote("2026-11-04", 1, "NOVILLO", 4500),
                 _lote("2026-11-10", 1, "NOVILLO", 4501),
                 _lote("2026-11-11", 1, "NOVILLO", 4300),   # 8 días después del punto: sin Banda
                 _lote("2026-11-02", 1, "NOVILLO", 4300),   # antes del primer punto: sin Banda
                 _lote("2026-11-04", 1, "MEJ", 4300)]       # categoría sin puntos: sin Banda
        r = C.resumen_firma(lotes, 1, BANDA, {})
        nov = r["banda"][0]
        self.assertEqual({t: nov[t] for t in (*C.TRAMOS, "sin_banda", "lotes")},
                         {"debajo": 1, "baja": 1, "alta": 2, "arriba": 1, "sin_banda": 2, "lotes": 7})
        self.assertEqual(r["banda_total"]["sin_banda"], 3)
        self.assertEqual(r["banda_total"]["lotes"], 8)

    def test_cobertura_ruedas_sin_lotes_y_carga_parcial(self):
        lotes = [_lote("2026-11-03", 1, "NOVILLO", 4300, 400), _lote("2026-11-18", 2, "NOVILLO", 4300, 1)]
        ruedas = {"2026-11-03": 800, "2026-11-05": 2512, "2026-11-18": 3985}
        r = C.resumen_firma(lotes, 1, BANDA, ruedas)
        self.assertEqual(r["ruedas_sin_lotes"], ["2026-11-05"])
        self.assertEqual(r["ruedas_parciales"], [{"fecha": "2026-11-18", "cabezas_base": 1, "cabezas_mag": 3985}])
        self.assertTrue(r["cobertura_baja"])
        self.assertEqual((r["lotes"], r["cabezas"], r["desde"], r["hasta"]), (1, 400, "2026-11-03", "2026-11-03"))

    def test_la_pagina_dice_la_cobertura_con_numeros(self):
        lotes = [_lote("2026-11-03", 1, "NOVILLO", 4300, 400)]
        r = C.resumen_firma(lotes, 1, BANDA, {"2026-11-03": 800, "2026-11-05": 2512})
        co = C.Coeditora(slug="hacienda-ejemplo", nombre="Hacienda Ejemplo SA", mag_id=1, ediciones=["2026-11"])
        html = I2.p_firma(_P(), _x(co, r))
        self.assertIn("Espacio de Hacienda Ejemplo SA", html)
        self.assertIn("De las 2 ruedas que el MAG informó en noviembre", html)
        self.assertIn("1 no tiene lotes cargados en la base</strong> (05/11)", html)
        self.assertIn("La firma tiene 1 lote en la base", html)
        self.assertIn("Fuente: MAG", html)

    def test_firma_sin_lotes_en_el_mes(self):
        r = C.resumen_firma([_lote("2026-11-03", 9, "NOVILLO", 4300)], 1, BANDA, {"2026-11-03": 100})
        co = C.Coeditora(slug="a", nombre="Firma A", mag_id=1, ediciones=["2026-11"])
        html = I2.p_firma(_P(), _x(co, r))
        self.assertIn("Firma A no tiene lotes en la base del MAG del 01/11/2026 al 03/11/2026", html)
        self.assertNotIn("<table", html)


if __name__ == "__main__":
    unittest.main()
