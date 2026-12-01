// Lógica del portal de dos zonas, sin THREE. Reproduce la regla del firmware (portal_referencia.ino, DOS_ANTENAS)
// y del gateway UHF del puente (CONTRATO.md): si la zona exterior (A) lee y luego la interior (B) lee la misma
// etiqueta dentro de VENTANA_S, es entrada; B y luego A, salida; si solo lee una zona, "desconocida" y va a revisión.
// La dirección es evidencia del cruce: el inventario solo cambia con el escaneo de la posición en el rack.

export const VENTANA_S = 2;        // VENTANA_MS = 2000 en el firmware
export const MISMO_TAG_S = 3;      // MISMO_TAG_MS = 3000: la misma etiqueta en la misma zona no se repite antes
export const DURACION_CASO = 13;   // segundos de animación por caso (montacargas a unos 6 km/h)
// Zonas de lectura a lo largo del recorrido (m; x < 0 afuera, x > 0 dentro de la cámara). Ilustrativas.
export const ZONAS = { A: [-1.8, -0.35], B: [0.35, 1.8] };

// ruta: [segundo, x de la tarima]; falla: zona que no lee (etiqueta tapada, orientación, agua del producto).
// deja: segundo en que el montacargas deja la tarima y se retira. adelante: hacia dónde miran las horquillas.
export const CASOS = [
  { id: 'entrada', titulo: 'Entrada A → B', ruta: [[0.5, -8], [10.5, 7]], adelante: 1,
    texto: 'Lee primero la zona exterior y después la interior, dentro de 2 s: el puente registra un paso de entrada.' },
  { id: 'salida', titulo: 'Salida B → A', ruta: [[0.5, 7], [10.5, -8]], adelante: -1,
    texto: 'Lee primero la zona interior y después la exterior: paso de salida. Si no hay orden de surtido, se marca para revisar.' },
  { id: 'parcial', titulo: 'Solo lee una zona', ruta: [[0.5, -8], [10.5, 7]], adelante: 1, falla: 'B',
    texto: 'La zona interior no alcanza a leer (etiqueta tapada, orientación o agua del producto). No se adivina: dirección desconocida y revisión física.' },
  { id: 'retroceso', titulo: 'Entra y se regresa', ruta: [[0.5, -8], [5.5, -0.9], [7, -0.9], [11.5, -8]], adelante: 1,
    texto: 'La tarima llega a la cortina y retrocede: solo lee la zona exterior. Dirección desconocida y revisión física.' },
  { id: 'espera', titulo: 'Tarima esperando junto a la cortina', ruta: [[0.5, -8], [5, -1.1]], adelante: 1, deja: 5.8,
    texto: 'Una tarima que espera junto a la puerta es leída sin cruzar. Lectura parásita: dirección desconocida y revisión, nunca un movimiento.' },
];

// Arranca y frena en el primer y último 20 % del tramo; en medio, velocidad constante (pico = 1.25 × promedio).
const A = 0.2, VMAX = 1 / (1 - A);
const suave = (u) => (u < A ? VMAX * u * u / (2 * A) : u < 1 - A ? VMAX * (u - A / 2) : 1 - VMAX * (1 - u) ** 2 / (2 * A));
// x de la tarima en el segundo t del caso (interpolación suave entre puntos de la ruta).
export function posicion(caso, t) {
  const r = caso.ruta;
  if (t <= r[0][0]) return r[0][1];
  for (let i = 1; i < r.length; i++) {
    if (t <= r[i][0]) return r[i - 1][1] + (r[i][1] - r[i - 1][1]) * suave((t - r[i - 1][0]) / (r[i][0] - r[i - 1][0]));
  }
  return r.at(-1)[1];
}

const dentro = (x, [a, b]) => x >= a && x <= b;
// Lecturas de la etiqueta hasta el segundo t: una al entrar a una zona y otra cada MISMO_TAG_S si sigue dentro.
// Con el demostrador HF (RC522, alcance de centímetros) la tarima que cruza no se lee.
export function lecturas(caso, t, modo = 'UHF') {
  if (modo === 'HF') return [];
  const out = [], ultima = { A: -Infinity, B: -Infinity }, estaba = { A: false, B: false };
  for (let s = 0; s <= t + 1e-9; s += 0.02) {
    const x = posicion(caso, s);
    for (const z of ['A', 'B']) {
      const esta = dentro(x, ZONAS[z]);
      if (esta && z !== caso.falla && (!estaba[z] || s - ultima[z] >= MISMO_TAG_S)) {
        if (s - ultima[z] >= MISMO_TAG_S || !estaba[z]) { out.push({ zona: z, t: +s.toFixed(2) }); ultima[z] = s; }
      }
      estaba[z] = esta;
    }
  }
  return out;
}

// Decisión con las lecturas disponibles en el segundo t, como el firmware: la primera lectura abre la ventana.
export function clasificar(lista, t) {
  if (!lista.length) return { estado: 'sin-lectura' };
  const [r1] = lista;
  const otra = lista.find((r) => r.zona !== r1.zona && r.t - r1.t <= VENTANA_S);
  if (otra) return { estado: r1.zona === 'A' ? 'entrada' : 'salida', t: otra.t };
  if (t - r1.t > VENTANA_S) return { estado: 'desconocida', t: +(r1.t + VENTANA_S).toFixed(2) };
  return { estado: 'pendiente', desde: r1.t };
}

// Recorrido continuo para el video: los cinco casos en UHF y, al final, el caso de entrada con el demostrador HF.
export const SECUENCIA = [...CASOS.map((c) => ({ caso: c, modo: 'UHF' })), { caso: CASOS[0], modo: 'HF' }];
export const DURACION = SECUENCIA.length * DURACION_CASO;
export function enSecuencia(s) {
  const i = Math.min(SECUENCIA.length - 1, Math.floor(s / DURACION_CASO));
  return { ...SECUENCIA[i], i, t: s - i * DURACION_CASO };
}
