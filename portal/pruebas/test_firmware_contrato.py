"""El sketch del ESP32, compilado en la PC con encabezados simulados, manda JSON que el puente acepta.
Requiere g++; si no está, la prueba se salta. No sustituye la compilación real para ESP32 (ver CI)."""
import json
import os
import shutil
import subprocess
import sys
import unittest
from pathlib import Path

PORTAL = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(PORTAL / "puente"))
import puente  # noqa: E402


def correr_sketch(dos_antenas, interior_primero=False):
    entorno = {**os.environ, "DOS_ANTENAS": str(dos_antenas).lower(), "EXTRA_CXXFLAGS": "-DINTERIOR_PRIMERO" if interior_primero else ""}
    subprocess.run(["sh", str(PORTAL / "esp32" / "prueba_host" / "compilar.sh")], check=True, capture_output=True, env=entorno)
    salida = Path("/tmp/sketch_salida.txt").read_text(encoding="utf-8")
    return [e for l in salida.splitlines() if l.startswith("POST ") for e in json.loads(l[5:])]


@unittest.skipUnless(shutil.which("g++"), "sin g++")
class FirmwareCumpleContrato(unittest.TestCase):
    def test_un_lector(self):
        eventos = correr_sketch(False)
        self.assertTrue(eventos)
        for e in eventos:
            self.assertEqual(puente.validar(e), [], e)
        paso = [e for e in eventos if e["tipo"] == "paso"]
        self.assertEqual([(p["tag"], p["dir"], p["antenas"]) for p in paso], [("04A1B2C3", "desconocida", 1)])

    def test_dos_antenas_da_la_direccion_por_orden(self):
        eventos = correr_sketch(True)
        for e in eventos:
            self.assertEqual(puente.validar(e), [], e)
        paso = [e for e in eventos if e["tipo"] == "paso"]
        self.assertEqual([(p["dir"], p["antenas"]) for p in paso], [("entrada", 2)])  # exterior y luego interior


    def test_dos_antenas_interior_primero_es_salida(self):
        paso = [e for e in correr_sketch(True, interior_primero=True) if e["tipo"] == "paso"]
        self.assertEqual([(p["dir"], p["antenas"]) for p in paso], [("salida", 2)])


if __name__ == "__main__":
    unittest.main()
