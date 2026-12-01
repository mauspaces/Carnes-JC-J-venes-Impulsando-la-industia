"""Figuras, tablas (resultados_planta.md) y datos de animación a partir de planta_completa_resultados.json."""
import json, os
from estilo import plt, HOY, UBICA, UBICA_CLARO, NEUTRO, TINTA, titulo, nota
from planta_completa import planta, SUP, ESCENARIOS, NOMBRES

aqui = os.path.dirname(os.path.abspath(__file__))
d = json.load(open(os.path.join(aqui, "planta_completa_resultados.json"), encoding="utf-8"))
B = d["base"]
COL = {"S0": HOY, "S1": NEUTRO, "S2": UBICA_CLARO, "S3": UBICA}

fig, ax = plt.subplots(1, 3, figsize=(11, 3.9))
for a, (k, t, u, dec) in zip(ax, (("recepcion_min", "Canal en recepción, con fila", "min desde que llega el camión", 0),
                                  ("busqueda_min_dia", "Búsqueda de tarimas", "min por día, toda la planta", 1),
                                  ("carga_camion_min", "Carga de un camión", "min en promedio", 0))):
    vals = [B[e][k][0] for e in ESCENARIOS]
    err = [B[e][k][1] for e in ESCENARIOS]
    a.bar(range(4), vals, width=.62, color=[COL[e] for e in ESCENARIOS], edgecolor="white", linewidth=2)
    a.errorbar(range(4), vals, yerr=err, fmt="none", ecolor=TINTA, elinewidth=.8, capsize=2.5)
    a.set_xticks(range(4)); a.set_xticklabels(["Hoy", "+ Escáner\nen recepción", "+ UbicaJC", "+ Portal\nRFID"], fontsize=7.8)
    titulo(a, t, u)
    for i, v in enumerate(vals):
        a.text(i, v + err[i] + max(vals) * .02, f"{v:.{dec}f}", ha="center", va="bottom", fontsize=9, fontweight="bold", color=TINTA)
    a.set_ylim(0, max(vals) * 1.18); a.set_yticklabels([])
    a.grid(False)
nota(fig, "Simulado con supuestos (Anexo B) · 120 canales por día · promedio de 60 réplicas, barras: IC 95 %")
fig.tight_layout(rect=(0, .04, 1, 1)); fig.savefig(os.path.join(aqui, "figuras", "fig3_planta_escenarios.png")); plt.close(fig)

md = ["# Resultados de la planta completa (SIMULADOS, no medidos)", "",
      "> Gemelo digital con supuestos propios. Parte de lo observado: **2 camiones y 120 canales por día**. Los supuestos y su fuente "
      "(observado o supuesto) están en `planta_completa.py`. 60 réplicas por escenario; ± es el intervalo del 95% de la media.", "",
      "## De los 120 canales a las tarimas", "",
      f"120 canales × {SUP['kg_canal']} kg × {SUP['rendimiento']:.0%} de rendimiento ÷ {SUP['kg_tarima']} kg por tarima ≈ **{120*SUP['kg_canal']*SUP['rendimiento']/SUP['kg_tarima']:.1f} tarimas por día** "
      "(supuesto: pesos de canal y de tarima sin medir; la sensibilidad abajo lo mueve). 60% congelado y 40% fresco (supuesto). "
      "El inventario inicial de cada cámara sale de la ley de Little: ocupación = flujo × estancia ÷ capacidad.", "",
      "## Escenarios acumulativos", "", "| Indicador | " + " | ".join(NOMBRES[e] for e in ESCENARIOS) + " |", "|---|---|---|---|---|"]
filas = (("recepcion_min", "Tiempo medio de un canal en recepción (min)"), ("recepcion_p95_min", "Peor 5% en recepción (min)"),
         ("capturas_por_canal", "Capturas manuales por canal"), ("busqueda_min_dia", "Búsqueda de tarimas (min por día)"),
         ("fuera_p95_min", "Peor 5% de espera de una tarima antes de entrar a cámara (min)"), ("carga_camion_min", "Tiempo de carga de un camión (min)"),
         ("uso_montacargas_pct", "Montacargas ocupados (%)"), ("uso_corte_pct", "Líneas de corte ocupadas (%)"), ("uso_vacio_pct", "Estación de vacío ocupada (%)"))
for k, nombre in filas:
    md.append(f"| {nombre} | " + " | ".join(f"{B[e][k][0]:.1f} ± {B[e][k][1]:.1f}" for e in ESCENARIOS) + " |")
md += ["", "![Escenarios](figuras/fig3_planta_escenarios.png)", "",
       "## Qué dice el modelo", "",
       f"1. **Recepción:** con escáner, el tiempo medio de un canal baja de {B['S0']['recepcion_min'][0]:.0f} a {B['S1']['recepcion_min'][0]:.0f} min. Sale de la estimación del personal "
       "(capacidad +33%), así que es un supuesto sostenido por un testimonio, no una medición. Hay que cronometrarlo.",
       f"2. **Cámaras:** la búsqueda de tarimas baja de {B['S0']['busqueda_min_dia'][0]:.0f} a {B['S2']['busqueda_min_dia'][0]:.0f} min por día con UbicaJC y a {B['S3']['busqueda_min_dia'][0]:.1f} con el portal RFID. "
       "Pero el 15% de ubicaciones fantasma es un supuesto: es lo primero que mediría el piloto.",
       "3. **El doble escaneo tiene un costo:** la espera de las tarimas antes de entrar sube un poco con UbicaJC (más segundos por movimiento). El portal RFID lo compensa casi por completo.",
       f"4. **Los montacargas no se saturan** ({B['S0']['uso_montacargas_pct'][0]:.0f}% de ocupación) con 26 tarimas por día. Los recursos más cargados son el **vacío ({B['S0']['uso_vacio_pct'][0]:.0f}%)** y el **corte ({B['S0']['uso_corte_pct'][0]:.0f}%)**, "
       "pero ambos tiempos son supuestos; el vacío sale alto por aritmética (4 bolsas por minuto entre las dos máquinas y 24 bolsas por canal, un dato que no tenemos). Es una hipótesis para verificar, no un hallazgo.",
       "5. **Trazabilidad:** de 3 capturas manuales por canal a 1.", "",
       "## Sensibilidad: ubicaciones fantasma", "", "| % fantasma | Búsqueda por día: Hoy | +UbicaJC | +RFID | Carga de camión (min): Hoy | +UbicaJC | +RFID |", "|---|---|---|---|---|---|---|"]
for r in d["sens_fantasma"]:
    md.append(f"| {r['p']*100:.0f} | {r['S0']['busqueda_min_dia'][0]:.1f} | {r['S2']['busqueda_min_dia'][0]:.1f} | {r['S3']['busqueda_min_dia'][0]:.1f} | "
              f"{r['S0']['carga_camion_min'][0]:.1f} | {r['S2']['carga_camion_min'][0]:.1f} | {r['S3']['carga_camion_min'][0]:.1f} |")


def cruce(xs, a, b):
    """Primer x donde la curva a deja de ser menor que b (interpolación lineal); None si no se cruzan."""
    for i in range(1, len(xs)):
        d0, d1 = a[i - 1] - b[i - 1], a[i] - b[i]
        if d0 < 0 <= d1:
            return xs[i - 1] + (xs[i] - xs[i - 1]) * (-d0) / (d1 - d0)
    return None


assert abs(cruce([0, 10], [0, 10], [5, 5]) - 5) < 1e-9 and cruce([0, 1], [0, 0], [1, 1]) is None
SF = d["sens_fantasma"]
mc = lambda r: f"{r['uso_montacargas_pct'][0] * SUP['montacargas'] * SUP['horas_dia'] * 60 / 100:.0f}"  # min ocupados por día
pf = [r["p"] * 100 for r in SF]
serie = lambda e, k: [r[e][k][0] for r in SF]
eq2 = cruce(pf, serie("S0", "carga_camion_min"), serie("S2", "carga_camion_min"))
eq3 = cruce(pf, serie("S0", "carga_camion_min"), serie("S3", "carga_camion_min"))
fmt = lambda x: f"{x:.0f} %" if x is not None else "fuera del rango estudiado"
md += ["", "## Cuándo NO conviene (condiciones desfavorables)", "",
       f"- **Con pocas ubicaciones que no coinciden, UbicaJC hace más lenta la carga de camiones.** Con 5 % de fantasmas, cargar un camión toma "
       f"{SF[0]['S0']['carga_camion_min'][0]:.1f} min hoy contra {SF[0]['S2']['carga_camion_min'][0]:.1f} con UbicaJC y {SF[0]['S3']['carga_camion_min'][0]:.1f} con portal RFID: "
       "surtir por caducidad (FEFO) obliga a sacar la tarima que caduca primero aunque esté lejos o arriba, y no hay búsquedas que ahorrar.",
       f"- **Punto de equilibrio:** UbicaJC empieza a acortar la carga cuando más de ~{fmt(eq2)} de las salidas tienen ubicación que no coincide; "
       f"con portal RFID, desde ~{fmt(eq3)} (cruce entre puntos simulados de {', '.join(f'{x:.0f}' for x in pf)} %). Por eso lo primero que mide el piloto es ese porcentaje: "
       "si sale por debajo, ubicar y escanear sigue sin empeorar la carga, pero surtir por caducidad sí: la decisión es de Calidad (cuánto vale no sacar tarde lo que caduca primero).",
       f"- **El montacargas no trabaja menos: la búsqueda que se ahorra se va en surtir por caducidad.** "
       f"Tiempo ocupado de los {SUP['montacargas']} montacargas por día con 15 % de fantasmas: hoy {mc(B['S0'])}, con UbicaJC {mc(B['S2'])} "
       f"y con portal RFID {mc(B['S3'])} min. Solo con 20 % o más de fantasmas baja el tiempo total "
       f"({', '.join(f'{r['p'] * 100:.0f} %: {mc(r['S0'])} / {mc(r['S2'])} / {mc(r['S3'])}' for r in SF)}; hoy / UbicaJC / RFID). "
       "El valor es otro: menos búsquedas en el frío, tiempo de carga más predecible y trazabilidad, no horas de montacargas. "
       "Sigue lejos de saturar.",
       "- La búsqueda diaria siempre baja, pero con pocos fantasmas el ahorro absoluto es chico (minutos al día)."]
DC = {round(r["p"] * 100): r for r in d.get("descomposicion", [])}
if DC:
    sf = {round(r["p"] * 100): r for r in SF}
    md += ["", "## Ubicar contra surtir por caducidad (de dónde sale el costo)", "",
           "UbicaJC hace dos cosas a la vez: registra bien dónde está cada tarima (escaneo, portal) y surte la que caduca primero (FEFO). "
           "El modelo supone que hoy se saca la tarima más cercana. Separando las dos:", "",
           "| % fantasmas | Indicador | Hoy | UbicaJC sin FEFO | UbicaJC + RFID sin FEFO | UbicaJC con FEFO | UbicaJC + RFID con FEFO |",
           "|---|---|---|---|---|---|---|"]
    for pp in sorted(DC):
        r, b = DC[pp], sf[pp]
        md.append(f"| {pp} | Carga de camión (min) | {b['S0']['carga_camion_min'][0]:.1f} | {r['S2_sin_fefo']['carga_camion_min'][0]:.1f} | "
                  f"{r['S3_sin_fefo']['carga_camion_min'][0]:.1f} | {b['S2']['carga_camion_min'][0]:.1f} | {b['S3']['carga_camion_min'][0]:.1f} |")
        md.append(f"| {pp} | Montacargas (min/día) | {mc(b['S0'])} | {mc(r['S2_sin_fefo'])} | {mc(r['S3_sin_fefo'])} | {mc(b['S2'])} | {mc(b['S3'])} |")
    md += ["", "**Lectura:** ubicar y escanear no empeora la carga ni con 5 % de fantasmas, y con 15 % ahorra montacargas. "
           "Surtir por caducidad cuesta cerca de 50 min de montacargas al día y algunos minutos por camión: es el precio de cumplir FEFO, "
           "una decisión de Calidad e inocuidad, no de logística. Falta confirmar en planta si hoy se surte por cercanía (supuesto del modelo)."]
md += ["", "## Sensibilidad: peso de la tarima (cambia cuántas tarimas hay por día)", "", "| kg por tarima | Tarimas por día | Carga de camión: Hoy (min) | +RFID (min) | Peor 5% de espera: Hoy | +RFID |", "|---|---|---|---|---|---|"]
for r in d["sens_kg"]:
    md.append(f"| {r['kg']} | {r['S0']['tarimas_dia'][0]:.1f} | {r['S0']['carga_camion_min'][0]:.1f} | {r['S3']['carga_camion_min'][0]:.1f} | {r['S0']['fuera_p95_min'][0]:.1f} | {r['S3']['fuera_p95_min'][0]:.1f} |")
md += ["", "## Sensibilidad: bolsas por canal (carga de la estación de vacío)", "", "| Bolsas por canal | Estación de vacío ocupada (%) |", "|---|---|"]
for r in d["sens_bolsas"]:
    md.append(f"| {r['bolsas']} | {r['S0']['uso_vacio_pct'][0]:.0f} |")
md += ["", "## Limitaciones", "",
       "- Tiempos de descarga, captura, corte, vacío y embalaje, pesos y proporciones son supuestos sin medir.",
       "- No modela mermas, caducidad en pesos, personas por turno ni averías.",
       "- Los resultados no deben citarse como mediciones; sirven para decidir qué medir y para comparar escenarios entre sí."]
open(os.path.join(aqui, "resultados_planta.md"), "w", encoding="utf-8").write("\n".join(md) + "\n")

# Datos para la animación: un día completo (el 3.º) de S0 y S3 con la misma semilla.
anim = dict(camaras={k: dict(racks=v[0], tipo=v[1]) for k, v in SUP["camaras"].items()}, dia_min=SUP["horas_dia"] * 60, escenarios={})
for e in ("S0", "S3"):
    log = []
    planta(e, 11, log=log, dias=4, calentamiento=2)
    t0, t1 = 2 * SUP["horas_dia"] * 60, 3 * SUP["horas_dia"] * 60
    anim["escenarios"][e] = [dict(x, t=round(x["t"] - t0, 2)) for x in log if t0 <= x["t"] < t1]
    anim["escenarios"][e].sort(key=lambda x: x["t"])
json.dump(anim, open(os.path.join(aqui, "animacion_datos.json"), "w", encoding="utf-8"))
print("eventos animación:", {e: len(v) for e, v in anim["escenarios"].items()})
