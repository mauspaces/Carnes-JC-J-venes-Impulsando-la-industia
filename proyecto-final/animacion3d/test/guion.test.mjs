import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ESCENAS, DURACION, escenaEn, camaraEn } from '../src/guion.js';
const anim = JSON.parse(readFileSync(new URL('../../simulacion/animacion_datos.json', import.meta.url)));

test('las escenas cubren los 80 s sin huecos', () => {
  assert.equal(ESCENAS[0].s0, 0);
  ESCENAS.slice(1).forEach((e, i) => assert.equal(e.s0, ESCENAS[i].s1));
  assert.equal(ESCENAS.at(-1).s1, DURACION);
});

test('la escena de la búsqueda cae sobre la búsqueda de 15 min de Hoy', () => {
  const b = anim.escenarios.S0.find((x) => x.tipo === 'busqueda' && x.min === 15);
  const e = ESCENAS.find((x) => x.relato && x.t0 > 400);
  assert.ok(e.t0 < b.t && e.t1 > b.t + 15, `${e.t0}-${e.t1} vs ${b.t}`);
});

test('la cámara no salta entre cuadros', () => {
  for (let s = 0; s < DURACION - 0.05; s += 1 / 30) {
    const [a, b] = [camaraEn(s), camaraEn(s + 1 / 30)];
    const d = Math.hypot(...a.pos.map((v, i) => v - b.pos[i]));
    assert.ok(d < 4, `s=${s.toFixed(2)} salto ${d.toFixed(2)}`);
  }
});

test('el final muestra el día completo', () => {
  assert.equal(escenaEn(70).tMin, 960);
  assert.ok(escenaEn(70).final);
});
