import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { crearPlanta } from '../src/escena.js';

// Según el plano: C1, C2 y C5 con 8 racks por lado; C3A, C3B y C4 con 16 por lado. 3 tarimas de fondo por nivel.
const camaras = { C1: { racks: 16, tipo: 'cong' }, C2: { racks: 16, tipo: 'fresco' }, C3A: { racks: 32, tipo: 'cong' },
  C3B: { racks: 32, tipo: 'cong' }, C4: { racks: 32, tipo: 'cong' }, C5: { racks: 16, tipo: 'fresco' } };
const planta = crearPlanta(THREE, { camaras });

test('una posición de rack cae dentro de su cámara', () => {
  const p = planta.posicionRack('C3A', 15, 4, 2);
  assert.ok(planta.zonas.get('C3A').containsPoint(p));
  assert.ok(!planta.zonas.get('C3B').containsPoint(p));
});

test('cada posición de cada cámara es distinta y está dentro de su caja', () => {
  const vistas = new Set();
  let total = 0;
  for (const [cam, { racks }] of Object.entries(camaras)) {
    for (let r = 0; r < racks; r++) for (let n = 0; n < 5; n++) for (let s = 0; s < 3; s++) {
      const p = planta.posicionRack(cam, r, n, s);
      assert.ok(planta.zonas.get(cam).containsPoint(p), `${cam} ${r} ${n} ${s}`);
      vistas.add(p.toArray().map((v) => v.toFixed(2)).join());
      total++;
    }
  }
  assert.equal(total, (32 * 3 + 16 * 3) * 5 * 3);
  assert.equal(vistas.size, total);
});

test('cada cámara tiene su puerta en el pasillo de montacargas', () => {
  for (const cam of Object.keys(camaras)) {
    const puerta = planta.puertas.get(cam);
    assert.ok(puerta, cam);
    assert.ok(planta.zonas.get('pasillo').containsPoint(puerta), cam);
  }
});

test('la planta cabe en el presupuesto de llamadas de dibujo', () => {
  let mallas = 0;
  planta.grupo.traverse((o) => { if (o.isMesh) mallas++; });
  assert.ok(mallas < 70, `mallas: ${mallas}`);
});

test('las cámaras de 32 racks son el doble de profundas que las de 16 (16 contra 8 por lado)', () => {
  const fondo = (c) => { const z = planta.zonas.get(c); return z.max.z - z.min.z; };
  assert.ok(fondo('C3A') > 1.7 * fondo('C1') - 6, `${fondo('C3A')} vs ${fondo('C1')}`);
  assert.ok(Math.abs(fondo('C1') - fondo('C5')) < 0.01);
});

test('las 3 tarimas de un nivel van una detrás de otra, alejándose del pasillo', () => {
  const [a, b, c] = [0, 1, 2].map((s) => planta.posicionRack('C1', 0, 0, s));
  assert.ok(Math.abs(a.z - b.z) < 0.01 && Math.abs(b.z - c.z) < 0.01);
  const pasillo = planta.puertas.get('C1').x;
  assert.ok(Math.abs(a.x - pasillo) < Math.abs(b.x - pasillo) && Math.abs(b.x - pasillo) < Math.abs(c.x - pasillo));
});
