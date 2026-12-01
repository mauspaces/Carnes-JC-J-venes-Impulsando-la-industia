// Convierte el reporte en Markdown a un .docx con formato de artículo IEEE (dos columnas):
// título y resumen a ancho completo, texto en dos columnas, figuras y tablas anchas a ancho completo.
// Uso: node herramientas/md-a-ieee.js entrada.md salida.docx
const fs = require('fs');
const path = require('path');
const {
  Document, Packer, Paragraph, TextRun, ImageRun, Header, Footer, Table, TableRow, TableCell, WidthType,
  AlignmentType, LevelFormat, BorderStyle, ShadingType, PageNumber, ExternalHyperlink, SectionType,
  VerticalAlign, TableLayoutType, LineRuleType, HorizontalPositionRelativeFrom, VerticalPositionRelativeFrom, TextWrappingType,
} = require('docx');

const [, , entrada, salida] = process.argv;
if (!entrada || !salida) { console.error('Uso: node md-a-ieee.js entrada.md salida.docx'); process.exit(1); }

const ASSETS = path.join(__dirname, '..', 'anteproyecto', 'assets');
const FUENTE = 'Times New Roman';
const GRIS = '444444';
// Carta; márgenes de 0.75 in; dos columnas de 3.375 in con 0.25 in de separación.
const PAG = { ancho: 12240, alto: 15840, izq: 1080, der: 1080, arriba: 1650, abajo: 1200 };
const ANCHO_TOTAL = PAG.ancho - PAG.izq - PAG.der;       // 10080
const SEP = 360;
const ANCHO_COL = Math.floor((ANCHO_TOTAL - SEP) / 2);   // 4860
const PX = (dxa) => Math.round(dxa / 15);                 // dxa -> px (96 dpi)
const ROMANOS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
const LETRAS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

const lineasCrudas = fs.readFileSync(entrada, 'utf8').replace(/\r/g, '').split('\n');

// ---------- Texto en línea ----------
const PATRON = /(\*\*[^*]+?\*\*|\*[^*\s][^*]*?\*|`[^`]+`|\[[^\]]+\]\([^)\s]+\)|https?:\/\/[^\s)<>|]+)/g;
function enLinea(texto, base = {}) {
  const runs = [];
  let ultimo = 0;
  for (const m of texto.matchAll(PATRON)) {
    if (m.index > ultimo) runs.push(new TextRun({ text: texto.slice(ultimo, m.index), font: FUENTE, ...base }));
    const t = m[0];
    if (t.startsWith('**')) runs.push(...enLinea(t.slice(2, -2), { ...base, bold: true }));
    else if (t.startsWith('[') && t.includes('](')) {
      const mm = t.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/);
      runs.push(new ExternalHyperlink({ link: mm[2], children: [new TextRun({ text: mm[1], font: FUENTE, ...base, color: '1F4E8C', underline: {} })] }));
    } else if (t.startsWith('http')) {
      const url = t.replace(/[.,;:]+$/, '');
      runs.push(new ExternalHyperlink({ link: url, children: [new TextRun({ text: url, font: FUENTE, ...base, color: '1F4E8C' })] }));
      if (url.length < t.length) runs.push(new TextRun({ text: t.slice(url.length), font: FUENTE, ...base }));
    } else if (t.startsWith('`')) runs.push(new TextRun({ text: t.slice(1, -1), font: 'Courier New', ...base, size: (base.size || 20) - 2 }));
    else runs.push(...enLinea(t.slice(1, -1), { ...base, italics: true }));
    ultimo = m.index + t.length;
  }
  if (ultimo < texto.length) runs.push(new TextRun({ text: texto.slice(ultimo), font: FUENTE, ...base }));
  return runs;
}

const parrafo = (texto, op = {}) => new Paragraph({
  alignment: op.alinear || AlignmentType.JUSTIFIED, keepNext: op.keepNext,
  spacing: { before: op.antes || 0, after: op.despues ?? 60, line: 240, lineRule: LineRuleType.AUTO },
  indent: op.sangria, children: enLinea(texto, { size: op.size || 20, ...(op.run || {}) }),
});

// ---------- Tablas ----------
const dividirFila = (l) => l.trim().replace(/^\|/, '').replace(/\|$/, '').split(/(?<!\\)\|/).map((c) => c.trim().replace(/\\\|/g, '|'));
function anchos(filas, total, tam) {
  const n = filas[0].length;
  const largo = (s) => s.replace(/\*\*|`/g, '').length;
  const pesos = [], minimos = [];
  for (let c = 0; c < n; c++) {
    const col = filas.slice(1).map((f) => largo(f[c] || ''));
    const prom = col.length ? col.reduce((a, b) => a + b, 0) / col.length : 0;
    pesos.push(Math.max(prom * 0.75 + (col.length ? Math.max(...col) : 0) * 0.25, 5));
    const palabras = filas.flatMap((f) => (f[c] || '').replace(/\*\*|`/g, ' ').split(/[\s/]+/).map((w) => w.length));
    minimos.push(Math.max(...palabras, 4) * tam * 10.0 + 240);
  }
  const suma = pesos.reduce((a, b) => a + b, 0);
  let a = pesos.map((p, c) => Math.max(Math.round((p / suma) * total), minimos[c]));
  for (let v = 0; v < 25; v++) {
    const exceso = a.reduce((x, y) => x + y, 0) - total;
    if (Math.abs(exceso) < 2) break;
    const hol = a.map((x, c) => Math.max(x - minimos[c], 0));
    const th = hol.reduce((x, y) => x + y, 0);
    if (exceso < 0 || th === 0) { a[a.indexOf(Math.max(...a))] -= exceso; break; }
    a = a.map((x, c) => x - Math.round(exceso * hol[c] / th));
  }
  a[a.indexOf(Math.max(...a))] -= a.reduce((x, y) => x + y, 0) - total;
  return a;
}
function tabla(filas, ancha) {
  const total = ancha ? ANCHO_TOTAL : ANCHO_COL;
  const tam = 16;                               // 8 pt, como las tablas IEEE
  const ws = anchos(filas, total, tam / 2);
  // Filetes estilo libro: grueso arriba y abajo, fino bajo el encabezado y tenue entre filas; sin verticales.
  const fil = (size, color = '000000') => ({ style: BorderStyle.SINGLE, size, color });
  const nada = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' };
  const bordesDe = (r) => ({ left: nada, right: nada,
    top: r === 0 ? fil(12) : r === 1 ? fil(6) : fil(2, 'BFBFBF'),
    bottom: r === filas.length - 1 ? fil(12) : r === 0 ? fil(6) : fil(2, 'BFBFBF') });
  return new Table({
    width: { size: total, type: WidthType.DXA }, columnWidths: ws, layout: TableLayoutType.FIXED, alignment: AlignmentType.CENTER,
    rows: filas.map((f, r) => new TableRow({
      tableHeader: r === 0, cantSplit: true,
      children: ws.map((w, c) => new TableCell({
        width: { size: w, type: WidthType.DXA }, borders: bordesDe(r), verticalAlign: VerticalAlign.CENTER,
        margins: { top: 36, bottom: 36, left: 70, right: 70 },
        children: (f[c] || '').split(/<br\s*\/?>/).map((p) => new Paragraph({
          alignment: AlignmentType.LEFT, spacing: { before: 0, after: 0, line: 220, lineRule: LineRuleType.AUTO },
          children: enLinea(p, { size: tam, bold: r === 0 }),
        })),
      })),
    })),
  });
}

// ---------- Imágenes ----------
function dimPng(ruta) { const d = fs.readFileSync(ruta); return [d.readUInt32BE(16), d.readUInt32BE(20), d]; }

// ---------- Lectura de bloques ----------
const bloques = [];            // { span: bool, nodes: [] }
let titulo = '', autores = '', afil = [], nota = '', resumen = '', claves = '';
let i = 0;
// Portada: hasta el primer "## "
while (i < lineasCrudas.length && !lineasCrudas[i].startsWith('## ')) {
  const l = lineasCrudas[i].trim();
  let m;
  if ((m = l.match(/^\*\*Proyecto:\*\*\s*(.*)$/))) titulo = m[1];
  else if ((m = l.match(/^\*\*Integrantes:\*\*\s*(.*)$/))) autores = m[1];
  else if ((m = l.match(/^\*\*Instituci[oó]n:\*\*\s*(.*)$/))) afil.unshift(m[1]);
  else if ((m = l.match(/^\*\*Asesor:\*\*\s*(.*)$/))) afil.push('Asesor: ' + m[1]);
  else if ((m = l.match(/^\*\*Reto:\*\*\s*(.*)$/))) afil.push(m[1]);
  else if (l.startsWith('>')) nota = l.replace(/^>\s*/, '');
  else if ((m = l.match(/^\*\*Resumen\.?\*\*\s*(.*)$/))) resumen = m[1];
  else if ((m = l.match(/^\*\*Palabras clave\.?\*\*\s*(.*)$/))) claves = m[1];
  i++;
}

let secNum = 0, subNum = 0, enAnexos = false, enRef = false, tituloTabla = null;
const salto = (span, nodes) => bloques.push({ span, nodes });
const flujo = (n) => bloques.push({ span: false, nodes: [n] });

for (; i < lineasCrudas.length; i++) {
  const l = lineasCrudas[i];
  if (!l.trim()) continue;
  const h = l.match(/^(#{1,4})\s+(.*)$/);
  if (h) {
    const nivel = h[1].length, texto = h[2].trim().replace(/\*\*/g, '');
    if (nivel <= 2) {
      let rot;
      if (/^Anexo/i.test(texto)) { enAnexos = true; rot = texto; }
      else if (/^Referencias/i.test(texto)) { enRef = true; rot = 'Referencias'; }
      else { secNum++; subNum = 0; rot = `${ROMANOS[secNum - 1]}. ${texto}`; }
      flujo(new Paragraph({ alignment: AlignmentType.CENTER, keepNext: true, spacing: { before: 200, after: 80, line: 240, lineRule: LineRuleType.AUTO }, children: [new TextRun({ text: rot, font: FUENTE, size: 20, smallCaps: true })] }));
    } else {
      const letra = (!enAnexos && !enRef && nivel === 3) ? `${LETRAS[subNum++]}. ` : '';
      flujo(new Paragraph({ keepNext: true, spacing: { before: 80, after: 40 }, children: [new TextRun({ text: letra + texto, font: FUENTE, size: 20, italics: true })] }));
    }
    continue;
  }
  if (/^\s*(-{3,}|\*{3,})\s*$/.test(l)) continue;

  const img = l.trim().match(/^!\[([^\]]*)\]\(([^)\s]+)\)$/);
  if (img) {
    const ruta = path.resolve(path.dirname(entrada), img[2]);
    const [w, hh, datos] = dimPng(ruta);
    const vertical = hh > w * 1.2;
    const anchoPx = vertical ? PX(ANCHO_COL) * 0.62 : PX(ANCHO_TOTAL) * 0.98;
    const anchoColPx = PX(ANCHO_COL) - 6;
    const ancho = Math.min(vertical ? Math.min(anchoPx, 230) : anchoPx, 580 * w / hh);
    const nodes = [new Paragraph({ alignment: AlignmentType.CENTER, keepNext: true, spacing: { before: 60, after: 30, line: 240, lineRule: LineRuleType.AUTO },
      children: [new ImageRun({ type: 'png', data: datos, transformation: { width: Math.round(ancho), height: Math.round(ancho * hh / w) } })] })];
    if (img[1]) nodes.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 0, after: 100 }, children: enLinea(img[1], { size: 16 }) }));
    salto(!vertical, nodes);
    continue;
  }
  if (/^\*\*Tabla [A-Z]*[IVX0-9]+\.\*\*/.test(l.trim())) {
    const m = l.trim().match(/^\*\*(Tabla [A-Z]*[IVX0-9]+)\.\*\*\s*(.*)$/);
    tituloTabla = new Paragraph({ alignment: AlignmentType.CENTER, keepNext: true, spacing: { before: 80, after: 40 },
      children: [new TextRun({ text: m[1].toUpperCase(), font: FUENTE, size: 16 }), new TextRun({ text: '. ' + m[2], font: FUENTE, size: 16 })] });
    continue;
  }
  if (l.trim().startsWith('|') && i + 1 < lineasCrudas.length && /^\s*\|?\s*:?-{2,}/.test(lineasCrudas[i + 1])) {
    const filas = [dividirFila(l)];
    i += 1;
    while (i + 1 < lineasCrudas.length && lineasCrudas[i + 1].trim().startsWith('|')) filas.push(dividirFila(lineasCrudas[++i]));
    const ancha = filas[0].length >= 3 || filas.reduce((a, f) => a + f.join('').length, 0) / filas.length > 90;
    const nodes = [];
    if (tituloTabla) { nodes.push(tituloTabla); tituloTabla = null; }
    nodes.push(tabla(filas, ancha), new Paragraph({ spacing: { before: 0, after: 80 }, children: [] }));
    salto(ancha, nodes);
    continue;
  }
  if (/^\s*>/.test(l)) {
    const partes = [l.replace(/^\s*>\s?/, '')];
    while (i + 1 < lineasCrudas.length && /^\s*>/.test(lineasCrudas[i + 1])) partes.push(lineasCrudas[++i].replace(/^\s*>\s?/, ''));
    flujo(parrafo(partes.join(' '), { run: { italics: true }, sangria: { left: 200 } }));
    continue;
  }
  const lista = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/;
  if (lista.test(l)) {
    while (i < lineasCrudas.length && (lista.test(lineasCrudas[i]) || (/^\s{2,}\S/.test(lineasCrudas[i]) && !lineasCrudas[i].trim().startsWith('|')))) {
      const m = lineasCrudas[i].match(lista);
      if (m) {
        let texto = m[3];
        while (i + 1 < lineasCrudas.length && /^\s{2,}\S/.test(lineasCrudas[i + 1]) && !lista.test(lineasCrudas[i + 1])) texto += ' ' + lineasCrudas[++i].trim();
        const num = /\d/.test(m[2]);
        flujo(new Paragraph({ alignment: AlignmentType.JUSTIFIED, spacing: { before: 0, after: 40, line: 240, lineRule: LineRuleType.AUTO },
          keepLines: true, indent: { left: 300, hanging: 240 }, children: [new TextRun({ text: num ? m[2] + '\t' : '•\t', font: FUENTE, size: 20 }), ...enLinea(texto, { size: 20 })],
          tabStops: [{ type: 'left', position: 300 }] }));
      }
      i++;
    }
    i--;
    continue;
  }
  if (/^\*\*[^*]+:\*\*/.test(l.trim()) || /^\*\*[^*]+\*\*:/.test(l.trim())) { flujo(parrafo(l.trim(), { alinear: AlignmentType.LEFT, despues: 30 })); continue; }
  const par = [l.trim()];
  while (i + 1 < lineasCrudas.length && lineasCrudas[i + 1].trim() && !/^(#{1,4}\s|\s*[-*+]\s|\s*\d+[.)]\s|\s*>|\s*\||\s*-{3,}\s*$|!\[|\*\*Tabla )/.test(lineasCrudas[i + 1])) par.push(lineasCrudas[++i].trim());
  const texto = par.join(' ');
  if (enRef && /^\[\d+\]/.test(texto)) flujo(new Paragraph({ alignment: AlignmentType.JUSTIFIED, spacing: { before: 0, after: 40, line: 220, lineRule: LineRuleType.AUTO }, indent: { left: 340, hanging: 340 }, children: enLinea(texto, { size: 16 }) }));
  else flujo(parrafo(texto));
}

// ---------- Portada (ancho completo) ----------
const portada = [
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 0, after: 120, line: 240, lineRule: LineRuleType.AUTO }, children: [new TextRun({ text: titulo, font: FUENTE, size: 48 })] }),
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 0, after: 60 }, children: enLinea(autores, { size: 22 }) }),
  ...afil.map((a) => new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 0, after: 20 }, children: enLinea(a, { size: 18, italics: true }) })),
];
if (nota) portada.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 60, after: 40 }, children: enLinea(nota, { size: 16, italics: true, color: GRIS }) }));
if (resumen) portada.push(new Paragraph({ alignment: AlignmentType.JUSTIFIED, spacing: { before: 140, after: 60 }, indent: { left: 360, right: 360 },
  children: [new TextRun({ text: 'Resumen—', font: FUENTE, size: 18, bold: true, italics: true }), ...enLinea(resumen, { size: 18, bold: true })] }));
if (claves) portada.push(new Paragraph({ alignment: AlignmentType.JUSTIFIED, spacing: { before: 0, after: 100 }, indent: { left: 360, right: 360 },
  children: [new TextRun({ text: 'Palabras clave—', font: FUENTE, size: 18, bold: true, italics: true }), ...enLinea(claves, { size: 18, bold: true })] }));

// ---------- Encabezado y pie ----------
const logos = fs.readFileSync(path.join(ASSETS, 'encabezado-oficial.jpg'));
const encPrimera = new Header({ children: [new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 0, after: 0, line: 240, lineRule: LineRuleType.AUTO }, children: [new ImageRun({ type: 'jpg', data: logos, transformation: { width: 560, height: Math.round(560 * 71 / 1304) } })] })] });
const encResto = new Header({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, spacing: { before: 0, after: 0, line: 240, lineRule: LineRuleType.AUTO }, children: [new TextRun({ text: 'UbicaJC · Proyecto final · Reto Carnes JC · JII 2026', font: FUENTE, size: 16, italics: true, color: GRIS })] })] });
const pie = new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ children: [PageNumber.CURRENT], font: FUENTE, size: 16 })] })] });

// ---------- Secciones: columnas y ancho completo ----------
const pagina = { size: { width: PAG.ancho, height: PAG.alto }, margin: { top: PAG.arriba, bottom: PAG.abajo, left: PAG.izq, right: PAG.der, header: 700, footer: 500 } };
// Portada y contraportada opcionales (imagen carta a página completa): PORTADA=... CONTRAPORTADA=...
const vacio = () => ({ headers: { default: new Header({ children: [] }), first: new Header({ children: [] }) }, footers: { default: new Footer({ children: [] }), first: new Footer({ children: [] }) } });
const hojaCompleta = (archivo) => ({ ...vacio(), properties: { page: { size: { width: PAG.ancho, height: PAG.alto }, margin: { top: 0, bottom: 0, left: 0, right: 0, header: 0, footer: 0 } } },
  children: [new Paragraph({ children: [new ImageRun({ type: archivo.endsWith('.png') ? 'png' : 'jpg', data: fs.readFileSync(archivo), transformation: { width: 816, height: 1056 },
    floating: { horizontalPosition: { relative: HorizontalPositionRelativeFrom.PAGE, offset: 0 }, verticalPosition: { relative: VerticalPositionRelativeFrom.PAGE, offset: 0 },
      behindDocument: true, wrap: { type: TextWrappingType.NONE } } })] })] });
const secciones = process.env.PORTADA ? [hojaCompleta(process.env.PORTADA)] : [];
secciones.push({ properties: { titlePage: true, page: { ...pagina, pageNumbers: { start: 1 } }, column: { count: 1 } },
  headers: { first: encPrimera, default: encResto }, footers: { first: pie, default: pie }, children: portada });
let flujoActual = [];
const volcar = () => { if (flujoActual.length) { secciones.push({ properties: { type: SectionType.CONTINUOUS, page: pagina, column: { count: 2, space: SEP, equalWidth: true } }, children: flujoActual }); flujoActual = []; } };
for (const b of bloques) {
  if (b.span) { volcar(); secciones.push({ properties: { type: SectionType.CONTINUOUS, page: pagina, column: { count: 1 } }, children: b.nodes }); }
  else flujoActual.push(...b.nodes);
}
volcar();
if (process.env.CONTRAPORTADA) secciones.push(hojaCompleta(process.env.CONTRAPORTADA));

const doc = new Document({
  creator: 'Equipo UbicaJC', title: titulo,
  styles: { default: { document: { run: { font: FUENTE, size: 20 }, paragraph: { spacing: { after: 60, line: 240 } } } } },
  sections: secciones,
});
Packer.toBuffer(doc).then((buf) => { fs.writeFileSync(salida, buf); console.log(`Listo: ${salida} (${secciones.length} secciones)`); });
