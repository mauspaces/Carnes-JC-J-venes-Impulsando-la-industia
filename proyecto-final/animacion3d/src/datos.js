// Datos de la simulación (SimPy) para el gemelo digital. Tiempo en minutos desde el inicio del día.

export function cargarDatos(anim, resultados) {
  const kpis = {};
  for (const [esc, m] of Object.entries(resultados.base)) {
    kpis[esc] = Object.fromEntries(Object.entries(m).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v]));
  }
  const eventos = {};
  for (const [esc, ev] of Object.entries(anim.escenarios)) eventos[esc] = [...ev].sort((a, b) => a.t - b.t);
  return { eventos, camaras: anim.camaras, diaMin: anim.dia_min, kpis, nombres: resultados.nombres, supuestos: resultados.supuestos };
}

// Estado de cada tarima del día en el minuto tMin. Las salidas al andén son tarimas aparte (otro id).
export function tarimasEn(eventos, tMin) {
  const porId = new Map();
  for (const e of eventos) {
    if (e.t > tMin) break;
    if (e.tipo !== 'tarima') continue;
    const key = e.etapa === 'anden' ? `a${e.id}` : e.id;
    porId.set(key, { id: e.id, estado: e.etapa, cam: e.cam, pos: e.pos, producto: e.producto ?? porId.get(key)?.producto, desde: e.t });
  }
  return [...porId.values()];
}

export function busquedasActivas(eventos, tMin) {
  return eventos
    .filter((e) => e.tipo === 'busqueda' && e.t <= tMin && tMin < e.t + e.min)
    .map((e) => ({ cam: e.cam, inicio: e.t, dur: e.min }));
}
