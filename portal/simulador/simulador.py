"""Simulador del portal UbicaJC: se hace pasar por el ESP32 y manda eventos al puente.

Solo biblioteca estándar. Contrato: portal/CONTRATO.md

    python portal/simulador/simulador.py                    # escenario de demo, una vez
    python portal/simulador/simulador.py --continuo         # tráfico al azar hasta Ctrl+C
    python portal/simulador/simulador.py --paso 04A1B2C3    # una sola tarima por el portal
    python portal/simulador/simulador.py --url http://192.168.1.50:8080 --camara C4 --clave MI-CLAVE
"""

import argparse
import json
import random
import time
import urllib.error
import urllib.request

TAGS_PRUEBA = ["04A1B2C3", "04D5E6F7", "8A3F21C9", "B7E0145D"]
TAG_SIN_ALTA = "DEADBEEF"


class Portal:
    def __init__(self, url, camara, dispositivo=None, rapido=1.0, clave=None):
        self.url = url.rstrip("/") + "/api/eventos"
        self.encabezados = {"Content-Type": "application/json"}
        if clave:
            self.encabezados["X-Clave-Portal"] = clave
        self.camara = camara
        self.dispositivo = dispositivo or f"sim-{camara.lower()}"
        self.arranque = random.getrandbits(32)
        self.seq = 0
        self.t0 = time.monotonic()
        self.rapido = rapido
        self.cola = []
        self.temp = -18.4 if camara not in ("C2", "C5") else 2.0
        self.ultimo_latido = 0.0

    def esperar(self, s):
        time.sleep(s / self.rapido)

    def _evento(self, tipo, **campos):
        ev = {"v": 1, "tipo": tipo, "dispositivo": self.dispositivo, "camara": self.camara,
              "arranque": self.arranque, "seq": self.seq,
              "ms": int((time.monotonic() - self.t0) * 1000)}
        ev.update(campos)
        self.seq += 1
        return ev

    def mandar(self, tipo, **campos):
        self.cola.append(self._evento(tipo, **campos))
        self.vaciar()

    def vaciar(self):
        """Manda la cola completa en un lote; si falla, la conserva (como haría el ESP32)."""
        if not self.cola:
            return
        lote = self.cola[:100]
        data = json.dumps(lote if len(lote) > 1 else lote[0]).encode("utf-8")
        req = urllib.request.Request(self.url, data=data, headers=self.encabezados)
        try:
            with urllib.request.urlopen(req, timeout=3) as r:
                resp = json.loads(r.read())
        except urllib.error.HTTPError as err:
            print(f"  [{err.code}] {err.read().decode('utf-8', 'replace')}")
            if err.code != 401:  # con clave mala se conservan, como haría el ESP32
                del self.cola[:len(lote)]
            return
        except (urllib.error.URLError, OSError) as err:
            print(f"  [sin puente] {len(self.cola)} en cola ({err})")
            return
        del self.cola[:len(lote)]
        for e in resp.get("errores", []):
            print(f"  [rechazado] {e}")
        for ev in lote:
            print(f"  -> {ev['tipo']:<6} {self._resumen(ev)}")

    @staticmethod
    def _resumen(ev):
        if ev["tipo"] == "paso":
            return f"tag {ev['tag']}"
        if ev["tipo"] == "puerta":
            return ev["estado"] + (f" ({ev['abierta_s']} s)" if "abierta_s" in ev else "")
        if ev["tipo"] == "temp":
            return f"{ev['c']:.1f} °C"
        return f"rssi {ev.get('rssi')}"

    # -- piezas de comportamiento
    def latido_si_toca(self):
        if time.monotonic() - self.ultimo_latido >= 10 / self.rapido:
            self.ultimo_latido = time.monotonic()
            self.mandar("latido", rssi=random.randint(-72, -48), cola=len(self.cola))

    def leer_temp(self, abierta=False):
        base = -18.4 if self.camara not in ("C2", "C5") else 2.0
        # con la puerta abierta la cámara se calienta; cerrada regresa poco a poco
        # ~+0.25 °C cada 3 s con la puerta abierta: 45 s abierta lleva -18 a unos -14 °C en el sensor
        self.temp += random.uniform(0.15, 0.35) if abierta else (base - self.temp) * 0.3
        self.temp += random.uniform(-0.15, 0.15)
        self.mandar("temp", c=round(self.temp, 1))

    def cruce(self, tags, segundos_abierta):
        self.mandar("puerta", estado="abierta")
        t = 0.0
        for tag in tags:
            self.esperar(2); t += 2
            self.mandar("paso", tag=tag, dir="desconocida")
        while t < segundos_abierta:
            self.esperar(3); t += 3
            self.leer_temp(abierta=True)
        self.mandar("puerta", estado="cerrada", abierta_s=int(segundos_abierta))


def escenario_demo(p):
    print("1) La placa se conecta")
    p.mandar("latido", rssi=-58, cola=0)
    p.leer_temp()
    p.esperar(2)
    print("2) Entra la tarima de prueba (puerta abierta ~8 s)")
    p.cruce([TAGS_PRUEBA[0]], 8)
    p.esperar(2); p.leer_temp()
    print("3) Entran dos tarimas juntas y una de ellas no está dada de alta")
    p.cruce([TAGS_PRUEBA[1], TAG_SIN_ALTA], 10)
    p.esperar(2); p.leer_temp()
    print("4) Sale la tarima de prueba (el puente deduce 'salida')")
    p.cruce([TAGS_PRUEBA[0]], 6)
    p.esperar(2)
    print("5) Alguien deja la puerta abierta 45 s (la temperatura sube)")
    p.cruce([], 45)
    p.leer_temp()
    print("Listo.")


def continuo(p):
    print(f"Tráfico continuo en {p.camara}. Ctrl+C para detener.")
    try:
        while True:
            p.latido_si_toca()
            r = random.random()
            if r < 0.25:
                tags = random.sample(TAGS_PRUEBA, k=random.choice([1, 1, 2]))
                if random.random() < 0.08:
                    tags.append(TAG_SIN_ALTA)
                p.cruce(tags, random.randint(6, 25))
            elif r < 0.6:
                p.leer_temp()
            p.esperar(3)
            p.vaciar()
    except KeyboardInterrupt:
        print("\nDetenido.")


def main():
    ap = argparse.ArgumentParser(description="Simulador del portal UbicaJC")
    ap.add_argument("--url", default="http://localhost:8080")
    ap.add_argument("--camara", default="C3A", choices=["C1", "C2", "C3A", "C3B", "C4", "C5"])
    ap.add_argument("--dispositivo", help="nombre de la placa (por defecto sim-<cámara>)")
    ap.add_argument("--rapido", type=float, default=1.0, help="multiplica la velocidad (p. ej. 5)")
    ap.add_argument("--clave", help="la misma clave que se le dio al puente con --clave")
    g = ap.add_mutually_exclusive_group()
    g.add_argument("--continuo", action="store_true")
    g.add_argument("--paso", metavar="TAG", help="manda un solo paso de ese tag")
    a = ap.parse_args()

    p = Portal(a.url, a.camara, a.dispositivo, a.rapido, a.clave)
    print(f"Simulando {p.dispositivo} -> {p.url}")
    if a.paso:
        p.cruce([a.paso.upper()], 5)
    elif a.continuo:
        continuo(p)
    else:
        escenario_demo(p)


if __name__ == "__main__":
    main()
