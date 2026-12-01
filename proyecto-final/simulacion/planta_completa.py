"""Gemelo digital de la planta de Carnes JC (simulado, con supuestos): recepción -> corte -> vacío
-> embalaje -> 6 cámaras -> andén. Parte de lo observado: 2 camiones al día con 120 canales en total.

Escenarios acumulativos:
  S0 Hoy                      captura triple en recepción, Zorro en cámaras
  S1 + Escáner en recepción   la captura baja ~25% (el personal estimó +33% de capacidad)
  S2 + UbicaJC                doble escaneo, acomodo FEFO, menos ubicaciones fantasma
  S3 + Portal RFID            registro automático en la cortina de cada cámara
Todo resultado es SIMULADO. Los supuestos de cada valor están en SUP con su fuente.

Uso: python planta_completa.py [--check]
"""
import json
import os
import random
import statistics as st
import sys

import simpy

_CFG = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "config", "camaras.json"), encoding="utf-8"))

# Fuente: obs = observado en visita o plano; sup = supuesto propio sin medir.
SUP = dict(
    canales_dia=120, camiones_recepcion=2,               # obs (confirmado por el equipo)
    lineas_descarga=3, descarga_s=75,                    # obs plano: 3 líneas de canaleras; tiempo sup
    captura_s=60, captura_escaner_s=45, validacion_s=20, # sup; el -25% sale de "+33% de capacidad" (obs del personal)
    corte_lineas=2, corte_min=11,                        # obs: 2 líneas en uso; tiempo sup
    bolsas_canal=24, vacio_bolsas_min=4,                 # sup; Super Vac 3/min (20 s) + Smart Vac 1/min (1 min) = 4/min (obs)
    kg_canal=250, rendimiento=0.70, kg_tarima=800,       # sup: canal bovino, cortes empacados, tarima de ~800 kg
    embalaje_min=8,                                      # sup
    prop_congelado=0.60,                                 # sup
    camaras={k: (c["racks"], c["tipo"]) for k, c in _CFG["camaras"].items()},   # obs plano: config/camaras.json
    niveles=_CFG["niveles"], tarimas_nivel=_CFG["tarimas_por_nivel"],            # obs (relatado por el personal)
    transito_s={"C1": 60, "C2": 75, "C3A": 90, "C3B": 105, "C4": 120, "C5": 150},  # sup
    estancia_dias={"cong": 45, "fresco": 10}, vida_dias={"cong": 365, "fresco": 28},  # sup
    camiones_salida=3, montacargas=2, skus=8,            # montacargas obs; camiones salida sup
    velocidad_m_s=1.2, puerta_m=5.0, modulo_m=2.8, elevacion_s=12, maniobra_s=30,     # sup
    p_fantasma=0.15, busqueda_media_min=10, p_no_encontrada=0.15,                      # sup (el personal confirmó que ocurre)
    cumpl_doble_escaneo=0.90, cumpl_rfid=0.97, lectura_rfid=0.80,                      # sup
    escaneo_s=15, escaneo_rfid_s=3,                                                    # sup
    salida_por_caducidad=True,  # diseño UbicaJC: surtir la que caduca primero (FEFO) aunque esté lejos; hoy se supone la más cercana
    acomodo_caducidad=("cong", "fresco"),  # diseño: dónde se acomoda por caducidad (lejos lo que caduca después); el resto, al hueco más cercano
    horas_dia=16, dias=8, calentamiento=2,
)
ESCENARIOS = ("S0", "S1", "S2", "S3")
NOMBRES = {"S0": "Hoy", "S1": "+ Escáner en recepción", "S2": "+ UbicaJC en cámaras", "S3": "+ Portal RFID"}


def planta(esc, semilla, log=None, **cambios):
    p = {**SUP, **cambios}
    rng = random.Random(semilla)
    env = simpy.Environment()
    dia_s = p["horas_dia"] * 3600.0
    t_ini = p["calentamiento"] * dia_s
    ubica = esc in ("S2", "S3")
    cap_s = p["captura_s"] if esc == "S0" else p["captura_escaner_s"]
    cumpl = p["cumpl_doble_escaneo"]
    if esc == "S3":
        cumpl = p["lectura_rfid"] * p["cumpl_rfid"] + (1 - p["lectura_rfid"]) * cumpl
    pg = p["p_fantasma"] * (1 - cumpl) if ubica else p["p_fantasma"]

    R = dict(descarga=simpy.Resource(env, p["lineas_descarga"]), captura=simpy.Resource(env, 1),
             validacion=simpy.Resource(env, 1), corte=simpy.Resource(env, p["corte_lineas"]),
             vacio=simpy.Resource(env, 1), embalaje=simpy.Resource(env, 1))
    cap = dict(descarga=p["lineas_descarga"], captura=1, validacion=1, corte=p["corte_lineas"], vacio=1, embalaje=1)
    mc = simpy.Resource(env, p["montacargas"])
    cams = {}
    for nombre, (racks, tipo) in p["camaras"].items():
        pos = [(r, n, s) for r in range(racks) for n in range(p["niveles"]) for s in range(p["tarimas_nivel"])]
        cams[nombre] = dict(tipo=tipo, libres=set(pos), stock={}, pasillo=simpy.Resource(env, 1), total=len(pos))

    uso = {k: 0.0 for k in R}
    uso["montacargas"] = 0.0
    m = dict(recepcion=[], fuera=[], carga=[], busq_s=0.0, cola=0, cola_max=0, tarimas=0, canales=0, no_encontrada=0)
    masa = [0.0]
    ids = iter(range(10 ** 9))
    medir = lambda: env.now >= t_ini

    def reg(tipo, ident, etapa, **x):
        if log is not None:
            log.append(dict(t=round(env.now / 60, 2), tipo=tipo, id=ident, etapa=etapa, **x))

    def servir(estacion, seg):
        with R[estacion].request() as r:
            yield r
            yield env.timeout(seg)
            if medir():
                uso[estacion] += seg

    def d(pos):
        return p["puerta_m"] + (pos[0] // 2) * p["modulo_m"]

    def t_tarea(pos, extra=0.0):
        return 2 * d(pos) / p["velocidad_m_s"] + p["elevacion_s"] * pos[1] + p["maniobra_s"] + extra

    def escaneo():
        if esc in ("S0", "S1"):
            return 0.0
        if esc == "S3" and rng.random() < p["lectura_rfid"]:
            return p["escaneo_rfid_s"]
        return p["escaneo_s"]

    # --- inventario inicial por la ley de Little: ocupación = flujo x estancia / capacidad
    pal_dia = p["canales_dia"] * p["kg_canal"] * p["rendimiento"] / p["kg_tarima"]
    for tipo, frac in (("cong", p["prop_congelado"]), ("fresco", 1 - p["prop_congelado"])):
        mis = [c for c in cams.values() if c["tipo"] == tipo]
        n = min(int(pal_dia * frac * p["estancia_dias"][tipo]), int(0.9 * sum(c["total"] for c in mis)))
        for _ in range(n):
            c = rng.choice([x for x in mis if x["libres"]])
            pos = rng.choice(sorted(c["libres"]))
            c["libres"].discard(pos)
            c["stock"][pos] = (rng.randrange(p["skus"]), rng.uniform(0.2, 1.0) * p["vida_dias"][tipo])

    def canal():
        i = next(ids)
        t0 = env.now
        reg("canal", i, "recepcion")
        yield from servir("descarga", p["descarga_s"] * rng.uniform(.8, 1.2))
        yield from servir("captura", cap_s * rng.uniform(.8, 1.2))
        yield from servir("validacion", p["validacion_s"] * rng.uniform(.8, 1.2))
        if medir():
            m["recepcion"].append((env.now - t0) / 60)
            m["canales"] += 1
        reg("canal", i, "corte")
        yield from servir("corte", p["corte_min"] * 60 * rng.uniform(.8, 1.2))
        reg("canal", i, "vacio")
        yield from servir("vacio", p["bolsas_canal"] / p["vacio_bolsas_min"] * 60)
        masa[0] += p["kg_canal"] * p["rendimiento"]
        while masa[0] >= p["kg_tarima"]:
            masa[0] -= p["kg_tarima"]
            env.process(tarima())

    def tarima():
        i = next(ids)
        tipo = "cong" if rng.random() < p["prop_congelado"] else "fresco"
        reg("tarima", i, "embalaje", producto=tipo)
        yield from servir("embalaje", p["embalaje_min"] * 60)
        t_listo = env.now
        m["cola"] += 1
        m["cola_max"] = max(m["cola_max"], m["cola"])
        reg("tarima", i, "espera", producto=tipo)
        with mc.request() as r:
            yield r
            t_mc = env.now
            opciones = [(n, c) for n, c in cams.items() if c["tipo"] == tipo and c["libres"]]
            if opciones:
                nombre, c = min(opciones, key=lambda x: p["transito_s"][x[0]])
                yield env.timeout(p["transito_s"][nombre])
                with c["pasillo"].request() as a:
                    yield a
                    caduca = env.now / dia_s + rng.uniform(0.5, 1.0) * p["vida_dias"][tipo]
                    if ubica and tipo in p["acomodo_caducidad"]:
                        med = st.median(v[1] for v in c["stock"].values()) if c["stock"] else caduca
                        sg = 1 if caduca < med else -1
                    else:
                        sg = 1
                    if c["libres"]:  # otro montacargas pudo llenar la cámara mientras este viajaba
                        pos = min(c["libres"], key=lambda x: (sg * d(x), x[1]))
                        c["libres"].discard(pos)
                        c["stock"][pos] = (rng.randrange(p["skus"]), caduca)
                        yield env.timeout(t_tarea(pos, escaneo()))
                        reg("tarima", i, "camara", cam=nombre, pos=list(pos), producto=tipo)
                yield env.timeout(p["transito_s"][nombre])
            if medir():
                uso["montacargas"] += env.now - t_mc
        m["cola"] -= 1
        if medir():
            m["fuera"].append((env.now - t_listo) / 60)
            m["tarimas"] += 1

    def salida(camion):
        tipo = "cong" if rng.random() < p["prop_congelado"] else "fresco"
        sku = rng.randrange(p["skus"])
        with mc.request() as r:
            yield r
            t_mc = env.now
            cand = [(n, x) for n, c in cams.items() if c["tipo"] == tipo for x, v in c["stock"].items() if v[0] == sku]
            if cand:
                if ubica and p["salida_por_caducidad"]:
                    cand.sort(key=lambda nx: cams[nx[0]]["stock"][nx[1]][1])
                else:
                    cand.sort(key=lambda nx: (p["transito_s"][nx[0]] + d(nx[1]), nx[1][1]))
                nombre, pos = cand[0]
                c = cams[nombre]
                extra = 0.0
                yield env.timeout(p["transito_s"][nombre])
                with c["pasillo"].request() as a:
                    yield a
                    if rng.random() < pg:
                        extra = rng.expovariate(1 / (p["busqueda_media_min"] * 60))
                        reg("busqueda", next(ids), "camara", cam=nombre, min=round(extra / 60, 1))
                        if rng.random() < p["p_no_encontrada"] and len(cand) > 1:
                            yield env.timeout(t_tarea(pos) / 2)
                            nombre, pos = cand[1]
                            c = cams[nombre]
                            if medir():
                                m["no_encontrada"] += 1
                    yield env.timeout(t_tarea(pos, extra + escaneo()))
                    c["stock"].pop(pos, None)
                    c["libres"].add(pos)
                    if medir():
                        m["busq_s"] += extra
                yield env.timeout(p["transito_s"][nombre])
                reg("tarima", next(ids), "anden", cam=nombre)
            if medir():
                uso["montacargas"] += env.now - t_mc
        camion["hechas"] += 1
        if camion["hechas"] == camion["total"] and medir():
            m["carga"].append((env.now - camion["inicio"]) / 60)

    def camiones_recepcion():
        por = p["canales_dia"] // p["camiones_recepcion"]
        for dia in range(p["dias"]):
            for k in range(p["camiones_recepcion"]):
                inicio = dia * dia_s + (0.5 + k * (p["horas_dia"] / p["camiones_recepcion"])) * 3600
                if inicio > env.now:
                    yield env.timeout(inicio - env.now)
                for _ in range(por):
                    env.process(canal())

    def despacho():
        por = max(1, round(pal_dia / p["camiones_salida"]))
        for dia in range(p["dias"]):
            for k in range(p["camiones_salida"]):
                inicio = dia * dia_s + (k + 1) * dia_s / (p["camiones_salida"] + 1)
                if inicio > env.now:
                    yield env.timeout(inicio - env.now)
                camion = dict(total=por, hechas=0, inicio=env.now)
                for _ in range(por):
                    env.process(salida(camion))
                    yield env.timeout(rng.uniform(0, 1800) / por)

    env.process(camiones_recepcion())
    env.process(despacho())
    env.run(until=p["dias"] * dia_s)
    dm = p["dias"] - p["calentamiento"]
    rec, fu = sorted(m["recepcion"]), sorted(m["fuera"])
    pct = lambda lst, q: lst[int(q * (len(lst) - 1))] if lst else float("nan")
    out = dict(recepcion_min=st.mean(rec), recepcion_p95_min=pct(rec, .95),
               fuera_min=st.mean(fu) if fu else float("nan"), fuera_p95_min=pct(fu, .95), cola_max=m["cola_max"],
               carga_camion_min=st.mean(m["carga"]) if m["carga"] else float("nan"),
               busqueda_min_dia=m["busq_s"] / 60 / dm, tarimas_dia=m["tarimas"] / dm, canales_dia=m["canales"] / dm,
               capturas_por_canal=3 if esc == "S0" else 1,
               uso_montacargas_pct=100 * uso["montacargas"] / (p["montacargas"] * dm * dia_s))
    for k in R:
        out[f"uso_{k}_pct"] = 100 * uso[k] / (cap[k] * dm * dia_s)
    return out


def replicas(esc, n=40, **cambios):
    xs = [planta(esc, 3000 + i, **cambios) for i in range(n)]
    return {k: (st.mean(x[k] for x in xs), 1.96 * st.stdev(x[k] for x in xs) / n ** .5) for k in xs[0]}


def revisar():
    a = planta("S0", 1, p_fantasma=0.0)
    assert a["busqueda_min_dia"] == 0, "sin fantasmas no hay búsqueda"
    assert 100 < a["canales_dia"] <= 125, "deben procesarse ~120 canales por día"
    assert 22 < a["tarimas_dia"] < 30, "~26 tarimas por día con estos supuestos"
    assert planta("S1", 1)["recepcion_min"] < planta("S0", 1)["recepcion_min"], "el escáner debe acelerar recepción"
    print("pruebas planta completa: OK")


if __name__ == "__main__":
    if "--check" in sys.argv:
        revisar()
        sys.exit()
    aqui = os.path.dirname(os.path.abspath(__file__))
    out = dict(supuestos={k: v for k, v in SUP.items()}, nombres=NOMBRES,
               base={e: replicas(e, 60) for e in ESCENARIOS}, sens_fantasma=[], sens_kg=[], sens_bolsas=[])
    for pg in (0.05, 0.08, 0.10, 0.12, 0.15, 0.20, 0.30):  # puntos densos alrededor del equilibrio de la carga de camión
        out["sens_fantasma"].append(dict(p=pg, **{e: replicas(e, 30, p_fantasma=pg) for e in ESCENARIOS}))
    # Separar lo que cuesta ubicar y escanear de lo que cuesta surtir por caducidad (FEFO): hoy se supone la más cercana.
    out["descomposicion"] = [dict(p=pg, **{f"{e}_sin_fefo": replicas(e, 30, p_fantasma=pg, salida_por_caducidad=False) for e in ("S2", "S3")})
                             for pg in (0.05, 0.15)]
    for kg in (500, 800, 1000):
        out["sens_kg"].append(dict(kg=kg, **{e: replicas(e, 30, kg_tarima=kg) for e in ("S0", "S3")}))
    for b in (16, 24, 32, 40):
        out["sens_bolsas"].append(dict(bolsas=b, S0=replicas("S0", 20, bolsas_canal=b)))
    json.dump(out, open(os.path.join(aqui, "planta_completa_resultados.json"), "w", encoding="utf-8"), indent=1)
    for e in ESCENARIOS:
        b = out["base"][e]
        print(f"{e} {NOMBRES[e]:24s} recep {b['recepcion_min'][0]:5.1f} (p95 {b['recepcion_p95_min'][0]:5.1f}) fuera {b['fuera_min'][0]:5.1f} "
              f"(p95 {b['fuera_p95_min'][0]:5.1f}) carga {b['carga_camion_min'][0]:5.1f} busq {b['busqueda_min_dia'][0]:5.1f} "
              f"mc {b['uso_montacargas_pct'][0]:4.1f}% vacío {b['uso_vacio_pct'][0]:4.1f}% corte {b['uso_corte_pct'][0]:4.1f}% tar/d {b['tarimas_dia'][0]:4.1f}")
