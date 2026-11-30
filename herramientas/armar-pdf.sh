#!/bin/sh
# Arma el reporte final IEEE (con portada y contraportada) en docx y pdf.
set -e
cd "$(dirname "$0")/.."
python3 herramientas/armar-reporte.py >/dev/null
PORTADA=proyecto-final/portadas/portada.jpg CONTRAPORTADA=proyecto-final/portadas/contraportada.jpg \
  NODE_PATH=$(npm root -g) node herramientas/md-a-ieee.js proyecto-final/reporte-pdf.md entrega/Proyecto_Final_UbicaJC_IEEE_borrador.docx
python3 /root/.claude/skills/synced/7f3781c7-7df1-439d-acc6-003bb876b1d6_0fa0a94e-c074-4433-9c08-4c2a5880b7a9/docx/scripts/office/soffice.py --headless --convert-to pdf --outdir entrega entrega/Proyecto_Final_UbicaJC_IEEE_borrador.docx >/dev/null 2>&1
pdfinfo entrega/Proyecto_Final_UbicaJC_IEEE_borrador.pdf | grep Pages
