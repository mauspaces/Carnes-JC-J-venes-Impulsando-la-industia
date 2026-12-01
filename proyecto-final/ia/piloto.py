"""Usa el modelo con datos del piloto: un CSV por día exportado por el sistema de inventario (CONTRATO-PILOTO.md).

Entrena el Isolation Forest con todos los días anteriores al último y arma la lista de conteo del último día con el
mismo formato que salida_ui.json, marcada origen_datos = "piloto". Solo biblioteca estándar.

    python proyecto-final/ia/piloto.py carpeta_con_csv/            # escribe carpeta_con_csv/salida_piloto.json
"""
import argparse
import csv
import json
import re
from pathlib import Path

import modelo

COLUMNAS = ["posicion", "sku", "dias_sin_mover", "fefo_saltada", "captura_manual", "nocturno", "espera_h",
            "reportes_rack_7d", "reportes_posicion_14d", "portal_sin_orden"]
POSICION = re.compile(r"^(C1|C2|C3A|C3B|C4|C5)-R\d{2}-N[1-5]$")
FECHA = re.compile(r"posiciones-(\d{4}-\d{2}-\d{2})\.csv$")


def leer_dia(ruta):
    """Devuelve (filas, posiciones que el portal vio salir sin orden). Error con número de línea si algo no cuadra."""
    filas, portal = {}, set()
    with open(ruta, encoding="utf-8", newline="") as f:
        lector = csv.DictReader(f)
        faltan = set(COLUMNAS) - set(lector.fieldnames or [])
        if faltan:
            raise ValueError(f"{ruta.name}: faltan columnas {sorted(faltan)}")
        for n, r in enumerate(lector, start=2):
            try:
                if not POSICION.match(r["posicion"]):
                    raise ValueError(f"posición '{r['posicion']}' no válida")
                filas[r["posicion"]] = {"sku": r["sku"], "dias_sin_mover": float(r["dias_sin_mover"]),
                                        "fefo_saltada": int(r["fefo_saltada"]), "captura_manual": int(r["captura_manual"]),
                                        "nocturno": int(r["nocturno"]), "espera_h": float(r["espera_h"]),
                                        "reportes_rack_7d": int(r["reportes_rack_7d"]), "reportes_posicion_14d": int(r["reportes_posicion_14d"])}
                if int(r["portal_sin_orden"]):
                    portal.add(r["posicion"])
            except (ValueError, KeyError) as err:
                raise ValueError(f"{ruta.name}, línea {n}: {err}") from None
    return filas, portal


def exportar_dia(filas, ruta, portal=()):
    with open(ruta, "w", encoding="utf-8", newline="") as f:
        w = csv.writer(f)
        w.writerow(COLUMNAS)
        for k, x in sorted(filas.items()):
            w.writerow([k] + [x[c] for c in COLUMNAS[1:-1]] + [int(k in portal)])


def analizar(carpeta, conteos=10, sup=modelo.SUPUESTOS):
    dias = sorted((FECHA.search(p.name).group(1), p) for p in Path(carpeta).glob("posiciones-*.csv") if FECHA.search(p.name))
    if len(dias) < 2:
        raise ValueError("se necesitan al menos 2 días: los anteriores entrenan y el último se analiza")
    X = []
    for _, p in dias[:-1]:
        X += list(modelo.variables_desde_filas(leer_dia(p)[0]).values())
    bosque = modelo.IsolationForest(sup["arboles"], sup["muestra_arbol"], 0).entrenar(X)
    filas, portal = leer_dia(dias[-1][1])
    hoy, ia = modelo.lista_de_conteo(modelo.variables_desde_filas(filas), bosque, sorted(portal), conteos)
    return {"origen_datos": "piloto", "version_modelo": modelo.version_modelo(sup), "dia_analizado": dias[-1][0],
            "dias_entrenamiento": len(dias) - 1, "posiciones_evaluadas": len(filas),
            "nota": "Datos del piloto. Comparar la lista contra el conteo real antes de confiar en el modelo.",
            "conteo_de_hoy": hoy, "sugerencias_ia": ia,
            "lotes_en_riesgo": []}  # shortcut: requiere historial de salidas y caducidades; se agrega cuando el piloto lo exporte


def main():
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("carpeta", type=Path)
    ap.add_argument("--conteos", type=int, default=10)
    a = ap.parse_args()
    o = analizar(a.carpeta, a.conteos)
    (a.carpeta / "salida_piloto.json").write_text(json.dumps(o, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"{o['dia_analizado']}: {len(o['conteo_de_hoy'])} posiciones a contar; entrenado con {o['dias_entrenamiento']} días")


if __name__ == "__main__":
    main()
