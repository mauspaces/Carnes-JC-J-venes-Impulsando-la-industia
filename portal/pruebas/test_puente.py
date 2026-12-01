"""Pruebas del puente. Desde la raíz del repo:  python -m unittest discover -s portal/pruebas -v"""

import json
import sys
import tempfile
import threading
import unittest
import urllib.error
import urllib.request
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "puente"))
import puente  # noqa: E402


def ev(tipo="latido", seq=0, **extra):
    base = {"v": 1, "tipo": tipo, "dispositivo": "portal-c3a", "camara": "C3A", "arranque": 7, "seq": seq}
    base.update(extra)
    return base


class Validacion(unittest.TestCase):
    def test_ejemplos_del_contrato_son_validos(self):
        self.assertEqual(puente.validar(ev("paso", tag="04A1B2C3", dir="desconocida")), [])
        self.assertEqual(puente.validar(ev("puerta", estado="abierta")), [])
        self.assertEqual(puente.validar(ev("puerta", estado="cerrada", abierta_s=47)), [])
        self.assertEqual(puente.validar(ev("temp", c=-17.8)), [])
        self.assertEqual(puente.validar(ev("latido", rssi=-61, cola=0)), [])

    def test_rechaza_campos_malos(self):
        casos = [
            ev(camara="C9"),
            ev(tipo="otro"),
            {k: v for k, v in ev().items() if k != "arranque"},
            ev(seq=-1),
            ev(seq=True),
            ev("paso", tag="04:a1:b2:c3"),
            ev("paso", tag="04a1b2c3"),
            ev("paso", tag="04A1B2C"),          # longitud impar
            ev("paso", tag="04A1B2C3", dir="arriba"),
            ev("puerta", estado="cerrada"),     # falta abierta_s
            ev("temp", c=-127),                 # lectura de sensor desconectado
            ev("temp", c="frio"),
            "no soy objeto",
        ]
        for c in casos:
            with self.subTest(c=c):
                self.assertNotEqual(puente.validar(c), [])


class EstadoPuente(unittest.TestCase):
    def setUp(self):
        self.reloj = [0.0]
        self.e = puente.Estado({"04A1B2C3": "MST-26-900001"}, reloj=lambda: self.reloj[0])

    def test_duplicado_por_reintento_se_ignora(self):
        r1 = self.e.recibir(ev(seq=5))
        r2 = self.e.recibir(ev(seq=5))
        self.assertEqual((r1["aceptados"], r2["aceptados"], r2["duplicados"]), (1, 0, 1))

    def test_reinicio_con_otro_arranque_no_es_duplicado(self):
        self.e.recibir(ev(seq=0))
        r = self.e.recibir(ev(seq=0, arranque=8))
        self.assertEqual(r["aceptados"], 1)

    def test_lote_acepta_validos_y_reporta_malos(self):
        r = self.e.recibir([ev(seq=1), ev(seq=2, camara="X"), ev(seq=3)])
        self.assertTrue(r["ok"])
        self.assertEqual(r["aceptados"], 2)
        self.assertEqual([x["i"] for x in r["errores"]], [1])

    def test_lote_demasiado_grande(self):
        r = self.e.recibir([ev(seq=i) for i in range(puente.MAX_LOTE + 1)])
        self.assertFalse(r["ok"])

    def test_direccion_deducida_y_master(self):
        self.e.recibir(ev("paso", seq=1, tag="04A1B2C3"))
        self.e.recibir(ev("paso", seq=2, tag="04A1B2C3"))
        entrada, salida = self.e.foto()["recientes"]
        self.assertEqual((entrada["dir"], entrada["dir_inferida"], entrada["master"]), ("entrada", True, "MST-26-900001"))
        self.assertEqual(salida["dir"], "salida")
        self.assertEqual(self.e.foto()["dentro"], {})

    def test_direccion_explicita_se_respeta(self):
        self.e.recibir(ev("paso", seq=1, tag="04A1B2C3", dir="salida"))
        r = self.e.foto()["recientes"][0]
        self.assertEqual((r["dir"], r["dir_inferida"]), ("salida", False))

    def test_tag_sin_alta(self):
        self.e.recibir(ev("paso", seq=1, tag="DEADBEEF"))
        r = self.e.foto()["recientes"][0]
        self.assertEqual((r["master"], r["tag_conocido"]), (None, False))

    def test_puerta_y_temperatura(self):
        self.e.recibir([ev("puerta", seq=1, estado="abierta"), ev("temp", seq=2, c=-15.5),
                        ev("puerta", seq=3, estado="cerrada", abierta_s=30)])
        f = self.e.foto()
        self.assertEqual(f["puertas"]["C3A"]["estado"], "cerrada")
        self.assertEqual(f["puertas"]["C3A"]["abierta_s"], 30)
        self.assertEqual(f["temperaturas"]["C3A"]["c"], -15.5)

    def test_placa_sin_senal_y_regreso(self):
        q = self.e.suscribir()
        self.e.recibir(ev(seq=1))
        self.reloj[0] = puente.SIN_SENAL_S + 1
        self.e.revisar_senal()
        self.assertFalse(self.e.foto()["placas"][0]["en_linea"])
        self.e.recibir(ev(seq=2))
        self.assertTrue(self.e.foto()["placas"][0]["en_linea"])
        tipos = []
        while not q.empty():
            m = q.get_nowait()
            tipos.append((m["evento"], m["datos"].get("en_linea")))
        self.assertEqual([t for t in tipos if t[0] == "placa"],
                         [("placa", True), ("placa", False), ("placa", True)])

    def test_bitacora_jsonl(self):
        with tempfile.TemporaryDirectory() as d:
            e = puente.Estado(bitacora=Path(d))
            e.recibir([ev(seq=1), ev(seq=2)])
            lineas = next(Path(d).glob("eventos-*.jsonl")).read_text(encoding="utf-8").splitlines()
            self.assertEqual([json.loads(x)["seq"] for x in lineas], [1, 2])


class Http(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.estado = puente.Estado({"04A1B2C3": "MST-26-900001"})
        cls.srv = puente.crear_servidor(cls.estado, "127.0.0.1", 0, clave="clave-prueba")
        cls.base = f"http://127.0.0.1:{cls.srv.server_address[1]}"
        threading.Thread(target=cls.srv.serve_forever, daemon=True).start()

    @classmethod
    def tearDownClass(cls):
        cls.srv.shutdown()
        cls.srv.server_close()

    def post(self, cuerpo, clave="clave-prueba", tipo="application/json"):
        data = cuerpo if isinstance(cuerpo, bytes) else json.dumps(cuerpo).encode()
        enc = {"Content-Type": tipo}
        if clave is not None:
            enc["X-Clave-Portal"] = clave
        req = urllib.request.Request(self.base + "/api/eventos", data=data, headers=enc)
        try:
            with urllib.request.urlopen(req, timeout=3) as r:
                return r.status, json.loads(r.read())
        except urllib.error.HTTPError as err:
            return err.code, json.loads(err.read())

    def get(self, ruta):
        with urllib.request.urlopen(self.base + ruta, timeout=3) as r:
            return r.status, r.headers, r.read()

    def test_post_y_estado(self):
        st, r = self.post(ev("temp", seq=100, c=-18.0, dispositivo="http-a"))
        self.assertEqual((st, r["aceptados"]), (200, 1))
        _, _, cuerpo = self.get("/api/estado")
        self.assertIn("http-a", [p["dispositivo"] for p in json.loads(cuerpo)["placas"]])

    def test_json_invalido_da_400(self):
        st, r = self.post(b"{no es json")
        self.assertEqual((st, r["ok"]), (400, False))

    def test_stream_entrega_estado_y_eventos(self):
        resp = urllib.request.urlopen(self.base + "/api/stream", timeout=5)
        self.assertIn("text/event-stream", resp.headers["Content-Type"])

        def siguiente():
            evento, datos = None, None
            while True:
                linea = resp.readline().decode("utf-8").rstrip("\n")
                if linea.startswith("event: "):
                    evento = linea[7:]
                elif linea.startswith("data: "):
                    datos = json.loads(linea[6:])
                elif linea == "" and evento:
                    return evento, datos

        self.assertEqual(siguiente()[0], "estado")
        self.post(ev("paso", seq=1, tag="04A1B2C3", dispositivo="http-b"))
        recibidos = [siguiente() for _ in range(2)]  # 'placa' (nueva) y luego 'portal'
        portal = dict(recibidos)["portal"]
        self.assertEqual((portal["master"], portal["dir"]), ("MST-26-900001", "entrada"))
        resp.close()

    def test_sirve_monitor_y_prototipo(self):
        st, h, _ = self.get("/monitor")
        self.assertEqual((st, h["Content-Type"].split(";")[0]), (200, "text/html"))
        st, _, cuerpo = self.get("/prototipo/demo.html")
        self.assertEqual(st, 200)
        self.assertIn(b"UbicaJC", cuerpo)

    def test_no_sale_de_la_carpeta_del_prototipo(self):
        with self.assertRaises(urllib.error.HTTPError) as c:
            self.get("/prototipo/../portal/puente/puente.py")
        self.assertEqual(c.exception.code, 404)

    def test_sin_cors(self):
        # El prototipo se sirve desde el mismo puente; otra página no debe poder leer ni mandar eventos.
        _, h, _ = self.get("/api/estado")
        self.assertIsNone(h["Access-Control-Allow-Origin"])

    def test_sin_clave_o_con_clave_mala_da_401(self):
        for clave in (None, "otra"):
            st, r = self.post(ev("latido", seq=200, dispositivo="intruso"), clave=clave)
            self.assertEqual((st, r["ok"]), (401, False))
        _, _, cuerpo = self.get("/api/estado")
        self.assertNotIn("intruso", [p["dispositivo"] for p in json.loads(cuerpo)["placas"]])

    def test_content_type_que_no_es_json_da_415(self):
        st, r = self.post(ev("latido", seq=201, dispositivo="form"), tipo="text/plain")
        self.assertEqual((st, r["ok"]), (415, False))


class Arranque(unittest.TestCase):
    def test_abierto_a_la_red_sin_clave_no_arranca(self):
        with self.assertRaises(ValueError):
            puente.crear_servidor(puente.Estado({}), "0.0.0.0", 0)

    def test_local_sin_clave_acepta_eventos(self):
        srv = puente.crear_servidor(puente.Estado({}), "127.0.0.1", 0)
        threading.Thread(target=srv.serve_forever, daemon=True).start()
        try:
            req = urllib.request.Request(f"http://127.0.0.1:{srv.server_address[1]}/api/eventos",
                                         data=json.dumps(ev()).encode(), headers={"Content-Type": "application/json"})
            with urllib.request.urlopen(req, timeout=3) as r:
                self.assertEqual(r.status, 200)
        finally:
            srv.shutdown()
            srv.server_close()


if __name__ == "__main__":
    unittest.main()
