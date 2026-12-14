"""La página de hembras sale del total oficial del mes, no de la muestra de lotes."""
import json
import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock

sys.path.insert(0, str(Path(__file__).resolve().parents[2]))
import datos as D  # noqa: E402
import datos_v2 as D2  # noqa: E402


def _b(full, cab, group="X"):
    return {"full": full, "group": group, "cabezas": cab}


class TestHembrasTotal(unittest.TestCase):
    def test_noviembre_2026_cierra_con_el_anexo(self):
        u = next(q for q in D.liquidacion_canuelas("2026-11-30").puntos if q["ym"] == "2026-11")
        self.assertEqual((u["cabezas"], u["vacas"], u["vaquillonas"], u["pct"]), (78318, 24266, 21958, 59.0))

    def test_no_trae_meses_posteriores(self):
        self.assertEqual(D.liquidacion_canuelas("2026-10-31").puntos[-1]["ym"], "2026-10")

    def test_mej_no_hereda_el_grupo_de_la_fila_anterior(self):
        cab = D.cabezas_por_categoria({"buckets": [_b("VACAS Regular", 10, "VACAS"), _b("MEJ Regular", 5, "VACAS")]})
        self.assertEqual(cab, {"VACA": 10, "MEJ": 5})

    def test_un_informe_vacio_no_pisa_nada(self):
        with tempfile.TemporaryDirectory() as t, mock.patch.object(D, "CACHE", Path(t)), \
                mock.patch.object(D, "MAG_MENSUAL", Path(t) / "acum.json"):
            (Path(t) / "categories-2026-12.json").write_text(json.dumps({"buckets": []}), encoding="utf-8")
            self.assertFalse(D.sumar_mes_mag("2026-12"))
            self.assertEqual(D.mag_mensual(), {})


class TestFuentesConPermiso(unittest.TestCase):
    def test_australia_no_entra(self):
        self.assertNotIn("Australia", [q["pais"] for q in D2.internacional(3.0)["paises"]])

    def test_inta_corrientes_vence(self):
        self.assertIn("358 mm", D2.lluvia_corrientes("2026-12"))
        self.assertNotIn("358 mm", D2.lluvia_corrientes("2027-06"))


if __name__ == "__main__":
    unittest.main()
