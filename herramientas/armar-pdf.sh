#!/bin/sh
# Arma el reporte final IEEE (con portada y contraportada) en docx y pdf.
# Requiere: python3, node con el paquete docx (npm install --no-save docx en herramientas/ o global)
# y LibreOffice (soffice) o, en Windows, Microsoft Word para pasar el docx a pdf.
set -e
cd "$(dirname "$0")/.."
DOCX=entrega/Proyecto_Final_UbicaJC_IEEE_borrador.docx
python3 herramientas/armar-reporte.py >/dev/null
PORTADA=proyecto-final/portadas/portada.jpg CONTRAPORTADA=proyecto-final/portadas/contraportada.jpg \
  NODE_PATH=$(npm root -g) node herramientas/md-a-ieee.js proyecto-final/reporte-pdf.md "$DOCX"
if command -v soffice >/dev/null 2>&1; then
  soffice --headless --convert-to pdf --outdir entrega "$DOCX" >/dev/null 2>&1
else
  # Windows sin LibreOffice: Word exporta el pdf (17 = wdExportFormatPDF)
  D=$(cygpath -w "$PWD/$DOCX")
  powershell -NoProfile -Command "\$w = New-Object -ComObject Word.Application; try { \$d = \$w.Documents.Open('$D', \$false, \$true); \$d.ExportAsFixedFormat('${D%.docx}.pdf', 17); \$d.Close(\$false) } finally { \$w.Quit() }"
fi
ls -l "${DOCX%.docx}.pdf"
