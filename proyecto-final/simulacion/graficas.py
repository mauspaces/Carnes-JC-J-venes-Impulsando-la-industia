"""Genera las figuras y resultados.md a partir de resultados.json (salida de simulacion.py)."""
import json, os
from estilo import plt, HOY, UBICA, NEUTRO, TINTA2, titulo, nota, etiqueta_final

aqui = os.path.dirname(os.path.abspath(__file__))
d = json.load(open(os.path.join(aqui, "resultados.json"), encoding="utf-8"))
S, Z, U = d["supuestos"], d["zorro"], d["ubicajc"]
F, C = d["sensibilidad"]["fantasma"], d["sensibilidad"]["carga"]

def fig1():
    fig, ax = plt.subplots(1, 2, figsize=(10, 3.9))
    pgs = sorted({r["p_fantasma"] for r in F})
    xs = [x * 100 for x in pgs]
    serie = lambda campo, busq: [r[campo] for r in F if r["busqueda_min"] == busq]
    for campo, color, nombre in (("busqueda_dia_zorro", HOY, "Zorro hoy"), ("busqueda_dia_ubicajc", UBICA, "UbicaJC")):
        ax[0].fill_between(xs, serie(campo, 5), serie(campo, 20), color=color, alpha=.12, lw=0)
        y = serie(campo, 10)
        ax[0].plot(xs, y, color=color, label=nombre)
        etiqueta_final(ax[0], xs[-1], y[-1], f"{nombre}: {y[-1]:.0f} min", color)
    titulo(ax[0], "Tiempo perdido buscando tarimas", "min por día en una cámara · banda: búsqueda media de 5 a 20 min")
    ax[0].set_xlabel("Ubicaciones que no coinciden (% de las salidas)")
    ax[0].legend(loc="upper left")
    for campo, color, nombre in (("p95_zorro", HOY, "Zorro hoy"), ("p95_ubicajc", UBICA, "UbicaJC")):
        y = serie(campo, 10)
        ax[1].plot(xs, y, color=color, label=nombre)
        etiqueta_final(ax[1], xs[-1], y[-1], f"{y[-1]:.0f} min", color)
    titulo(ax[1], "El peor 5 % de las salidas", "min por salida (percentil 95), búsqueda media de 10 min")
    ax[1].set_xlabel("Ubicaciones que no coinciden (% de las salidas)")
    ax[1].legend(loc="upper left")
    for a in ax:
        a.set_xlim(xs[0] - 1, xs[-1] + 9); a.set_ylim(bottom=0); a.set_xticks(xs)
    nota(fig); fig.tight_layout(rect=(0, .03, 1, 1)); fig.savefig(os.path.join(aqui, "figuras", "fig1_fantasmas.png")); plt.close(fig)

def fig2():
    fig, ax = plt.subplots(figsize=(6.4, 3.6))
    x = [r["tarimas_dia"] for r in C]
    for campo, color, nombre in (("uso_zorro", HOY, "Zorro hoy"), ("uso_ubicajc", UBICA, "UbicaJC")):
        y = [r[campo] for r in C]
        ax.plot(x, y, color=color, label=nombre)
        etiqueta_final(ax, x[-1], y[-1], f"{y[-1]:.0f} %", color)
    ax.axhline(80, color=NEUTRO, lw=1, ls=(0, (4, 3)))
    ax.text(x[0], 82, "zona de congestión (80 %)", fontsize=8, color=TINTA2)
    ax.set(xlabel="Tarimas por día que mueve la cámara", ylim=(0, 100), xlim=(x[0] - 5, x[-1] + 22))
    titulo(ax, "El pasillo de una cámara no es el cuello de botella", "% del tiempo que el pasillo está ocupado")
    ax.legend(loc="center left")
    nota(fig); fig.tight_layout(rect=(0, .03, 1, 1)); fig.savefig(os.path.join(aqui, "figuras", "fig2_carga_pasillo.png")); plt.close(fig)

fig1(); fig2()

def f(x, n=1): return f"{x:.{n}f}"
base = lambda k: (f(Z[k][0], 2), f(U[k][0], 2))
md = ["# Resultados de la simulación (SIMULADOS, no medidos)", "",
      "> Todos los resultados salen de un modelo con supuestos propios del equipo. No son mediciones de la planta ni de un piloto. "
      "Los supuestos y sus fuentes están en `simulacion.py` (diccionario `SUPUESTOS`). 100 réplicas por escenario; ± es el intervalo del 95% de la media.", "",
      "## Qué se modela", "",
      "Una cámara de congelado de 16 racks x 5 niveles x 3 tarimas (240 posiciones), 2 montacargas y un solo pasillo central. "
      f"Entran y salen {S['tarimas_dia']} tarimas por día operativo ({S['horas_dia']} h). **Zorro hoy:** acomodo en el primer hueco cercano, el sistema indica mal "
      f"el lugar en {S['p_fantasma']*100:.0f}% de las salidas y, cuando eso pasa, hay una búsqueda de ~{S['busqueda_media_min']} min. "
      f"**UbicaJC:** doble escaneo (evita {S['cumplimiento_doble_escaneo']*100:.0f}% de esos errores, con +{S['escaneo_extra_s']} s por movimiento) y acomodo que deja al frente lo que caduca antes.", "",
      "## Escenario base", "", "| Indicador | Zorro hoy | UbicaJC |", "|---|---|---|"]
for k, nombre in (("ciclo_min", "Tiempo medio de una salida (min)"), ("p95_ciclo_min", "Peor 5% de las salidas (min)"),
                  ("busqueda_min_dia", "Minutos de búsqueda por día"), ("fantasma_pct", "Salidas con ubicación errónea (%)"),
                  ("no_encontrada_dia", "Tarimas 'no encontradas' por día"), ("uso_pasillo_pct", "Pasillo ocupado (%)")):
    md.append(f"| {nombre} | {Z[k][0]:.2f} ± {Z[k][1]:.2f} | {U[k][0]:.2f} ± {U[k][1]:.2f} |")
md += ["", "## Lo que dice el modelo", "",
       f"1. **El promedio mejora poco; la cola mejora mucho.** El tiempo medio de una salida baja de {Z['ciclo_min'][0]:.2f} a {U['ciclo_min'][0]:.2f} min, pero el peor 5% baja de "
       f"{Z['p95_ciclo_min'][0]:.1f} a {U['p95_ciclo_min'][0]:.1f} min. El beneficio está en evitar las búsquedas largas, no en acelerar las normales.",
       "2. **Cuando el problema es leve, UbicaJC puede costar más de lo que ahorra.** Con 5% de errores y búsquedas de 5 min, el doble escaneo y el acomodo al fondo hacen el ciclo medio un poco peor "
       "(ver tabla de sensibilidad). El sistema conviene cuando las ubicaciones fantasma son frecuentes o cada una cuesta tiempo. Medir esas dos cifras en la planta es lo primero que haría el piloto.",
       "3. **El pasillo de una cámara no es el cuello de botella** (ni con 180 tarimas al día, 5 veces lo supuesto). Si hay cuellos, hay que buscarlos aguas arriba (por ejemplo, la captura manual en recepción), "
       "que este modelo todavía no incluye.",
       "4. **La regla FEFO (primero en caducar, primero en salir) no se reporta como resultado**: el 'incumplimiento' de Zorro en el modelo (98%) viene de suponer que se saca la tarima más cercana. "
       "Es una propiedad del diseño de UbicaJC, no una medición.", "",
       "## Sensibilidad: ubicaciones fantasma", "",
       "| % fantasma | Búsqueda media (min) | Búsqueda por día, Zorro (min) | UbicaJC (min) | Peor 5%, Zorro (min) | UbicaJC (min) | Ciclo medio, Zorro | UbicaJC |", "|---|---|---|---|---|---|---|---|"]
for r in F:
    md.append(f"| {r['p_fantasma']*100:.0f} | {r['busqueda_min']} | {r['busqueda_dia_zorro']:.1f} | {r['busqueda_dia_ubicajc']:.1f} | {r['p95_zorro']:.1f} | {r['p95_ubicajc']:.1f} | {r['ciclo_zorro']:.2f} | {r['ciclo_ubicajc']:.2f} |")
md += ["", "## Sensibilidad: carga de la cámara", "", "| Tarimas/día | Pasillo ocupado Zorro (%) | UbicaJC (%) | Espera Zorro (min) | UbicaJC (min) | Peor 5% Zorro | UbicaJC |", "|---|---|---|---|---|---|---|"]
for r in C:
    md.append(f"| {r['tarimas_dia']} | {r['uso_zorro']:.1f} | {r['uso_ubicajc']:.1f} | {r['espera_zorro']:.2f} | {r['espera_ubicajc']:.2f} | {r['p95_zorro']:.1f} | {r['p95_ubicajc']:.1f} |")
md += ["", "![Figura 1](figuras/fig1_fantasmas.png)", "", "![Figura 2](figuras/fig2_carga_pasillo.png)", "",
       "## Limitaciones", "",
       "- Una sola cámara de 16 racks; no incluye recepción, corte ni embalaje.",
       "- No modela caducidad real ni mermas en pesos; no hay datos para calibrarlas.",
       "- Los parámetros de velocidad, tiempos de maniobra y tamaño de módulo son supuestos de ingeniería sin medir.",
       "- Se supone que el doble escaneo evita 90% de los errores; ese cumplimiento solo se conoce con un piloto.",
       "- Los resultados no deben citarse como mediciones. Sirven para decidir qué medir y qué tan grande tendría que ser el problema para justificar el sistema."]
open(os.path.join(aqui, "resultados.md"), "w", encoding="utf-8").write("\n".join(md) + "\n")
print("listo")
