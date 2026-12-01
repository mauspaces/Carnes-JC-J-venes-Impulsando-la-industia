import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CASOS, VENTANA_S, DURACION_CASO, lecturas, clasificar, posicion, enSecuencia, DURACION } from '../src/portal-logica.js';

const caso = (id) => CASOS.find((c) => c.id === id);
const final = (id, modo) => clasificar(lecturas(caso(id), DURACION_CASO, modo), DURACION_CASO);

test('la ventana y el tiempo de misma etiqueta son los del firmware', () => {
  const ino = readFileSync(new URL('../../../portal/esp32/portal_referencia/portal_referencia.ino', import.meta.url), 'utf8');
  assert.match(ino, /MISMO_TAG_MS = 3000/);
  assert.match(ino, new RegExp(`VENTANA_MS = ${VENTANA_S * 1000}\\b`));
});

test('exterior y luego interior es entrada; al revés, salida', () => {
  assert.equal(final('entrada').estado, 'entrada');
  assert.equal(final('salida').estado, 'salida');
  const l = lecturas(caso('entrada'), DURACION_CASO);
  assert.deepEqual(l.map((r) => r.zona), ['A', 'B']);
});

test('si solo lee una zona no se adivina: dirección desconocida', () => {
  for (const id of ['parcial', 'retroceso', 'espera']) assert.equal(final(id).estado, 'desconocida', id);
  assert.ok(lecturas(caso('parcial'), DURACION_CASO).every((r) => r.zona === 'A'));
});

test('la decisión espera la ventana: antes de 2 s queda pendiente', () => {
  const l = lecturas(caso('parcial'), DURACION_CASO);
  assert.equal(clasificar(l, l[0].t + VENTANA_S - 0.1).estado, 'pendiente');
  assert.equal(clasificar(l, l[0].t + VENTANA_S + 0.1).estado, 'desconocida');
});

test('la tarima que espera junto a la cortina se vuelve a leer cada 3 s, sin dirección', () => {
  const l = lecturas(caso('espera'), DURACION_CASO);
  assert.ok(l.length >= 2 && l.every((r) => r.zona === 'A'), JSON.stringify(l));
});

test('con el demostrador HF (centímetros) la tarima que cruza no se lee', () => {
  assert.equal(final('entrada', 'HF').estado, 'sin-lectura');
});

test('el recorrido cruza la cortina solo en entrada, salida y parcial', () => {
  for (const c of CASOS) {
    const xs = Array.from({ length: 81 }, (_, i) => posicion(c, i / 80 * DURACION_CASO));
    const cruza = Math.min(...xs) < 0 && Math.max(...xs) > 0;
    assert.equal(cruza, ['entrada', 'salida', 'parcial'].includes(c.id), c.id);
  }
});

test('el montacargas cruza la cortina a velocidad de cámara de frío (menos de 7 km/h)', () => {
  const c = caso('entrada');
  let max = 0;
  for (let t = 0; t < DURACION_CASO; t += 0.05) max = Math.max(max, Math.abs(posicion(c, t + 0.05) - posicion(c, t)) / 0.05);
  assert.ok(max * 3.6 < 7, `${(max * 3.6).toFixed(1)} km/h`);
});

test('la secuencia del video recorre los cinco casos UHF y termina con HF', () => {
  assert.equal(DURACION, 6 * DURACION_CASO);
  assert.equal(enSecuencia(0).caso.id, 'entrada');
  assert.equal(enSecuencia(DURACION - 0.1).modo, 'HF');
});
