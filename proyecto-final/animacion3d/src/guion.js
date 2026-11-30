// Guion del recorrido de 80 s: qué minuto del día se ve, qué texto y desde dónde mira la cámara.
export const DURACION = 80;

const f1 = (x) => x.toLocaleString('es-MX', { maximumFractionDigits: 1 });
export const ESCENAS = [
  { s0: 0, s1: 9, modo: 'una', t0: 20, t1: 110, zonas: true,
    relato: () => ['Así se mueve un día en la planta', 'Dos camiones, 120 canales, corte, vacío, embalaje y seis cámaras con racks de cinco niveles.'] },
  { s0: 9, s1: 23, modo: 'una', t0: 110, t1: 330, zonas: true,
    relato: (K) => ['Hoy, cada canal se captura tres veces', `En Odoo, en una hoja y en Excel. En el modelo, cada canal pasa ${f1(K.S0.recepcion_min)} min en recepción.`] },
  { s0: 23, s1: 36, modo: 'una', t0: 486, t1: 508,
    relato: (K, S) => ['El sistema dice que está aquí. No está.', `Si ${Math.round(S.p_fantasma * 100)} % de las ubicaciones no coincide (supuesto), el montacargas pierde ${f1(K.S0.busqueda_min_dia)} min al día buscando.`] },
  { s0: 36, s1: 64, modo: 'dividida', t0: 360, t1: 960 },
  { s0: 64, s1: 80, modo: 'dividida', t0: 960, t1: 960, final: true },
];

// [s, posición, punto al que mira]
const TOMAS = [
  [0, [-40, 160, 210], [65, 0, 35]], [9, [95, 120, 180], [68, 0, 35]],
  [12, [-8, 58, 72], [18, 0, 20]], [17, [16, 52, 90], [32, 0, 34]], [21, [44, 50, 96], [52, 0, 40]],
  [25, [46, 52, 114], [72, 3, 66]], [35, [56, 44, 108], [72, 3, 66]],
  [39, [89, 185, 165], [89, 0, 62]], [63, [89, 170, 155], [89, 0, 64]], [80, [80, 185, 170], [80, 0, 56]],
];

const suave = (u) => u * u * (3 - 2 * u);
const mezcla = (a, b, u) => a.map((v, i) => v + (b[i] - v) * u);

export function escenaEn(s, K, S) {
  const e = ESCENAS.find((x) => s >= x.s0 && s < x.s1) ?? ESCENAS.at(-1);
  const u = Math.min(1, (s - e.s0) / (e.s1 - e.s0));
  return { s0: e.s0, s1: e.s1, modo: e.modo, tMin: e.t0 + (e.t1 - e.t0) * u, zonas: !!e.zonas, final: !!e.final, relato: e.relato && K ? e.relato(K, S) : null };
}

export function camaraEn(s) {
  let i = TOMAS.findIndex((t) => t[0] > s);
  if (i <= 0) i = i === 0 ? 1 : TOMAS.length - 1;
  const [a, b] = [TOMAS[i - 1], TOMAS[i]];
  const u = suave(Math.min(1, Math.max(0, (s - a[0]) / (b[0] - a[0]))));
  return { pos: mezcla(a[1], b[1], u), mira: mezcla(a[2], b[2], u) };
}
