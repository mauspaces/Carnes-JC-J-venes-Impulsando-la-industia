// Guion de la historia (sin THREE) sobre el plano de la planta (mismas coordenadas que escena.js: x = este, z = sur, m).
// Camión en canaleras → canal colgado del riel → corte → bolsas por la línea, vacío y embalaje → tarima → pasillo de
// montacargas → portal de C3A → rack R07, nivel 3. Todo en función del segundo t.
export const DURACION = 89;

export const PASOS = [
  { t0: 0, t1: 8.5, n: 1, corto: 'Recepción', titulo: 'Llega el camión a canaleras', texto: 'El canal baja colgado de su gancho y se registra una sola vez en la computadora de recepción, con escáner.' },
  { t0: 8.5, t1: 15, n: 2, corto: 'Corte', titulo: 'Por el riel hasta el corte', texto: 'El gancho lleva el canal por el riel hasta la mesa. El personal de corte deshuesa y corta; las piezas van a bolsas.' },
  { t0: 15, t1: 23, n: 3, corto: 'Vacío y embalaje', titulo: 'La línea: vacío y embalaje', texto: 'Las bolsas avanzan por la línea, pasan por la máquina de vacío y entran a la sala de embalaje, donde dos etiquetadores las ponen en cajas con su etiqueta.' },
  { t0: 23, t1: 33.4, n: 4, corto: 'Tarima', titulo: 'Se arma la tarima', texto: 'Ejemplo: 20 cajas en cinco camas, emplayadas. La etiqueta master lleva código de barras y un chip RFID.' },
  { t0: 33.4, t1: 45, n: 5, corto: 'Escaneo', titulo: 'El montacarguista escanea la tarima', texto: 'UbicaJC le dice a dónde va según la cámara, el espacio libre y la caducidad: C3A, rack 07, nivel 3. Sale por el pasillo de montacargas.' },
  { t0: 45, t1: 63.7, n: 6, corto: 'Portal RFID', titulo: 'El portal de C3A ve el cruce', texto: 'Lee la zona de afuera (A) y luego la de adentro (B): es una entrada. Todavía no cambia el inventario.' },
  { t0: 63.7, t1: 76, n: 7, corto: 'Rack', titulo: 'Doble confirmación en el rack', texto: 'Caben 3 tarimas por nivel: la acomoda al frente de R07, nivel 3, y escanea la etiqueta de la posición. Tarima + posición = movimiento registrado.' },
  { t0: 76, t1: 83.5, n: 8, corto: 'Sistema', titulo: 'Así lo ve el sistema', texto: 'La posición queda ocupada en el mapa de la cámara. Si alguien no encuentra una tarima, esa posición se manda a conteo.' },
  { t0: 83.5, t1: DURACION, n: 0, final: true },
];
export const pasoEn = (t) => PASOS.find((p) => t >= p.t0 && t < p.t1) ?? PASOS.at(-1);

const suave = (u) => u * u * (3 - 2 * u);
// Arranca y frena en el primer y último 20 % del tramo; en medio, velocidad constante (pico = 1.25 × promedio).
const A = 0.2, VMAX = 1 / (1 - A);
const trapecio = (u) => (u < A ? VMAX * u * u / (2 * A) : u < 1 - A ? VMAX * (u - A / 2) : 1 - VMAX * (1 - u) ** 2 / (2 * A));
const interp = (claves, t, cuantos, curva = suave) => {
  let i = claves.findIndex((k) => k[0] > t);
  if (i <= 0) i = i === 0 ? 1 : claves.length - 1;
  const [a, b] = [claves[i - 1], claves[i]];
  const u = curva(Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0]))));
  return Array.from({ length: cuantos }, (_, k) => {
    const [x, y] = [a[k + 1], b[k + 1]];
    return Array.isArray(x) ? x.map((v, j) => v + (y[j] - v) * u) : x + (y - x) * u;
  });
};

// Camión que llega a canaleras (parte trasera en z) y canal colgado: [t, x, y, z, giro sobre z (0 colgado, -90° acostado)]
export const camionEn = (t) => interp([[0, -42], [5, -1], [DURACION, -1]], t, 1)[0];
const RIEL_Y = 4.2;
const CANAL = [
  [0, 17, RIEL_Y, -3.5, 0], [5, 17, RIEL_Y, -3.5, 0], [7.5, 17, RIEL_Y, 7, 0], [8.5, 17, RIEL_Y, 7, 0],
  [11, 17, RIEL_Y, 30, 0], [12.5, 29.5, RIEL_Y, 30, 0], [13.5, 28.4, 1.62, 33.8, -Math.PI / 2], [DURACION, 28.4, 1.62, 33.8, -Math.PI / 2],
];
export function canalEn(t) { const [x, y, z, giro] = interp(CANAL, t, 4); return { x, y, z, giro, corte: Math.min(1, Math.max(0, (t - 13.5) / 9)) }; }

// Línea transportadora: de la mesa de corte, por el vacío, hasta embalaje (pasa junto al muro en z 40)
export const LINEA = [[40.6, 36.6], [47.5, 36.6], [47.5, 43.5], [56.3, 43.5]];
export const VACIO = [44.5, 36.6], X_CAJA = 52.6, ETIQUETADORES = [[53.2, 42.6, 0], [53.9, 44.4, Math.PI]];
const largos = LINEA.slice(1).map((p, i) => Math.hypot(p[0] - LINEA[i][0], p[1] - LINEA[i][1]));
const TOTAL = largos.reduce((a, b) => a + b, 0);
function enLinea(f) {
  let d = f * TOTAL;
  for (let i = 0; i < largos.length; i++) {
    if (d <= largos[i] || i === largos.length - 1) { const u = Math.min(1, d / largos[i]); const [a, b] = [LINEA[i], LINEA[i + 1]]; return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]; }
    d -= largos[i];
  }
}

// Tarima y cajas: 2 × 2 por cama, 5 camas. La tarima se arma al final de la línea.
export const TARIMA0 = [57.5, 44.6];
export const CAJAS = Array.from({ length: 20 }, (_, i) => {
  const cama = Math.floor(i / 4), k = i % 4;
  return { local: [k % 2 ? 0.28 : -0.28, 0.14 + cama * 0.28 + 0.14, k < 2 ? -0.22 : 0.22], sale: 13.5 + i * 0.45 };
});
const ALTO = 0.97, VIAJE = 9, VUELO = 0.5;
export function cajaEn(i, t) {
  const c = CAJAS[i];
  if (t < c.sale) return null;
  const u = (t - c.sale) / VIAJE;
  if (u < 1) { const [x, z] = enLinea(u); return { mundo: [x, ALTO, z], banda: true }; }
  const f = (t - c.sale - VIAJE) / VUELO;
  if (f >= 1) return { local: c.local };
  // destino con la tarima sin girar (frente al sur, por donde llega el montacargas)
  const destino = [TARIMA0[0] + c.local[0], c.local[1], TARIMA0[1] + c.local[2]], o = LINEA.at(-1), s = suave(f);
  return { mundo: [o[0] + (destino[0] - o[0]) * s, ALTO + (destino[1] - ALTO) * s + 0.6 * Math.sin(Math.PI * f), o[1] + (destino[2] - o[1]) * s] };
}

// Montacargas: [t, x, z, ángulo (0 = mira al sur, +z), altura de horquillas]. La tarima va 1.45 m al frente.
const P = Math.PI / 2;
export const C3A = { cx: 83.1, zCam: 56, rack: [81.17, 3.52, 71.35] };
const MC = [
  [0, 57.5, 50.5, 2 * P, 0], [33.4, 57.5, 50.5, 2 * P, 0], [35, 57.5, 46.05, 2 * P, 0],              // espera y llega a la tarima
  [36.8, 57.5, 46.05, 2 * P, 0], [37.4, 57.5, 46.05, 2 * P, 0.25],                                       // escanea y levanta
  [39, 57.5, 50.5, 2 * P, 0.25], [40.5, 58.5, 54.2, P, 0.25],                                            // retrocede y sale al pasillo
  [51.5, 83.1, 54.2, P, 0.25], [52.7, 83.1, 54.2, 0, 0.25],                                              // pasillo hasta C3A y gira
  [63.7, 83.1, 71.35, 0, 0.25], [65, 83.6, 71.35, -P, 0.25],                                             // cruza el portal y entra al pasillo de la cámara
  [67, 83.6, 71.35, -P, 3.75], [68.3, 82.62, 71.35, -P, 3.75], [69.1, 82.62, 71.35, -P, 3.52],          // sube, mete y deja la tarima
  [70.4, 83.6, 71.35, -P, 3.52], [71.4, 83.6, 71.35, -P, 0], [DURACION, 83.6, 71.35, -P, 0],
];
export const SUELTA = 69.3;  // desde aquí la tarima queda en el rack
export function montacargasEn(t) { const [x, z, ang, lift] = interp(MC, t, 4, trapecio); return { x, z, ang, lift }; }

// Portal de C3A: zona A afuera (z < 56) y B adentro. La etiqueta va con el centro de la tarima.
export const ZONA_A = [C3A.zCam - 0.7, C3A.zCam - 0.1], ZONA_B = [C3A.zCam + 0.4, C3A.zCam + 1.2];  // A empieza pasando el pasillo (z 54.2)
export function lecturasPortal() {
  const r = { A: null, B: null };
  for (let t = 50; t < 64; t += 0.02) {
    const m = montacargasEn(t), x = m.x + Math.sin(m.ang) * 1.45, z = m.z + Math.cos(m.ang) * 1.45;
    if (Math.abs(x - C3A.cx) > 1.6) continue;
    if (r.A === null && z >= ZONA_A[0] && z <= ZONA_A[1]) r.A = +t.toFixed(2);
    if (r.B === null && z >= ZONA_B[0] && z <= ZONA_B[1]) r.B = +t.toFixed(2);
  }
  return r;
}

// Cámara: [t, posición, punto al que mira]
const CAM = [
  [0, [34, 16, -26], [17, 1, -6]], [5, [30, 10, -11], [17, 2.5, 1]], [8.5, [28.5, 8, 13], [18, 2.6, 9]],
  [12, [31, 10, 22], [24, 2.2, 30]], [15, [35, 8.5, 26], [30, 1, 34]], [19, [47, 8, 29], [45, 1, 38]],
  [23, [53.5, 7, 35], [53.5, 1, 43]], [27, [61, 6.5, 38], [57.5, 1, 44.5]], [33.4, [63, 6.5, 40.5], [57.5, 1, 45.5]],
  [37, [64, 6.5, 44], [57.5, 1.2, 46.5]], [40.5, [61, 10, 61], [63, 1, 53.5]], [46, [65, 9.5, 45], [71, 1, 54.2]],
  [51.5, [90, 8.5, 48], [83, 1, 55.5]], [56, [89.5, 8, 51.5], [83, 1, 58]], [63.7, [84, 9.5, 60], [83, 1.5, 68]],
  [68, [83.9, 6, 63.5], [81.8, 3.2, 71.3]], [73, [83.9, 5, 66.3], [81.6, 3.4, 71.3]], [83.5, [83.9, 5, 66.3], [81.6, 3.4, 71.3]],
  [87, [30, 80, 125], [65, 0, 40]], [DURACION, [30, 80, 125], [65, 0, 40]],
];
export function camaraEn(t) { const [pos, mira] = interp(CAM, t, 2); return { pos, mira }; }
