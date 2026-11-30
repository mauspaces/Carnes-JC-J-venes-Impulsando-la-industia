"""Simulación logística: embalaje -> cámara -> andén, con montacargas compartidos.

Extiende simulacion.py: ahora los 2 montacargas atienden tanto el acomodo (entrada) como la carga de
camiones (salida en lotes), y se mide cuánto esperan las tarimas FUERA de la cámara (cadena de frío).
Escenarios: 'zorro' (hoy), 'ubicajc' (doble escaneo) y 'ubicajc_rfid' (portal RFID, con tasa de lectura).
TODO es supuesto salvo lo marcado como observado en simulacion.SUPUESTOS. Resultados: SIMULADOS.

Uso: python planta.py            python planta.py --check
"""
import json
import os
import random
import statistics as st
import sys

import simpy

from simulacion import SUPUESTOS, distancia, tiempo_tarea

PLANTA = dict(
    transito_s=90,            # supuesto: embalaje <-> puerta de cámara (o andén), en segundos
    camiones_dia=3,           # supuesto: camiones que se cargan por día
    ventana_carga_min=30,     # supuesto: los pedidos de un camión llegan en esta ventana
    lectura_rfid=0.80,        # supuesto: fracción de tarimas que el portal lee solo (rango publicado ~0.62 a 0.98)
    escaneo_rfid_s=3,         # supuesto: segundos extra cuando el portal lee solo
    cumplimiento_rfid=0.97,   # supuesto: errores evitados si el portal registra solo (no depende de acordarse)
)


def planta(politica, semilla, **cambios):
    p = {**SUPUESTOS, **PLANTA, **cambios}
    rng = random.Random(semilla)
    env = simpy.Environment()
    mc = simpy.Resource(env, p["montacargas"])
    pasillo = simpy.Resource(env, 1)
    dia_s = p["horas_dia"] * 3600.0
    todas = [(r, n, s) for r in range(p["racks"]) for n in range(p["niveles"]) for s in range(p["tarimas_nivel"])]
    stock, libres = {}, set(todas)
    for pos in rng.sample(todas, int(len(todas) * p["ocupacion_inicial"])):
        stock[pos] = (rng.randrange(p["skus"]), rng.uniform(60, p["vida_util_dias"]))
        libres.discard(pos)
    ubica = politica != "zorro"
    cumpl = p["cumplimiento_doble_escaneo"]
    if politica == "ubicajc_rfid":
        cumpl = p["lectura_rfid"] * p["cumplimiento_rfid"] + (1 - p["lectura_rfid"]) * cumpl
    pg = p["p_fantasma"] * (1 - cumpl) if ubica else p["p_fantasma"]
    t_ini = p["calentamiento"] * dia_s
    m = dict(fuera=[], carga=[], mc_s=0.0, cola=0, cola_max=0, busq_s=0.0, pedidos=0)

    def escaneo():
        if politica == "zorro":
            return 0.0
        if politica == "ubicajc_rfid" and rng.random() < p["lectura_rfid"]:
            return p["escaneo_rfid_s"]
        return p["escaneo_extra_s"]

    def lugar(caduca):
        if not ubica:
            return min(libres, key=lambda x: (distancia(x, p), x[1]))
        mediana = st.median(v[1] for v in stock.values()) if stock else caduca
        sign = 1 if caduca < mediana else -1
        return min(libres, key=lambda x: (sign * distancia(x, p), x[1]))

    def entrada():
        t_listo = env.now
        m["cola"] += 1
        m["cola_max"] = max(m["cola_max"], m["cola"])
        with mc.request() as r:
            yield r
            t_mc = env.now
            yield env.timeout(p["transito_s"])
            with pasillo.request() as a:
                yield a
                if libres:
                    caduca = env.now / dia_s + rng.uniform(200, p["vida_util_dias"])
                    pos = lugar(caduca)
                    libres.discard(pos)
                    stock[pos] = (rng.randrange(p["skus"]), caduca)
                    yield env.timeout(tiempo_tarea(pos, p, escaneo()))
            yield env.timeout(p["transito_s"])           # regreso al embalaje
            if env.now >= t_ini:
                m["mc_s"] += env.now - t_mc
        m["cola"] -= 1
        if env.now >= t_ini:
            m["fuera"].append((env.now - t_listo) / 60)

    def salida(t_pedido, camion):
        sku = rng.randrange(p["skus"])
        with mc.request() as r:
            yield r
            t_mc = env.now
            with pasillo.request() as a:
                yield a
                cand = [x for x, v in stock.items() if v[0] == sku]
                if cand:
                    cand.sort(key=(lambda x: stock[x][1]) if ubica else (lambda x: (distancia(x, p), x[1])))
                    elegido, extra = cand[0], 0.0
                    if rng.random() < pg:
                        extra = rng.expovariate(1 / (p["busqueda_media_min"] * 60))
                        if rng.random() < p["p_no_encontrada"] and len(cand) > 1:
                            yield env.timeout(tiempo_tarea(elegido, p) / 2)
                            elegido = cand[1]
                    yield env.timeout(tiempo_tarea(elegido, p, extra + escaneo()))
                    del stock[elegido]
                    libres.add(elegido)
                    if env.now >= t_ini:
                        m["busq_s"] += extra
            yield env.timeout(p["transito_s"])           # hasta el andén
            if env.now >= t_ini:
                m["mc_s"] += env.now - t_mc
        camion["hechas"] += 1
        if camion["hechas"] == camion["total"] and env.now >= t_ini:
            m["carga"].append((env.now - camion["inicio"]) / 60)
            m["pedidos"] += camion["total"]

    def produccion():
        while True:
            yield env.timeout(rng.expovariate(p["tarimas_dia"] / dia_s))
            env.process(entrada())

    def despacho():
        por_camion = max(1, round(p["tarimas_dia"] / p["camiones_dia"]))
        for dia in range(p["dias"]):
            for k in range(p["camiones_dia"]):
                inicio = dia * dia_s + (k + 1) * dia_s / (p["camiones_dia"] + 1)
                if inicio > env.now:
                    yield env.timeout(inicio - env.now)
                camion = dict(total=por_camion, hechas=0, inicio=env.now)
                for _ in range(por_camion):
                    env.process(salida(env.now, camion))
                    yield env.timeout(rng.uniform(0, p["ventana_carga_min"] * 60) / por_camion)

    env.process(produccion())
    env.process(despacho())
    env.run(until=p["dias"] * dia_s)
    dm = p["dias"] - p["calentamiento"]
    f = sorted(m["fuera"])
    return dict(fuera_min=st.mean(f), fuera_p95_min=f[int(.95 * (len(f) - 1))], cola_max=m["cola_max"],
                carga_camion_min=st.mean(m["carga"]) if m["carga"] else float("nan"),
                uso_montacargas_pct=100 * m["mc_s"] / (p["montacargas"] * dm * dia_s),
                busqueda_min_dia=m["busq_s"] / 60 / dm)


def replicas(politica, n=60, **cambios):
    xs = [planta(politica, 2000 + i, **cambios) for i in range(n)]
    return {k: (st.mean(x[k] for x in xs), 1.96 * st.stdev(x[k] for x in xs) / n ** 0.5) for k in xs[0]}


def revisar():
    a = replicas("zorro", 12, p_fantasma=0.0)
    assert a["busqueda_min_dia"][0] == 0, "sin fantasmas no hay búsqueda"
    b = replicas("zorro", 12, tarimas_dia=36)
    c = replicas("zorro", 12, tarimas_dia=108)
    assert c["fuera_min"][0] >= b["fuera_min"][0], "más carga no debe reducir la espera"
    print("pruebas planta: OK")


if __name__ == "__main__":
    if "--check" in sys.argv:
        revisar()
        sys.exit()
    aqui = os.path.dirname(os.path.abspath(__file__))
    esc = ("zorro", "ubicajc", "ubicajc_rfid")
    out = dict(base={e: replicas(e, 100) for e in esc}, carga=[], fantasma=[], rfid=[])
    for td in (36, 72, 108, 144):
        out["carga"].append(dict(tarimas_dia=td, **{e: replicas(e, 40, tarimas_dia=td) for e in esc}))
    for pg in (0.05, 0.15, 0.30):
        out["fantasma"].append(dict(p_fantasma=pg, **{e: replicas(e, 40, p_fantasma=pg) for e in esc}))
    for lr in (0.62, 0.80, 0.98):
        out["rfid"].append(dict(lectura=lr, r=replicas("ubicajc_rfid", 40, lectura_rfid=lr)))
    out["cumplimiento"] = [dict(cumplimiento=c, **{e: replicas(e, 40, p_fantasma=0.15, cumplimiento_doble_escaneo=c)
                                                    for e in ("ubicajc", "ubicajc_rfid")}) for c in (0.5, 0.7, 0.9)]
    json.dump(out, open(os.path.join(aqui, "planta_resultados.json"), "w", encoding="utf-8"), indent=1)
    for e in esc:
        b = out["base"][e]
        print(f"{e:13s} fuera {b['fuera_min'][0]:5.1f} p95 {b['fuera_p95_min'][0]:5.1f} cola_max {b['cola_max'][0]:4.1f} "
              f"carga {b['carga_camion_min'][0]:5.1f} mc {b['uso_montacargas_pct'][0]:4.1f}% busq {b['busqueda_min_dia'][0]:5.1f}")
