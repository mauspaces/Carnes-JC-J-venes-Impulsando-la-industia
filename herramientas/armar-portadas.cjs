// Convierte portada.html y contraportada.html en PNG tamaño carta a 300 dpi (2550 x 3300).
const { chromium } = require('playwright');
const path = require('path');
const dir = path.join(__dirname, '..', 'proyecto-final', 'portadas');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 816, height: 1056 }, deviceScaleFactor: 3.125 });
  for (const n of process.argv.slice(2).length ? process.argv.slice(2) : ['portada', 'contraportada']) {
    await p.goto('file://' + path.join(dir, `${n}.html`));
    await p.evaluate(() => document.fonts.ready);
    await p.screenshot({ path: path.join(dir, `${n}.png`) });
    console.log('listo', n);
  }
  await b.close();
})();
