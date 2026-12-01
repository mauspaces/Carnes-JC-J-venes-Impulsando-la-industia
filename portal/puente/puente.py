"""Puente local UbicaJC: recibe eventos del portal (ESP32) y los reparte en vivo.

Solo usa la biblioteca estándar de Python (3.9+). Contrato: portal/CONTRATO.md

    python portal/puente/puente.py            # escucha en 0.0.0.0:8080
    python portal/puente/puente.py --puerto 9000
"""

import argparse
import json
import os
import re
import queue
import socket
import sqlite3
import threading
import time
from collections import deque
from datetime import datetime
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse

VERSION = 1
CAMARAS = ("C1", "C2", "C3A", "C3B", "C4", "C5")
TIPOS = ("paso", "puerta", "temp", "latido")
DIRS = ("entrada", "salida", "desconocida")
MAX_LOTE = 100
MAX_CUERPO = 64 * 1024
SIN_SENAL_S = 30
VENTANA_UHF_S = 2.0   # lecturas UHF del mismo EPC separadas por menos de esto son la misma pasada
RECIENTES = 200

AQUI = Path(__file__).resolve().parent
RAIZ = AQUI.parent.parent  # raíz del repo


# ---------------------------------------------------------------- validación

def _entero(ev, campo, errores, minimo=0, obligatorio=True):
    if campo not in ev:
        if obligatorio:
            errores.append(f"falta '{campo}'")
        return
    val = ev[campo]
    if isinstance(val, bool) or not isinstance(val, int) or val < minimo:
        errores.append(f"'{campo}' debe ser entero >= {minimo}")


def validar(ev):
    """Devuelve la lista de errores del evento (vacía si es válido)."""
    if not isinstance(ev, dict):
        return ["el evento debe ser un objeto JSON"]
    e = []
    if ev.get("v") != VERSION:
        e.append(f"'v' debe ser {VERSION}")
    tipo = ev.get("tipo")
    if tipo not in TIPOS:
        e.append(f"'tipo' debe ser uno de {list(TIPOS)}")
    disp = ev.get("dispositivo")
    if not isinstance(disp, str) or not (1 <= len(disp) <= 40):
        e.append("'dispositivo' debe ser texto de 1 a 40 caracteres")
    if ev.get("camara") not in CAMARAS:
        e.append(f"'camara' debe ser una de {list(CAMARAS)}")
    _entero(ev, "arranque", e)
    _entero(ev, "seq", e)
    _entero(ev, "ms", e, obligatorio=False)

    if tipo == "paso":
        tag = ev.get("tag")
        # 8-20: UID de tarjetas HF (RC522); hasta 64: EPC de etiquetas UHF (EPC-96 = 24 caracteres).
        if not isinstance(tag, str) or not (8 <= len(tag) <= 64) or len(tag) % 2 \
                or any(ch not in "0123456789ABCDEF" for ch in tag):
            e.append("'tag' debe ser hexadecimal en MAYÚSCULAS, 8 a 64 caracteres, sin separadores")
        if "dir" in ev and ev["dir"] not in DIRS:
            e.append(f"'dir' debe ser uno de {list(DIRS)}")
        if "antenas" in ev and ev["antenas"] not in (1, 2):
            e.append("'antenas' debe ser 1 o 2")
    elif tipo == "puerta":
        estado = ev.get("estado")
        if estado not in ("abierta", "cerrada"):
            e.append("'estado' debe ser 'abierta' o 'cerrada'")
        if estado == "cerrada":
            _entero(ev, "abierta_s", e)
    elif tipo == "temp":
        c = ev.get("c")
        if isinstance(c, bool) or not isinstance(c, (int, float)) or not (-55 <= c <= 125):
            e.append("'c' debe ser número entre -55 y 125")
    elif tipo == "latido":
        if "rssi" in ev and (isinstance(ev["rssi"], bool) or not isinstance(ev["rssi"], int)):
            e.append("'rssi' debe ser entero")
        _entero(ev, "cola", e, obligatorio=False)
    return e


MASTER = re.compile(r"^MST-\d{2}-\d{6}$")


def formato_asociacion(tag, master):
    if not isinstance(tag, str) or not (8 <= len(tag) <= 64) or len(tag) % 2 or any(c not in "0123456789ABCDEFabcdef" for c in tag):
        return "'tag' debe ser hexadecimal de 8 a 64 caracteres"
    if not isinstance(master, str) or not MASTER.match(master):
        return "'master' debe tener el formato MST-26-000123"
    return None


def ahora_iso():
    return datetime.now().astimezone().isoformat(timespec="milliseconds")


# ---------------------------------------------------------------- estado

class Estado:
    """Todo lo que sabe el puente. Seguro para varios hilos."""

    def __init__(self, tags=None, bitacora=None, reloj=time.monotonic, antenas=None, archivo_tags=None):
        self.tags = {k.upper(): v for k, v in (tags or {}).items()}
        self.archivo_tags = archivo_tags  # Path de tags.json; si hay, las asociaciones nuevas se guardan ahí
        self.bitacora = bitacora  # Path de carpeta para .jsonl, o None
        self.reloj = reloj
        self._lock = threading.Lock()
        self._vistos = {}           # (disp, arranque) -> set(seq)
        self._placas = {}           # disp -> info
        self._historial = {}        # disp -> arranques vistos, arranque actual, última cola reportada, perdidos previos
        self._puertas = {}          # camara -> {estado, desde, abierta_s}
        self._temps = {}            # camara -> {c, recibido}
        self._dentro = {}           # tag -> camara donde entró (si está dentro)
        self._recientes = deque(maxlen=RECIENTES)
        self._clientes = set()
        self._n = 0                 # número consecutivo de evento aceptado (id de SSE)
        # Gateway UHF: {camara: {antena: "exterior"|"interior"}}; pasadas en curso por EPC
        self.antenas = antenas or {}
        self._gw_lock = threading.Lock()
        self._pasadas = {}          # epc -> {cam, roles, primera, t_ult, emitido}
        self._gw_seq, self._gw_arranque = 0, int(time.time())
        self._gw_abierta = {}       # camara -> instante en que se abrió la puerta
        self._db = self._abrir_base()
        self._restaurar_bitacora()

    def _abrir_base(self):
        """SQLite es la fuente de verdad: escritura transaccional y un evento por (dispositivo, arranque, seq)."""
        if not self.bitacora:
            return None
        try:
            self.bitacora.mkdir(parents=True, exist_ok=True)
            db = sqlite3.connect(str(self.bitacora / "eventos.db"), check_same_thread=False)
            db.execute("PRAGMA journal_mode=WAL")
            db.execute("CREATE TABLE IF NOT EXISTS eventos (n INTEGER PRIMARY KEY, dispositivo TEXT NOT NULL, "
                       "arranque INTEGER NOT NULL, seq INTEGER NOT NULL, evento TEXT NOT NULL, UNIQUE(dispositivo, arranque, seq))")
            return db
        except (OSError, sqlite3.Error) as err:  # la demo sigue sin base, como antes
            print(f"[aviso] sin base de eventos: {err}")
            return None

    def _restaurar_bitacora(self):
        """Recupera identidad de eventos y último paso registrado tras reiniciar (de la base o, si no hay, del JSONL)."""
        if not self.bitacora:
            return
        evs = [json.loads(r[0]) for r in self._db.execute("SELECT evento FROM eventos ORDER BY n")] if self._db else []
        migrar = not evs
        if migrar:  # bitácora de una versión anterior: solo JSONL
            for archivo in sorted(self.bitacora.glob("eventos-*.jsonl")):
                with archivo.open(encoding="utf-8") as f:
                    for linea in f:
                        try:
                            evs.append(json.loads(linea))
                        except json.JSONDecodeError:
                            print(f"[aviso] línea JSON inválida en {archivo.name}")
        for ev in evs:
            if validar(ev):
                continue
            vistos = self._vistos.setdefault((ev["dispositivo"], ev["arranque"]), set())
            if ev["seq"] in vistos:
                continue
            vistos.add(ev["seq"])
            self._n = max(self._n + 1, ev.get("n", 0))
            ev["n"] = self._n
            if migrar:
                self._insertar(ev)
            if ev["tipo"] == "paso":
                tag, cam = ev["tag"], ev["camara"]
                if ev.get("dir") == "entrada":
                    self._dentro[tag] = cam
                elif ev.get("dir") == "salida" and self._dentro.get(tag) == cam:
                    del self._dentro[tag]
        # No restauramos el estado en línea ni lecturas de sensores antiguas.

    def _insertar(self, ev):
        if not self._db:
            return
        try:
            with self._db:  # transacción: o queda completo o no queda
                self._db.execute("INSERT OR IGNORE INTO eventos VALUES (?, ?, ?, ?, ?)",
                                 (ev["n"], ev["dispositivo"], ev["arranque"], ev["seq"], json.dumps(ev, ensure_ascii=False)))
        except sqlite3.Error as err:
            print(f"[aviso] no se pudo guardar en la base: {err}")

    # -- suscripción en vivo
    def suscribir(self):
        q = queue.Queue(maxsize=1000)
        with self._lock:
            self._clientes.add(q)
        return q

    def desuscribir(self, q):
        with self._lock:
            self._clientes.discard(q)

    def _difundir(self, msg):
        for q in list(self._clientes):
            try:
                q.put_nowait(msg)
            except queue.Full:  # cliente atorado: se le cae, se reconectará
                self._clientes.discard(q)

    # -- recepción
    def recibir(self, cuerpo):
        """Procesa un evento o un lote. Devuelve el dict de respuesta (siempre HTTP 200)."""
        lote = cuerpo if isinstance(cuerpo, list) else [cuerpo]
        errores, aceptados, duplicados = [], 0, 0
        if len(lote) > MAX_LOTE:
            return {"ok": False, "aceptados": 0, "duplicados": 0,
                    "errores": [{"i": None, "error": f"máximo {MAX_LOTE} eventos por envío"}]}
        for i, ev in enumerate(lote):
            errs = validar(ev)
            if errs:
                errores.append({"i": i, "error": "; ".join(errs)})
                continue
            if self._procesar(dict(ev)):
                aceptados += 1
            else:
                duplicados += 1
        return {"ok": True, "aceptados": aceptados, "duplicados": duplicados, "errores": errores}

    def _procesar(self, ev):
        disp, arr, seq = ev["dispositivo"], ev["arranque"], ev["seq"]
        with self._lock:
            vistos = self._vistos.setdefault((disp, arr), set())
            if seq in vistos:
                return False
            vistos.add(seq)
            self._n += 1
            ev["n"] = self._n
            ev["id"] = f"{disp}:{arr}:{seq}"
            ev["recibido"] = ahora_iso()
            self._actualizar(ev)
            self._recientes.append(ev)
            self._guardar(ev)
            self._difundir({"evento": "portal", "datos": ev})
        return True

    def _actualizar(self, ev):
        disp, cam, tipo = ev["dispositivo"], ev["camara"], ev["tipo"]
        placa = self._placas.get(disp)
        if placa is None or not placa["en_linea"]:
            self._placas[disp] = placa = {"dispositivo": disp, "camara": cam, "en_linea": True}
            self._difundir({"evento": "placa", "datos": dict(placa)})
        arr = ev["arranque"]
        vistos = self._vistos[(disp, arr)]
        hist = self._historial.setdefault(disp, {"arranques": set(), "actual": None, "cola": 0, "previos": 0})
        if arr not in hist["arranques"]:
            if hist["actual"] is not None:  # la placa se reinició: lo que tenía en cola (RAM) se perdió
                anterior = self._vistos[(disp, hist["actual"])]
                hist["previos"] += hist["cola"] + (max(anterior) + 1 - len(anterior))
            hist["arranques"].add(arr)
            hist["actual"], hist["cola"] = arr, 0
        if tipo == "latido" and arr == hist["actual"]:
            hist["cola"] = ev.get("cola") or 0
        # seq es consecutivo desde 0 en cada arranque: los huecos son eventos que la placa descartó o no llegaron
        placa.update(camara=cam, ultimo=ev["recibido"], _t=self.reloj(),
                     perdidos=hist["previos"] + max(vistos) + 1 - len(vistos))
        if tipo == "latido":
            placa.update(rssi=ev.get("rssi"), cola=ev.get("cola"))
        elif tipo == "temp":
            self._temps[cam] = {"c": ev["c"], "recibido": ev["recibido"]}
        elif tipo == "puerta":
            self._puertas[cam] = {"estado": ev["estado"], "desde": ev["recibido"],
                                  "abierta_s": ev.get("abierta_s")}
        elif tipo == "paso":
            tag = ev["tag"]
            ev["master"] = self.tags.get(tag)
            ev["tag_conocido"] = ev["master"] is not None
            d = ev.get("dir", "desconocida")
            antes = self._dentro.get(tag)
            if d == "desconocida":
                d = "salida" if antes == cam else "entrada"
                ev["dir"], ev["dir_inferida"] = d, True
            else:
                ev["dir_inferida"] = False
            # Lo que no cuadra no se corrige en silencio: se marca para verificación física.
            if ev["dir_inferida"] and ev.get("antenas") == 2:
                ev["revision"] = "solo leyó una de las dos antenas; dirección sin confirmar"
            elif antes and antes != cam:
                ev["revision"] = f"figuraba dentro de {antes}; su salida de {antes} no se leyó"
            elif d == "salida" and antes != cam:
                ev["revision"] = f"salida de {cam} sin entrada registrada"
            elif d == "entrada" and not ev["dir_inferida"] and antes == cam:
                ev["revision"] = f"segunda entrada a {cam}; una salida no se leyó"
            if d == "entrada":
                self._dentro[tag] = cam
            elif self._dentro.get(tag) == cam:
                del self._dentro[tag]

    # -- asociación tag -> master (una sola fuente para todos los dispositivos)
    def asociar(self, tag, master):
        """Vincula un tag (UID o EPC) con una etiqueta master. Devuelve (ok, error).
        Mismas reglas que el módulo del navegador: un tag, una tarima; una tarima, un tag."""
        error = formato_asociacion(tag, master)
        if error:
            return False, error
        tag = tag.upper()
        with self._lock:
            if self.tags.get(tag) not in (None, master):
                return False, f"el tag ya está vinculado a {self.tags[tag]}"
            otro = next((t for t, m in self.tags.items() if m == master and t != tag), None)
            if otro:
                return False, f"la tarima {master} ya tiene el tag {otro}"
            self.tags[tag] = master
            if self.archivo_tags:
                datos = {}
                if self.archivo_tags.exists():
                    datos = {k: v for k, v in json.loads(self.archivo_tags.read_text(encoding="utf-8")).items() if k.startswith("_")}
                datos.update(self.tags)
                tmp = self.archivo_tags.with_suffix(".tmp")
                tmp.write_text(json.dumps(datos, ensure_ascii=False, indent=2), encoding="utf-8")
                os.replace(tmp, self.archivo_tags)  # reemplazo atómico: nunca queda un tags.json a medias
        return True, None

    # -- gateway UHF (entrega/app-ubicajc/RFID-GATEWAY.md): mensajes del lector traducidos al contrato
    def _gw(self, tipo, cam, **extra):
        self._gw_seq += 1
        return {"v": VERSION, "tipo": tipo, "dispositivo": f"gateway-{cam.lower()}", "camara": cam,
                "arranque": self._gw_arranque, "seq": self._gw_seq, **extra}

    def recibir_lecturas(self, mensajes):
        """Recibe un lote de mensajes del gateway. Agrupa las lecturas repetidas de una pasada y saca la
        dirección del orden de las antenas (exterior -> interior = entrada). Devuelve {ok, aceptados, errores}."""
        if not isinstance(mensajes, list):
            mensajes = [mensajes]
        errores, aceptados, eventos = [], 0, []
        with self._gw_lock:
            for i, m in enumerate(mensajes):
                err = self._traducir(m, eventos) if isinstance(m, dict) else "el mensaje debe ser un objeto JSON"
                if err:
                    errores.append({"i": i, "error": err})
                else:
                    aceptados += 1
        for ev in eventos:
            self.recibir(ev)
        return {"ok": True, "aceptados": aceptados, "errores": errores}

    def _traducir(self, m, eventos):
        cam, t = m.get("camera"), self.reloj()
        if cam not in CAMARAS:
            return f"'camera' debe ser una de {list(CAMARAS)}"
        tipo = m.get("type")
        if tipo == "sensor.temperature":
            c = m.get("celsius")
            if isinstance(c, bool) or not isinstance(c, (int, float)):
                return "'celsius' debe ser número"
            eventos.append(self._gw("temp", cam, c=c))
        elif tipo == "sensor.environment":
            puerta = {"open": "abierta", "closed": "cerrada"}.get(m.get("door"))
            if puerta is None:
                return "'door' debe ser 'open' o 'closed'"
            abierta = cam in self._gw_abierta
            if puerta == "abierta" and not abierta:
                self._gw_abierta[cam] = t
                eventos.append(self._gw("puerta", cam, estado="abierta"))
            elif puerta == "cerrada" and abierta:
                eventos.append(self._gw("puerta", cam, estado="cerrada", abierta_s=round(t - self._gw_abierta.pop(cam))))
            # shortcut: la humedad no tiene campo en el contrato v1; se ignora hasta acordar límites con Calidad.
        elif tipo == "rfid.read":
            epc = m.get("epc")
            if not isinstance(epc, str) or not (8 <= len(epc) <= 64) or len(epc) % 2 \
                    or any(ch not in "0123456789ABCDEFabcdef" for ch in epc):
                return "'epc' debe ser hexadecimal de 8 a 64 caracteres"
            epc = epc.upper()
            mapa = self.antenas.get(cam, {})
            rol, dos = mapa.get(m.get("antenna")), len(set(mapa.values())) == 2
            p = self._pasadas.get(epc)
            if p and (p["cam"] != cam or t - p["t_ult"] > VENTANA_UHF_S):
                self._cerrar(epc, eventos)
                p = None
            if p is None:
                p = self._pasadas[epc] = {"cam": cam, "roles": set(), "primera": rol, "t_ult": t, "emitido": False, "dos": dos}
                if not dos:  # sin mapa de antenas: un paso por pasada sin dirección, como un solo lector
                    eventos.append(self._gw("paso", cam, tag=epc, dir="desconocida", antenas=1))
                    p["emitido"] = True
            p["t_ult"] = t
            if rol:
                p["roles"].add(rol)
            if p["dos"] and not p["emitido"] and len(p["roles"]) == 2:
                eventos.append(self._gw("paso", cam, tag=epc, dir="entrada" if p["primera"] == "exterior" else "salida", antenas=2))
                p["emitido"] = True
        else:
            return "'type' debe ser rfid.read, sensor.temperature o sensor.environment"
        return None

    def _cerrar(self, epc, eventos):
        p = self._pasadas.pop(epc)
        if not p["emitido"]:  # solo leyó una antena: va sin dirección, el puente lo manda a revisión
            eventos.append(self._gw("paso", p["cam"], tag=epc, dir="desconocida", antenas=2))

    def cerrar_pasadas(self):
        """Cierra las pasadas UHF sin lecturas en VENTANA_UHF_S. Lo llama revisar_senal."""
        eventos, t = [], self.reloj()
        with self._gw_lock:
            for epc in [e for e, p in self._pasadas.items() if t - p["t_ult"] > VENTANA_UHF_S]:
                self._cerrar(epc, eventos)
        for ev in eventos:
            self.recibir(ev)

    def revisar_senal(self):
        """Marca desconectadas las placas sin noticias en SIN_SENAL_S y cierra pasadas UHF. Llamar seguido."""
        self.cerrar_pasadas()
        t = self.reloj()
        with self._lock:
            for placa in self._placas.values():
                if placa["en_linea"] and t - placa["_t"] > SIN_SENAL_S:
                    placa["en_linea"] = False
                    self._difundir({"evento": "placa", "datos": self._publica(placa)})

    @staticmethod
    def _publica(placa):
        return {k: v for k, v in placa.items() if not k.startswith("_")}

    def desde(self, n):
        """Eventos aceptados con número mayor que n (para reconexiones SSE). Con base, incluso tras reiniciar."""
        with self._lock:
            if self._db:
                filas = self._db.execute("SELECT evento FROM eventos WHERE n > ? ORDER BY n LIMIT 1000", (n,))
                return [json.loads(f[0]) for f in filas]
            return [ev for ev in self._recientes if ev["n"] > n]

    def metricas(self):
        """Indicadores del ensayo de aceptación del portal (portal/UHF-VALIDACION.md), calculados de la bitácora."""
        with self._lock:
            evs = [json.loads(f[0]) for f in self._db.execute("SELECT evento FROM eventos ORDER BY n")] if self._db \
                else list(self._recientes)
            perdidos = sum(p.get("perdidos", 0) for p in self._placas.values())
        cams = {}
        for ev in evs:
            c = cams.setdefault(ev["camara"], {"pasos": 0, "confirmada": 0, "revision": 0, "aperturas": 0,
                                               "abierta": [], "temps": []})
            if ev["tipo"] == "paso":
                c["pasos"] += 1
                c["confirmada"] += not ev.get("dir_inferida", False)
                c["revision"] += "revision" in ev
            elif ev["tipo"] == "puerta" and ev["estado"] == "abierta":
                c["aperturas"] += 1
            elif ev["tipo"] == "puerta":
                c["abierta"].append(ev.get("abierta_s", 0))
            elif ev["tipo"] == "temp":
                c["temps"].append(ev["c"])
        pct = lambda a, b: round(100 * a / b, 1) if b else None
        return {"eventos": len(evs), "perdidos": perdidos, "camaras": {
            k: {"pasos": c["pasos"], "dir_confirmada_pct": pct(c["confirmada"], c["pasos"]), "a_revision_pct": pct(c["revision"], c["pasos"]),
                "aperturas": c["aperturas"], "abierta_max_s": max(c["abierta"], default=None), "abierta_total_s": sum(c["abierta"]),
                "temp_min": min(c["temps"], default=None), "temp_max": max(c["temps"], default=None)} for k, c in sorted(cams.items())}}

    def foto(self):
        with self._lock:
            return {
                "v": VERSION,
                "ahora": ahora_iso(),
                "placas": [self._publica(p) for p in self._placas.values()],
                "puertas": dict(self._puertas),
                "temperaturas": dict(self._temps),
                "dentro": dict(self._dentro),
                "recientes": list(self._recientes),
            }

    def _guardar(self, ev):
        if not self.bitacora:
            return
        self._insertar(ev)
        try:  # además, JSONL legible por día
            self.bitacora.mkdir(parents=True, exist_ok=True)
            archivo = self.bitacora / f"eventos-{datetime.now():%Y%m%d}.jsonl"
            # El llamador mantiene el candado para conservar el orden de eventos.
            with archivo.open("a", encoding="utf-8") as f:
                f.write(json.dumps(ev, ensure_ascii=False) + "\n")
        except OSError as err:  # la demo no se cae por no poder escribir
            print(f"[aviso] no se pudo guardar la bitácora: {err}")


# ---------------------------------------------------------------- HTTP

ESTATICOS = {
    "/monitor": AQUI / "monitor.html",
    "/": AQUI / "monitor.html",
}
TIPOS_MIME = {".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8",
              ".css": "text/css; charset=utf-8", ".png": "image/png", ".json": "application/json",
              ".svg": "image/svg+xml"}


def crear_manejador(estado):
    class Manejador(BaseHTTPRequestHandler):
        protocol_version = "HTTP/1.1"
        server_version = "PuenteUbicaJC/1"

        def log_message(self, fmt, *args):  # sin ruido por cada GET
            pass

        def _cors(self):
            self.send_header("Access-Control-Allow-Origin", "*")
            self.send_header("Access-Control-Allow-Headers", "Content-Type")
            self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")

        def _json(self, codigo, obj):
            data = json.dumps(obj, ensure_ascii=False).encode("utf-8")
            self.send_response(codigo)
            self._cors()
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)

        def do_OPTIONS(self):
            self.send_response(HTTPStatus.NO_CONTENT)
            self._cors()
            self.send_header("Content-Length", "0")
            self.end_headers()

        def do_POST(self):
            ruta = urlparse(self.path).path
            if ruta not in ("/api/eventos", "/api/lecturas", "/api/tags"):
                return self._json(404, {"ok": False, "errores": ["ruta no encontrada"]})
            try:
                largo = int(self.headers.get("Content-Length", "0"))
            except ValueError:
                largo = -1
            if not (0 < largo <= MAX_CUERPO):
                return self._json(400, {"ok": False, "errores": [f"cuerpo vacío o mayor a {MAX_CUERPO} bytes"]})
            crudo = self.rfile.read(largo)
            try:
                cuerpo = json.loads(crudo.decode("utf-8"))
            except (UnicodeDecodeError, json.JSONDecodeError) as err:
                return self._json(400, {"ok": False, "errores": [f"JSON inválido: {err}"]})
            if ruta == "/api/tags":
                c = cuerpo if isinstance(cuerpo, dict) else {}
                if formato_asociacion(c.get("tag"), c.get("master")):
                    return self._json(400, {"ok": False, "errores": [formato_asociacion(c.get("tag"), c.get("master"))]})
                ok, error = estado.asociar(c["tag"], c["master"])
                return self._json(200 if ok else 409, {"ok": ok, "errores": [error] if error else []})
            r = estado.recibir_lecturas(cuerpo) if ruta == "/api/lecturas" else estado.recibir(cuerpo)
            for e in r["errores"]:
                print(f"[rechazado] {self.client_address[0]} evento {e['i']}: {e['error']}")
            self._json(200 if r["ok"] else 400, r)

        def do_GET(self):
            ruta = urlparse(self.path).path
            if ruta == "/api/estado":
                return self._json(200, estado.foto())
            if ruta == "/api/tags":
                return self._json(200, estado.tags)
            if ruta == "/api/metricas":
                return self._json(200, estado.metricas())
            if ruta == "/api/eventos":  # lectura incremental para otros sistemas: pedir desde el último n recibido
                try:
                    desde = int(parse_qs(urlparse(self.path).query).get("desde", ["0"])[0])
                except ValueError:
                    return self._json(400, {"ok": False, "errores": ["'desde' debe ser entero"]})
                return self._json(200, {"eventos": estado.desde(desde)})
            if ruta == "/api/stream":
                return self._stream()
            if ruta in ESTATICOS:
                return self._archivo(ESTATICOS[ruta])
            if ruta.startswith("/prototipo/"):
                base = (RAIZ / "prototipo").resolve()
                destino = (base / ruta[len("/prototipo/"):]).resolve()
                if base in destino.parents and destino.is_file():
                    return self._archivo(destino)
            self._json(404, {"ok": False, "errores": ["ruta no encontrada"]})

        def _archivo(self, ruta):
            try:
                data = ruta.read_bytes()
            except OSError:
                return self._json(404, {"ok": False, "errores": ["archivo no encontrado"]})
            self.send_response(200)
            self.send_header("Content-Type", TIPOS_MIME.get(ruta.suffix, "application/octet-stream"))
            self.send_header("Content-Length", str(len(data)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(data)

        def _stream(self):
            self.send_response(200)
            self._cors()
            self.send_header("Content-Type", "text/event-stream; charset=utf-8")
            self.send_header("Cache-Control", "no-store")
            self.send_header("Connection", "keep-alive")
            self.end_headers()
            q = estado.suscribir()
            try:
                ultimo = int(self.headers.get("Last-Event-ID", ""))
            except ValueError:
                ultimo = None
            try:
                self._sse("estado", estado.foto())
                if ultimo is not None:  # el navegador se reconectó: reenviar lo que se perdió
                    for ev in estado.desde(ultimo):
                        self._sse("portal", ev)
                        ultimo = ev["n"]
                while True:
                    try:
                        msg = q.get(timeout=15)
                        n = msg["datos"].get("n") if msg["evento"] == "portal" else None
                        if n is not None and ultimo is not None and n <= ultimo:
                            continue  # ya enviado en el reenvío
                        self._sse(msg["evento"], msg["datos"])
                    except queue.Empty:
                        self.wfile.write(b": sigo aqui\n\n")  # evita que se cierre por inactividad
                        self.wfile.flush()
            except (BrokenPipeError, ConnectionResetError, ConnectionAbortedError, OSError):
                pass
            finally:
                estado.desuscribir(q)
                self.close_connection = True

        def _sse(self, evento, datos):
            linea = json.dumps(datos, ensure_ascii=False)
            ident = f"id: {datos['n']}\n" if evento == "portal" else ""
            self.wfile.write(f"{ident}event: {evento}\ndata: {linea}\n\n".encode("utf-8"))
            self.wfile.flush()

    return Manejador


def cargar_tags(ruta):
    try:
        data = json.loads(Path(ruta).read_text(encoding="utf-8"))
    except FileNotFoundError:
        print(f"[aviso] no existe {ruta}; todos los tags serán desconocidos")
        return {}
    return {k: v for k, v in data.items() if not k.startswith("_")}


def ips_locales():
    ips = set()
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(("10.255.255.255", 1))  # no envía nada; solo elige la interfaz
        ips.add(s.getsockname()[0])
        s.close()
    except OSError:
        pass
    try:
        ips.update(socket.gethostbyname_ex(socket.gethostname())[2])
    except OSError:
        pass
    return sorted(ip for ip in ips if not ip.startswith("127."))


def crear_servidor(estado, host="0.0.0.0", puerto=8080):
    srv = ThreadingHTTPServer((host, puerto), crear_manejador(estado))
    srv.daemon_threads = True
    return srv


def main():
    ap = argparse.ArgumentParser(description="Puente local UbicaJC (portal RFID -> prototipo)")
    ap.add_argument("--host", default="0.0.0.0")
    ap.add_argument("--puerto", type=int, default=8080)
    ap.add_argument("--tags", default=str(AQUI / "tags.json"))
    ap.add_argument("--antenas", default=str(AQUI / "antenas.json"), help="mapa de antenas del gateway UHF")
    ap.add_argument("--sin-bitacora", action="store_true", help="no guardar eventos en datos/")
    a = ap.parse_args()

    estado = Estado(cargar_tags(a.tags), None if a.sin_bitacora else AQUI / "datos", antenas=cargar_tags(a.antenas),
                    archivo_tags=Path(a.tags))
    srv = crear_servidor(estado, a.host, a.puerto)

    def vigilante():
        while True:
            time.sleep(5)
            estado.revisar_senal()
    threading.Thread(target=vigilante, daemon=True).start()

    print(f"Puente UbicaJC escuchando en el puerto {a.puerto}  ({len(estado.tags)} tags conocidos)")
    print(f"  Monitor:    http://localhost:{a.puerto}/monitor")
    print(f"  Prototipo:  http://localhost:{a.puerto}/prototipo/demo.html")
    print(f"  Gateway UHF -> POST /api/lecturas  ({len(estado.antenas)} cortinas con mapa de antenas)")
    for ip in ips_locales():
        print(f"  ESP32 ->    http://{ip}:{a.puerto}/api/eventos")
    print("Ctrl+C para detener.")
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        print("\nDetenido.")
    finally:
        srv.server_close()
        if estado._db:
            estado._db.close()


if __name__ == "__main__":
    main()
