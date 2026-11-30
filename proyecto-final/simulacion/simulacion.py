"""Simulación de una cámara de congelado de Carnes JC: "Zorro hoy" contra UbicaJC.

TODOS los parámetros de SUPUESTOS son supuestos del equipo, no mediciones de la planta. Lo observado
en las visitas y en el plano: 16 racks x 5 niveles x 3 tarimas, 2 montacargas por turno y un solo
pasillo central. Lo demás se declara y se prueba con análisis de sensibilidad.

Uso:  python simulacion.py            (corre todo; escribe resultados.md, resultados.json y figuras/)
      python simulacion.py --check    (pruebas rápidas de consistencia)
"""
import json
import os
import random
import statistics as st
import sys

import simpy

# Fuente de cada valor: visita / plano / supuesto (sin medir).
SUPUESTOS = dict(
    racks=16, niveles=5, tarimas_nivel=3,    # visita
    montacargas=2,                            # visita
    tarimas_dia=36,                           # supuesto: ~120 canales al día ~ 36 tarimas de ~1 t
    horas_dia=16,                             # supuesto: dos turnos
    ocupacion_inicial=0.70,                   # supuesto
    skus=8, vida_util_dias=365,               # supuesto (congelado ~12 meses)
    velocidad_m_s=1.2,                        # supuesto: montacargas cargado
    puerta_m=5.0, modulo_m=2.8,               # supuesto: distancia a la puerta y ancho de módulo
    elevacion_s=12, maniobra_s=30,            # supuesto: segundos por nivel y por maniobra
    p_fantasma=0.05,                          # supuesto: el sistema indica mal el lugar
    busqueda_media_min=10,                    # supuesto: tiempo medio extra de búsqueda
    p_no_encontrada=0.15,                     # supuesto: de las fantasma, no aparece y se toma otra
    cumplimiento_doble_escaneo=0.90,          # supuesto: fracción de fantasmas que evita UbicaJC
    escaneo_extra_s=15,                       # supuesto: segundos extra por doble escaneo
    dias=12, calentamiento=2,                 # días operativos simulados y de calentamiento
)


def distancia(pos, p):
    return p["puerta_m"] + (pos[0] // 2) * p["modulo_m"]      # racks a ambos lados del pasillo


def tiempo_tarea(pos, p, extra=0.0):
    return 2 * distancia(pos, p) / p["velocidad_m_s"] + p["elevacion_s"] * pos[1] + p["maniobra_s"] + extra


def simular(politica, semilla, **cambios):
    """Una réplica. politica: 'zorro' o 'ubicajc'. Devuelve las métricas en un diccionario."""
    p = {**SUPUESTOS, **cambios}
    rng = random.Random(semilla)
    env = simpy.Environment()
    montacargas = simpy.Resource(env, p["montacargas"])
    pasillo = simpy.Resource(env, 1)                          # supuesto: un solo pasillo central
    dia_s = p["horas_dia"] * 3600.0                           # "día operativo"
    tasa = p["tarimas_dia"] / dia_s
    todas = [(r, n, s) for r in range(p["racks"]) for n in range(p["niveles"])
             for s in range(p["tarimas_nivel"])]
    stock, libres = {}, set(todas)                            # pos -> (sku, día de caducidad)
    for pos in rng.sample(todas, int(len(todas) * p["ocupacion_inicial"])):
        stock[pos] = (rng.randrange(p["skus"]), rng.uniform(60, p["vida_util_dias"]))
        libres.discard(pos)

    ubica = politica == "ubicajc"
    escaneo = p["escaneo_extra_s"] if ubica else 0.0
    pg = p["p_fantasma"] * (1 - p["cumplimiento_doble_escaneo"]) if ubica else p["p_fantasma"]
    m = dict(ciclo=[], espera=[], en_camara=[], fantasma=0, no_encontrada=0, pedidos=0,
             fefo_mal=0, sin_lugar=0, pasillo_s=0.0, busq_s=0.0)
    medir = lambda: env.now >= p["calentamiento"] * dia_s

    def elegir_lugar(caduca):
        if not ubica:                                         # primer hueco cercano a la puerta
            return min(libres, key=lambda x: (distancia(x, p), x[1]))
        mediana = st.median(v[1] for v in stock.values()) if stock else caduca
        if caduca < mediana:                                  # lo que caduca antes, al frente
            return min(libres, key=lambda x: (distancia(x, p), x[1]))
        return min(libres, key=lambda x: (-distancia(x, p), x[1]))

    def llegadas(tarea):
        while True:
            yield env.timeout(rng.expovariate(tasa))
            env.process(tarea())

    def entrada():
        with montacargas.request() as mc:
            yield mc
            with pasillo.request() as ps:
                yield ps
                if not libres:
                    m["sin_lugar"] += 1
                    return
                caduca = env.now / dia_s + rng.uniform(200, p["vida_util_dias"])
                pos = elegir_lugar(caduca)
                libres.discard(pos)
                stock[pos] = (rng.randrange(p["skus"]), caduca)
                d = tiempo_tarea(pos, p, escaneo)
                yield env.timeout(d)
                if medir():
                    m["pasillo_s"] += d

    def salida():
        t0 = env.now
        sku = rng.randrange(p["skus"])
        with montacargas.request() as mc:
            yield mc
            t_cola = env.now
            with pasillo.request() as ps:
                yield ps
                espera = env.now - t_cola
                cand = [x for x, v in stock.items() if v[0] == sku]
                if not cand:
                    return
                ideal = min(stock[x][1] for x in cand)
                cand.sort(key=(lambda x: stock[x][1]) if ubica else (lambda x: (distancia(x, p), x[1])))
                elegido, dur, extra = cand[0], 0.0, 0.0
                fantasma = rng.random() < pg
                if fantasma:
                    extra = rng.expovariate(1 / (p["busqueda_media_min"] * 60))
                    if rng.random() < p["p_no_encontrada"] and len(cand) > 1:
                        dur += tiempo_tarea(elegido, p) / 2   # fue y no estaba
                        elegido = cand[1]
                        if medir():
                            m["no_encontrada"] += 1
                dur += tiempo_tarea(elegido, p, extra + escaneo)
                yield env.timeout(dur)
                caduca = stock.pop(elegido)[1]
                libres.add(elegido)
                if medir():
                    m["pedidos"] += 1
                    m["fantasma"] += fantasma
                    m["fefo_mal"] += caduca > ideal + 1e-9
                    m["pasillo_s"] += dur
                    m["busq_s"] += extra
                    m["ciclo"].append(env.now - t0)
                    m["espera"].append(espera)
                    m["en_camara"].append(dur)

    env.process(llegadas(entrada))
    env.process(llegadas(salida))
    env.run(until=p["dias"] * dia_s)
    dias_medidos = p["dias"] - p["calentamiento"]
    n = max(m["pedidos"], 1)
    return dict(
        ciclo_min=st.mean(m["ciclo"]) / 60, p95_ciclo_min=sorted(m["ciclo"])[int(0.95 * (len(m["ciclo"]) - 1))] / 60,
        busqueda_min_dia=m["busq_s"] / 60 / dias_medidos, espera_min=st.mean(m["espera"]) / 60,
        en_camara_min=st.mean(m["en_camara"]) / 60, fantasma_pct=100 * m["fantasma"] / n,
        no_encontrada_dia=m["no_encontrada"] / dias_medidos, fefo_mal_pct=100 * m["fefo_mal"] / n,
        uso_pasillo_pct=100 * m["pasillo_s"] / (dias_medidos * dia_s), sin_lugar=m["sin_lugar"],
    )


def replicas(politica, n=100, **cambios):
    corridas = [simular(politica, 1000 + i, **cambios) for i in range(n)]
    out = {}
    for k in corridas[0]:
        xs = [c[k] for c in corridas]
        out[k] = (st.mean(xs), 1.96 * st.stdev(xs) / len(xs) ** 0.5)
    return out


def sensibilidad(n=30):
    """Dos mallas: (1) cuánto pesan las ubicaciones fantasma; (2) cuándo el pasillo se vuelve cuello de botella."""
    fantasma = []
    for pg in (0.05, 0.10, 0.20, 0.30):
        for busq in (5, 10, 20):
            a = replicas("zorro", n, p_fantasma=pg, busqueda_media_min=busq)
            b = replicas("ubicajc", n, p_fantasma=pg, busqueda_media_min=busq)
            fantasma.append(dict(p_fantasma=pg, busqueda_min=busq,
                                 busqueda_dia_zorro=a["busqueda_min_dia"][0], busqueda_dia_ubicajc=b["busqueda_min_dia"][0],
                                 p95_zorro=a["p95_ciclo_min"][0], p95_ubicajc=b["p95_ciclo_min"][0],
                                 ciclo_zorro=a["ciclo_min"][0], ciclo_ubicajc=b["ciclo_min"][0]))
    carga = []
    for td in (36, 72, 108, 144, 180):
        a, b = replicas("zorro", n, tarimas_dia=td), replicas("ubicajc", n, tarimas_dia=td)
        carga.append(dict(tarimas_dia=td, uso_zorro=a["uso_pasillo_pct"][0], uso_ubicajc=b["uso_pasillo_pct"][0],
                          espera_zorro=a["espera_min"][0], espera_ubicajc=b["espera_min"][0],
                          p95_zorro=a["p95_ciclo_min"][0], p95_ubicajc=b["p95_ciclo_min"][0]))
    return dict(fantasma=fantasma, carga=carga)


def revisar():
    z = simular("zorro", 1, p_fantasma=0.0)
    assert z["fantasma_pct"] == 0 and z["no_encontrada_dia"] == 0, "sin fantasmas no debe haber búsquedas"
    a, b = replicas("zorro", 20), replicas("ubicajc", 20)
    assert b["fefo_mal_pct"][0] < a["fefo_mal_pct"][0], "UbicaJC debe cumplir mejor FEFO"
    assert a["sin_lugar"][0] < 1, "la cámara no debe saturarse con estos supuestos"
    print("pruebas: OK")


if __name__ == "__main__":
    if "--check" in sys.argv:
        revisar()
        sys.exit()
    aqui = os.path.dirname(os.path.abspath(__file__))
    zorro, ubica = replicas("zorro", 100), replicas("ubicajc", 100)
    sens = sensibilidad()
    with open(os.path.join(aqui, "resultados.json"), "w", encoding="utf-8") as f:
        json.dump(dict(supuestos=SUPUESTOS, zorro=zorro, ubicajc=ubica, sensibilidad=sens), f, indent=1)
    for k in zorro:
        print(f"{k:20s} zorro {zorro[k][0]:8.2f}  ubicajc {ubica[k][0]:8.2f}")
