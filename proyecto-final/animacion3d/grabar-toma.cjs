// Graba una toma de la planta 3D con reloj y cámara controlados (sin el guion de 92 s), a la velocidad que se elija.
// Uso: node grabar-toma.cjs toma.json salida.mp4   (o salida.png para un solo cuadro en el segundo "foto")
// toma.json: { "fps": 24, "segundos": 25, "mundo": 1, "modo": "una"|"dividida", "foto": 3,
//              "claves": [ { "s": 0, "tMin": 243.5, "pos": [x,y,z], "mira": [x,y,z] }, ... ] }
// Entre claves todo se interpola lineal; tMin avanza con el reloj del modelo (eventos reales de la simulación).
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const [tomaArg, salida] = process.argv.slice(2);
const toma = JSON.parse(fs.readFileSync(tomaArg, 'utf8'));
const mezcla = (a, b, u) => (Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * u) : a + (b - a) * u);
function en(s) {
  const k = toma.claves;
  let i = k.findIndex((c) => c.s > s);
  if (i <= 0) i = i === 0 ? 1 : k.length - 1;
  const [a, b] = [k[i - 1], k[i]];
  const u = Math.min(1, Math.max(0, (s - a.s) / (b.s - a.s)));
  return { tMin: mezcla(a.tMin, b.tMin, u), pos: mezcla(a.pos, b.pos, u), mira: mezcla(a.mira, b.mira, u) };
}
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  await p.goto('file://' + path.resolve(__dirname, 'index.html') + '?quieto');
  await p.waitForFunction(() => window.__ubica);
  const cuadro = (s) => p.evaluate((c) => window.__ubica.foto(c), { ...en(s), mundo: toma.mundo ?? 0, modo: toma.modo ?? 'una', hud: true, etiquetas: true, zonas: false });
  if (salida.endsWith('.png')) { await cuadro(toma.foto ?? 0); await p.screenshot({ path: salida }); await b.close(); return; }
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(toma.fps), '-i', '-',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '24', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', salida], { stdio: ['pipe', 'inherit', 'inherit'] });
  const total = Math.round(toma.segundos * toma.fps);
  for (let f = 0; f < total; f++) {
    await cuadro(f / toma.fps);
    const img = await p.screenshot({ type: 'jpeg', quality: 94 });
    if (!ff.stdin.write(img)) await new Promise((r) => ff.stdin.once('drain', r));
    if (f % 120 === 0) console.log(`cuadro ${f}/${total}`);
  }
  ff.stdin.end();
  await new Promise((r) => ff.on('close', r));
  await b.close();
  console.log('listo:', salida);
})().catch((e) => { console.error(e); process.exit(1); });
