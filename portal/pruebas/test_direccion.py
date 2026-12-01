"""Pruebas del análisis de dirección del portal."""
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "analisis"))
import direccion  # noqa: E402


class Direccion(unittest.TestCase):
    def test_lectura_perfecta_no_tiene_errores(self):
        r = direccion.simular(1.0, tarimas=50)
        self.assertEqual(r["un_lector"]["correcta"], 100.0)
        self.assertEqual(r["dos_antenas"]["correcta"], 100.0)

    def test_un_lector_invierte_y_dos_antenas_no(self):
        r = direccion.simular(0.8, tarimas=500)
        self.assertGreater(r["un_lector"]["invertida"], 5)
        self.assertEqual(r["dos_antenas"]["invertida"], 0)
        self.assertGreater(r["dos_antenas"]["revision"], 0)

    def test_porcentajes_suman_cien(self):
        r = direccion.simular(0.9, tarimas=200)
        for k in ("un_lector", "dos_antenas"):
            self.assertAlmostEqual(sum(r[k].values()), 100, delta=0.3)


if __name__ == "__main__":
    unittest.main()
