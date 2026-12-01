// Capturas de alta resolución del modelo ejecutado (Chromium + WebGL), para el reporte y la presentación.
// Uso: node capturas.cjs [carpeta=../figuras3d]. Mismos instantes que citan los pies de figura del reporte.
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const dir = path.resolve(__dirname, process.argv[2] || '../figuras3d');
fs.mkdirSync(dir, { recursive: true });
// [archivo, ancho, alto, escala, configuración de foto()]
const FIGURAS = [
  // Fig. 1: planta completa con zonas (sin HUD)
  ['layout-3d.png', 1600, 900, 2, { pos: [-20, 150, 205], mira: [66, 0, 38], tMin: 300, zonas: true, etiquetas: true }],
  // Fig. 3: mismo día a las 18:20 (t = 740 min), referencia contra UbicaJC + RFID, con indicadores
  ['comparacion-3d.png', 1920, 1080, 2, { pos: [89, 178, 160], mira: [89, 0, 63], tMin: 740, modo: 'dividida', hud: true, etiquetas: true }],
  // Fig. G3: búsqueda por ubicación que no coincide en C2 (referencia)
  ['busqueda-3d.png', 1920, 1080, 2, { pos: [50, 48, 110], mira: [72, 3, 66], tMin: 493, etiquetas: true }],
  // Nuevas: detalle de racks de C3A, puertas con zonas A/B y montacargas, y vista oblicua de cámaras
  ['camara-c3a-3d.png', 1920, 1080, 2, { pos: [104, 44, 26], mira: [84, 2, 74], tMin: 600, mundo: 1, etiquetas: true }],
  ['puertas-rfid-3d.png', 1920, 1080, 2, { pos: [56, 33, 37], mira: [66.5, 0, 58.5], tMin: 247.6, mundo: 1, etiquetas: true }],
  ['camaras-oblicua-3d.png', 1920, 1080, 2, { pos: [150, 70, 20], mira: [90, 0, 70], tMin: 520, mundo: 1, etiquetas: false }],
];
const GPU = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'];

(async () => {
  const b = await chromium.launch({ args: GPU });
  for (const [archivo, w, h, k0, cfg] of FIGURAS) {
    const k = +(process.env.ESCALA || k0);
    const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: k });
    await p.goto('file://' + path.join(__dirname, 'index.html') + '?quieto');
    await p.waitForFunction(() => window.__ubica);
    await p.evaluate((c) => { window.__ubica.foto(c); window.__ubica.foto(c); }, cfg);
    await p.screenshot({ path: path.join(dir, archivo) });
    await p.close();
    console.log(archivo);
  }
  // Explicador del portal: entrada decidida y caso "solo lee una zona" (con su HUD)
  for (const [archivo, s] of [['portal-entrada-3d.png', 4.6], ['portal-revision-3d.png', 21.5]]) {
    const p = await b.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: +(process.env.ESCALA || 2) });
    await p.goto('file://' + path.join(__dirname, 'portal-rfid.html') + '?quieto');
    await p.waitForFunction(() => window.__portal);
    await p.addStyleTag({ content: '.btn, .todo { visibility: hidden !important; }' });
    await p.evaluate((x) => { window.__portal.setTime(x); window.__portal.renderOnce(); }, s);
    await p.screenshot({ path: path.join(dir, archivo) });
    await p.close();
    console.log(archivo);
  }
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
