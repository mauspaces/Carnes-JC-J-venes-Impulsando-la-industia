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

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "simulador"))
import simulador  # noqa: E402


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

    def test_acepta_epc_de_uhf(self):
        self.assertEqual(puente.validar(ev("paso", tag="E2801191A5030061A1B2C3D4")), [])     # EPC-96: 24 hex
        self.assertEqual(puente.validar(ev("paso", tag="E2" * 32)), [])                         # hasta 256 bits
        self.assertNotEqual(puente.validar(ev("paso", tag="E2" * 33)), [])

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

    def test_tarima_que_aparece_en_otra_camara_pide_revision(self):
        self.e.recibir(ev("paso", seq=1, tag="04A1B2C3", camara="C1"))           # entra a C1
        self.e.recibir(ev("paso", seq=2, tag="04A1B2C3", camara="C2"))           # su salida de C1 no se leyó
        paso = self.e.foto()["recientes"][-1]
        self.assertEqual((paso["dir"], paso["camara"]), ("entrada", "C2"))
        self.assertIn("C1", paso["revision"])
        self.assertEqual(self.e.foto()["dentro"], {"04A1B2C3": "C2"})

    def test_salida_explicita_sin_entrada_pide_revision(self):
        self.e.recibir(ev("paso", seq=1, tag="04A1B2C3", dir="salida"))
        self.assertIn("revision", self.e.foto()["recientes"][-1])

    def test_paso_coherente_no_pide_revision(self):
        self.e.recibir(ev("paso", seq=1, tag="04A1B2C3"))
        self.e.recibir(ev("paso", seq=2, tag="04A1B2C3"))
        self.assertTrue(all("revision" not in p for p in self.e.foto()["recientes"]))

    def test_dos_antenas_sin_direccion_va_a_revision(self):
        self.e.recibir(ev("paso", seq=1, tag="04A1B2C3", dir="desconocida", antenas=2))
        paso = self.e.foto()["recientes"][-1]
        self.assertIn("una de las dos antenas", paso["revision"])
        self.assertTrue(paso["dir_inferida"])

    def test_antenas_debe_ser_1_o_2(self):
        self.assertNotEqual(puente.validar(ev("paso", tag="04A1B2C3", antenas=3)), [])

    def test_metricas_para_el_ensayo_de_aceptacion(self):
        self.e.recibir([ev("paso", seq=0, tag="04A1B2C3", dir="entrada", antenas=2),     # seq empieza en 0
                        ev("paso", seq=1, tag="04D5E6F7", dir="desconocida", antenas=2),
                        ev("puerta", seq=2, estado="abierta"), ev("puerta", seq=3, estado="cerrada", abierta_s=40),
                        ev("temp", seq=4, c=-18.5), ev("temp", seq=6, c=-16.0)])          # seq 5 nunca llegó
        m = self.e.metricas()
        c = m["camaras"]["C3A"]
        self.assertEqual((c["pasos"], c["dir_confirmada_pct"], c["a_revision_pct"]), (2, 50.0, 50.0))
        self.assertEqual((c["aperturas"], c["abierta_max_s"], c["abierta_total_s"]), (1, 40, 40))
        self.assertEqual((c["temp_min"], c["temp_max"]), (-18.5, -16.0))
        self.assertEqual(m["perdidos"], 1)
        self.assertEqual(m["eventos"], 6)

    def test_huecos_de_seq_cuentan_eventos_perdidos(self):
        self.e.recibir([ev(seq=0), ev(seq=1), ev(seq=4)])     # 2 y 3 nunca llegaron (cola llena en la placa)
        self.assertEqual(self.e.foto()["placas"][0]["perdidos"], 2)
        self.e.recibir(ev(seq=2))                             # llegó tarde: ya no cuenta como perdido
        self.assertEqual(self.e.foto()["placas"][0]["perdidos"], 1)

    def test_eventos_numerados_para_recuperar_lo_perdido(self):
        for s in range(1, 4):
            self.e.recibir(ev(seq=s))
        self.e.recibir(ev(seq=3))                                                   # duplicado: no consume número
        self.assertEqual([x["n"] for x in self.e.foto()["recientes"]], [1, 2, 3])
        self.assertEqual([x["n"] for x in self.e.desde(1)], [2, 3])
        self.assertEqual(self.e.desde(3), [])

    def test_numeracion_continua_tras_reinicio(self):
        with tempfile.TemporaryDirectory() as d:
            a = puente.Estado({}, bitacora=Path(d))
            a.recibir([ev(seq=1), ev(seq=2)])
            b = puente.Estado({}, bitacora=Path(d))
            b.recibir(ev(seq=3))
            self.assertEqual(b.foto()["recientes"][-1]["n"], 3)

    def test_asociar_tag_con_master_y_conflictos(self):
        with tempfile.TemporaryDirectory() as d:
            ruta = Path(d) / "tags.json"
            e = puente.Estado({}, archivo_tags=ruta)
            self.assertEqual(e.asociar("E2801191A5030061A1B2C3D4", "MST-26-000123"), (True, None))
            self.assertEqual(e.asociar("e2801191a5030061a1b2c3d4", "MST-26-000123")[0], True)        # repetir es inofensivo
            self.assertFalse(e.asociar("E2801191A5030061A1B2C3D4", "MST-26-000999")[0])            # el tag ya tiene otra tarima
            self.assertFalse(e.asociar("AABBCCDD", "MST-26-000123")[0])                            # la tarima ya tiene otro tag
            self.assertFalse(e.asociar("XYZ", "MST-26-000001")[0])
            self.assertFalse(e.asociar("AABBCCDD", "tarima 5")[0])
            self.assertEqual(json.loads(ruta.read_text(encoding="utf-8"))["E2801191A5030061A1B2C3D4"], "MST-26-000123")
            e.recibir(ev("paso", seq=1, tag="E2801191A5030061A1B2C3D4"))
            self.assertEqual(e.foto()["recientes"][-1]["master"], "MST-26-000123")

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

    def test_reinicio_recupera_duplicados_y_direccion(self):
        with tempfile.TemporaryDirectory() as d:
            ruta = Path(d)
            original = puente.Estado(bitacora=ruta)
            entrada = ev("paso", seq=1, tag="04A1B2C3")
            original.recibir(entrada)
            restaurado = puente.Estado(bitacora=ruta)
            self.assertEqual(restaurado.foto()["dentro"], {"04A1B2C3": "C3A"})
            self.assertEqual(restaurado.foto()["placas"], [])
            self.assertEqual(restaurado.recibir(entrada)["duplicados"], 1)
            restaurado.recibir(ev("paso", seq=2, tag="04A1B2C3"))
            self.assertEqual(restaurado.foto()["recientes"][-1]["dir"], "salida")
            self.assertEqual(puente.Estado(bitacora=ruta).foto()["dentro"], {})

    def test_reenvio_tras_reinicio_sale_de_la_base(self):
        with tempfile.TemporaryDirectory() as d:
            a = puente.Estado(bitacora=Path(d))
            a.recibir([ev(seq=s) for s in (1, 2, 3)])
            b = puente.Estado(bitacora=Path(d))          # el puente se reinició: la memoria está vacía
            self.assertEqual([x["n"] for x in b.desde(1)], [2, 3])
            self.assertEqual((Path(d) / "eventos.db").exists(), True)

    def test_la_base_no_guarda_dos_veces_el_mismo_evento(self):
        with tempfile.TemporaryDirectory() as d:
            puente.Estado(bitacora=Path(d)).recibir(ev(seq=9))
            puente.Estado(bitacora=Path(d)).recibir(ev(seq=9))
            self.assertEqual(len(puente.Estado(bitacora=Path(d)).desde(0)), 1)

    def test_migra_una_bitacora_jsonl_sin_base(self):
        with tempfile.TemporaryDirectory() as d:
            viejo = dict(ev("paso", seq=4, tag="04A1B2C3"), dir="entrada", n=1)
            (Path(d) / "eventos-20261130.jsonl").write_text(json.dumps(viejo) + "\n{roto\n", encoding="utf-8")
            e = puente.Estado(bitacora=Path(d))
            self.assertEqual(e.recibir(ev("paso", seq=4, tag="04A1B2C3"))["duplicados"], 1)
            self.assertEqual(e.foto()["dentro"], {"04A1B2C3": "C3A"})
            self.assertEqual([x["seq"] for x in e.desde(0)], [4])

    def test_reinicio_ignora_linea_json_invalida(self):
        with tempfile.TemporaryDirectory() as d:
            ruta = Path(d)
            original = puente.Estado(bitacora=ruta)
            original.recibir(ev(seq=5))
            with next(ruta.glob("eventos-*.jsonl")).open("a", encoding="utf-8") as f:
                f.write("{incompleto\n")
            restaurado = puente.Estado(bitacora=ruta)
            self.assertEqual(restaurado.recibir(ev(seq=5))["duplicados"], 1)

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
        cls.srv = puente.crear_servidor(cls.estado, "127.0.0.1", 0)
        cls.base = f"http://127.0.0.1:{cls.srv.server_address[1]}"
        threading.Thread(target=cls.srv.serve_forever, daemon=True).start()

    @classmethod
    def tearDownClass(cls):
        cls.srv.shutdown()
        cls.srv.server_close()

    def post(self, cuerpo):
        data = cuerpo if isinstance(cuerpo, bytes) else json.dumps(cuerpo).encode()
        req = urllib.request.Request(self.base + "/api/eventos", data=data, headers={"Content-Type": "application/json"})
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

    def test_escenario_con_dos_antenas_confirma_todas_las_direcciones(self):
        e = puente.Estado({})
        p = simulador.Portal("http://no-usado", "C4", dispositivo="sim-dos", rapido=1e6)
        p.vaciar = lambda: (e.recibir(list(p.cola)), p.cola.clear())  # sin red: directo al estado
        simulador.escenario_demo(p, antenas=2)
        c = e.metricas()["camaras"]["C4"]
        self.assertEqual((c["dir_confirmada_pct"], c["a_revision_pct"]), (100.0, 0.0))

    def test_casos_del_simulador_se_repiten_y_piden_revision(self):
        for c in simulador.CASOS:
            simulador.caso(simulador.Portal(self.base, "C3A", rapido=1000), c, tag="0A0B0C0D")  # tag propio: no ensucia otras pruebas
        pasos = [x for x in json.loads(self.get("/api/estado")[2])["recientes"] if x["tipo"] == "paso"]
        revisiones = [x["revision"] for x in pasos if "revision" in x]
        self.assertTrue(any("sin entrada registrada" in r for r in revisiones))
        self.assertTrue(any("no se leyó" in r for r in revisiones))
        self.assertTrue(any("una de las dos antenas" in r for r in revisiones))

    def test_consulta_incremental_para_otros_sistemas(self):
        self.post([ev("latido", seq=s, dispositivo="http-inc") for s in (1, 2)])
        todos = json.loads(self.get("/api/eventos?desde=0")[2])["eventos"]
        ultimo = todos[-1]["n"]
        self.assertEqual(json.loads(self.get(f"/api/eventos?desde={ultimo}")[2])["eventos"], [])
        self.assertEqual([e["n"] for e in json.loads(self.get(f"/api/eventos?desde={ultimo - 1}")[2])["eventos"]], [ultimo])
        with self.assertRaises(urllib.error.HTTPError) as c:
            self.get("/api/eventos?desde=abc")
        self.assertEqual(c.exception.code, 400)

    def test_ruta_para_asociar_tags(self):
        cuerpo = json.dumps({"tag": "11223344", "master": "MST-26-000555"}).encode()
        req = urllib.request.Request(self.base + "/api/tags", method="POST", data=cuerpo, headers={"Content-Type": "application/json"})
        self.assertEqual(json.loads(urllib.request.urlopen(req, timeout=3).read())["ok"], True)
        self.assertEqual(json.loads(self.get("/api/tags")[2])["11223344"], "MST-26-000555")
        req = urllib.request.Request(self.base + "/api/tags", method="POST", headers={"Content-Type": "application/json"},
                                     data=json.dumps({"tag": "11223344", "master": "MST-26-000556"}).encode())
        with self.assertRaises(urllib.error.HTTPError) as c:
            urllib.request.urlopen(req, timeout=3)
        self.assertEqual(c.exception.code, 409)

    def test_ruta_del_gateway_uhf(self):
        req = urllib.request.Request(self.base + "/api/lecturas", method="POST", headers={"Content-Type": "application/json"},
                                     data=json.dumps([{"type": "sensor.temperature", "camera": "C2", "celsius": 3.5}]).encode())
        r = json.loads(urllib.request.urlopen(req, timeout=5).read())
        self.assertEqual((r["aceptados"], r["errores"]), (1, []))
        self.assertEqual(json.loads(self.get("/api/estado")[2])["temperaturas"]["C2"]["c"], 3.5)

    def test_reconexion_con_last_event_id_reenvia_lo_perdido(self):
        self.post([ev("latido", seq=s, dispositivo="http-c") for s in range(1, 4)])
        ultimo = self.get("/api/estado")[2]
        n = [x["n"] for x in json.loads(ultimo)["recientes"]][-3:]
        req = urllib.request.Request(self.base + "/api/stream", headers={"Last-Event-ID": str(n[0])})
        resp = urllib.request.urlopen(req, timeout=5)
        ids, evento = [], None
        while len(ids) < 2:
            linea = resp.readline().decode("utf-8").rstrip("\n")
            if linea.startswith("id: "):
                ids.append(int(linea[4:]))
        resp.close()
        self.assertEqual(ids, n[1:])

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

    def test_cors_para_el_prototipo_publicado(self):
        _, h, _ = self.get("/api/estado")
        self.assertEqual(h["Access-Control-Allow-Origin"], "*")


if __name__ == "__main__":
    unittest.main()


class GatewayUHF(unittest.TestCase):
    """Mensajes del gateway UHF (contrato de Francisco, entrega/app-ubicajc/RFID-GATEWAY.md) que entran al puente."""
    EPC = "E2801191A5030061A1B2C3D4"

    def setUp(self):
        self.t = [0.0]
        antenas = {"C1": {"ANT-01": "exterior", "ANT-02": "interior"}}
        self.e = puente.Estado({self.EPC: "MST-26-000777"}, reloj=lambda: self.t[0], antenas=antenas)

    def leer(self, ant, dt=0.1, cam="C1"):
        self.t[0] += dt
        return self.e.recibir_lecturas([{"type": "rfid.read", "epc": self.EPC, "camera": cam, "antenna": ant, "rssi": -50}])

    def pasos(self):
        return [x for x in self.e.foto()["recientes"] if x["tipo"] == "paso"]

    def test_exterior_luego_interior_es_entrada_y_las_repeticiones_no_duplican(self):
        for ant in ("ANT-01", "ANT-01", "ANT-02", "ANT-01", "ANT-02", "ANT-02"):
            self.leer(ant)
        self.t[0] += 5
        self.e.revisar_senal()
        p = self.pasos()
        self.assertEqual([(x["dir"], x["dir_inferida"], x["master"], x["antenas"]) for x in p], [("entrada", False, "MST-26-000777", 2)])

    def test_interior_luego_exterior_es_salida(self):
        self.leer("ANT-01")
        self.leer("ANT-02")
        self.t[0] += 5
        self.e.revisar_senal()
        self.leer("ANT-02")
        self.leer("ANT-01")
        self.assertEqual([x["dir"] for x in self.pasos()], ["entrada", "salida"])

    def test_una_sola_antena_va_a_revision_al_cerrar_la_ventana(self):
        self.leer("ANT-01")
        self.assertEqual(self.pasos(), [])
        self.t[0] += 5
        self.e.revisar_senal()
        p = self.pasos()
        self.assertEqual(len(p), 1)
        self.assertIn("una de las dos antenas", p[0]["revision"])

    def test_antena_sin_mapa_no_decide_la_direccion(self):
        self.leer("ANT-09")
        self.leer("ANT-01")
        self.leer("ANT-02")
        self.assertEqual([x["dir"] for x in self.pasos()], ["entrada"])

    def test_cada_camara_del_gateway_numera_aparte_y_no_inventa_perdidos(self):
        for c in ("C1", "C2", "C1", "C2"):
            self.e.recibir_lecturas([{"type": "sensor.temperature", "camera": c, "celsius": -18}])
        self.assertEqual([p["perdidos"] for p in self.e.foto()["placas"]], [0, 0])

    def test_temperatura_y_puerta(self):
        self.e.recibir_lecturas([{"type": "sensor.temperature", "camera": "C1", "sensor": "T1", "celsius": -18.3}])
        self.e.recibir_lecturas([{"type": "sensor.environment", "camera": "C1", "door": "open", "humidityPct": 70}])
        self.t[0] += 42
        self.e.recibir_lecturas([{"type": "sensor.environment", "camera": "C1", "door": "closed", "humidityPct": 71}])
        f = self.e.foto()
        self.assertEqual(f["temperaturas"]["C1"]["c"], -18.3)
        self.assertEqual((f["puertas"]["C1"]["estado"], f["puertas"]["C1"]["abierta_s"]), ("cerrada", 42))

    def test_mensaje_malo_se_reporta_y_no_rompe_el_lote(self):
        r = self.e.recibir_lecturas([{"type": "rfid.read", "epc": "xyz", "camera": "C1"},
                                     {"type": "sensor.temperature", "camera": "C9", "celsius": 1},
                                     {"type": "sensor.temperature", "camera": "C1", "celsius": 2}])
        self.assertEqual((len(r["errores"]), r["aceptados"]), (2, 1))
