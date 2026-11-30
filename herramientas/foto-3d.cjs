// Render limpio del gemelo 3D: node herramientas/foto-3d.cjs salida.png ancho alto escala '{"pos":[..],"mira":[..],"tMin":..}'
const { chromium } = require('playwright');
(async () => {
  const [,, salida, w, h, k, cfg] = process.argv;
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: +k });
  await p.goto('file://' + require('path').join(__dirname, '..', 'proyecto-final', 'animacion3d', 'index.html') + '?quieto');
  await p.waitForFunction(() => window.__ubica);
  await p.evaluate((c) => window.__ubica.foto(JSON.parse(c)), cfg);
  await p.evaluate((c) => window.__ubica.foto(JSON.parse(c)), cfg);
  await p.screenshot({ path: salida });
  await b.close();
})();
