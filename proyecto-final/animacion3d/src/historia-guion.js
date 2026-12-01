// Guion de la historia (sin THREE): pasos, trayectoria del montacargas, cajas y cámara, todo en función del segundo t.
export const DURACION = 73.5;

export const PASOS = [
  { t0: 0, t1: 7.5, n: 1, corto: 'Recepción', titulo: 'Llega el camión a canaleras', texto: 'El canal se registra una sola vez en la computadora de recepción, con escáner, en lugar de capturarlo a mano varias veces.' },
  { t0: 7.5, t1: 12.5, n: 2, corto: 'Corte', titulo: 'Deshuese y corte', texto: 'El personal de corte deshuesa y corta el canal; las piezas se meten en bolsas.' },
  { t0: 12.5, t1: 19.5, n: 3, corto: 'Vacío y embalaje', titulo: 'Vacío y embalaje', texto: 'Las bolsas pasan por la máquina de vacío. En embalaje se meten en cajas y dos etiquetadores, uno de cada lado, les ponen su etiqueta.' },
  { t0: 19.5, t1: 27.8, n: 4, corto: 'Tarima', titulo: 'Se arma la tarima', texto: 'Ejemplo: 20 cajas en cinco camas, emplayadas. La etiqueta master lleva código de barras y un chip RFID.' },
  { t0: 27.8, t1: 36, n: 5, corto: 'Escaneo', titulo: 'El montacarguista escanea la tarima', texto: 'UbicaJC le dice a dónde va según la cámara, el espacio libre y la caducidad: C3A, rack 07, nivel 3.' },
  { t0: 36, t1: 47.5, n: 6, corto: 'Portal RFID', titulo: 'El portal ve el cruce', texto: 'Lee la zona de afuera (A) y luego la de adentro (B): es una entrada. Todavía no cambia el inventario.' },
  { t0: 47.5, t1: 60.5, n: 7, corto: 'Rack', titulo: 'Doble confirmación en el rack', texto: 'Acomoda la tarima y escanea la etiqueta de la posición. Tarima + posición = movimiento registrado.' },
  { t0: 60.5, t1: 68, n: 8, corto: 'Sistema', titulo: 'Así lo ve el sistema', texto: 'La posición queda ocupada en el mapa de la cámara. Si alguien no encuentra una tarima, esa posición se manda a conteo.' },
  { t0: 68, t1: DURACION, n: 0, final: true },
];
export const pasoEn = (t) => PASOS.find((p) => t >= p.t0 && t < p.t1) ?? PASOS.at(-1);

const suave = (u) => u * u * (3 - 2 * u);
const interp = (claves, t, cuantos) => {
  let i = claves.findIndex((k) => k[0] > t);
  if (i <= 0) i = i === 0 ? 1 : claves.length - 1;
  const [a, b] = [claves[i - 1], claves[i]];
  const u = suave(Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0]))));
  return Array.from({ length: cuantos }, (_, k) => {
    const [x, y] = [a[k + 1], b[k + 1]];
    return Array.isArray(x) ? x.map((v, j) => v + (y[j] - v) * u) : x + (y - x) * u;
  });
};

// Montacargas: [t, x, z, ángulo (0 = mira a +z), altura de horquillas]. La tarima va 1.45 m al frente.
const P = Math.PI / 2;
const MC = [
  [0, 3, 0, -P, 0], [27, 3, 0, -P, 0],
  [29.8, -5.05, 0, -P, 0], [31.8, -5.05, 0, -P, 0], [32.6, -5.05, 0, -P, 0.25],   // llega, escanea y levanta
  [34.2, -2.4, 0, -P, 0.25], [35.8, -2.4, 0, P, 0.25],                            // retrocede y gira
  [46, 11.55, 0.9, P, 0.25], [47.3, 13, 0.9, 2 * P, 0.25],                        // cruza el portal (~7 km/h) y se alinea al rack
  [49.1, 13, 0.9, 2 * P, 3.75], [50.5, 13, -1.4, 2 * P, 3.75], [51.5, 13, -1.4, 2 * P, 3.52], // sube, entra y deja la tarima
  [53.1, 13, 0.9, 2 * P, 3.52], [54.3, 13, 0.9, 2 * P, 0], [DURACION, 13, 0.9, 2 * P, 0],
];
export function montacargasEn(t) { const [x, z, ang, lift] = interp(MC, t, 4); return { x, z, ang, lift }; }

// Cajas: aparecen al final de la mesa, viajan por la banda y saltan a su lugar en la tarima (2 × 2 por cama, 5 camas).
export const TARIMA0 = [-6.5, 0];
export const CAJAS = Array.from({ length: 20 }, (_, i) => {
  const cama = Math.floor(i / 4), k = i % 4;
  return { local: [k % 2 ? 0.28 : -0.28, 0.14 + cama * 0.28 + 0.14, k < 2 ? -0.22 : 0.22], sale: 9.5 + i * 0.6 };
});
const BANDA = [-17.3, -8.05], ALTO_BANDA = 0.97, VIAJE = 4.5, VUELO = 0.5;
export const X_CAJA = -11.2;  // en embalaje la bolsa entra a su caja
export function cajaEn(i, t) {
  const c = CAJAS[i];
  if (t < c.sale) return null;
  const u = (t - c.sale) / VIAJE;
  if (u < 1) return { mundo: [BANDA[0] + (BANDA[1] - BANDA[0]) * u, ALTO_BANDA, 0], banda: true };
  const f = (t - c.sale - VIAJE) / VUELO;
  if (f >= 1) return { local: c.local };
  // destino en el mundo con la tarima girada -90° (x' = -z, z' = x)
  const destino = [TARIMA0[0] - c.local[2], c.local[1], TARIMA0[1] + c.local[0]];
  const s = suave(f);
  return { mundo: [BANDA[1] + (destino[0] - BANDA[1]) * s, ALTO_BANDA + (destino[1] - ALTO_BANDA) * s + 0.6 * Math.sin(Math.PI * f), destino[2] * s] };
}

// Portal: zonas de lectura en x (la puerta está en x = 6.15). La etiqueta va con el centro de la tarima.
export const ZONA_A = [4.4, 5.8], ZONA_B = [6.5, 7.9];
export function lecturasPortal() {
  const r = { A: null, B: null };
  for (let t = 34; t < 47.5; t += 0.02) {
    const m = montacargasEn(t), x = m.x + Math.sin(m.ang) * 1.45;
    if (r.A === null && x >= ZONA_A[0] && x <= ZONA_A[1]) r.A = +t.toFixed(2);
    if (r.B === null && x >= ZONA_B[0] && x <= ZONA_B[1]) r.B = +t.toFixed(2);
  }
  return r;
}

// Cámara: [t, posición, punto al que mira]
const CAM = [
  [0, [-37, 7, 15], [-33, 2, 0]], [5, [-29, 6.5, 12.5], [-28, 2, 0]], [8, [-21, 5.5, 9.5], [-19, 1.3, 0]],
  [12.5, [-17.5, 5, 8.5], [-16, 1, 0]], [16, [-13.5, 4.6, 7.5], [-12.6, 1, 0]], [19.5, [-10.5, 4.4, 7], [-9.5, 1, 0]],
  [24, [-8, 4.3, 7], [-6.8, 0.9, 0]], [27.5, [-6, 4.6, 7.5], [-6.3, 1, 0]],
  [32, [-3.5, 4.6, 8.5], [-5.2, 1.2, 0]], [36, [1.5, 6, 11.5], [4, 1, 0]], [45.5, [7.5, 6, 10.5], [8.5, 1.5, 0]],
  [48.5, [19.5, 6, 7.5], [13, 2.4, -1.8]], [53.5, [19.5, 5.4, 6.2], [13, 3.0, -2.4]], [59.5, [18.4, 4.9, 4.9], [13, 3.4, -2.3]],
  [68, [18.4, 4.9, 4.9], [13, 3.4, -2.3]], [71.5, [-10, 24, 36], [-6, 0, 0]], [DURACION, [-10, 24, 36], [-6, 0, 0]],
];
export function camaraEn(t) { const [pos, mira] = interp(CAM, t, 2); return { pos, mira }; }
