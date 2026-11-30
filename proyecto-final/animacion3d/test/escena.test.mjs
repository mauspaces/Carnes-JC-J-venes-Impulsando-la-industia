import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { crearPlanta } from '../src/escena.js';

const camaras = { C1: { racks: 32, tipo: 'cong' }, C2: { racks: 32, tipo: 'fresco' }, C3A: { racks: 16, tipo: 'cong' },
  C3B: { racks: 16, tipo: 'cong' }, C4: { racks: 32, tipo: 'cong' }, C5: { racks: 32, tipo: 'fresco' } };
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
  assert.equal(total, (32 * 4 + 16 * 2) * 5 * 3);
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
