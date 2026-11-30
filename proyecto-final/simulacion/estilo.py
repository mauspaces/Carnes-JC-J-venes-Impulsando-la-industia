"""Estilo común de las gráficas del reporte: tipografía Archivo, rojo = hoy, azul = UbicaJC.
Par rojo/azul validado para daltonismo (dataviz validate_palette: CVD ΔE 21.6, contraste >= 3:1)."""
import glob, os
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib import font_manager as fm

for f in glob.glob(os.path.join(os.path.dirname(__file__), "..", "..", "herramientas", "fuentes", "*.ttf")):
    fm.fontManager.addfont(f)

HOY, UBICA, UBICA_CLARO, NEUTRO = "#AB1A2D", "#1E6FB8", "#86AED6", "#A9A19C"
TINTA, TINTA2, REJILLA = "#1F1B1A", "#6A615D", "#E7E2DB"

plt.rcParams.update({
    "font.family": "Archivo", "font.size": 9, "text.color": TINTA,
    "axes.labelcolor": TINTA2, "axes.labelsize": 8.5, "axes.edgecolor": "#BDB5AF", "axes.linewidth": .8,
    "axes.spines.top": False, "axes.spines.right": False, "axes.spines.left": False,
    "axes.grid": True, "axes.grid.axis": "y", "grid.color": REJILLA, "grid.linewidth": .7, "axes.axisbelow": True,
    "xtick.color": TINTA2, "ytick.color": TINTA2, "xtick.labelsize": 8, "ytick.labelsize": 8,
    "ytick.left": False, "xtick.major.size": 0, "legend.frameon": False, "legend.fontsize": 8,
    "figure.dpi": 100, "savefig.dpi": 300, "savefig.facecolor": "white", "lines.linewidth": 2,
})


def titulo(ax, texto, sub=None):
    ax.set_title(texto, loc="left", fontsize=10.5, fontweight="bold", color=TINTA, pad=18 if sub else 8)
    if sub:
        ax.text(0, 1.02, sub, transform=ax.transAxes, fontsize=8, color=TINTA2, va="bottom")


def nota(fig, texto="Simulado con supuestos (Anexo B)"):
    fig.text(0.995, 0.005, texto, ha="right", va="bottom", fontsize=7, color=TINTA2)


def etiqueta_final(ax, x, y, texto, color, dy=0):
    ax.annotate(texto, (x, y), xytext=(6, dy), textcoords="offset points", va="center", fontsize=8, fontweight="bold", color=TINTA,
                bbox=dict(boxstyle="round,pad=0.15", fc="white", ec="none"))
    ax.plot([x], [y], "o", ms=5, color=color, mec="white", mew=1.2, zorder=5)
