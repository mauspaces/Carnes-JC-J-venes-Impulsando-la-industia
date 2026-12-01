"""Verificación del modelo de planta (SimPy). python -m unittest discover -s proyecto-final/simulacion -p "test_*.py"
Comprueba el modelo contra cuentas que se pueden hacer a mano; no valida los supuestos (eso es el piloto)."""
import unittest

from planta_completa import ESCENARIOS, SUP, planta, replicas, revisar


class VerificacionPlanta(unittest.TestCase):
    def test_chequeos_basicos(self):
        revisar()

    def test_es_determinista_con_la_misma_semilla(self):
        self.assertEqual(planta("S2", 5), planta("S2", 5))

    def test_utilizaciones_validas(self):
        for e in ESCENARIOS:
            r = planta(e, 7)
            for k, v in r.items():
                if k.startswith("uso_"):
                    self.assertTrue(0 <= v <= 100, f"{e} {k}={v}")

    def test_tarimas_salen_de_la_masa_procesada(self):
        r = planta("S0", 8)
        esperadas = r["canales_dia"] * SUP["kg_canal"] * SUP["rendimiento"] / SUP["kg_tarima"]
        self.assertAlmostEqual(r["tarimas_dia"], esperadas, delta=0.1 * esperadas)

    def test_uso_del_vacio_coincide_con_la_cuenta_a_mano(self):
        # Ley de utilización: rho = llegadas x tiempo de servicio / (servidores x tiempo disponible)
        r = planta("S0", 9)
        rho = r["canales_dia"] * (SUP["bolsas_canal"] / SUP["vacio_bolsas_min"]) / (SUP["horas_dia"] * 60) * 100
        self.assertAlmostEqual(r["uso_vacio_pct"], rho, delta=3)

    def test_mas_ubicaciones_fantasma_mas_busqueda(self):
        poco = replicas("S0", 5, p_fantasma=0.05)["busqueda_min_dia"][0]
        mucho = replicas("S0", 5, p_fantasma=0.30)["busqueda_min_dia"][0]
        self.assertGreater(mucho, 2 * poco)

    def test_cada_capa_reduce_la_busqueda(self):
        b = {e: replicas(e, 8)["busqueda_min_dia"][0] for e in ("S0", "S2", "S3")}
        self.assertGreater(b["S0"], b["S2"])
        self.assertGreater(b["S2"], b["S3"])


    def test_el_costo_de_tiempo_viene_de_surtir_por_caducidad(self):
        mc = lambda **k: replicas("S3", 6, **k)["uso_montacargas_pct"][0]
        self.assertGreater(mc(), mc(salida_por_caducidad=False) + 1)       # FEFO en la salida cuesta montacargas
        self.assertEqual(planta("S0", 3), planta("S0", 3, salida_por_caducidad=False))   # hoy no usa FEFO: no cambia

if __name__ == "__main__":
    unittest.main()
