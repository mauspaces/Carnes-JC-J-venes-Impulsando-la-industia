"""Puente local UbicaJC: recibe eventos del portal (ESP32) y los reparte en vivo.

Solo usa la biblioteca estándar de Python (3.9+). Contrato: portal/CONTRATO.md

    python portal/puente/puente.py                                # solo esta computadora (127.0.0.1:8080)
    python portal/puente/puente.py --host 0.0.0.0 --clave MI-CLAVE  # abierto a la red, para el ESP32
"""

import argparse
import hmac
import json
import queue
import socket
import threading
import time
from collections import deque
from datetime import datetime
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlparse

VERSION = 1
CAMARAS = ("C1", "C2", "C3A", "C3B", "C4", "C5")
TIPOS = ("paso", "puerta", "temp", "latido")
DIRS = ("entrada", "salida", "desconocida")
MAX_LOTE = 100
MAX_CUERPO = 64 * 1024
SIN_SENAL_S = 30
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
        if not isinstance(tag, str) or not (8 <= len(tag) <= 20) or len(tag) % 2 \
                or any(ch not in "0123456789ABCDEF" for ch in tag):
            e.append("'tag' debe ser hexadecimal en MAYÚSCULAS, 8 a 20 caracteres, sin separadores")
        if "dir" in ev and ev["dir"] not in DIRS:
            e.append(f"'dir' debe ser uno de {list(DIRS)}")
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


def ahora_iso():
    return datetime.now().astimezone().isoformat(timespec="milliseconds")


# ---------------------------------------------------------------- estado

class Estado:
    """Todo lo que sabe el puente. Seguro para varios hilos."""

    def __init__(self, tags=None, bitacora=None, reloj=time.monotonic):
        self.tags = {k.upper(): v for k, v in (tags or {}).items()}
        self.bitacora = bitacora  # Path de carpeta para .jsonl, o None
        self.reloj = reloj
        self._lock = threading.Lock()
        self._vistos = {}           # (disp, arranque) -> set(seq)
        self._placas = {}           # disp -> info
        self._puertas = {}          # camara -> {estado, desde, abierta_s}
        self._temps = {}            # camara -> {c, recibido}
        self._dentro = {}           # tag -> camara donde entró (si está dentro)
        self._recientes = deque(maxlen=RECIENTES)
        self._clientes = set()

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
            ev["id"] = f"{disp}:{arr}:{seq}"
            ev["recibido"] = ahora_iso()
            self._actualizar(ev)
            self._recientes.append(ev)
            self._difundir({"evento": "portal", "datos": ev})
        self._guardar(ev)
        return True

    def _actualizar(self, ev):
        disp, cam, tipo = ev["dispositivo"], ev["camara"], ev["tipo"]
        placa = self._placas.get(disp)
        if placa is None or not placa["en_linea"]:
            self._placas[disp] = placa = {"dispositivo": disp, "camara": cam, "en_linea": True}
            self._difundir({"evento": "placa", "datos": dict(placa)})
        placa.update(camara=cam, ultimo=ev["recibido"], _t=self.reloj())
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
            if d == "desconocida":
                d = "salida" if self._dentro.get(tag) == cam else "entrada"
                ev["dir"], ev["dir_inferida"] = d, True
            else:
                ev["dir_inferida"] = False
            if d == "entrada":
                self._dentro[tag] = cam
            elif self._dentro.get(tag) == cam:
                del self._dentro[tag]

    def revisar_senal(self):
        """Marca desconectadas las placas sin noticias en SIN_SENAL_S. Llamar seguido."""
        t = self.reloj()
        with self._lock:
            for placa in self._placas.values():
                if placa["en_linea"] and t - placa["_t"] > SIN_SENAL_S:
                    placa["en_linea"] = False
                    self._difundir({"evento": "placa", "datos": self._publica(placa)})

    @staticmethod
    def _publica(placa):
        return {k: v for k, v in placa.items() if not k.startswith("_")}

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
        try:
            self.bitacora.mkdir(parents=True, exist_ok=True)
            archivo = self.bitacora / f"eventos-{datetime.now():%Y%m%d}.jsonl"
            with self._lock, archivo.open("a", encoding="utf-8") as f:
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


def crear_manejador(estado, clave=None):
    class Manejador(BaseHTTPRequestHandler):
        protocol_version = "HTTP/1.1"
        server_version = "PuenteUbicaJC/1"

        def log_message(self, fmt, *args):  # sin ruido por cada GET
            pass

        def _json(self, codigo, obj):
            data = json.dumps(obj, ensure_ascii=False).encode("utf-8")
            self.send_response(codigo)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)

        def do_POST(self):
            if urlparse(self.path).path != "/api/eventos":
                return self._json(404, {"ok": False, "errores": ["ruta no encontrada"]})
            if clave and not hmac.compare_digest(self.headers.get("X-Clave-Portal", "").encode(), clave.encode()):
                print(f"[rechazado] {self.client_address[0]}: clave del portal ausente o incorrecta")
                return self._json(401, {"ok": False, "errores": ["clave del portal ausente o incorrecta"]})
            # Sin CORS, un navegador no puede mandar application/json desde otra página: bloquea eventos falsos.
            if self.headers.get("Content-Type", "").split(";")[0].strip().lower() != "application/json":
                return self._json(415, {"ok": False, "errores": ["Content-Type debe ser application/json"]})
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
            r = estado.recibir(cuerpo)
            for e in r["errores"]:
                print(f"[rechazado] {self.client_address[0]} evento {e['i']}: {e['error']}")
            self._json(200 if r["ok"] else 400, r)

        def do_GET(self):
            ruta = urlparse(self.path).path
            if ruta == "/api/estado":
                return self._json(200, estado.foto())
            if ruta == "/api/tags":
                return self._json(200, estado.tags)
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
            self.send_header("Content-Type", "text/event-stream; charset=utf-8")
            self.send_header("Cache-Control", "no-store")
            self.send_header("Connection", "keep-alive")
            self.end_headers()
            q = estado.suscribir()
            try:
                self._sse("estado", estado.foto())
                while True:
                    try:
                        msg = q.get(timeout=15)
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
            self.wfile.write(f"event: {evento}\ndata: {linea}\n\n".encode("utf-8"))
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


def crear_servidor(estado, host="127.0.0.1", puerto=8080, clave=None):
    if not clave and host not in ("127.0.0.1", "localhost", "::1"):
        raise ValueError(f"para escuchar en {host} (abierto a la red) se necesita --clave")
    srv = ThreadingHTTPServer((host, puerto), crear_manejador(estado, clave))
    srv.daemon_threads = True
    return srv


def main():
    ap = argparse.ArgumentParser(description="Puente local UbicaJC (portal RFID -> prototipo)")
    ap.add_argument("--host", default="127.0.0.1", help="0.0.0.0 para recibir al ESP32 por la red (pide --clave)")
    ap.add_argument("--clave", help="clave que el portal manda en el encabezado X-Clave-Portal")
    ap.add_argument("--puerto", type=int, default=8080)
    ap.add_argument("--tags", default=str(AQUI / "tags.json"))
    ap.add_argument("--sin-bitacora", action="store_true", help="no guardar eventos en datos/")
    a = ap.parse_args()

    estado = Estado(cargar_tags(a.tags), None if a.sin_bitacora else AQUI / "datos")
    try:
        srv = crear_servidor(estado, a.host, a.puerto, a.clave)
    except ValueError as err:
        ap.error(str(err))

    def vigilante():
        while True:
            time.sleep(5)
            estado.revisar_senal()
    threading.Thread(target=vigilante, daemon=True).start()

    print(f"Puente UbicaJC escuchando en el puerto {a.puerto}  ({len(estado.tags)} tags conocidos)")
    print(f"  Monitor:    http://localhost:{a.puerto}/monitor")
    print(f"  Prototipo:  http://localhost:{a.puerto}/prototipo/demo.html")
    if a.host in ("127.0.0.1", "localhost", "::1"):
        print("  Solo acepta eventos de esta computadora. Para el ESP32: --host 0.0.0.0 --clave <clave>")
    else:
        for ip in ips_locales():
            print(f"  ESP32 ->    http://{ip}:{a.puerto}/api/eventos  (con la clave en X-Clave-Portal)")
    print("Ctrl+C para detener.")
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        print("\nDetenido.")
    finally:
        srv.server_close()


if __name__ == "__main__":
    main()
