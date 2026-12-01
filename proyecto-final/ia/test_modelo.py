"""py -m unittest discover -s proyecto-final/ia -v"""
import random
import unittest

import modelo


class PruebasModelo(unittest.TestCase):
    def test_isolation_forest_separa_un_dato_raro(self):
        rng = random.Random(1)
        X = [[rng.gauss(0, 1), rng.gauss(0, 1)] for _ in range(500)]
        f = modelo.IsolationForest(50, 128, 1).entrenar(X)
        self.assertGreater(f.puntaje([8, 8]), f.puntaje([0, 0]) + 0.15)

    def test_conteo_corrige_un_fantasma(self):
        w = modelo.Mundo(3)
        k, i = next(iter(w.sis.items()))
        del w.fis[k]                       # la tarima ya no está, el sistema no lo sabe
        w.tar[i]["fis"], w.tar[i]["estado"] = None, "fuera"
        self.assertIn(k, w.fantasmas())
        self.assertTrue(w.contar(k))
        self.assertNotIn(k, w.fantasmas())
        self.assertEqual(w.tar[i]["estado"], "baja")

    def test_el_modelo_le_gana_al_azar(self):
        r = modelo.correr(2)
        self.assertGreater(r["modelo"]["precision_conteo"], r["azar"]["precision_conteo"])
        self.assertLess(r["modelo_portal"]["fantasmas_promedio"], r["azar"]["fantasmas_promedio"])


    def test_hay_linea_base_de_regla_simple(self):
        r = modelo.correr(2)
        self.assertIn("regla", r)
        self.assertGreater(r["regla"]["precision_conteo"], r["azar"]["precision_conteo"])

    def test_salida_para_ui_es_reproducible_y_trazable(self):
        a, b = modelo.salida_ui(semilla=4), modelo.salida_ui(semilla=4)
        self.assertEqual(a, b)                                   # sin horas ni azar no controlado
        self.assertEqual(a["origen_datos"], "sintetico")
        self.assertTrue(a["version_modelo"].startswith("if-"))
        x = a["conteo_de_hoy"][0]
        for campo in ("posicion", "camara", "puntaje_anomalia", "metodo", "factores", "explicacion"):
            self.assertIn(campo, x)
        self.assertIn(x["metodo"], ("regla_portal", "regla_supervisor"))
        ia = a["sugerencias_ia"]
        self.assertEqual(len(ia), 3)
        self.assertTrue(set(s["posicion"] for s in ia).isdisjoint(p["posicion"] for p in a["conteo_de_hoy"]))
        self.assertEqual(len(a["conteo_de_hoy"]), modelo.SUPUESTOS["conteos_dia"])
        self.assertNotIn("era_fantasma", x)                      # la verdad sintética no viaja a la interfaz
        for l in a["lotes_en_riesgo"]:
            self.assertGreaterEqual(l["dias_para_caducar"], 0)

if __name__ == "__main__":
    unittest.main()
