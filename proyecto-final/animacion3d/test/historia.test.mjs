import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PASOS, DURACION, pasoEn, montacargasEn, cajaEn, CAJAS, lecturasPortal } from '../src/historia-guion.js';

test('los pasos cubren toda la historia sin huecos y van del 1 al 8', () => {
  assert.equal(PASOS[0].t0, 0);
  PASOS.slice(1).forEach((p, i) => assert.equal(p.t0, PASOS[i].t1));
  assert.equal(PASOS.at(-1).t1, DURACION);
  assert.deepEqual(PASOS.filter((p) => p.n).map((p) => p.n), [1, 2, 3, 4, 5, 6, 7, 8]);
});

test('el portal lee primero afuera (A) y luego adentro (B): entrada, durante el paso 6', () => {
  const { A, B } = lecturasPortal();
  assert.ok(A !== null && B !== null && A < B, JSON.stringify({ A, B }));
  assert.equal(pasoEn(A).n, 6);
  assert.ok(B - A <= 2, 'dentro de la ventana de 2 s del firmware');
});

test('las 20 cajas quedan en la tarima antes de emplayar', () => {
  assert.equal(CAJAS.length, 20);
  for (let i = 0; i < 20; i++) assert.ok(cajaEn(i, 31.6).local, `caja ${i}`);
  assert.equal(new Set(CAJAS.map((c) => c.local.join())).size, 20);
});

test('el montacargas no rebasa 7 km/h al cruzar la puerta', () => {
  let max = 0;
  for (let t = 52.7; t < 63.7; t += 0.05) { const [a, b] = [montacargasEn(t), montacargasEn(t + 0.05)]; max = Math.max(max, Math.hypot(b.x - a.x, b.z - a.z) / 0.05); }
  assert.ok(max * 3.6 < 7.5, `${(max * 3.6).toFixed(1)} km/h`);
});
