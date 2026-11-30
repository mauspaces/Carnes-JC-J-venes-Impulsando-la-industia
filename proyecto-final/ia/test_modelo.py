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


if __name__ == "__main__":
    unittest.main()
