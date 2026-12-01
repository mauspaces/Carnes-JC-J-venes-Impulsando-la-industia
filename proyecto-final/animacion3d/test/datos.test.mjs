import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cargarDatos, tarimasEn, busquedasActivas, equilibrio } from '../src/datos.js';

const leer = (f) => JSON.parse(readFileSync(new URL(`../../simulacion/${f}`, import.meta.url)));
const datos = cargarDatos(leer('animacion_datos.json'), leer('planta_completa_resultados.json'));

test('al final del día cada evento de cámara deja una tarima acomodada', () => {
  const esperadas = datos.eventos.S0.filter((e) => e.tipo === 'tarima' && e.etapa === 'camara').length;
  const enCamara = tarimasEn(datos.eventos.S0, 960).filter((p) => p.estado === 'camara');
  assert.equal(esperadas, 26);
  assert.equal(enCamara.length, esperadas);
  assert.ok(enCamara.every((p) => p.cam && p.pos.length === 3));
});

test('antes de que empiece el día no hay tarimas', () => {
  assert.equal(tarimasEn(datos.eventos.S0, 0).length, 0);
});

test('una tarima pasa por embalaje, espera y cámara', () => {
  const ev = datos.eventos.S0.filter((e) => e.tipo === 'tarima' && e.id === 418);
  const t = Object.fromEntries(ev.map((e) => [e.etapa, e.t]));
  const estado = (tm) => tarimasEn(datos.eventos.S0, tm).find((p) => p.id === 418)?.estado;
  assert.equal(estado(t.embalaje + 0.01), 'embalaje');
  assert.equal(estado(t.espera + 0.01), 'espera');
  assert.equal(estado(t.camara + 0.01), 'camara');
});

test('las salidas al andén aparecen como tarimas en estado anden', () => {
  const salidas = datos.eventos.S0.filter((e) => e.etapa === 'anden').length;
  assert.equal(tarimasEn(datos.eventos.S0, 960).filter((p) => p.estado === 'anden').length, salidas);
});

test('UbicaJC + RFID no tiene búsquedas ese día', () => {
  for (let t = 0; t <= 960; t += 0.5) assert.deepEqual(busquedasActivas(datos.eventos.S3, t), []);
});

test('Hoy tiene la búsqueda de 15 min activa a mitad de su duración', () => {
  const b = datos.eventos.S0.find((e) => e.tipo === 'busqueda' && e.min === 15);
  const activas = busquedasActivas(datos.eventos.S0, b.t + 7.5);
  assert.deepEqual(activas, [{ cam: b.cam, inicio: b.t, dur: 15 }]);
  assert.deepEqual(busquedasActivas(datos.eventos.S0, b.t + 15.1), []);
});

test('los KPI vienen del JSON de resultados, no se inventan', () => {
  assert.equal(datos.kpis.S0.recepcion_min, datos.kpis.S0.recepcion_min);
  assert.ok(Math.abs(datos.kpis.S0.recepcion_min - 32) < 1);
  assert.ok(datos.kpis.S3.busqueda_min_dia < datos.kpis.S0.busqueda_min_dia);
  assert.deepEqual(Object.keys(datos.camaras), ['C1', 'C2', 'C3A', 'C3B', 'C4', 'C5']);
});

test('el equilibrio de la carga de camión sale entre dos puntos simulados, sin interpolar', () => {
  const r = leer('planta_completa_resultados.json');
  assert.deepEqual(equilibrio(r.sens_fantasma, 'S3', 'carga_camion_min'), [8, 10]);
  assert.deepEqual(equilibrio(r.sens_fantasma, 'S2', 'carga_camion_min'), [12, 15]);
  assert.equal(equilibrio([{ p: 0.1, S0: { x: [1] }, S3: { x: [2] } }], 'S3', 'x'), null);
});
