// Explicador 3D del portal RFID de dos zonas. La regla de dirección viene de portal-logica.js (la del firmware);
// la geometría es ilustrativa. Un cruce nunca confirma un rack: eso lo hace el escaneo de la posición.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { COLORES } from './escena.js';
import { geometriaTarima, texturaMasters, crearMontacargas } from './actores.js';
import { CASOS, ZONAS, VENTANA_S, DURACION_CASO, DURACION, posicion, lecturas, clasificar, enSecuencia } from './portal-logica.js';

const $ = (id) => document.getElementById(id);
if (!document.createElement('canvas').getContext('webgl2')) {
  document.body.innerHTML = '<p class="sinwebgl">Esta animación necesita WebGL 2. Ábrela en Chrome o Edge actualizados.</p>';
  throw new Error('sin WebGL2');
}
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
document.body.prepend(renderer.domElement);

const escena = new THREE.Scene();
escena.background = new THREE.Color(0xf6f3ef);
escena.fog = new THREE.Fog(0xf6f3ef, 26, 60);
escena.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
escena.environmentIntensity = 0.4;
escena.add(new THREE.HemisphereLight(0xffffff, 0xe2ddd5, 1.3));
const sol = new THREE.DirectionalLight(0xffffff, 2.2);
sol.position.set(-8, 16, 10); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048);
Object.assign(sol.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 50 });
sol.shadow.bias = -0.0004; sol.shadow.normalBias = 0.03;
escena.add(sol);

const mat = (c, x = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, ...x });
const caja = (w, h, d, x, y, z, m, sombra = true) => {
  const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = sombra; o.receiveShadow = true; escena.add(o); return o;
};

// ---- Piso: pasillo (afuera) y cámara (adentro) ----
caja(40, 0.1, 30, -14, -0.05, 0, mat(0xe9e4dc), false);
caja(20, 0.1, 30, 10.3, -0.04, 0, mat(COLORES.hielo, { roughness: 0.6 }), false);
for (let x = -16; x < -2.5; x += 2.2) caja(1.2, 0.012, 0.12, x, 0.006, -3.2, mat(0xd8c48a), false); // marca de pasillo
// ---- Muro de panel aislante con vano de puerta (x 0 a 0.3) ----
const panel = mat(COLORES.panel, { roughness: 0.5 });
const ALTO = 5, VANO = 1.75, ALTO_VANO = 3.9;
caja(0.3, ALTO, 9 - VANO, 0.15, ALTO / 2, -(VANO + 9) / 2, panel);
// Muro cercano en corte (como en un plano): bajo y con la cara de corte en tinta, para ver el vano.
caja(0.3, 0.6, 9 - VANO, 0.15, 0.3, (VANO + 9) / 2, panel);
caja(0.31, 0.04, 9 - VANO, 0.15, 0.62, (VANO + 9) / 2, mat(COLORES.tinta), false);
caja(0.3, ALTO - ALTO_VANO, 2 * VANO, 0.15, (ALTO + ALTO_VANO) / 2, 0, panel);
const junta = mat(0xd4d6d6);
for (let z = -8.6; z < -VANO - 0.1; z += 1.15) caja(0.32, ALTO, 0.03, 0.15, ALTO / 2, z, junta, false);
caja(0.36, ALTO_VANO, 0.12, 0.15, ALTO_VANO / 2, -(VANO + 0.06), mat(COLORES.antracita, { metalness: 0.5, roughness: 0.45 })); // marco (el cercano va en corte)
caja(0.36, 0.6, 0.12, 0.15, 0.3, VANO + 0.06, mat(COLORES.antracita, { metalness: 0.5, roughness: 0.45 }));
caja(0.36, 0.14, 2 * VANO + 0.24, 0.15, ALTO_VANO + 0.07, 0, mat(COLORES.antracita, { metalness: 0.5, roughness: 0.45 }));
caja(0.5, 0.42, 1.2, -0.2, ALTO_VANO + 0.5, 0, mat(0x2c5a80)); // letrero de cámara
for (const s of [-1, 1]) { caja(0.24, 1.05, 0.24, -0.55, 0.52, s * (VANO + 0.55), mat(COLORES.ambar)); caja(0.25, 0.14, 0.25, -0.55, 0.82, s * (VANO + 0.55), mat(COLORES.tinta)); }
// ---- Rack de destino dentro de la cámara, con etiqueta de posición ----
const metal = (c) => mat(c, { metalness: 0.55, roughness: 0.45 });
// Rack a un costado del pasillo de la cámara; su larguero frontal lleva la etiqueta de posición.
for (const x of [3.2, 5.1, 7.0]) for (const z of [-2.3, -6.1]) caja(0.09, 6, 0.09, x, 3, z, metal(COLORES.antracita));
for (const y of [0.15, 1.8, 3.45, 5.1]) for (const z of [-2.3, -6.1]) caja(3.8, 0.13, 0.07, 5.1, y, z, metal(z > -3 ? COLORES.vino : COLORES.gris));
const masters = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, map: texturaMasters(THREE) });
const geoT = geometriaTarima(THREE, mergeGeometries);
for (const [x, y] of [[4.15, 0.22], [6.05, 1.87], [4.15, 3.52], [6.05, 0.22]]) { const t = new THREE.Mesh(geoT, masters); t.position.set(x, y, -3.6); t.rotation.y = Math.PI / 2; t.castShadow = true; escena.add(t); }
const etiquetaRack = caja(0.5, 0.16, 0.02, 6.05, 1.9, -2.25, new THREE.MeshBasicMaterial({ color: 0xffffff }), false);

// ---- Antenas: A afuera (ámbar) y B adentro (azul), una a cada lado del vano ----
const cx = (z) => (ZONAS[z][0] + ZONAS[z][1]) / 2;
// Letrero de piso con la proporción de la zona (largo en x, ancho del vano en z), legible desde el frente.
function letreroPiso(letra) {
  const c = document.createElement('canvas'); c.width = 116; c.height = 264;
  const g = c.getContext('2d');
  g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(0, 0, 116, 264);
  g.strokeStyle = '#fff'; g.lineWidth = 7; g.strokeRect(4, 4, 108, 256);
  g.fillStyle = '#fff'; g.font = '800 84px Archivo, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(letra, 58, 140);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const COLOR_ZONA = { A: new THREE.Color(COLORES.ambar), B: new THREE.Color(COLORES.azul) };
const lobulos = { A: [], B: [] }, lectores = { A: [], B: [] }, pisos = {};
for (const z of ['A', 'B']) {
  for (const s of [-1, 1]) {
    caja(0.1, 3.2, 0.1, cx(z), 1.6, s * 2.35, metal(0x9aa0a6));
    const ant = caja(0.42, 0.42, 0.09, cx(z), 1.9, s * 2.28, mat(0xf1f1ed, { roughness: 0.4 }));
    ant.rotation.y = 0;
    caja(0.44, 0.06, 0.1, cx(z), 2.14, s * 2.28, new THREE.MeshBasicMaterial({ color: COLOR_ZONA[z] }), false);
    // Lóbulo UHF: alcance de metros, hacia el centro del vano (ilustrativo)
    const lob = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), new THREE.MeshBasicMaterial({ color: COLOR_ZONA[z], transparent: true, opacity: 0.1, depthWrite: false }));
    lob.scale.set(0.78, 1.05, 1.45); lob.position.set(cx(z), 1.4, s * 1.05); escena.add(lob); lobulos[z].push(lob);
    // Lector HF del demostrador (RC522): alcance de centímetros, dibujado a escala exagerada
    const hf = new THREE.Mesh(new THREE.SphereGeometry(0.09, 16, 8), new THREE.MeshBasicMaterial({ color: COLOR_ZONA[z], transparent: true, opacity: 0.55, depthWrite: false }));
    hf.position.set(cx(z), 1.9, s * 2.18); escena.add(hf); lectores[z].push(hf);
  }
  const p = new THREE.Mesh(new THREE.PlaneGeometry(ZONAS[z][1] - ZONAS[z][0], 2 * VANO - 0.2).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ map: letreroPiso(z), transparent: true, depthWrite: false, color: COLOR_ZONA[z] }));
  p.position.set(cx(z), 0.012, 0); p.renderOrder = 2; escena.add(p); pisos[z] = p;
}
caja(0.35, 0.5, 0.22, -0.2, 2.6, -VANO - 0.6, mat(0x3a3d42, { metalness: 0.4 })); // lector fijo / placa

// ---- Cortina de tiras de PVC (cada tira gira desde arriba cuando algo la empuja) ----
const tiras = [];
const pvc = new THREE.MeshStandardMaterial({ color: COLORES.pvc, roughness: 0.2, transparent: true, opacity: 0.36, depthWrite: false, side: THREE.DoubleSide });
for (let k = 0; k < 13; k++) {
  const t = new THREE.Mesh(new THREE.BoxGeometry(0.012, 3.75, 0.3).translate(0, -3.75 / 2, 0), pvc);
  t.position.set(0.34, ALTO_VANO - 0.02, -VANO + 0.15 + k * 0.27); escena.add(t); tiras.push(t);
}

// ---- Montacargas y tarima con etiqueta ----
const montacargas = crearMontacargas(THREE, mergeGeometries, true);
escena.add(montacargas.grupo);
const tarima = new THREE.Mesh(geometriaTarima(THREE, mergeGeometries), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, map: texturaMasters(THREE) }));
tarima.material.color.set(COLORES.rojo);
tarima.castShadow = true; escena.add(tarima);
const etiqueta = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.14), new THREE.MeshBasicMaterial({ color: 0xffffff }));
etiqueta.position.set(0, 0.8, 0.44); tarima.add(etiqueta);

const cam = new THREE.PerspectiveCamera(32, innerWidth / innerHeight, 0.3, 120);

// ---- HUD ----
const lista = $('casos');
lista.innerHTML = CASOS.map((c, i) => `<button class="caso" type="button" data-i="${i}"><b>${i + 1}</b>${c.titulo}</button>`).join('');
const NOMBRE = { entrada: 'Entrada A → B', salida: 'Salida B → A', desconocida: 'Desconocida → revisión física', pendiente: 'Esperando la otra zona', 'sin-lectura': 'Sin lectura' };
const SIGUE = {
  entrada: 'Se registra un paso de entrada. El inventario no cambia: falta escanear la etiqueta de posición del rack.',
  salida: 'Se registra un paso de salida y se concilia con la orden de surtido. El inventario cambia con el escaneo.',
  desconocida: 'No se adivina la dirección: el supervisor revisa físicamente. Cuenta para la tasa de revisión del ensayo (≤ 5 % propuesto).',
  pendiente: `La primera lectura abre una ventana de ${VENTANA_S} s para que lea la otra zona.`,
  'sin-lectura': 'El RC522 del demostrador (HF, 13.56 MHz) lee a centímetros: una tarima que cruza no se lee. En la demostración se acerca una tarjeta a mano.',
};
const epc = (i) => `…${(0x4f2a + i * 0x111).toString(16).toUpperCase()}`;

let s = 0, manual = null, reproduciendo = true, ultimo = performance.now();
function estado() {
  if (manual) return { caso: CASOS[manual.i], modo: manual.modo, i: manual.i, t: s % DURACION_CASO };
  return enSecuencia(s);
}
function render() {
  const { caso, modo, i, t } = estado();
  const x = posicion(caso, t), lec = lecturas(caso, t, modo), dec = clasificar(lec, t);
  // tarima y montacargas
  const ang = caso.adelante > 0 ? Math.PI / 2 : -Math.PI / 2;
  const dejada = caso.deja != null && t > caso.deja;
  let xf = x - caso.adelante * 1.45;
  if (dejada) xf -= caso.adelante * Math.min(9, (t - caso.deja) * 3.2);
  montacargas.grupo.position.set(xf, 0, 0); montacargas.grupo.rotation.y = ang;
  montacargas.alzar(dejada ? 0 : 0.18);
  tarima.position.set(x, dejada ? 0 : 0.3, 0); tarima.rotation.y = ang;
  // destellos de lectura
  const brillo = (z) => lec.filter((r) => r.zona === z).reduce((b, r) => Math.max(b, 1 - (t - r.t) / 0.9), 0);
  for (const z of ['A', 'B']) {
    const b = Math.max(0, brillo(z));
    for (const l of lobulos[z]) { l.visible = modo === 'UHF'; l.material.opacity = 0.08 + 0.22 * b; }
    for (const l of lectores[z]) { l.visible = modo === 'HF'; }
    pisos[z].material.opacity = 0.45 + 0.55 * b;
  }
  etiqueta.material.color.set(lec.length && t - lec.at(-1).t < 0.9 ? COLORES.azul : 0xffffff);
  const fallo = caso.falla && modo === 'UHF' && Math.abs(x - cx(caso.falla)) < 0.75;
  if (fallo) for (const l of lobulos[caso.falla]) l.material.opacity = 0.05;
  etiquetaRack.material.color.set(dec.estado === 'entrada' && t > dec.t + 1.2 ? COLORES.azul : 0xffffff);
  // cortina: cada tira se abre si la tarima o el montacargas la atraviesan
  const cuerpos = [[x, 0.6, 0.55], [xf, 1.25, 0.62]];
  for (const tira of tiras) {
    let a = 0;
    for (const [bx, mx, mz] of cuerpos) {
      if (Math.abs(tira.position.z) > mz + 0.1) continue;
      const d = Math.abs(bx - tira.position.x) - mx;
      a = Math.max(a, Math.min(1, 1 - d / 0.45));
    }
    tira.rotation.z = Math.max(0, a) * 1.1 * caso.adelante;
  }
  // cámara: tres cuartos desde el pasillo, con un leve paneo dentro de cada caso
  const g = -0.16 + 0.07 * Math.sin((t / DURACION_CASO) * Math.PI), r = 19;
  cam.position.set(1.4 + Math.sin(g) * r, 10.5, Math.cos(g) * r);
  cam.lookAt(1.4, 2.4, -0.6);
  cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix();
  renderer.render(escena, cam);
  for (const [id, p] of [['rotAfuera', [-4.6, 0, -2.6]], ['rotAdentro', [4.6, 0, 2.6]]]) {
    const v = new THREE.Vector3(...p).project(cam), el = $(id);
    el.style.left = `${(v.x + 1) / 2 * innerWidth}px`; el.style.top = `${(1 - v.y) / 2 * innerHeight}px`;
  }

  // HUD
  document.querySelectorAll('.caso').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.i === i)));
  document.querySelectorAll('[data-modo]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.modo === modo)));
  $('modo').textContent = modo === 'UHF' ? 'Portal propuesto · UHF EPC Gen2 (902–928 MHz en México) · pendiente de ensayo en frío' : 'Demostrador de mesa · HF 13.56 MHz · ESP32 + dos RC522 · alcance de centímetros';
  $('modo').className = `modo ${modo.toLowerCase()}`;
  $('titulo').textContent = `${i + 1}. ${caso.titulo}`;
  $('texto').textContent = modo === 'HF' ? 'La misma entrada con el demostrador de mesa: sirve para mostrar el flujo de eventos, no para leer tarimas en la cortina.' : caso.texto;
  $('bitacora').innerHTML = lec.map((l, k) => `<li><span>${l.t.toFixed(2)} s</span>Zona ${l.zona} (${l.zona === 'A' ? 'afuera' : 'adentro'}) leyó EPC ${epc(i)}${k && lec[k - 1].zona === l.zona ? ' · otra vez' : ''}</li>`).join('')
    + (fallo ? `<li class="falla"><span>${t.toFixed(2)} s</span>Zona ${caso.falla} no leyó</li>` : '')
    || '<li class="vacio">Sin lecturas todavía</li>';
  const d = $('decision');
  d.className = `decision ${dec.estado}`;
  d.querySelector('b').textContent = NOMBRE[dec.estado];
  const vent = dec.estado === 'pendiente' ? Math.min(1, (t - dec.desde) / VENTANA_S) : 0;
  $('ventana').style.width = `${vent * 100}%`;
  d.querySelector('p').textContent = dec.estado === 'sin-lectura' && modo === 'UHF' ? 'La tarima todavía no llega a la cortina.' : SIGUE[dec.estado];
  $('avance').style.width = `${(manual ? (t / DURACION_CASO) : s / DURACION) * 100}%`;
}

function cuadro(ahora) {
  const dt = Math.min((ahora - ultimo) / 1000, 0.1); ultimo = ahora;
  if (reproduciendo) s = manual ? s + dt : (s + dt) % DURACION;
  render();
  requestAnimationFrame(cuadro);
}
const btnPlay = $('btnPlay');
const alternar = () => { reproduciendo = !reproduciendo; btnPlay.textContent = reproduciendo ? 'Pausa' : 'Reproducir'; };
btnPlay.onclick = alternar;
lista.addEventListener('click', (e) => { const b = e.target.closest('.caso'); if (!b) return; manual = { i: +b.dataset.i, modo: manual?.modo ?? 'UHF' }; s = 0; render(); });
document.querySelectorAll('[data-modo]').forEach((b) => { b.onclick = () => { manual = { i: manual?.i ?? estado().i, modo: b.dataset.modo }; s = 0; render(); }; });
$('btnTodo').onclick = () => { manual = null; s = 0; render(); };
addEventListener('keydown', (e) => {
  if (e.key === ' ' && !e.target.closest('button')) { e.preventDefault(); alternar(); }
  if (/^[1-5]$/.test(e.key)) { manual = { i: +e.key - 1, modo: 'UHF' }; s = 0; }
});
addEventListener('resize', () => renderer.setSize(innerWidth, innerHeight));

window.__portal = {
  duracion: DURACION, setTime(x) { manual = null; s = x; }, renderOnce: render,
  estado: () => { const e = estado(); const l = lecturas(e.caso, e.t, e.modo); return { caso: e.caso.id, modo: e.modo, t: e.t, decision: clasificar(l, e.t).estado, lecturas: l.length }; },
  drawCalls: () => renderer.info.render.calls,
};
if (new URLSearchParams(location.search).has('quieto')) { reproduciendo = false; render(); } else requestAnimationFrame(cuadro);
