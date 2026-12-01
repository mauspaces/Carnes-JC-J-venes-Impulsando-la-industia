"""Modelo de IA de UbicaJC sobre datos SINTÉTICOS.

Qué hace
  1. Simula 90 días de las 6 cámaras (tarimas que entran, salen y se reubican) con errores
     de registro inyectados a tasas declaradas en SUPUESTOS. Como los errores los ponemos
     nosotros, sabemos cuáles posiciones son "fantasma" y podemos medir al modelo.
  2. Modelo A (prioridad de conteo): Isolation Forest, sin etiquetas, entrenado con los
     primeros 30 días. Cada día elige las N posiciones a contar. Con portal RFID se agrega
     una REGLA (no IA): salida leída por el portal sin orden de surtido -> contar esa posición.
  3. Modelo B (lotes en riesgo): pronóstico de salidas por producto (suavizamiento
     exponencial) y cola FEFO; alerta si una tarima no alcanza a salir antes de caducar.

Todo es simulado: sirve para mostrar el método, no como medición de Carnes JC.
Solo biblioteca estándar de Python 3.9+.

    py proyecto-final/ia/modelo.py              # 5 semillas, escribe resultados.json y .md
    py proyecto-final/ia/modelo.py --semillas 1 # prueba rápida
"""
import argparse
import hashlib
import json
import math
import random
import statistics
from pathlib import Path

AQUI = Path(__file__).parent

SUPUESTOS = {
    "dias_entrenamiento": 30,        # conteo al azar mientras se juntan datos para entrenar
    "dias_prueba": 60,
    "tarimas_dia": 26,               # igual que la simulación de planta (120 canales/día)
    "fraccion_congelado": 0.6,
    "ocupacion_inicial": {"C": 0.70, "F": 0.60},
    "kg_tarima": 800,                # igual que la simulación de planta
    "precio_kg": 120,                # supuesto del reporte; el real lo pone la empresa
    "conteos_dia": 10,               # posiciones que se cuentan por día (conteo cíclico)
    "p_captura_manual": 0.05,        # movimiento tecleado en vez de escaneado
    "p_captura_manual_riesgo": 0.20, # si la tarima esperó > 3 h o es de noche
    "p_error_si_manual": 0.35,       # al teclear se registra otra posición del rack
    "p_salida_sin_registro": 0.03,   # por tarima surtida
    "reubic_sin_registro_dia": 0.8,  # promedio por día (Poisson)
    "reubic_registradas_dia": 3,
    "p_reporta_no_encontrado": 0.35, # el surtidor avisa cuando no encuentra la tarima
    "lectura_portal": 0.85,          # tasa de lectura RFID supuesta (a validar en piloto)
    "arboles": 60,
    "muestra_arbol": 256,
    "horizonte_alerta_dias": 10,
    "anticipacion_minima_dias": 7,
}

# Cámaras, racks y niveles: fuente única con su procedencia en config/camaras.json
_CFG = json.loads((AQUI.parent.parent / "config" / "camaras.json").read_text(encoding="utf-8"))
CAMARAS = {k: ("C" if c["tipo"] == "cong" else "F", c["racks"]) for k, c in _CFG["camaras"].items()}
NIVELES = _CFG["niveles"]
# (sku, nombre, tipo, vida en días, peso de demanda). Mismo catálogo que el prototipo.
CATALOGO = [
    ("RES-1101", "Arrachera", "C", 365, 1.6), ("RES-1102", "Rib eye", "C", 365, 1.2),
    ("RES-1103", "New York", "C", 365, 1.0), ("RES-1104", "Sirloin", "C", 365, 1.0),
    ("RES-1105", "Top sirloin", "C", 365, 0.8), ("RES-1106", "Diezmillo", "C", 365, 1.3),
    ("RES-1107", "Pulpa negra", "C", 365, 1.1), ("RES-1108", "Molida 80/20", "C", 365, 1.5),
    ("RES-1109", "Costilla cargada", "C", 365, 0.7), ("RES-1110", "Chambarete", "C", 365, 0.6),
    ("RES-1111", "Picaña", "C", 365, 0.5), ("RES-1112", "T-bone", "C", 365, 0.5),
    ("RES-1113", "Aguja norteña", "C", 365, 0.8),
    ("RES-2101", "Rib eye", "F", 35, 1.0), ("RES-2102", "New York", "F", 35, 0.9),
    ("RES-2103", "Picaña", "F", 28, 0.5), ("RES-2104", "Arrachera", "F", 28, 1.4),
    ("RES-2105", "Molida 80/20", "F", 21, 1.6), ("RES-2106", "Sirloin", "F", 30, 0.8),
    ("RES-2107", "Diezmillo", "F", 30, 0.9), ("RES-2108", "Aguja norteña", "F", 30, 0.7),
]
SKU = {s[0]: s for s in CATALOGO}
ESTRATEGIAS = ("azar", "regla", "regla_portal", "modelo", "modelo_portal")
VARIABLES = ["dias_quieta_rel", "fefo_saltada", "captura_manual", "nocturno",
             "espera_h", "reportes_rack_7d", "reportes_posicion_14d"]


def variables_desde_filas(filas):
    """Filas crudas del sistema -> las 7 variables del modelo. La usan el experimento sintético y el piloto."""
    quieta = {}
    for f in filas.values():
        quieta.setdefault(f["sku"], []).append(f["dias_sin_mover"])
    med = {s: max(1.0, statistics.median(v)) for s, v in quieta.items()}
    return {k: [math.log1p(f["dias_sin_mover"] / med[f["sku"]]), float(f["fefo_saltada"]), float(f["captura_manual"]),
                float(f["nocturno"]), float(f["espera_h"]), float(f["reportes_rack_7d"]), float(f["reportes_posicion_14d"])]
            for k, f in filas.items()}


def poisson(rng, lam):
    if lam <= 0:
        return 0
    limite, k, p = math.exp(-lam), 0, 1.0
    while True:
        p *= rng.random()
        if p <= limite:
            return k
        k += 1


def llave(cam, rack, nivel):
    return f"{cam}-R{rack:02d}-N{nivel}"


def rack_de(k):
    cam, r, _ = k.split("-")
    return cam, int(r[1:])


# ---------------------------------------------------------------- Isolation Forest
def _c(n):
    """Largo promedio de una búsqueda fallida en un árbol binario de n datos."""
    if n <= 1:
        return 0.0
    return 2 * (math.log(n - 1) + 0.5772156649) - 2 * (n - 1) / n


def _arbol(datos, prof, limite, rng):
    if prof >= limite or len(datos) <= 1:
        return ("hoja", len(datos))
    var = rng.randrange(len(datos[0]))
    lo, hi = min(d[var] for d in datos), max(d[var] for d in datos)
    if lo == hi:
        return ("hoja", len(datos))
    corte = rng.uniform(lo, hi)
    izq = [d for d in datos if d[var] < corte]
    der = [d for d in datos if d[var] >= corte]
    return ("nodo", var, corte, _arbol(izq, prof + 1, limite, rng), _arbol(der, prof + 1, limite, rng))


class IsolationForest:
    """Liu, Ting y Zhou (2008). Puntaje cercano a 1 = anómalo; cercano a 0.5 o menos = normal."""

    def __init__(self, arboles=100, muestra=256, semilla=0):
        self.n, self.muestra, self.rng, self.arboles = arboles, muestra, random.Random(semilla), []

    def entrenar(self, X):
        m = min(self.muestra, len(X))
        limite = math.ceil(math.log2(max(2, m)))
        self.cn = _c(m)
        self.arboles = [_arbol(self.rng.sample(X, m), 0, limite, self.rng) for _ in range(self.n)]
        return self

    def _largo(self, x, t, prof=0):
        while t[0] == "nodo":
            t = t[3] if x[t[1]] < t[2] else t[4]
            prof += 1
        return prof + _c(t[1])

    def puntaje(self, x):
        h = sum(self._largo(x, t) for t in self.arboles) / len(self.arboles)
        return 2 ** (-h / self.cn)


# ---------------------------------------------------------------- Mundo simulado
class Mundo:
    """Planta con dos verdades: dónde ESTÁ cada tarima (fis) y dónde el sistema CREE que está (sis)."""

    def __init__(self, semilla, sup=SUPUESTOS):
        self.s = sup
        # Un generador por proceso: así las estrategias de conteo comparan el mismo día a día.
        self.r_prod, self.r_dem, self.r_anom, self.r_cont = (random.Random(semilla * 10 + i) for i in range(4))
        self.llaves = {"C": [], "F": []}
        for cam, (tipo, racks) in CAMARAS.items():
            self.llaves[tipo] += [llave(cam, r, n) for r in range(1, racks + 1) for n in range(1, NIVELES + 1)]
        self.fis, self.sis, self.tar = {}, {}, {}
        self.dia, self.seq = 0, 0
        self.salidas_reg = {s: [] for s in SKU}      # sku -> [(día, caducidad)]
        self.hist_salidas = {s: [] for s in SKU}     # sku -> salidas registradas por día
        self.reportes = []                            # (día, llave) no encontrado / conflicto
        self.alerta_portal = set()                    # tarimas que el portal vio salir sin surtido
        self.m = {"merma_kg": 0, "busquedas_fallidas": 0, "fantasmas_dia": [], "encontrados": 0,
                  "contados": 0, "merma_tarimas": []}
        self._inventario_inicial()

    def _sku_al_azar(self, rng, tipo):
        opciones = [c for c in CATALOGO if c[2] == tipo]
        return rng.choices([c[0] for c in opciones], [c[4] for c in opciones])[0]

    def _nueva(self, sku, edad, h_acomodo=10.0, espera=1.0, manual=False):
        self.seq += 1
        t = {"id": self.seq, "sku": sku, "tipo": SKU[sku][2], "cad": self.dia - edad + SKU[sku][3],
             "fis": None, "sis": None, "estado": "stock", "ult_mov": self.dia - min(edad, 30),
             "guardada": self.dia - edad, "manual": manual, "nocturno": h_acomodo >= 22 or h_acomodo < 6,
             "espera": espera}
        self.tar[t["id"]] = t
        return t

    def _inventario_inicial(self):
        for tipo in "CF":
            for k in self.llaves[tipo]:
                if self.r_prod.random() < self.s["ocupacion_inicial"][tipo]:
                    sku = self._sku_al_azar(self.r_prod, tipo)
                    t = self._nueva(sku, self.r_prod.randrange(max(1, SKU[sku][3] - 3)))
                    self.fis[k] = self.sis[k] = t["id"]
                    t["fis"] = t["sis"] = k

    def _libre_sis(self, tipo, rng):
        """Posición que el sistema da por libre. Si en el rack ya hay una tarima no registrada, se reporta conflicto."""
        cands = [k for k in self.llaves[tipo] if k not in self.sis]
        rng.shuffle(cands)
        for k in cands:
            if k in self.fis:
                self.reportes.append((self.dia, k))
                continue
            return k
        return None

    def _registrar(self, t, real, manual):
        """Pone la tarima físicamente en `real`; el sistema registra `real` o, si se tecleó mal, otra del rack."""
        reg = real
        if manual and self.r_anom.random() < self.s["p_error_si_manual"]:
            cam, r = rack_de(real)
            vecinas = [llave(cam, r, n) for n in range(1, NIVELES + 1) if llave(cam, r, n) not in self.sis]
            if vecinas:
                reg = self.r_anom.choice(vecinas)
        self.fis[real], t["fis"] = t["id"], real
        self.sis[reg], t["sis"] = t["id"], reg

    # --- un día de operación
    def producir(self):
        n = poisson(self.r_prod, self.s["tarimas_dia"])
        for _ in range(n):
            tipo = "C" if self.r_prod.random() < self.s["fraccion_congelado"] else "F"
            sku = self._sku_al_azar(self.r_prod, tipo)
            espera = self.r_prod.expovariate(1.0) if self.r_prod.random() > 0.08 else self.r_prod.uniform(3, 8)
            hora = 6 + self.r_prod.uniform(0, 14) + espera
            riesgo = espera > 3 or hora >= 22
            manual = self.r_anom.random() < self.s["p_captura_manual_riesgo" if riesgo else "p_captura_manual"]
            real = self._libre_sis(tipo, self.r_prod)
            if real is None:
                continue
            t = self._nueva(sku, 0, hora % 24, espera, manual)
            self._registrar(t, real, manual)

    def surtir(self):
        for sku, _, tipo, vida, peso in CATALOGO:
            total = sum(c[4] for c in CATALOGO if c[2] == tipo)
            media = self.s["tarimas_dia"] * (self.s["fraccion_congelado"] if tipo == "C" else 1 - self.s["fraccion_congelado"])
            pedido = poisson(self.r_dem, media * peso / total * 0.97)
            registradas = 0
            for _ in range(pedido):
                if self.r_anom.random() < self.s["p_salida_sin_registro"]:
                    fisicas = [t for t in self.tar.values() if t["sku"] == sku and t["estado"] == "stock" and t["fis"]]
                    if fisicas:
                        t = self.r_anom.choice(fisicas)
                        del self.fis[t["fis"]]
                        t["fis"], t["estado"] = None, "fuera"   # el sistema la sigue viendo: fantasma
                        if self.r_anom.random() < self.s["lectura_portal"]:
                            self.alerta_portal.add(t["id"])
                        continue
                fefo = sorted((self.tar[i] for i in self.sis.values()
                               if self.tar[i]["sku"] == sku and self.tar[i]["cad"] >= self.dia),
                              key=lambda t: (t["cad"], t["id"]))
                for t in fefo:
                    k = t["sis"]
                    if self.fis.get(k) == t["id"]:
                        del self.fis[k], self.sis[k]
                        t["fis"] = t["sis"] = None
                        t["estado"] = "fuera"
                        self.salidas_reg[sku].append((self.dia, t["cad"]))
                        registradas += 1
                        break
                    self.m["busquedas_fallidas"] += 1
                    if self.r_dem.random() < self.s["p_reporta_no_encontrado"]:
                        self.reportes.append((self.dia, k))
            self.hist_salidas[sku].append(registradas)

    def reubicar(self):
        for registrada, n in ((True, poisson(self.r_anom, self.s["reubic_registradas_dia"])),
                              (False, poisson(self.r_anom, self.s["reubic_sin_registro_dia"]))):
            for _ in range(n):
                ids = [t for t in self.tar.values() if t["estado"] == "stock" and t["fis"]]
                t = self.r_anom.choice(ids)
                cam, _ = rack_de(t["fis"])
                libres = [k for k in self.llaves[t["tipo"]] if k.startswith(cam + "-") and k not in self.fis and k not in self.sis]
                if not libres:
                    continue
                nueva = self.r_anom.choice(libres)
                del self.fis[t["fis"]]
                self.fis[nueva], t["fis"] = t["id"], nueva
                if registrada:
                    manual = self.r_anom.random() < self.s["p_captura_manual"]
                    if self.sis.get(t["sis"]) == t["id"]:
                        del self.sis[t["sis"]]
                    del self.fis[nueva]
                    self._registrar(t, nueva, manual)
                    t["ult_mov"], t["manual"] = self.dia, manual

    def caducar(self):
        """Lo que caduca en planta es merma. Al ir a desecharla se corrige el registro."""
        for t in list(self.tar.values()):
            if t["cad"] >= self.dia:
                continue
            if t["estado"] == "stock":
                self.m["merma_kg"] += self.s["kg_tarima"]
                self.m["merma_tarimas"].append(t["id"])
                t["estado"] = "merma"
                if t["fis"]:
                    del self.fis[t["fis"]]
                    t["fis"] = None
            if t["sis"] and self.sis.get(t["sis"]) == t["id"]:
                del self.sis[t["sis"]]
                t["sis"] = None

    def fantasmas(self):
        return [k for k, i in self.sis.items() if self.fis.get(k) != i]

    def contar(self, k):
        """Conteo cíclico de una posición: corrige el sistema con lo que hay físicamente."""
        self.m["contados"] += 1
        i, real = self.sis.get(k), self.fis.get(k)
        if i == real:
            return False
        self.m["encontrados"] += 1
        if i is not None:
            t = self.tar[i]
            del self.sis[k]
            t["sis"] = None
            self.alerta_portal.discard(i)
            if t["estado"] == "stock" and t["fis"] and t["fis"] not in self.sis:
                self.sis[t["fis"]], t["sis"] = i, t["fis"]   # se buscó y se encontró en otra posición
            elif t["estado"] == "stock" and t["fis"]:
                pass                                        # la posición real está mal registrada: se verá en su conteo
            else:
                t["estado"] = "baja" if t["estado"] == "fuera" else t["estado"]
        if real is not None and real not in self.sis.values():
            self.sis[k] = real
            self.tar[real]["sis"] = k
        return True

    # --- lo que ve el modelo: solo datos del sistema, nunca la verdad física
    def filas(self):
        """Lo que exportaría el sistema de inventario cada día, por posición ocupada (contrato: CONTRATO-PILOTO.md)."""
        hoy, rep_rack, rep_pos = self.dia, {}, {}
        for d, k in self.reportes:
            cam, r = rack_de(k)
            if hoy - d <= 7:
                for rr in (r - 1, r, r + 1):
                    rep_rack[(cam, rr)] = rep_rack.get((cam, rr), 0) + 1
            if hoy - d <= 14:
                rep_pos[k] = rep_pos.get(k, 0) + 1
        filas = {}
        for k, i in self.sis.items():
            t = self.tar[i]
            filas[k] = {"sku": t["sku"], "dias_sin_mover": hoy - t["ult_mov"],
                        "fefo_saltada": sum(1 for d, cad in self.salidas_reg[t["sku"]] if d >= t["guardada"] and cad > t["cad"]),
                        "captura_manual": int(t["manual"]), "nocturno": int(t["nocturno"]), "espera_h": t["espera"],
                        "reportes_rack_7d": rep_rack.get(rack_de(k), 0), "reportes_posicion_14d": rep_pos.get(k, 0)}
        return filas

    def variables(self):
        return variables_desde_filas(self.filas())

    def riesgo_caducidad(self):
        """Modelo B: tarimas que, al ritmo pronosticado de salidas, no alcanzan a salir antes de caducar."""
        alertas = []
        for sku in SKU:
            ritmo = 0.0
            for x in self.hist_salidas[sku][-30:]:
                ritmo = 0.3 * x + 0.7 * ritmo                # suavizamiento exponencial
            cola = sorted((self.tar[i] for i in self.sis.values() if self.tar[i]["sku"] == sku),
                          key=lambda t: (t["cad"], t["id"]))
            for pos, t in enumerate(cola):
                restan = t["cad"] - self.dia
                if 0 <= restan <= self.s["horizonte_alerta_dias"] and (pos + 1) / max(ritmo, 0.05) > restan:
                    alertas.append(t["id"])
        return alertas

    def paso(self):
        self.caducar()
        self.producir()
        self.reubicar()
        self.surtir()


# ---------------------------------------------------------------- Experimento
def correr(semilla, sup=SUPUESTOS):
    """Mismo mundo con cuatro formas de elegir qué contar. Devuelve métricas del periodo de prueba."""
    # Entrenamiento: 30 días con conteo al azar; se guardan las variables observadas.
    base = Mundo(semilla, sup)
    X = []
    for _ in range(sup["dias_entrenamiento"]):
        base.dia += 1
        base.paso()
        X += list(base.variables().values())
        for k in base.r_cont.sample(sorted(base.sis), sup["conteos_dia"]):
            base.contar(k)
    bosque = IsolationForest(sup["arboles"], sup["muestra_arbol"], semilla).entrenar(X)
    estado = json.dumps({"tar": base.tar, "fis": base.fis, "sis": base.sis, "seq": base.seq,
                         "salidas_reg": base.salidas_reg, "hist": base.hist_salidas, "rep": base.reportes,
                         "portal": sorted(base.alerta_portal)})
    rngs = [r.getstate() for r in (base.r_prod, base.r_dem, base.r_anom, base.r_cont)]

    salida = {}
    for estrategia in ESTRATEGIAS:
        w = Mundo.__new__(Mundo)
        w.s, w.llaves, w.dia = sup, base.llaves, base.dia
        e = json.loads(estado)
        w.tar = {int(i): t for i, t in e["tar"].items()}
        w.fis, w.sis, w.seq = e["fis"], e["sis"], e["seq"]
        w.salidas_reg = {s: [tuple(x) for x in v] for s, v in e["salidas_reg"].items()}
        w.hist_salidas, w.reportes, w.alerta_portal = e["hist"], [tuple(x) for x in e["rep"]], set(e["portal"])
        w.r_prod, w.r_dem, w.r_anom, w.r_cont = (random.Random() for _ in range(4))
        for r, st in zip((w.r_prod, w.r_dem, w.r_anom, w.r_cont), rngs):
            r.setstate(st)
        w.m = {"merma_kg": 0, "busquedas_fallidas": 0, "fantasmas_dia": [], "encontrados": 0, "contados": 0, "merma_tarimas": []}
        alertas_b = {}
        recall = []
        for _ in range(sup["dias_prueba"]):
            w.dia += 1
            w.paso()
            fant = set(w.fantasmas())
            w.m["fantasmas_dia"].append(len(fant))
            for i in w.riesgo_caducidad():
                alertas_b.setdefault(i, w.dia)
            n = sup["conteos_dia"]
            if estrategia == "azar":
                elegidas = w.r_cont.sample(sorted(w.sis), n)
            else:
                X = w.variables()
                if estrategia.startswith("regla"):
                    orden = sorted(X, key=lambda k: regla_supervisor(X[k]))
                else:
                    orden = sorted(X, key=lambda k: -bosque.puntaje(X[k]))
                regla = [w.tar[i]["sis"] for i in sorted(w.alerta_portal) if w.tar[i]["sis"]] if estrategia.endswith("_portal") else []
                elegidas = list(dict.fromkeys(regla + orden))[:n]
            antes = w.m["encontrados"]
            for k in elegidas:
                w.contar(k)
            if fant:
                recall.append((w.m["encontrados"] - antes) / len(fant))
        merma = set(w.m["merma_tarimas"])
        anticipadas = [i for i in merma if i in alertas_b and w.tar[i]["cad"] - alertas_b[i] >= sup["anticipacion_minima_dias"]]
        salida[estrategia] = {
            "fantasmas_promedio": statistics.mean(w.m["fantasmas_dia"]),
            "fantasmas_encontrados": w.m["encontrados"],
            "precision_conteo": w.m["encontrados"] / max(1, w.m["contados"]),
            "fraccion_fantasmas_encontrados_dia": statistics.mean(recall) if recall else 0.0,
            "busquedas_fallidas": w.m["busquedas_fallidas"],
            "merma_kg": w.m["merma_kg"],
            "alertas_caducidad": len(alertas_b),
            "alertas_que_terminaron_en_merma": len(merma & set(alertas_b)),
            "merma_anticipada_kg": len(anticipadas) * sup["kg_tarima"],
        }
    salida["_ultimo_dia"] = {"bosque": bosque, "mundo": w}
    return salida


def regla_supervisor(x):
    """Línea base sin IA, fijada antes de comparar: primero lo reportado como no encontrado, luego lo tecleado,
    luego FEFO saltado y al final lo que lleva más tiempo quieto."""
    v = dict(zip(VARIABLES, x))
    return (-v["reportes_posicion_14d"], -v["captura_manual"], -v["fefo_saltada"], -v["dias_quieta_rel"])


def rango(v):
    return {"media": statistics.mean(v), "min": min(v), "max": max(v)}


def razones(x, p90):
    nombres = {"dias_quieta_rel": "mucho tiempo sin moverse para su producto",
               "fefo_saltada": "ya salieron tarimas más nuevas de su producto (FEFO saltado)",
               "captura_manual": "su último movimiento se tecleó, no se escaneó",
               "nocturno": "se acomodó de noche", "espera_h": "esperó mucho para acomodarse",
               "reportes_rack_7d": "reportes de 'no encontrado' en su rack esta semana",
               "reportes_posicion_14d": "reportada como 'no encontrada'"}
    return [nombres[v] for j, v in enumerate(VARIABLES) if x[j] > 0 and x[j] >= p90[j]] or ["combinación poco común de variables"]


def lista_de_conteo(X, bosque, regla_portal, n):
    """Lista recomendada (regla del portal y luego regla de supervisor) y 3 sugerencias del Isolation Forest."""
    p90 = [sorted(f[j] for f in X.values())[int(0.9 * (len(X) - 1))] for j in range(len(VARIABLES))]
    puntajes = {k: bosque.puntaje(x) for k, x in X.items()}
    orden_if = sorted(X, key=lambda k: -puntajes[k])
    rango_if = {k: i for i, k in enumerate(orden_if)}
    regla = [k for k in regla_portal if k in X]
    elegidas = list(dict.fromkeys(regla + sorted(X, key=lambda k: regla_supervisor(X[k]))))[:n]

    def ficha(k, metodo, explicacion):
        cam, rack = rack_de(k)
        return {"posicion": k, "camara": cam, "rack": rack, "nivel": int(k.split("-N")[1]), "metodo": metodo,
                "puntaje_anomalia": round(puntajes[k], 3), "percentil_anomalia": round(100 * (1 - rango_if[k] / len(orden_if)), 1),
                "factores": {v: round(X[k][j], 2) for j, v in enumerate(VARIABLES)}, "explicacion": explicacion}

    hoy = [ficha(k, "regla_portal" if k in regla else "regla_supervisor",
                 (["el portal vio salir esta tarima sin orden de surtido"] if k in regla else []) + razones(X[k], p90)) for k in elegidas]
    ia = [ficha(k, "isolation_forest", razones(X[k], p90)) for k in orden_if if k not in elegidas][:3]
    return hoy, ia


def version_modelo(sup=SUPUESTOS):
    """Cambia si cambian los supuestos, las variables o el método: la interfaz sabe qué modelo produjo la lista."""
    firma = json.dumps({"sup": sup, "vars": VARIABLES, "camaras": CAMARAS, "metodo": "regla_portal+regla_supervisor;isolation_forest"}, sort_keys=True)
    return "if-" + hashlib.sha1(firma.encode()).hexdigest()[:10]


def salida_ui(semilla=1, sup=SUPUESTOS, max_lotes=20):
    """Lista de conteo de 'hoy' y lotes en riesgo para la interfaz, del último día simulado de una semilla.
    Contrato: proyecto-final/ia/CONTRATO-UI.md. No incluye la verdad sintética (si era fantasma)."""
    ult = correr(semilla, sup)["_ultimo_dia"]
    w, bosque = ult["mundo"], ult["bosque"]
    regla = [w.tar[i]["sis"] for i in sorted(w.alerta_portal) if w.tar[i]["sis"]]
    X = w.variables()
    hoy, ia = lista_de_conteo(X, bosque, regla, sup["conteos_dia"])
    lotes = []
    for i in w.riesgo_caducidad():
        t = w.tar[i]
        if t["sis"]:
            lotes.append({"posicion": t["sis"], "sku": t["sku"], "producto": SKU[t["sku"]][1],
                          "dias_para_caducar": t["cad"] - w.dia, "kg": sup["kg_tarima"]})
    lotes.sort(key=lambda l: (l["dias_para_caducar"], l["posicion"]))
    return {"origen_datos": "sintetico", "version_modelo": version_modelo(sup), "semilla": semilla, "dia_simulado": w.dia,
            "nota": "Datos SINTÉTICOS para demostrar el método; no son mediciones de Carnes JC. Reentrenar con datos del piloto.",
            "posiciones_evaluadas": len(X), "conteo_de_hoy": hoy, "sugerencias_ia": ia, "lotes_en_riesgo": lotes[:max_lotes]}


def main():
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--semillas", type=int, default=30)
    a = ap.parse_args()
    corridas = []
    for s in range(1, a.semillas + 1):
        print(f"semilla {s}/{a.semillas}...", flush=True)
        corridas.append(correr(s))
    est = ESTRATEGIAS
    claves = [k for k in corridas[0]["azar"]]
    res = {e: {k: rango([c[e][k] for c in corridas]) for k in claves} for e in est}
    # Comparación pareada: misma semilla (mismo mundo), distinta estrategia. IC 95 % de la media de las diferencias.
    def pareada(a, b, k):
        d = [c[a][k] - c[b][k] for c in corridas]
        m = statistics.mean(d)
        h = 1.96 * statistics.stdev(d) / len(d) ** 0.5 if len(d) > 1 else float("nan")
        return {"media": m, "ic95": [m - h, m + h]}
    pares = {f"{a}-{b}": {k: pareada(a, b, k) for k in ("fantasmas_promedio", "precision_conteo")}
             for a, b in (("modelo", "regla"), ("modelo_portal", "regla_portal"), ("regla_portal", "azar"))}

    # Ejemplo de la lista de "hoy" del último mundo (para el reporte y el prototipo)
    ult = corridas[-1]["_ultimo_dia"]
    w, bosque = ult["mundo"], ult["bosque"]
    X = w.variables()
    p90 = [sorted(f[j] for f in X.values())[int(0.9 * (len(X) - 1))] for j in range(len(VARIABLES))]
    fant = set(w.fantasmas())
    top = sorted(X, key=lambda k: -bosque.puntaje(X[k]))[:10]
    ejemplo = [{"posicion": k, "puntaje": round(bosque.puntaje(X[k]), 3), "era_fantasma": k in fant,
                "razones": razones(X[k], p90)} for k in top]
    pesos = lambda kg: round(kg * SUPUESTOS["precio_kg"])
    out = {"nota": "SIMULADO con datos sintéticos; supuestos en 'supuestos'. No son mediciones de Carnes JC.",
           "supuestos": SUPUESTOS, "semillas": a.semillas, "variables": VARIABLES, "resultados": res, "comparacion_pareada": pares,
           "ejemplo_lista_de_hoy": ejemplo,
           "pesos_merma_anticipada": {e: pesos(res[e]["merma_anticipada_kg"]["media"]) for e in est},
           "pesos_merma_total": {e: pesos(res[e]["merma_kg"]["media"]) for e in est}}
    (AQUI / "resultados.json").write_text(json.dumps(out, ensure_ascii=False, indent=2), encoding="utf-8")
    (AQUI / "resultados.md").write_text(informe(out), encoding="utf-8")
    (AQUI / "salida_ui.json").write_text(json.dumps(salida_ui(1), ensure_ascii=False, indent=1), encoding="utf-8")
    print(informe(out))


def informe(o):
    r, s = o["resultados"], o["supuestos"]
    f = lambda e, k, d=1, x=1: f"{r[e][k]['media'] * x:.{d}f} ({r[e][k]['min'] * x:.{d}f} a {r[e][k]['max'] * x:.{d}f})"
    nombres = {"azar": "Conteo al azar (hoy)", "regla": "Regla de supervisor (sin IA)", "regla_portal": "Regla de supervisor + regla del portal RFID", "modelo": "Modelo IA", "modelo_portal": "Modelo IA + regla del portal RFID"}
    L = ["# Resultados del modelo de IA (SIMULADO)", "",
         f"Datos sintéticos, {o['semillas']} semillas, {s['dias_prueba']} días de prueba después de {s['dias_entrenamiento']} de entrenamiento. "
         f"{s['conteos_dia']} posiciones contadas por día en todos los casos. Media (mínimo a máximo entre semillas).", "",
         "| Estrategia | Fantasmas en el sistema (promedio diario) | % de conteos que encuentran un error | % de fantasmas del día encontrados | Búsquedas fallidas en 60 d | Merma (kg en 60 d) |",
         "|---|---|---|---|---|---|"]
    for e in ESTRATEGIAS:
        L.append(f"| {nombres[e]} | {f(e, 'fantasmas_promedio')} | {f(e, 'precision_conteo', 1, 100)} | "
                 f"{f(e, 'fraccion_fantasmas_encontrados_dia', 1, 100)} | {f(e, 'busquedas_fallidas', 0)} | {f(e, 'merma_kg', 0)} |")
    L += ["", "## Lotes en riesgo de caducar (Modelo B)", "",
          f"Alerta cuando, al ritmo pronosticado de salidas, una tarima no alcanza a salir en los próximos {s['horizonte_alerta_dias']} días. "
          f"'Anticipada' = la alerta llegó al menos {s['anticipacion_minima_dias']} días antes de caducar.", "",
          "| Estrategia de conteo | Merma total | Merma anticipada por la alerta | En pesos (a ${} /kg, supuesto) | Alertas en 60 d | % de alertas que terminaron en merma |".format(s["precio_kg"]),
          "|---|---|---|---|---|---|"]
    for e in ESTRATEGIAS:
        al, fin = r[e]["alertas_caducidad"]["media"], r[e]["alertas_que_terminaron_en_merma"]["media"]
        L.append(f"| {nombres[e]} | {f(e, 'merma_kg', 0)} kg | {f(e, 'merma_anticipada_kg', 0)} kg | ${o['pesos_merma_anticipada'][e]:,} de ${o['pesos_merma_total'][e]:,} | "
                 f"{al:.0f} | {100 * fin / max(al, 1):.0f} % |")
    L += ["", "**Falsas alarmas:** la mayoría de las alertas no termina en merma: la tarima alcanza a salir. En el modelo nadie actúa sobre la alerta; "
          "en la realidad, adelantar la salida de esas tarimas es justamente su uso, y cambiaría estas cifras. Aun así, son cerca de una alerta "
          "diaria para revisar: el piloto debe medir cuántas son útiles antes de automatizar cualquier acción."]
    L += ["", "## Ejemplo: las 10 posiciones que el modelo manda contar un día", "",
          "| Posición | Puntaje | ¿Era fantasma? | Por qué |", "|---|---|---|---|"]
    for x in o["ejemplo_lista_de_hoy"]:
        L.append(f"| {x['posicion']} | {x['puntaje']} | {'sí' if x['era_fantasma'] else 'no'} | {'; '.join(x['razones'])} |")
    aciertos = sum(x["era_fantasma"] for x in o["ejemplo_lista_de_hoy"])
    L += ["", f"Ese día, {aciertos} de las 10 posiciones elegidas tenía un error. En promedio el modelo encuentra un error en "
          f"{r['modelo']['precision_conteo']['media'] * 100:.0f}% de sus conteos ({r['modelo_portal']['precision_conteo']['media'] * 100:.0f}% con el portal), "
          f"contra {r['azar']['precision_conteo']['media'] * 100:.0f}% al azar. Los errores encontrados se corrigen, por eso al día siguiente quedan menos fantasmas por encontrar."]
    mejor = max(("regla", "modelo"), key=lambda e: r[e]["precision_conteo"]["media"])
    mejor_p = max(("regla_portal", "modelo_portal"), key=lambda e: r[e]["precision_conteo"]["media"])
    if "comparacion_pareada" in o:
        cp = o["comparacion_pareada"]
        L += ["", "## Comparación pareada (misma semilla, distinta estrategia)", "",
              "Diferencia media por semilla e intervalo de confianza del 95 %. Si el intervalo cruza el cero, no hay diferencia demostrable.", "",
              "| Comparación | Δ fantasmas por día | Δ % de conteos con error |", "|---|---|---|"]
        for clave, v in cp.items():
            a_, b_ = clave.split("-")
            fa, pr = v["fantasmas_promedio"], v["precision_conteo"]
            L.append(f"| {nombres[a_]} − {nombres[b_]} | {fa['media']:+.1f} ({fa['ic95'][0]:+.1f} a {fa['ic95'][1]:+.1f}) | "
                     f"{100 * pr['media']:+.1f} ({100 * pr['ic95'][0]:+.1f} a {100 * pr['ic95'][1]:+.1f}) |")
    L += ["", "## Cómo leer esta comparación", "",
          "- **Es circular a propósito y hay que decirlo.** El mundo sintético genera los errores con las mismas señales que usa el modelo "
          "(movimiento tecleado, acomodo nocturno, espera larga). El experimento muestra que, *si* esas señales anticipan los errores, "
          "elegir qué contar con ellas encuentra más errores que contar al azar. Si anticipan o no los errores reales, solo lo dice el piloto.",
          f"- **La regla de supervisor (sin IA) es la línea base honesta.** Usa las mismas señales en un orden fijo decidido antes de comparar. "
          f"En esta corrida, la de mayor % de conteos con error es: **{nombres[mejor]}** (y con portal: **{nombres[mejor_p]}**). "
          "Si en el piloto la regla iguala al modelo, conviene empezar con la regla (más barata y explicable) y dejar el modelo como mejora.",
          "- **La regla del portal es la que más aporta**: una salida leída sin orden de surtido es evidencia directa, no una sospecha.",
          f"- La merma baja en promedio cuando se cuenta mejor (un sistema corregido surte por FEFO la tarima correcta), pero los rangos entre las "
          f"{o['semillas']} semillas se traslapan mucho: es un mecanismo plausible, no una cifra para prometer."]
    L += ["", "Supuestos: ver `supuestos` en `resultados.json`. Todo se debe reentrenar y medir con los datos del piloto."]
    return "\n".join(L) + "\n"


if __name__ == "__main__":
    main()
