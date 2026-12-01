// Historia del proceso propuesto, de la llegada del canal al rack: ilustración cinematográfica (no es la planta real
// ni una grabación). Todo el estado sale del segundo t, así el video se graba cuadro por cuadro igual siempre.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { COLORES } from './escena.js';
import { crearMontacargas, geometriaCanal } from './actores.js';
import { PASOS, DURACION, pasoEn, montacargasEn, cajaEn, camaraEn, CAJAS, TARIMA0, ZONA_A, ZONA_B, X_CAJA, lecturasPortal } from './historia-guion.js';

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
escena.fog = new THREE.Fog(0xf6f3ef, 45, 110);
escena.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
escena.environmentIntensity = 0.4;
escena.add(new THREE.HemisphereLight(0xffffff, 0xe2ddd5, 1.3));
const sol = new THREE.DirectionalLight(0xffffff, 2.2);
sol.position.set(-22, 32, 20); sol.target.position.set(-12, 0, 0); sol.castShadow = true; sol.shadow.mapSize.set(4096, 2048);
Object.assign(sol.shadow.camera, { left: -38, right: 38, top: 16, bottom: -16, near: 1, far: 90 });
sol.shadow.bias = -0.0004; sol.shadow.normalBias = 0.03;
escena.add(sol, sol.target);

const mat = (c, x = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, ...x });
const metal = (c) => mat(c, { metalness: 0.55, roughness: 0.45 });
const caja = (w, h, d, x, y, z, m, padre = escena, sombra = true) => {
  const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = sombra; o.receiveShadow = true; padre.add(o); return o;
};
const lienzo = (w, h, dibujar) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h; dibujar(c.getContext('2d'));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
};
const fuente = (peso, px) => `${peso} ${px}px Archivo, Arial, sans-serif`;

// ---------- Escenario: recepción → corte → empaque → puerta con portal → cámara con rack ----------
caja(140, 0.1, 40, -10, -0.05, 0, mat(0xece7e0), escena, false);
caja(20, 0.11, 40, 16, -0.04, 0, mat(COLORES.hielo, { roughness: 0.6 }), escena, false);
for (let x = -42; x < 4; x += 2.4) caja(1.3, 0.012, 0.12, x, 0.006, 2.9, mat(0xd8c48a), escena, false); // pasillo peatonal

// Camión de recepción y riel de canales
caja(8, 3.4, 2.8, -45, 2.0, 0, mat(0xf7f6f3)); caja(0.2, 3.4, 2.8, -41, 2.0, 0, mat(0xd9d4cd));
caja(2.6, 1.0, 2.8, -50.2, 0.5, 0, mat(COLORES.tinta));
caja(24, 0.12, 0.12, -29, 3.4, 0, metal(COLORES.acero));
for (const x of [-39, -30, -21]) caja(0.12, 3.4, 0.12, x, 1.7, -0.9, metal(COLORES.antracita));
const canales = [];
const geoCanal = geometriaCanal(THREE);
const matCanal = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55 });
for (let i = 0; i < 3; i++) { const c = new THREE.Mesh(geoCanal, matCanal); c.castShadow = true; escena.add(c); canales.push(c); }

// Mesa de corte, banda transportadora y zona de armado de tarimas
caja(3.0, 0.08, 1.2, -19, 0.92, 0, metal(COLORES.inox));
for (const [x, z] of [[-20.3, -0.5], [-20.3, 0.5], [-17.7, -0.5], [-17.7, 0.5]]) caja(0.08, 0.9, 0.08, x, 0.45, z, metal(COLORES.inox));
const banda = lienzo(512, 64, (g) => { g.fillStyle = '#5d6168'; g.fillRect(0, 0, 512, 64); g.fillStyle = '#4a4d53'; for (let x = 0; x < 512; x += 32) g.fillRect(x, 0, 12, 64); });
banda.wrapS = THREE.RepeatWrapping; banda.repeat.set(6, 1);
caja(9.6, 0.1, 0.7, -12.7, 0.78, 0, new THREE.MeshStandardMaterial({ map: banda, roughness: 0.6 }));
for (let x = -17.3; x <= -8.1; x += 2.3) caja(0.08, 0.75, 0.6, x, 0.37, 0, metal(COLORES.antracita));

// Personas: bata blanca, casco y guantes; brazos con pivote en el hombro para cortar, escanear o apilar.
function persona({ ropa = 0xf4f2ee, casco = 0xf4f2ee, piel = 0xc99a74, guante = 0x4d7fb8 } = {}) {
  const g = new THREE.Group();
  const m = (c, r = 0.8) => new THREE.MeshStandardMaterial({ color: c, roughness: r });
  const add = (geo, mm, x, y, z, padre = g) => { const o = new THREE.Mesh(geo, mm); o.position.set(x, y, z); o.castShadow = true; padre.add(o); return o; };
  for (const s of [-1, 1]) { add(new THREE.BoxGeometry(0.15, 0.82, 0.17), m(0x2b2e33), s * 0.11, 0.41, 0); add(new THREE.BoxGeometry(0.17, 0.1, 0.27), m(0x1c1c1c), s * 0.11, 0.05, 0.05); }
  add(new THREE.BoxGeometry(0.48, 0.66, 0.3), m(ropa), 0, 1.15, 0);
  add(new THREE.SphereGeometry(0.15, 18, 14), m(piel, 0.6), 0, 1.66, 0);
  add(new THREE.SphereGeometry(0.165, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), m(casco, 0.35), 0, 1.7, 0);
  const brazos = [-1, 1].map((s) => {
    const h = new THREE.Group(); h.position.set(s * 0.31, 1.42, 0); g.add(h);
    add(new THREE.BoxGeometry(0.11, 0.56, 0.12), m(ropa), 0, -0.28, 0, h);
    add(new THREE.SphereGeometry(0.07, 12, 8), m(guante, 0.6), 0, -0.6, 0, h);
    return h;
  });
  escena.add(g);
  return { g, izq: brazos[0], der: brazos[1] };
}
// Computadora (escritorio, monitor con pantalla de UbicaJC y escáner)
function computadora(x, z, rot, rotulo) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; escena.add(g);
  caja(1.1, 0.05, 0.6, 0, 0.76, 0, mat(0x9a8f84), g); caja(0.06, 0.74, 0.55, -0.5, 0.37, 0, metal(COLORES.antracita), g); caja(0.06, 0.74, 0.55, 0.5, 0.37, 0, metal(COLORES.antracita), g);
  caja(0.06, 0.3, 0.06, 0, 0.93, -0.15, metal(COLORES.antracita), g);
  const pant = lienzo(320, 200, (c) => { c.fillStyle = '#f3f0eb'; c.fillRect(0, 0, 320, 200); c.fillStyle = '#ab1a2d'; c.fillRect(0, 0, 320, 40); c.fillStyle = '#fff'; c.font = fuente(800, 22); c.fillText('UbicaJC', 12, 28);
    c.fillStyle = '#1f1b1a'; c.font = fuente(700, 20); c.fillText(rotulo, 12, 74); c.fillStyle = '#cfc6be'; for (let k = 0; k < 5; k++) c.fillRect(12, 92 + k * 20, 200 - k * 25, 10); });
  caja(0.62, 0.4, 0.03, 0, 1.25, -0.15, new THREE.MeshBasicMaterial({ map: pant }), g, false);
  caja(0.66, 0.44, 0.02, 0, 1.25, -0.17, mat(0x2b2e33), g);
  return g;
}
computadora(-28.2, 1.9, Math.PI, 'Recepción');
computadora(-9.6, -2.4, 0, 'Embalaje');
computadora(-3.7, -2.4, 0, 'Montacargas');
const receptor = persona(); receptor.g.position.set(-28.8, 0, 1.15); receptor.g.rotation.y = Math.PI;
const escaner = caja(0.08, 0.16, 0.22, 0, -0.66, 0.08, mat(COLORES.antracita), receptor.der);
const AZUL = 0x2f5d9a, ROJO = 0xb3242f;
const cortadores = [persona({ ropa: AZUL }), persona({ ropa: AZUL })];
cortadores[0].g.position.set(-19.6, 0, -1.05); cortadores[1].g.position.set(-18.4, 0, 1.05); cortadores[1].g.rotation.y = Math.PI;
for (const c of cortadores) caja(0.03, 0.03, 0.3, 0, -0.62, 0.15, metal(COLORES.inox), c.der, false); // cuchillo
const empacador = persona({ ropa: ROJO }); empacador.g.position.set(-7.6, 0, 1.25); empacador.g.rotation.y = Math.PI;
// Dos etiquetadores en la línea de embalaje, uno de cada lado, y la máquina de vacío sobre la banda
const etiquetadores = [persona({ ropa: ROJO }), persona({ ropa: ROJO })];
etiquetadores[0].g.position.set(X_CAJA, 0, -0.95); etiquetadores[1].g.position.set(X_CAJA + 0.6, 0, 0.95); etiquetadores[1].g.rotation.y = Math.PI;
for (const e of etiquetadores) caja(0.16, 0.12, 0.12, 0, -0.62, 0.1, mat(0xf1f1ed), e.der, false); // etiquetadora de mano
caja(1.5, 0.12, 1.0, -14.2, 1.62, 0, metal(COLORES.inox)); caja(1.5, 0.8, 0.08, -14.2, 1.2, -0.47, metal(COLORES.inox)); caja(1.5, 0.8, 0.08, -14.2, 1.2, 0.47, metal(COLORES.inox));
caja(0.3, 0.4, 0.06, -13.8, 1.25, 0.53, mat(COLORES.antracita));
const letreroVacio = lienzo(256, 64, (g) => { g.fillStyle = '#1f1b1a'; g.fillRect(0, 0, 256, 64); g.fillStyle = '#fff'; g.font = fuente(800, 34); g.fillText('VACÍO', 66, 44); });
caja(0.9, 0.22, 0.02, -14.2, 1.82, 0.52, new THREE.MeshBasicMaterial({ map: letreroVacio }), escena, false);
// Bolsas con producto: viajan por la banda hasta embalaje, donde entran a su caja
const bolsas = CAJAS.map(() => { const g = new THREE.Group(); caja(0.36, 0.1, 0.26, 0, 0, 0, mat(0xb4504c, { roughness: 0.5 }), g); caja(0.42, 0.13, 0.32, 0, 0, 0, new THREE.MeshStandardMaterial({ color: 0xeef3f6, transparent: true, opacity: 0.35, roughness: 0.1 }), g, false); escena.add(g); return g; });

// Tarima, 20 cajas, emplaye y etiqueta master
const tarima = new THREE.Group(); escena.add(tarima);
{
  const piezas = [];
  const tabla = (w, h, d, x, y, z) => piezas.push(new THREE.BoxGeometry(w, h, d).translate(x, y, z));
  tabla(1.15, 0.03, 0.9, 0, 0.125, 0); for (const z of [-0.39, 0, 0.39]) tabla(1.15, 0.1, 0.12, 0, 0.055, z); tabla(1.15, 0.02, 0.9, 0, 0.01, 0);
  const t = new THREE.Mesh(mergeGeometries(piezas), mat(COLORES.tarima, { roughness: 0.9 })); t.castShadow = true; tarima.add(t);
}
const texCaja = lienzo(256, 160, (g) => {
  g.fillStyle = '#d6bf98'; g.fillRect(0, 0, 256, 160); g.fillStyle = '#c6ab7e'; g.fillRect(0, 70, 256, 18);
  g.fillStyle = '#fbfbfb'; g.fillRect(150, 18, 86, 44); g.fillStyle = '#7a1121'; g.font = fuente(800, 22); g.fillText('JC', 18, 44);
  g.fillStyle = '#8d8a86'; for (let k = 0; k < 4; k++) g.fillRect(158, 26 + k * 8, 66 - k * 10, 3);
});
const matCaja = mat(0xffffff, { map: texCaja, roughness: 0.8 });
const cajas = CAJAS.map(() => { const m = caja(0.52, 0.28, 0.42, 0, -9, 0, matCaja, tarima); return m; });
const emplaye = caja(1.12, 1.44, 0.9, 0, 0.14 + 0.72, 0, new THREE.MeshStandardMaterial({ color: 0xeef3f6, transparent: true, opacity: 0.32, roughness: 0.15, metalness: 0, depthWrite: false }), tarima, false);
const texEtiqueta = lienzo(320, 200, (g) => {
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, 320, 200); g.fillStyle = '#1f1b1a'; g.font = fuente(800, 26); g.fillText('MASTER', 16, 36);
  g.font = fuente(600, 18); g.fillText('MST-26-000123', 16, 62); g.fillText('Arrachera · L2610-072', 16, 86);
  for (let x = 16; x < 200; x += 4) g.fillRect(x, 104, (x * 7) % 3 + 1, 62);
  g.strokeStyle = '#1e6fb8'; g.lineWidth = 5; g.strokeRect(222, 104, 82, 62); g.fillStyle = '#1e6fb8'; g.font = fuente(800, 22); g.fillText('RFID', 236, 143);
});
const etiqueta = caja(0.01, 0.4, 0.64, 0.565, 0.95, 0, new THREE.MeshBasicMaterial({ map: texEtiqueta }), tarima, false);

// Puerta de la cámara con portal de dos zonas y cortina de tiras
const panel = mat(COLORES.panel, { roughness: 0.5 });
const VANO = 1.7;
caja(0.3, 4.4, 6 - VANO, 6.15, 2.2, -(VANO + 6) / 2, panel); caja(0.3, 0.6, 6 - VANO, 6.15, 0.3, (VANO + 6) / 2, panel);
caja(0.31, 0.04, 6 - VANO, 6.15, 0.62, (VANO + 6) / 2, mat(COLORES.tinta), escena, false);
caja(0.3, 0.8, 2 * VANO, 6.15, 4.0, 0, panel);
caja(0.36, 3.6, 0.12, 6.15, 1.8, -(VANO + 0.06), metal(COLORES.antracita)); caja(0.36, 0.14, 2 * VANO + 0.24, 6.15, 3.65, 0, metal(COLORES.antracita));
const letrero = lienzo(512, 128, (g) => { g.fillStyle = '#2c5a80'; g.fillRect(0, 0, 512, 128); g.fillStyle = '#fff'; g.font = fuente(800, 52); g.fillText('C3A  ·  −18 °C', 28, 84); });
caja(0.05, 0.5, 2.0, 5.98, 4.05, 0, new THREE.MeshBasicMaterial({ map: letrero }), escena, false).rotation.y = 0;
const zonaTex = (letra) => lienzo(116, 264, (g) => { g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(0, 0, 116, 264); g.strokeStyle = '#fff'; g.lineWidth = 7; g.strokeRect(4, 4, 108, 256); g.fillStyle = '#fff'; g.font = fuente(800, 84); g.textAlign = 'center'; g.fillText(letra, 58, 165); });
const COLOR_Z = { A: new THREE.Color(COLORES.ambar), B: new THREE.Color(COLORES.azul) };
const zonas = {};
for (const [z, [a, b]] of [['A', ZONA_A], ['B', ZONA_B]]) {
  const p = new THREE.Mesh(new THREE.PlaneGeometry(b - a, 2 * VANO - 0.2).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: zonaTex(z), transparent: true, depthWrite: false, color: COLOR_Z[z] }));
  p.position.set((a + b) / 2, 0.015, 0); p.renderOrder = 2; escena.add(p);
  const lob = [];
  for (const s of [-1, 1]) {
    caja(0.1, 3.0, 0.1, (a + b) / 2, 1.5, s * 2.25, metal(0x9aa0a6));
    caja(0.42, 0.42, 0.09, (a + b) / 2, 1.9, s * 2.18, mat(0xf1f1ed, { roughness: 0.4 }));
    caja(0.44, 0.06, 0.1, (a + b) / 2, 2.14, s * 2.18, new THREE.MeshBasicMaterial({ color: COLOR_Z[z] }), escena, false);
    const l = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 14), new THREE.MeshBasicMaterial({ color: COLOR_Z[z], transparent: true, opacity: 0.1, depthWrite: false }));
    l.scale.set(0.7, 1.0, 1.35); l.position.set((a + b) / 2, 1.3, s * 1.0); escena.add(l); lob.push(l);
  }
  zonas[z] = { p, lob };
}
const tiras = [];
const pvc = new THREE.MeshStandardMaterial({ color: COLORES.pvc, roughness: 0.2, transparent: true, opacity: 0.36, depthWrite: false, side: THREE.DoubleSide });
for (let k = 0; k < 12; k++) { const t = new THREE.Mesh(new THREE.BoxGeometry(0.012, 3.45, 0.3).translate(0, -1.725, 0), pvc); t.position.set(6.32, 3.55, -VANO + 0.15 + k * 0.29); escena.add(t); tiras.push(t); }

// Rack dentro de la cámara: 3 claros, 5 niveles; la etiqueta de posición del claro R07, nivel 3
for (const x of [10.1, 12.05, 13.95, 15.9]) for (const z of [-2.3, -3.5]) caja(0.09, 8.4, 0.09, x, 4.2, z, metal(COLORES.antracita));
for (let n = 0; n < 5; n++) for (const z of [-2.3, -3.5]) caja(5.8, 0.13, 0.07, 13, n * 1.65 + 0.15, z, metal(z > -3 ? COLORES.vino : COLORES.gris));
const relleno = new THREE.MeshStandardMaterial({ color: 0xffffff, map: texCaja, roughness: 0.8 });
for (const [x, n] of [[11.1, 0], [11.1, 1], [14.9, 0], [14.9, 2], [11.1, 3], [13, 0], [13, 1], [14.9, 4], [11.1, 2]]) {
  const y = n * 1.65 + 0.28;
  caja(1.15, 0.14, 0.9, x, y - 0.07, -2.9, mat(COLORES.tarima)); caja(1.06, 1.2, 0.86, x, y + 0.6, -2.9, relleno);
}
const texPos = lienzo(320, 96, (g) => { g.fillStyle = '#fff'; g.fillRect(0, 0, 320, 96); g.fillStyle = '#1f1b1a'; g.font = fuente(800, 40); g.fillText('C3A-R07-N3', 14, 46); for (let x = 14; x < 300; x += 4) g.fillRect(x, 60, (x * 5) % 3 + 1, 26); });
const etiquetaRack = caja(0.6, 0.18, 0.01, 13, 3.62, -2.25, new THREE.MeshBasicMaterial({ map: texPos }), escena, false);

// Montacargas con su operador
const mc = crearMontacargas(THREE, mergeGeometries, true);
const operador = persona({ ropa: 0x26303d, casco: 0xc59b39 }); // chamarra para el frío
escena.remove(operador.g); operador.g.scale.setScalar(0.8); operador.g.position.set(0, 0.45, -0.55); mc.grupo.add(operador.g);
escena.add(mc.grupo);

// Rayo del escáner y aro de lectura
const rayo = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1, 8), new THREE.MeshBasicMaterial({ color: 0xe0202f }));
const aro = new THREE.Mesh(new THREE.RingGeometry(0.16, 0.22, 32), new THREE.MeshBasicMaterial({ color: 0xe0202f, transparent: true, side: THREE.DoubleSide }));
escena.add(rayo, aro);
function disparar(de, a, u) {
  rayo.visible = aro.visible = u >= 0 && u <= 1;
  if (!rayo.visible) return;
  const d = a.clone().sub(de);
  rayo.position.copy(de).addScaledVector(d, 0.5); rayo.scale.set(1, d.length(), 1);
  rayo.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
  aro.position.copy(a); aro.lookAt(cam.position); aro.scale.setScalar(1 + 1.5 * (u * 3 % 1)); aro.material.opacity = 1 - (u * 3 % 1);
}

const cam = new THREE.PerspectiveCamera(34, innerWidth / innerHeight, 0.3, 200);
const v = new THREE.Vector3(), w = new THREE.Vector3();
const lect = lecturasPortal();

// ---------- Estado en el segundo t ----------
function render(t) {
  const paso = pasoEn(t);
  // Canales: el primero recorre el riel, se escanea, baja a la mesa y se va cortando; los otros esperan.
  canales.forEach((c, i) => {
    if (i > 0) { c.position.set(-38 - i * 1.6, 3.4, 0); c.rotation.set(0, 0, 0); c.scale.setScalar(1); return; }
    if (t < 5) { c.position.set(-40 + 10.5 * (t / 5), 3.4, 0); c.rotation.set(0, 0, 0); c.scale.setScalar(1); }
    else if (t < 7.5) { c.position.set(-29.5 + 10.5 * ((t - 5) / 2.5), 3.4, 0); c.rotation.set(0, 0, 0); c.scale.setScalar(1); }
    else if (t < 8.5) { const u = t - 7.5; c.position.set(-19, 3.4 - 1.85 * u, 0); c.rotation.set(0, 0, -Math.PI / 2 * u); c.scale.setScalar(1); }
    else { const u = Math.min(1, (t - 8.5) / 12); c.position.set(-19 + 1.1, 1.55, 0); c.rotation.set(0, 0, -Math.PI / 2); c.scale.set(1 - 0.85 * u, 1 - 0.85 * u, 1 - 0.85 * u); c.visible = u < 1; }
  });
  // Brazos: recepción escanea, los cortadores cortan mientras haya canal, el empacador apila.
  receptor.der.rotation.x = t > 2.2 && t < 4 ? -1.2 : -0.2;
  cortadores.forEach((c, k) => { const activo = t > 8.5 && t < 20.5; c.der.rotation.x = activo ? -0.9 + 0.55 * Math.sin(t * 9 + k * 1.7) : -0.15; c.izq.rotation.x = activo ? -0.7 : -0.1; });
  const apilando = t > 13.5 && t < 26.5;
  empacador.der.rotation.x = empacador.izq.rotation.x = apilando ? -1.0 + 0.5 * Math.sin(t * 6) : -0.1;
  etiquetadores.forEach((e, k) => { e.der.rotation.x = t > 12 && t < 25 ? -1.1 + 0.4 * Math.sin(t * 5 + k * 2) : -0.15; });

  // Tarima: quieta hasta que el montacargas la levanta; luego viaja en las horquillas; al final queda en el rack.
  const m = montacargasEn(t);
  mc.grupo.position.set(m.x, 0, m.z); mc.grupo.rotation.y = m.ang; mc.alzar(m.lift);
  const enHorquillas = t >= 32 && t < 51.7;
  if (t < 32) { tarima.position.set(TARIMA0[0], 0, TARIMA0[1]); tarima.rotation.y = -Math.PI / 2; }
  else if (enHorquillas) { tarima.position.set(m.x + Math.sin(m.ang) * 1.45, m.lift + 0.12, m.z + Math.cos(m.ang) * 1.45); tarima.rotation.y = m.ang; }
  else { tarima.position.set(13, 3.52, -2.85); tarima.rotation.y = Math.PI; }
  tarima.updateMatrixWorld(true);
  cajas.forEach((b, i) => {
    const e = cajaEn(i, t);
    const bolsa = e && e.banda && e.mundo[0] < X_CAJA;
    bolsas[i].visible = !!bolsa;
    if (bolsa) bolsas[i].position.set(e.mundo[0], 0.9, 0);
    if (!e || bolsa) { b.visible = false; return; }
    b.visible = true;
    if (e.local) b.position.set(...e.local);
    else b.position.copy(tarima.worldToLocal(v.set(...e.mundo)));
  });
  const ue = Math.min(1, Math.max(0, (t - 26) / 1.4));
  emplaye.visible = ue > 0; emplaye.scale.set(1, Math.max(0.01, ue), 1); emplaye.position.y = 0.14 + 0.72 * ue;
  etiqueta.visible = t > 27.6;

  // Portal: cada zona brilla al leer la etiqueta
  for (const z of ['A', 'B']) {
    const tz = lect[z], b = tz !== null && t >= tz ? Math.max(0, 1 - (t - tz) / 1.6) : 0;
    zonas[z].p.material.opacity = 0.45 + 0.55 * b;
    for (const l of zonas[z].lob) l.material.opacity = 0.08 + 0.25 * b;
  }
  const cuerpos = [[tarima.position.x, 0.6, 0.55], [m.x, 1.2, 0.62]];
  for (const tira of tiras) {
    let a = 0;
    for (const [bx, mx, mz] of cuerpos) { if (Math.abs(tira.position.z) > mz + 0.1) continue; a = Math.max(a, Math.min(1, 1 - (Math.abs(bx - tira.position.x) - mx) / 0.45)); }
    tira.rotation.z = Math.max(0, a) * 1.1 * (Math.cos(m.ang) === 0 ? Math.sign(Math.sin(m.ang)) : 1);
  }
  etiquetaRack.material.color.set(t > 54.7 && t < 57.5 ? 0xd8ecff : 0xffffff);

  // Escaneos: canal en recepción, etiqueta master y etiqueta de posición
  mc.grupo.updateMatrixWorld(true);
  const mano = (p) => p.der.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, -0.45, 0));
  if (t > 2.4 && t < 3.8) disparar(mano(receptor), canales[0].position.clone().add(v.set(0, -1.2, 0.25)), (t - 2.4) / 1.4);
  else if (t > 30.3 && t < 31.8) disparar(operador.g.getWorldPosition(w).add(v.set(0, 1.0, 0)), etiqueta.getWorldPosition(new THREE.Vector3()), (t - 30.3) / 1.5);
  else if (t > 54.7 && t < 56.3) disparar(operador.g.getWorldPosition(w).add(v.set(0, 1.0, 0)), etiquetaRack.getWorldPosition(new THREE.Vector3()), (t - 54.7) / 1.6);
  else disparar(v, v, -1);

  const c = camaraEn(t);
  cam.position.set(...c.pos); cam.lookAt(...c.mira);
  cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix();
  renderer.render(escena, cam);
  hud(t, paso);
}

// ---------- Capa explicativa ----------
$('pasos').innerHTML = PASOS.filter((p) => p.n).map((p) => `<li data-n="${p.n}"><b>${p.n}</b>${p.corto}</li>`).join('');
const ver = (id, on) => $(id).classList.toggle('on', !!on);
function hud(t, paso) {
  document.querySelectorAll('#pasos li').forEach((li) => { li.classList.toggle('actual', +li.dataset.n === paso.n); li.classList.toggle('hecho', +li.dataset.n < (paso.n || 99)); });
  ver('tarjeta', paso.n); ver('final', paso.final);
  if (paso.n) { $('num').textContent = paso.n; $('ttl').textContent = paso.titulo; $('txt').textContent = paso.texto; }
  // Terminal de mano: lo que ve el operador en cada escaneo
  $('quien').textContent = t < 12 ? 'Computadora de recepción' : 'Terminal del montacargas';
  const tel = t > 3.2 && t < 7.5 ? 'canal' : t > 31.2 && t < 36 ? 'tarima' : t > 55.7 && t < 60.5 ? 'rack' : null;
  ver('telefono', tel);
  document.querySelectorAll('#telefono [data-v]').forEach((d) => { d.hidden = d.dataset.v !== tel; });
  // Bitácora del portal
  const enPortal = t > 36 && t < 50;
  ver('bitacora', enPortal);
  $('lA').hidden = !(lect.A !== null && t >= lect.A); $('lB').hidden = !(lect.B !== null && t >= lect.B);
  $('dec').hidden = !(lect.B !== null && t >= lect.B + 0.4);
  ver('pantalla', t > 60.5 && t < 68);
}

let s = 0, reproduciendo = true, ultimo = performance.now();
function cuadro(ahora) {
  const dt = Math.min((ahora - ultimo) / 1000, 0.1); ultimo = ahora;
  if (reproduciendo) s = (s + dt) % DURACION;
  render(s);
  $('avance').style.width = `${(s / DURACION) * 100}%`;
  requestAnimationFrame(cuadro);
}
$('btnPlay').onclick = () => { reproduciendo = !reproduciendo; $('btnPlay').textContent = reproduciendo ? 'Pausa' : 'Reproducir'; };
addEventListener('keydown', (e) => { if (e.key === ' ') { e.preventDefault(); $('btnPlay').click(); } if (e.key === 'ArrowRight') s = Math.min(DURACION - 0.01, s + 5); if (e.key === 'ArrowLeft') s = Math.max(0, s - 5); });
addEventListener('resize', () => renderer.setSize(innerWidth, innerHeight));
window.__historia = { duracion: DURACION, setTime(x) { s = x; }, renderOnce: () => { render(s); $('avance').style.width = `${(s / DURACION) * 100}%`; }, drawCalls: () => renderer.info.render.calls, lecturas: lect };
if (new URLSearchParams(location.search).has('quieto')) { reproduciendo = false; render(0); } else requestAnimationFrame(cuadro);
