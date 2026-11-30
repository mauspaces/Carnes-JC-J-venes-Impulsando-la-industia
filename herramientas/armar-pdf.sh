#!/bin/sh
# Genera el reporte IEEE en cualquier entorno con Python, Node, docx y LibreOffice.
set -eu
cd "$(dirname "$0")/.."
python3 herramientas/armar-reporte.py
export NODE_PATH="${NODE_PATH:-$(npm root -g)}"
PORTADA=proyecto-final/portadas/portada.jpg CONTRAPORTADA=proyecto-final/portadas/contraportada.jpg \
  node herramientas/md-a-ieee.js proyecto-final/reporte-pdf.md entrega/Proyecto_Final_UbicaJC_IEEE_borrador.docx
perfil=$(mktemp -d)
trap 'rm -rf "$perfil"' EXIT
"${SOFFICE:-soffice}" "-env:UserInstallation=file://$perfil" --headless --convert-to pdf --outdir entrega entrega/Proyecto_Final_UbicaJC_IEEE_borrador.docx
test -s entrega/Proyecto_Final_UbicaJC_IEEE_borrador.pdf
pdfinfo entrega/Proyecto_Final_UbicaJC_IEEE_borrador.pdf | grep Pages
