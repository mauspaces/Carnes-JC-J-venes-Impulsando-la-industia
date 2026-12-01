import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ESCENAS, DURACION, escenaEn, camaraEn } from '../src/guion.js';
const anim = JSON.parse(readFileSync(new URL('../../simulacion/animacion_datos.json', import.meta.url)));

test('las escenas cubren todo el recorrido sin huecos', () => {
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
  assert.equal(escenaEn(DURACION - 5).tMin, 960);
  assert.ok(escenaEn(DURACION - 5).final);
});

test('la escena del portal usa el mundo UbicaJC + RFID y cae sobre salidas y una entrada de C1 y C2', () => {
  const e = ESCENAS.find((x) => x.mundo === 1);
  assert.ok(e && e.modo === 'una');
  const S3 = anim.escenarios.S3.filter((x) => x.tipo === 'tarima' && ['C1', 'C2'].includes(x.cam));
  const salidas = S3.filter((x) => x.etapa === 'anden' && x.t >= e.t0 && x.t <= e.t1);
  const entradas = S3.filter((x) => x.etapa === 'camara' && x.t >= e.t0 && x.t <= e.t1);
  assert.ok(salidas.length >= 4, `salidas: ${salidas.length}`);
  assert.ok(entradas.length >= 1, `entradas: ${entradas.length}`);
  assert.equal(escenaEn(e.s0 + 1).mundo, 1);
});
