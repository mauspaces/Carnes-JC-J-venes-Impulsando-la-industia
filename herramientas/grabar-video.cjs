// Graba la animación 3D cuadro por cuadro (determinista con setTime) y la codifica con ffmpeg.
// Uso: node herramientas/grabar-video.cjs [salida.mp4] [segundos_max]
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const path = require('path');
const salida = process.argv[2] || path.join(__dirname, '..', 'entrega', 'UbicaJC_animacion3d.mp4');
const html = 'file://' + path.join(__dirname, '..', 'proyecto-final', 'animacion3d', 'index.html') + '?quieto';
const FPS = 30;
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  await p.goto(html);
  await p.waitForFunction(() => window.__ubica);
  await p.addStyleTag({ content: '.btn { visibility: hidden; }' });  // en un video los botones no sirven
  const dur = Math.min(await p.evaluate(() => window.__ubica.duracion), +(process.argv[3] || 1e9));
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-',
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', salida], { stdio: ['pipe', 'inherit', 'inherit'] });
  const total = Math.round(dur * FPS), t0 = Date.now();
  for (let f = 0; f < total; f++) {
    await p.evaluate((s) => { window.__ubica.setTime(s); window.__ubica.renderOnce(); }, f / FPS);
    const img = await p.screenshot({ type: 'jpeg', quality: 95 });
    if (!ff.stdin.write(img)) await new Promise((r) => ff.stdin.once('drain', r));
    if (f % 150 === 0) console.log(`cuadro ${f}/${total} · ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  }
  ff.stdin.end();
  await new Promise((r) => ff.on('close', r));
  await b.close();
  console.log('listo:', salida);
})();
