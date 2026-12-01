"""¿Qué tan confiable es la dirección (entrada/salida) de un portal RFID? Monte Carlo, datos sintéticos.

Cada tarima cruza la cortina alternando entrada y salida. Cada antena lee un cruce con probabilidad p.
- Un lector: el puente alterna la dirección por tarima (lo que hace hoy puente.py). Un cruce no leído
  deja la alternancia invertida y los cruces siguientes se registran al revés hasta que otro se pierda.
- Dos antenas (exterior e interior): la dirección sale del orden de lectura si ambas leen; si solo lee
  una, el cruce se registra sin dirección y se manda a revisión (no se adivina).

Uso:  python portal/analisis/direccion.py   -> escribe resultados.json y resultados.md junto a este archivo
"""
import json
import random
from pathlib import Path

PROBS = (0.62, 0.80, 0.90, 0.97, 0.99)   # 0.62 y 0.97: lectura reportada en carne fresca y en enlatado [Laniel y Émond, 2010]
TARIMAS, CRUCES = 2000, 10


def simular(p, semilla=7, tarimas=TARIMAS, cruces=CRUCES):
    rnd = random.Random(semilla)
    uno = dict(correcta=0, invertida=0, perdida=0)
    dos = dict(correcta=0, invertida=0, revision=0, perdida=0)
    for _ in range(tarimas):
        dentro_puente = False                    # lo que cree el puente con un lector
        for k in range(cruces):
            real = "entrada" if k % 2 == 0 else "salida"
            # un lector
            if rnd.random() < p:
                inferida = "salida" if dentro_puente else "entrada"
                dentro_puente = inferida == "entrada"
                uno["correcta" if inferida == real else "invertida"] += 1
            else:
                uno["perdida"] += 1
            # dos antenas
            a, b = rnd.random() < p, rnd.random() < p
            if a and b:
                dos["correcta"] += 1
            elif a or b:
                dos["revision"] += 1
            else:
                dos["perdida"] += 1
    total = tarimas * cruces
    pct = lambda d: {k: round(100 * v / total, 1) for k, v in d.items()}
    return {"p": p, "un_lector": pct(uno), "dos_antenas": pct(dos)}


def main():
    res = {"supuestos": {"tarimas": TARIMAS, "cruces_por_tarima": CRUCES, "semilla": 7,
                         "nota": "Sintético. p = probabilidad de que una antena lea un cruce; antenas independientes."},
           "resultados": [simular(p) for p in PROBS]}
    aqui = Path(__file__).resolve().parent
    (aqui / "resultados.json").write_text(json.dumps(res, ensure_ascii=False, indent=1), encoding="utf-8")
    md = ["# Dirección del portal RFID: un lector contra dos antenas (SIMULADO)", "",
          f"{TARIMAS} tarimas × {CRUCES} cruces alternados; cada antena lee un cruce con probabilidad p. "
          "% de todos los cruces reales.", "",
          "| p (lectura por antena) | Un lector: dirección correcta | Un lector: **dirección invertida** | Un lector: no leído "
          "| Dos antenas: correcta | Dos antenas: invertida | Dos antenas: a revisión | Dos antenas: no leído |",
          "|---|---|---|---|---|---|---|---|"]
    for r in res["resultados"]:
        u, d = r["un_lector"], r["dos_antenas"]
        md.append(f"| {r['p']:.2f} | {u['correcta']} | {u['invertida']} | {u['perdida']} | {d['correcta']} | {d['invertida']} | {d['revision']} | {d['perdida']} |")
    md += ["", "Lectura: con un lector, cada cruce perdido invierte la dirección de los siguientes de esa tarima, sin aviso. "
           "Con dos antenas nunca se registra una dirección al revés: lo dudoso va a revisión. "
           "Por eso la dirección inferida es una hipótesis y el inventario solo cambia con el escaneo de posición.",
           "", "Valores de p de referencia: 0.62 y 0.97, tasas de lectura reportadas para carne fresca y enlatado en carga "
           "refrigerada (Laniel y Émond, 2010). La tasa real en Carnes JC se mide en el piloto."]
    (aqui / "resultados.md").write_text("\n".join(md) + "\n", encoding="utf-8")
    print("\n".join(md[4:4 + 2 + len(PROBS)]))


if __name__ == "__main__":
    main()
