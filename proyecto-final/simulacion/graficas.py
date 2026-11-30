"""Genera las figuras y resultados.md a partir de resultados.json (salida de simulacion.py)."""
import json, os
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt

aqui = os.path.dirname(os.path.abspath(__file__))
d = json.load(open(os.path.join(aqui, "resultados.json"), encoding="utf-8"))
S, Z, U = d["supuestos"], d["zorro"], d["ubicajc"]
F, C = d["sensibilidad"]["fantasma"], d["sensibilidad"]["carga"]
ROJO, GRIS = "#AB1A2D", "#6B6B6B"
plt.rcParams.update({"font.size": 10, "axes.spines.top": False, "axes.spines.right": False, "axes.grid": True, "grid.alpha": .25})

def fig1():
    fig, ax = plt.subplots(1, 2, figsize=(10, 3.8))
    pgs = sorted({r["p_fantasma"] for r in F})
    for busq, ls in ((5, ":"), (10, "-"), (20, "--")):
        z = [r["busqueda_dia_zorro"] for r in F if r["busqueda_min"] == busq]
        u = [r["busqueda_dia_ubicajc"] for r in F if r["busqueda_min"] == busq]
        ax[0].plot([x * 100 for x in pgs], z, ls, color=GRIS, marker="o", label=f"Zorro, búsqueda media {busq} min")
        ax[0].plot([x * 100 for x in pgs], u, ls, color=ROJO, marker="o", label=f"UbicaJC, {busq} min")
    ax[0].set(xlabel="Ubicaciones fantasma (% de las salidas)", ylabel="Minutos de búsqueda por día, por cámara", title="Tiempo perdido buscando")
    ax[0].legend(fontsize=7)
    z = [r["p95_zorro"] for r in F if r["busqueda_min"] == 10]; u = [r["p95_ubicajc"] for r in F if r["busqueda_min"] == 10]
    ax[1].plot([x * 100 for x in pgs], z, color=GRIS, marker="o", label="Zorro hoy")
    ax[1].plot([x * 100 for x in pgs], u, color=ROJO, marker="o", label="UbicaJC")
    ax[1].set(xlabel="Ubicaciones fantasma (% de las salidas)", ylabel="Minutos, percentil 95 de una salida", title="El peor 5% de las salidas (búsqueda media 10 min)")
    ax[1].legend()
    fig.tight_layout(); fig.savefig(os.path.join(aqui, "figuras", "fig1_fantasmas.png"), dpi=160); plt.close(fig)

def fig2():
    fig, ax = plt.subplots(figsize=(5.2, 3.8))
    x = [r["tarimas_dia"] for r in C]
    ax.plot(x, [r["uso_zorro"] for r in C], color=GRIS, marker="o", label="Zorro hoy")
    ax.plot(x, [r["uso_ubicajc"] for r in C], color=ROJO, marker="o", label="UbicaJC")
    ax.axhline(80, color="k", lw=.8, ls="--"); ax.text(x[0], 82, "zona de congestión (80%)", fontsize=8)
    ax.set(xlabel="Tarimas por día que mueve la cámara", ylabel="% del tiempo que el pasillo está ocupado", ylim=(0, 100), title="El pasillo no es el cuello de botella")
    ax.legend(); fig.tight_layout(); fig.savefig(os.path.join(aqui, "figuras", "fig2_carga_pasillo.png"), dpi=160); plt.close(fig)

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
