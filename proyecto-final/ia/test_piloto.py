"""py -m unittest discover -s proyecto-final/ia -v"""
import json
import tempfile
import unittest
from pathlib import Path

import modelo
import piloto


class Piloto(unittest.TestCase):
    def test_ida_y_vuelta_csv_da_las_mismas_variables(self):
        w = modelo.Mundo(3)
        for _ in range(5):
            w.dia += 1
            w.paso()
        with tempfile.TemporaryDirectory() as d:
            ruta = Path(d) / "posiciones-2026-12-01.csv"
            piloto.exportar_dia(w.filas(), ruta, portal={"C1-R01-N1"})
            filas, portal = piloto.leer_dia(ruta)
        X1, X2 = w.variables(), modelo.variables_desde_filas(filas)
        self.assertEqual(set(X1), set(X2))
        for k in X1:
            for a, b in zip(X1[k], X2[k]):
                self.assertAlmostEqual(a, b, places=4)
        self.assertEqual(portal, {"C1-R01-N1"})

    def test_analiza_una_carpeta_de_dias_y_marca_el_origen(self):
        w = modelo.Mundo(4)
        with tempfile.TemporaryDirectory() as d:
            for dia in range(1, 9):
                w.dia += 1
                w.paso()
                piloto.exportar_dia(w.filas(), Path(d) / f"posiciones-2026-11-{dia:02d}.csv")
            o = piloto.analizar(Path(d))
        self.assertEqual(o["origen_datos"], "piloto")
        self.assertEqual((o["dias_entrenamiento"], o["dia_analizado"]), (7, "2026-11-08"))
        self.assertEqual(len(o["conteo_de_hoy"]), 10)
        self.assertEqual(o["lotes_en_riesgo"], [])

    def test_fila_mala_se_reporta_con_su_linea(self):
        with tempfile.TemporaryDirectory() as d:
            ruta = Path(d) / "posiciones-2026-12-01.csv"
            ruta.write_text("posicion,sku,dias_sin_mover,fefo_saltada,captura_manual,nocturno,espera_h,reportes_rack_7d,reportes_posicion_14d,portal_sin_orden\n"
                            "C9-R01-N1,RES-1101,3,0,0,0,1.0,0,0,0\n", encoding="utf-8")
            with self.assertRaisesRegex(ValueError, "línea 2"):
                piloto.leer_dia(ruta)


if __name__ == "__main__":
    unittest.main()
