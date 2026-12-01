// Renderiza cada <section> de proyecto-final/presentacion/deck.html a PNG 1920x1080.
const { chromium } = require('playwright');
const path = require('path');
const dir = path.join(__dirname, '..', 'proyecto-final', 'presentacion');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  await p.goto(require('url').pathToFileURL(path.join(dir, 'deck.html')).href);
  await p.evaluate(() => document.fonts.ready);
  const secciones = await p.$$('section');
  for (let i = 0; i < secciones.length; i++) {
    await secciones[i].screenshot({ path: path.join(dir, `lamina-${String(i + 1).padStart(2, '0')}.png`) });
  }
  console.log('láminas:', secciones.length);
  await b.close();
})();
