// Pruebas en Chromium real (WebGL por SwiftShader). Requieren index.html ya armado (node build.mjs).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const { chromium } = createRequire(import.meta.url)('playwright');
const archivo = 'file://' + fileURLToPath(new URL('../index.html', import.meta.url)) + '?quieto';
let navegador;
const abrir = async (width, height) => {
  const p = await navegador.newPage({ viewport: { width, height } });
  const red = [], errores = [];
  p.on('request', (r) => { if (!/^(file|data|blob):/.test(r.url())) red.push(r.url()); });
  p.on('pageerror', (e) => errores.push(e.message));
  await p.goto(archivo);
  await p.waitForFunction(() => window.__ubica);
  return { p, red, errores };
};
before(async () => { navegador = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); });
after(() => navegador.close());

test('a las 14:22 el HUD de Hoy marca minutos buscando y el de UbicaJC + RFID marca 0', async () => {
  const { p } = await abrir(1920, 1080);
  // en la escena dividida, s tal que el reloj marque 14:22 (t = 502 min)
  const s = await p.evaluate(() => { const e = window.__ubica.escenas.find((x) => x.modo === 'dividida' && !x.final); return e.s0 + (502 - e.t0) / (e.t1 - e.t0) * (e.s1 - e.s0); });
  await p.evaluate((x) => { window.__ubica.setTime(x); window.__ubica.renderOnce(); }, s);
  assert.equal(await p.textContent('#reloj'), '14:22Día simulado');
  const hud = await p.evaluate(() => window.__ubica.hud());
  assert.ok(parseFloat(hud.izq) > 0, hud.izq);
  assert.equal(parseFloat(hud.der), 0);
});

test('no hace ninguna petición de red ni tira errores', async () => {
  const { p, red, errores } = await abrir(1366, 768);
  for (const s of [5, 30, 50, 70]) await p.evaluate((x) => { window.__ubica.setTime(x); window.__ubica.renderOnce(); }, s);
  assert.deepEqual(red, []);
  assert.deepEqual(errores, []);
});

test('cada vista queda por debajo de 150 llamadas de dibujo', async () => {
  const { p } = await abrir(1366, 768);
  for (const s of [5, 30, 50]) {
    const n = await p.evaluate((x) => { window.__ubica.setTime(x); window.__ubica.renderOnce(); return window.__ubica.drawCalls(); }, s);
    assert.ok(n < 150, `s=${s}: ${n}`);
  }
});

test('a 1366x768 el texto del HUD no se desborda', async () => {
  const { p } = await abrir(1366, 768);
  await p.evaluate(() => { window.__ubica.setTime(50); window.__ubica.renderOnce(); });
  const desbordes = await p.evaluate(() => [...document.querySelectorAll('.kpi, .lado > div, .relato, .tiempo')]
    .filter((el) => el.scrollWidth > el.clientWidth + 1 || el.getBoundingClientRect().right > innerWidth).map((el) => el.className));
  assert.deepEqual(desbordes, []);
  const izq = await p.$eval('#kpisIzq', (el) => el.getBoundingClientRect());
  assert.ok(izq.right <= 683 + 1, `KPI izquierdo invade la otra mitad: ${izq.right}`);
});

test('sin WebGL 2 muestra un mensaje en lugar de una pantalla en blanco', async () => {
  const p = await navegador.newPage();
  await p.addInitScript(() => { const o = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return t === 'webgl2' ? null : o.call(this, t, ...a); }; });
  await p.goto(archivo);
  assert.match(await p.textContent('body'), /necesita WebGL 2/);
});

test('al final del día, UbicaJC ilumina las 10 posiciones de la lista de conteo del modelo', async () => {
  const { p } = await abrir(1366, 768);
  // s del recorrido dividido en que el reloj pasa de las 19:00 (t = 780 min) y uno antes
  const [tarde, antes] = await p.evaluate(() => { const e = window.__ubica.escenas.find((x) => x.modo === 'dividida' && !x.final);
    const s = (t) => e.s0 + (t - e.t0) / (e.t1 - e.t0) * (e.s1 - e.s0); return [s(800), s(700)]; });
  const ia = await p.evaluate((x) => { window.__ubica.setTime(x); window.__ubica.renderOnce(); return window.__ubica.conteo(); }, tarde);
  assert.deepEqual(ia, { posiciones: 10, visible: true, origen: 'sintetico' });
  const temprano = await p.evaluate((x) => { window.__ubica.setTime(x); window.__ubica.renderOnce(); return window.__ubica.conteo().visible; }, antes);
  assert.equal(temprano, false);
});

test('los cruces del portal salen del orden A/B: entrada A→B y salida B→A', async () => {
  const { p } = await abrir(1366, 768);
  const cruces = await p.evaluate(() => window.__ubica.cruces());
  assert.ok(cruces.some((c) => c.dir === 'entrada') && cruces.some((c) => c.dir === 'salida'));
  for (const c of cruces) assert.equal(c.dir, c.tA < c.tB ? 'entrada' : 'salida');
  // la escena del portal muestra al menos un cruce de C1 o C2
  const e = await p.evaluate(() => window.__ubica.escenas.find((x) => x.mundo === 1));
  assert.ok(cruces.some((c) => ['C1', 'C2'].includes(c.cam) && c.tA >= e.t0 && c.tB <= e.t1));
});

test('los controles funcionan: velocidad, línea de tiempo, Explorar, escenario y clic en una cámara', async () => {
  const p = await navegador.newPage({ viewport: { width: 1600, height: 900 } });
  const errores = []; p.on('pageerror', (e) => errores.push(e.message));
  await p.goto(archivo.replace('?quieto', ''));
  await p.waitForFunction(() => window.__ubica);
  await p.click('#btnVel'); assert.equal(await p.textContent('#btnVel'), '2×');
  await p.click('#btnPlay'); assert.equal((await p.evaluate(() => window.__ubica.estado())).reproduciendo, false);
  const caja = await p.$eval('#pista', (el) => { const r = el.getBoundingClientRect(); return [r.left, r.top + r.height / 2, r.width]; });
  await p.mouse.click(caja[0] + caja[2] * 0.5, caja[1]);
  const s = (await p.evaluate(() => window.__ubica.estado())).s;
  assert.ok(Math.abs(s - 46) < 2, `s=${s}`);
  await p.click('#btnVista');
  assert.ok(await p.isVisible('#barraExplorar'));
  await p.click('[data-vista="S3"]');
  assert.equal((await p.evaluate(() => window.__ubica.estado())).vista, 'S3');
  await p.click('[data-toma="camaras"]');
  await p.waitForTimeout(1500);
  await p.evaluate(() => window.__ubica.renderOnce());
  const etq = p.locator('.etq[data-zona="C3A"]:not(.oculto)').first();
  await etq.click();
  assert.equal((await p.evaluate(() => window.__ubica.estado())).volando, true);
  assert.match(await p.textContent('#ficha'), /C3A .*32 racks .*160 niveles .*480 plazas/s);
  assert.deepEqual(errores, []);
});

test('portal RFID: decide como el firmware, sin red ni errores, y sus botones funcionan', async () => {
  const url = 'file://' + fileURLToPath(new URL('../portal-rfid.html', import.meta.url));
  const p = await navegador.newPage({ viewport: { width: 1366, height: 768 } });
  const red = [], errores = [];
  p.on('request', (r) => { if (!/^(file|data|blob):/.test(r.url())) red.push(r.url()); });
  p.on('pageerror', (e) => errores.push(e.message));
  await p.goto(url + '?quieto');
  await p.waitForFunction(() => window.__portal);
  const en = (s) => p.evaluate((x) => { window.__portal.setTime(x); window.__portal.renderOnce(); return window.__portal.estado(); }, s);
  assert.deepEqual([(await en(12)).decision, (await en(25)).decision, (await en(38)).decision, (await en(51)).decision, (await en(64)).decision, (await en(77)).decision],
    ['entrada', 'salida', 'desconocida', 'desconocida', 'desconocida', 'sin-lectura']);
  assert.match(await p.textContent('#decision'), /Sin lectura/);
  assert.ok(await p.evaluate(() => window.__portal.drawCalls()) < 150);
  await p.click('.caso[data-i="2"]');
  assert.equal((await p.evaluate(() => window.__portal.estado())).caso, 'parcial');
  await p.click('[data-modo="HF"]');
  assert.equal((await p.evaluate(() => window.__portal.estado())).modo, 'HF');
  assert.match(await p.textContent('.regla'), /Un cruce no confirma un rack/);
  assert.deepEqual(red, []);
  assert.deepEqual(errores, []);
});

test('historia del proceso: carga sin red ni errores y el portal lee A antes que B', async () => {
  const p = await navegador.newPage({ viewport: { width: 1366, height: 768 } });
  const red = [], errores = [];
  p.on('request', (r) => { if (!/^(file|data|blob):/.test(r.url())) red.push(r.url()); });
  p.on('pageerror', (e) => errores.push(e.message));
  await p.goto('file://' + fileURLToPath(new URL('../historia.html', import.meta.url)) + '?quieto');
  await p.waitForFunction(() => window.__historia);
  const l = await p.evaluate(() => window.__historia.lecturas);
  assert.ok(l.A < l.B);
  await p.evaluate(() => { window.__historia.setTime(34); window.__historia.renderOnce(); });
  assert.equal(await p.locator('#telefono .cuerpo:not([hidden])').count(), 1);
  assert.deepEqual(red, []);
  assert.deepEqual(errores, []);
});
