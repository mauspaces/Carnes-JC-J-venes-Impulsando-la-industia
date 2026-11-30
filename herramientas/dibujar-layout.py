"""Dibuja el layout esquemático de la zona de trabajo (recepción -> cámaras -> andén).
Redibujado por el equipo con base en el recorrido y el plano de la empresa; NO está a escala exacta.
Uso: python3 herramientas/dibujar-layout.py"""
import os
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.patches import Rectangle, FancyArrowPatch, Circle, Polygon

salida = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "proyecto-final", "layout", "layout_planta.png")
ROJO, TINTA, LINEA = "#AB1A2D", "#2B2B2B", "#5C5C5C"
C_PROC, C_CONG, C_FRES, C_ANDEN, C_ALM, C_PAS = "#EFE9E6", "#CFE0EE", "#D9E8D3", "#F3E3C3", "#E4E4E4", "#F7F3F0"

fig, ax = plt.subplots(figsize=(11, 7.2))
ax.set_xlim(-2, 128); ax.set_ylim(-8, 72); ax.set_aspect("equal"); ax.axis("off")

def caja(x, y, w, h, color, ls="-", lw=1.2, z=1):
    ax.add_patch(Rectangle((x, y), w, h, facecolor=color, edgecolor=LINEA, linewidth=lw, linestyle=ls, zorder=z))

def texto(x, y, s, fs=7, bold=False, color=TINTA, ha="center", va="center", z=8, **kw):
    ax.text(x, y, s, ha=ha, va=va, fontsize=fs, weight="bold" if bold else "normal", color=color, zorder=z, **kw)

def paso(x, y, n):
    ax.add_patch(Circle((x, y), 1.25, facecolor=ROJO, edgecolor="white", linewidth=1, zorder=9))
    texto(x, y, str(n), 7, True, "white", z=10)

def flecha(a, b, rad=0.0):
    ax.add_patch(FancyArrowPatch(a, b, arrowstyle="-|>", mutation_scale=9, linewidth=1.6, color=ROJO,
                                 connectionstyle=f"arc3,rad={rad}", zorder=7))

# Recepción
caja(0, 43, 25, 17, C_PROC)
for i, n in enumerate(("C3", "C2", "C1")):
    caja(2.5 + i * 7.5, 46.5, 6, 8, "white", lw=.8, z=2)
    texto(5.5 + i * 7.5, 50.5, f"Línea\n{n}", 6)
texto(12.5, 44.4, "02 CANALERAS · descarga y captura", 6.3, True)
for x, n in ((3, 1), (14, 2)):
    caja(x, 60.4, 8, 3.2, "#D5D5D5", lw=.8, z=2)
    texto(x + 4, 62, f"Camión {n}", 6)
flecha((7, 60.4), (7, 55.2)); flecha((18, 60.4), (18, 55.2)); paso(26.8, 62, 1)
texto(29, 62, "2 camiones al día,\n120 canales en total", 6.3, ha="left")

# Planta de procesos
caja(0, 19, 31, 23, C_PROC)
texto(15.5, 39.8, "SALA DE CORTE / EMPAQUE (03A)", 7.2, True)
caja(2, 25, 12, 10, "white", lw=.8, z=2); texto(8, 30, "Corte\n2 líneas\nen uso", 6)
caja(18, 25, 11, 10, "white", lw=.8, z=2); texto(23.5, 30, "Vacío\nSuper Vac 20 s\nSmart Vac 1 min", 5.6)
flecha((14, 30), (18, 30)); flecha((12.5, 43), (8, 35.4), rad=-0.2)
paso(3.6, 36.6, 2);  paso(21.5, 36.8, 3)
caja(31, 19, 14, 23, C_PROC); texto(38, 39.8, "EMBALAJE", 7.2, True); texto(38, 30, "2 etiquetadores\nTarima con\netiqueta master", 5.8)
flecha((29, 30), (33, 30)); paso(36.5, 22.2, 4)
caja(45, 19, 17, 23, C_PROC); texto(53.5, 39.8, "VALOR AGREGADO", 7.2, True); texto(53.5, 30, "chorizo y\ncortes especiales", 5.8)
caja(31, 44, 31, 16, C_ALM, ls="--"); texto(46.5, 54, "10 ALMACÉN DE CARTÓN", 7.2, True); texto(46.5, 50.5, "con mezanine", 6, color=LINEA)

# Pasillo de montacargas y cámaras
caja(7, 15, 87, 4, C_PAS, ls=":", lw=.9); texto(78, 18.3, "pasillo de montacargas (2 por turno)", 5.2, color=LINEA, ha="left")
cam = [("C1", 7, 14, C_CONG, "congelado", "32*"), ("C2", 21, 14, C_FRES, "fresco", "32*"), ("C3A", 35, 10, C_CONG, "congelado", "16*"),
       ("C3B", 45, 10, C_CONG, "congelado", "16*"), ("C4", 55, 14, C_CONG, "congelado", "32*"), ("C5", 69, 12, C_FRES, "fresco", "32*")]
for nombre, x, w, color, tipo, racks in cam:
    caja(x, 0, w, 15, color, lw=1.4)
    borde = "#7C93A8" if tipo == "congelado" else "#7FA070"
    for k in range(int(w // 2)):
        ax.add_patch(Rectangle((x + 0.8 + k * 2.0, 1.0), 1.1, 5.0, facecolor="none", edgecolor=borde, linewidth=.5, zorder=2))
        ax.add_patch(Rectangle((x + 0.8 + k * 2.0, 9.0), 1.1, 5.0, facecolor="none", edgecolor=borde, linewidth=.5, zorder=2))
    texto(x + w / 2, 7.6, nombre, 9, True, bbox=dict(boxstyle="round,pad=0.12", fc=color, ec="none"))
    texto(x + w / 2, 5.0, f"{tipo}\n{racks} racks", 5.6, bbox=dict(boxstyle="round,pad=0.08", fc=color, ec="none"))
    ax.add_patch(Rectangle((x + w / 2 - 2, 15), 4, 0.9, facecolor="#8C8C8C", edgecolor=LINEA, linewidth=.6, zorder=3))
    ax.add_patch(Polygon([[x + w / 2 - 1.1, 16.2], [x + w / 2 + 1.1, 16.2], [x + w / 2, 17.8]], closed=True, facecolor=ROJO, edgecolor="none", zorder=6))
for y, n in ((11, "R1"), (6.5, "R2"), (2, "R3")):
    caja(0, y, 5.5, 4, "#E9E9E9"); texto(2.75, y + 2, n, 6)
texto(2.75, 15.6, "cuartos\nauxiliares", 5, color=LINEA)
caja(7, -5.2, 20, 3.4, "#E0DDD0", ls=":", lw=.9); texto(17, -3.5, "grava / acceso", 5.6, color=LINEA)
caja(83, 0, 12, 15, "#E4E4E4"); texto(89, 7.5, "08 CUARTO\nDE MÁQUINAS", 6.2, True)
flecha((40, 17.2), (13, 17.2)); flecha((40, 17.2), (75, 17.2)); paso(40, 17.2, 5)
flecha((38, 19), (38, 17.9)); paso(11, 17.2, 6)

# Andén
caja(62, 19, 44, 16, C_ANDEN)
texto(64, 33.2, "07 ÁREA DE ANDÉN", 7.2, True, ha="left"); texto(64, 30.5, "frente de ~43.8 m", 6, color=LINEA, ha="left")
for i, n in enumerate((2, 3, 4, 5, 6, 7)):
    x = 64 + i * 7.6
    caja(x, 35, 5.6, 2.6, "#BFBFBF", lw=.8, z=2); texto(x + 2.8, 36.3, str(n), 6.5, True)
texto(84, 39.0, "cortinas de andén (no todas se usan para producto terminado)", 5.6, color=LINEA)
flecha((94, 17.2), (94, 33.5)); paso(98, 25.5, 7); texto(100.2, 25.5, "salida de\ntarimas", 6, ha="left")

# Título y leyenda
texto(66, 70.4, "LAYOUT ESQUEMÁTICO DE LA ZONA DE TRABAJO", 10, True, ROJO, ha="left")
texto(66, 67.4, "Recepción de canales, cámaras y andén. Carnes JC, Hermosillo", 6.8, ha="left")
pasos = ["Llegada de 2 camiones (120 canales por día)", "Descarga (3 líneas) y captura en Odoo, hoja y Excel", "Corte (2 líneas) y empacado al vacío",
         "Embalaje: cajas etiquetadas y tarima con master", "Montacargas hacia las cámaras: cortina de cada una", "Pasillo hacia la cámara",
         "Salida de tarimas al andén"]
for i, t in enumerate(pasos):
    y = 63.4 - i * 3.3
    ax.add_patch(Circle((67, y), 1.1, facecolor=ROJO, edgecolor="white", zorder=9)); texto(67, y, str(i + 1), 6.2, True, "white", z=10)
    texto(69.4, y, t, 6.2, ha="left")
y = 38.7 - 0
caja(104, 62.4, 2.2, 1.6, "#8C8C8C", lw=.6); texto(107, 63.2, "cortina de cámara", 5.8, ha="left")
ax.add_patch(Polygon([[104.2, 59.2], [106, 59.2], [105.1, 60.8]], closed=True, facecolor=ROJO, edgecolor="none")); texto(107, 60, "portal RFID propuesto", 5.8, ha="left")
caja(104, 56.4, 2.2, 1.6, C_CONG, lw=.6); texto(107, 57.2, "congelado (-18 °C)", 5.8, ha="left")
caja(104, 53.6, 2.2, 1.6, C_FRES, lw=.6); texto(107, 54.4, "fresco", 5.8, ha="left")
ax.add_patch(FancyArrowPatch((122, 56), (122, 64), arrowstyle="-|>", mutation_scale=9, color=TINTA, linewidth=1)); texto(122, 54.6, "N", 7, True)
texto(100, 5, "* racks por cámara: supuesto.\n  Se observaron cámaras de\n  16 y de 32 racks.", 5.8, color=LINEA, ha="left", va="top")
ax.plot([100, 110], [-4.2, -4.2], color=TINTA, linewidth=1.8); texto(105, -5.6, "≈ 10 m", 6)
texto(0, -7.2, "Esquema elaborado por el equipo con base en el recorrido y en el plano de la empresa. No está a escala exacta; cotas y posiciones son aproximadas.",
      5.8, color=LINEA, ha="left", style="italic")
os.makedirs(os.path.dirname(salida), exist_ok=True)
fig.savefig(salida, dpi=200, bbox_inches="tight", facecolor="white")
print("listo")
