// Graba una página 3D cuadro por cuadro (determinista con setTime) en un MP4 sin audio.
// Uso: node grabar.cjs index.html|portal-rfid.html salida.mp4 [fps] [segundos_max] [segundo_inicial]
// Requiere Playwright (Chromium) y ffmpeg. Sin red: todo viene incrustado en el HTML.
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const path = require('path');

const [pagina = 'index.html', salida = 'salida.mp4', fpsArg = '30', maxArg, inicioArg = '0'] = process.argv.slice(2);
const INICIO = +inicioArg;
const FPS = +fpsArg;
const api = pagina.includes('portal') ? '__portal' : pagina.includes('historia') ? '__historia' : '__ubica';
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  await p.goto('file://' + path.resolve(__dirname, pagina) + '?quieto');
  await p.waitForFunction((a) => window[a], api);
  // En un video los botones no sirven; el sello de "simulado" y el pie se quedan.
  await p.addStyleTag({ content: '.btn, .teclas, .todo, .tiempo { visibility: hidden !important; }' });
  const dur = Math.min(await p.evaluate((a) => window[a].duracion, api) - INICIO, +(maxArg || 1e9));
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', salida], { stdio: ['pipe', 'inherit', 'inherit'] });
  const total = Math.round(dur * FPS), t0 = Date.now();
  for (let f = 0; f < total; f++) {
    await p.evaluate(([a, s]) => { window[a].setTime(s); window[a].renderOnce(); }, [api, INICIO + f / FPS]);
    const img = await p.screenshot({ type: 'jpeg', quality: 94 });
    if (!ff.stdin.write(img)) await new Promise((r) => ff.stdin.once('drain', r));
    if (f % 300 === 0) console.log(`${pagina}: cuadro ${f}/${total} · ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  }
  ff.stdin.end();
  await new Promise((r) => ff.on('close', r));
  await b.close();
  console.log('listo:', salida);
})().catch((e) => { console.error(e); process.exit(1); });
