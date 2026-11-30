import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { enRuta, asignarViajes, minutosBuscando, azar } from '../src/ruta.js';

test('enRuta recorre la polilínea por distancia', () => {
  const r = [[0, 0], [10, 0], [10, 10]];
  assert.deepEqual(enRuta(r, 0).slice(0, 2), [0, 0]);
  assert.deepEqual(enRuta(r, 0.5).slice(0, 2), [10, 0]);
  assert.deepEqual(enRuta(r, 1).slice(0, 2), [10, 10]);
  assert.deepEqual(enRuta(r, 2).slice(0, 2), [10, 10]);
});

test('dos viajes al mismo tiempo usan montacargas distintos', () => {
  const v = asignarViajes([{ ini: 0, fin: 5 }, { ini: 1, fin: 3 }, { ini: 6, fin: 7 }], 2);
  assert.notEqual(v[0].montacargas, v[1].montacargas);
  assert.equal(v[2].montacargas, 0);
});

test('a las 14:22 Hoy ya perdió minutos buscando y UbicaJC + RFID no', () => {
  const d = JSON.parse(readFileSync(new URL('../../simulacion/animacion_datos.json', import.meta.url)));
  const t = 14 * 60 + 22 - 6 * 60;
  assert.ok(minutosBuscando(d.escenarios.S0, t) > 0);
  assert.equal(minutosBuscando(d.escenarios.S3, t), 0);
  const total = d.escenarios.S0.filter((e) => e.tipo === 'busqueda').reduce((s, e) => s + e.min, 0);
  assert.ok(total > 0 && Math.abs(minutosBuscando(d.escenarios.S0, 960) - total) < 0.01);
});

test('azar es determinista', () => {
  const [a, b] = [azar(11), azar(11)];
  assert.equal(a(), b());
});
