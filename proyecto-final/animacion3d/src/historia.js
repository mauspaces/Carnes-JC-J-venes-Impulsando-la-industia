// Historia del proceso propuesto sobre el plano de la planta (el mismo de la vista 3D): del camión en canaleras al rack.
// Es una ilustración, no una grabación. Todo el estado sale del segundo t, así el video se graba cuadro por cuadro igual siempre.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { COLORES, crearPlanta } from './escena.js';
import { crearMontacargas, geometriaCanal, geometriaTarima, texturaMasters } from './actores.js';
import { PASOS, DURACION, pasoEn, montacargasEn, cajaEn, camaraEn, canalEn, camionEn, CAJAS, TARIMA0, ZONA_A, ZONA_B, X_CAJA,
  LINEA, VACIO, ETIQUETADORES, C3A, SUELTA, lecturasPortal } from './historia-guion.js';

const $ = (id) => document.getElementById(id);
if (!document.createElement('canvas').getContext('webgl2')) {
  document.body.innerHTML = '<p class="sinwebgl">Esta animación necesita WebGL 2. Ábrela en Chrome o Edge actualizados.</p>';
  throw new Error('sin WebGL2');
}
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
renderer.toneMapping = THREE.NeutralToneMapping;
document.body.prepend(renderer.domElement);

const escena = new THREE.Scene();
escena.background = new THREE.Color(0xf6f3ef);
escena.fog = new THREE.Fog(0xf6f3ef, 120, 320);
escena.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
escena.environmentIntensity = 0.35;
escena.add(new THREE.HemisphereLight(0xffffff, 0xe2ddd5, 1.45));
const sol = new THREE.DirectionalLight(0xffffff, 2.3);
sol.position.set(30, 120, 110); sol.target.position.set(62, 0, 38); sol.castShadow = true; sol.shadow.mapSize.set(4096, 4096);
Object.assign(sol.shadow.camera, { left: -80, right: 80, top: 80, bottom: -80, near: 10, far: 320 });
sol.shadow.bias = -0.0004; sol.shadow.normalBias = 0.04;
escena.add(sol, sol.target);

// ---------- La planta del plano (cámaras, racks, muros cortados, rieles, vacío, embalaje, andén) ----------
const CAMARAS = { C1: { racks: 16, tipo: 'cong' }, C2: { racks: 16, tipo: 'fresco' }, C3A: { racks: 32, tipo: 'cong' },
  C3B: { racks: 32, tipo: 'cong' }, C4: { racks: 32, tipo: 'cong' }, C5: { racks: 16, tipo: 'fresco' } };
const planta = crearPlanta(THREE, { camaras: CAMARAS, rfid: true });
escena.add(planta.grupo);
// Inventario de fondo en las cámaras (ilustrativo). En R07-N3 de C3A ya hay 2 de las 3 tarimas; falta la del frente.
{
  let semilla = 7; const azar = () => ((semilla = (semilla * 16807) % 2147483647) / 2147483647);
  const pos = [];
  for (const [cam, { racks }] of Object.entries(CAMARAS)) for (let r = 0; r < racks; r++) for (let n = 0; n < 5; n++) for (let s = 0; s < 3; s++) {
    if (cam === 'C3A' && r === 6 && n === 2) { if (s > 0) pos.push(planta.posicionRack(cam, r, n, s)); continue; } // 3 masters por nivel: llega la del frente
    if (azar() < 0.42) pos.push(planta.posicionRack(cam, r, n, s));
  }
  const m = new THREE.InstancedMesh(geometriaTarima(THREE, mergeGeometries), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, map: texturaMasters(THREE) }), pos.length);
  const m4 = new THREE.Matrix4(); pos.forEach((p, i) => m.setMatrixAt(i, m4.makeTranslation(p.x, p.y, p.z)));
  m.receiveShadow = true; escena.add(m);
}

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

// Camión que llega a canaleras (como los del plano: caja blanca, cabina vino)
const camion = new THREE.Group(); escena.add(camion);
caja(2.5, 2.9, 12, 0, 2.55, -6, mat(0xf7f6f3), camion); caja(2.5, 2.5, 2.4, 0, 1.75, -13.4, mat(COLORES.vino), camion);
caja(2.6, 1.0, 13.4, 0, 0.5, -7, mat(COLORES.tinta), camion);
for (const z of [-1.5, -3, -13.3]) for (const s of [-1, 1]) caja(0.3, 0.8, 0.8, s * 1.25, 0.4, z, mat(0x1c1c1c), camion);

// Riel de ganchos: del camión a canaleras (x 17) y su desvío hasta la mesa de corte
caja(0.16, 0.14, 34, 17, RIEL(), 13, metal(COLORES.acero));
caja(12.8, 0.14, 0.16, 23.3, RIEL(), 30, metal(COLORES.acero));
for (const [x, z] of [[17, -2.5], [17, 12], [23, 30], [29.5, 30]]) caja(0.12, 4.3, 0.12, x + 0.25, 2.15, z, metal(COLORES.antracita));
function RIEL() { return 4.32; }
const canal = new THREE.Mesh(geometriaCanal(THREE), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55 }));
canal.castShadow = true; escena.add(canal);
const gancho = caja(0.06, 0.35, 0.06, 0, 0, 0, metal(COLORES.antracita));
// Muchos canales: otros esperan en los rieles de canaleras y una fila sigue al nuestro por el riel (solo seguimos a uno).
for (const [x, z] of [[11, 6], [11, 8], [11, 10], [11, 12], [5, 9], [5, 11], [5, 13]]) { const c = new THREE.Mesh(canal.geometry, canal.material); c.position.set(x, 4.2, z); c.castShadow = true; escena.add(c); }
const fila = Array.from({ length: 7 }, () => { const c = new THREE.Mesh(canal.geometry, canal.material); c.castShadow = true; escena.add(c); return c; });
function filaEn(k, t) {  // el canal k de la fila sale 2.4 s después del anterior y se forma en el desvío hacia corte
  const tk = t - k * 2.4;
  if (tk < 5) return [17, 4.2, -3.5 - k * 0.9];
  if (tk < 11) { const c = canalEn(tk); return [c.x, c.y, c.z]; }
  const u = Math.min(1, (tk - 11) / 1.5);
  return [17 + u * (28.3 - 1.1 * k - 17), 4.2, 30];
}

// Línea transportadora (mesa de corte → vacío → embalaje) y máquina de vacío sobre la línea
const banda = lienzo(512, 64, (g) => { g.fillStyle = '#5d6168'; g.fillRect(0, 0, 512, 64); g.fillStyle = '#4a4d53'; for (let x = 0; x < 512; x += 32) g.fillRect(x, 0, 12, 64); });
banda.wrapS = THREE.RepeatWrapping;
for (let i = 0; i < LINEA.length - 1; i++) {
  const [a, b] = [LINEA[i], LINEA[i + 1]], largo = Math.hypot(b[0] - a[0], b[1] - a[1]) + 0.7, enX = Math.abs(b[0] - a[0]) > 0.1;
  const t = banda.clone(); t.needsUpdate = true; t.repeat.set(largo / 1.6, 1);
  const tramo = caja(enX ? largo : 0.7, 0.1, enX ? 0.7 : largo, (a[0] + b[0]) / 2, 0.82, (a[1] + b[1]) / 2, new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 }));
  if (!enX) tramo.material.map.rotation = Math.PI / 2;
  for (let k = 0; k <= Math.floor(largo / 2.2); k++) { const u = k / Math.max(1, Math.floor(largo / 2.2)); caja(0.08, 0.77, 0.08, a[0] + (b[0] - a[0]) * u, 0.38, a[1] + (b[1] - a[1]) * u, metal(COLORES.antracita)); }
}
caja(1.5, 0.12, 1.0, VACIO[0], 1.62, VACIO[1], metal(COLORES.inox)); caja(1.5, 0.8, 0.08, VACIO[0], 1.2, VACIO[1] - 0.47, metal(COLORES.inox)); caja(1.5, 0.8, 0.08, VACIO[0], 1.2, VACIO[1] + 0.47, metal(COLORES.inox));
const letreroVacio = lienzo(256, 64, (g) => { g.fillStyle = '#1f1b1a'; g.fillRect(0, 0, 256, 64); g.fillStyle = '#fff'; g.font = fuente(800, 34); g.fillText('VACÍO', 66, 44); });
caja(0.9, 0.22, 0.02, VACIO[0], 1.82, VACIO[1] + 0.52, new THREE.MeshBasicMaterial({ map: letreroVacio }), escena, false);

// Personas: brazos con pivote en el hombro para cortar, escanear, etiquetar o apilar
function persona({ ropa = 0xf4f2ee, casco = 0xf4f2ee, piel = 0xc99a74, guante = 0x4d7fb8 } = {}, x = 0, z = 0, rot = 0) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot;
  const m = (c, r = 0.8) => new THREE.MeshStandardMaterial({ color: c, roughness: r });
  const add = (geo, mm, px, py, pz, padre = g) => { const o = new THREE.Mesh(geo, mm); o.position.set(px, py, pz); o.castShadow = true; padre.add(o); return o; };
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
function computadora(x, z, rot, rotulo) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; escena.add(g);
  caja(1.1, 0.05, 0.6, 0, 0.76, 0, mat(0x9a8f84), g); caja(0.06, 0.74, 0.55, -0.5, 0.37, 0, metal(COLORES.antracita), g); caja(0.06, 0.74, 0.55, 0.5, 0.37, 0, metal(COLORES.antracita), g);
  caja(0.06, 0.3, 0.06, 0, 0.93, -0.15, metal(COLORES.antracita), g);
  const pant = lienzo(320, 200, (c) => { c.fillStyle = '#f3f0eb'; c.fillRect(0, 0, 320, 200); c.fillStyle = '#ab1a2d'; c.fillRect(0, 0, 320, 40); c.fillStyle = '#fff'; c.font = fuente(800, 22); c.fillText('UbicaJC', 12, 28);
    c.fillStyle = '#1f1b1a'; c.font = fuente(700, 20); c.fillText(rotulo, 12, 74); c.fillStyle = '#cfc6be'; for (let k = 0; k < 5; k++) c.fillRect(12, 92 + k * 20, 200 - k * 25, 10); });
  caja(0.62, 0.4, 0.03, 0, 1.25, -0.15, new THREE.MeshBasicMaterial({ map: pant }), g, false);
  caja(0.66, 0.44, 0.02, 0, 1.25, -0.17, mat(0x2b2e33), g);
}
const AZUL = 0x2f5d9a, ROJO = 0xb3242f, CHAMARRA = 0x26303d;
computadora(20.4, 7, -Math.PI / 2, 'Recepción');
const receptor = persona({}, 19.4, 7, -Math.PI / 2);
caja(0.08, 0.16, 0.22, 0, -0.66, 0.08, mat(COLORES.antracita), receptor.der);
const cortadores = [persona({ ropa: AZUL }, 27.7, 35.4, Math.PI), persona({ ropa: AZUL }, 30.75, 35.4, Math.PI)];
for (const c of cortadores) caja(0.03, 0.03, 0.3, 0, -0.62, 0.15, metal(COLORES.inox), c.der, false);
const etiquetadores = ETIQUETADORES.map(([x, z, r]) => { const p = persona({ ropa: ROJO }, x, z, r); caja(0.16, 0.12, 0.12, 0, -0.62, 0.1, mat(0xf1f1ed), p.der, false); return p; });
const empacador = persona({ ropa: ROJO }, 56.3, 45.6, 2.3);
computadora(52.8, 47.4, 0, 'Embalaje');
computadora(60.6, 47.4, 0, 'Montacargas');
persona({ ropa: CHAMARRA }, 100, 46, Math.PI); persona({ ropa: CHAMARRA }, 113, 45, 0.4); // logística en andén
computadora(98.5, 44.8, Math.PI, 'Andén 1'); computadora(105.5, 44.8, Math.PI, 'Andén 2'); computadora(119.5, 44.8, Math.PI, 'Andén 3');

// Bolsas en la línea, cajas, tarima, emplaye y etiqueta master
const bolsas = CAJAS.map(() => { const g = new THREE.Group(); caja(0.36, 0.1, 0.26, 0, 0, 0, mat(0xb4504c, { roughness: 0.5 }), g); caja(0.42, 0.13, 0.32, 0, 0, 0, new THREE.MeshStandardMaterial({ color: 0xeef3f6, transparent: true, opacity: 0.35, roughness: 0.1 }), g, false); escena.add(g); return g; });
const tarima = new THREE.Group(); escena.add(tarima);
{
  const piezas = [], tabla = (w, h, d, x, y, z) => piezas.push(new THREE.BoxGeometry(w, h, d).translate(x, y, z));
  tabla(1.15, 0.03, 0.9, 0, 0.125, 0); for (const z of [-0.39, 0, 0.39]) tabla(1.15, 0.1, 0.12, 0, 0.055, z); tabla(1.15, 0.02, 0.9, 0, 0.01, 0);
  const t = new THREE.Mesh(mergeGeometries(piezas), mat(COLORES.tarima, { roughness: 0.9 })); t.castShadow = true; tarima.add(t);
}
const texCaja = lienzo(256, 160, (g) => {
  g.fillStyle = '#d6bf98'; g.fillRect(0, 0, 256, 160); g.fillStyle = '#c6ab7e'; g.fillRect(0, 70, 256, 18);
  g.fillStyle = '#fbfbfb'; g.fillRect(150, 18, 86, 44); g.fillStyle = '#7a1121'; g.font = fuente(800, 22); g.fillText('JC', 18, 44);
  g.fillStyle = '#8d8a86'; for (let k = 0; k < 4; k++) g.fillRect(158, 26 + k * 8, 66 - k * 10, 3);
});
const matCaja = mat(0xffffff, { map: texCaja, roughness: 0.8 });
const cajas = CAJAS.map(() => caja(0.52, 0.28, 0.42, 0, -9, 0, matCaja, tarima));
const emplaye = caja(1.12, 1.44, 0.9, 0, 0.86, 0, new THREE.MeshStandardMaterial({ color: 0xeef3f6, transparent: true, opacity: 0.32, roughness: 0.15, depthWrite: false }), tarima, false);
const texEtiqueta = lienzo(320, 200, (g) => {
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, 320, 200); g.fillStyle = '#1f1b1a'; g.font = fuente(800, 26); g.fillText('MASTER', 16, 36);
  g.font = fuente(600, 18); g.fillText('MST-26-000123', 16, 62); g.fillText('Arrachera · L2610-072', 16, 86);
  for (let x = 16; x < 200; x += 4) g.fillRect(x, 104, (x * 7) % 3 + 1, 62);
  g.strokeStyle = '#1e6fb8'; g.lineWidth = 5; g.strokeRect(222, 104, 82, 62); g.fillStyle = '#1e6fb8'; g.font = fuente(800, 22); g.fillText('RFID', 236, 143);
});
const etiqueta = caja(0.64, 0.4, 0.01, 0, 0.95, 0.455, new THREE.MeshBasicMaterial({ map: texEtiqueta }), tarima, false);

// Zonas A y B del portal de C3A en el piso, con su letra
const zonaTex = (letra) => lienzo(264, 116, (g) => { g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(0, 0, 264, 116); g.strokeStyle = '#fff'; g.lineWidth = 7; g.strokeRect(4, 4, 256, 108); g.fillStyle = '#fff'; g.font = fuente(800, 84); g.textAlign = 'center'; g.fillText(letra, 132, 88); });
const COLOR_Z = { A: new THREE.Color(COLORES.ambar), B: new THREE.Color(COLORES.azul) };
const zonas = {};
for (const [z, [a, b]] of [['A', ZONA_A], ['B', ZONA_B]]) {
  const p = new THREE.Mesh(new THREE.PlaneGeometry(3.1, b - a).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: zonaTex(z), transparent: true, depthWrite: false, color: COLOR_Z[z] }));
  p.position.set(C3A.cx, 0.07, (a + b) / 2); p.renderOrder = 2; escena.add(p);
  const lob = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 14), new THREE.MeshBasicMaterial({ color: COLOR_Z[z], transparent: true, opacity: 0, depthWrite: false }));
  lob.scale.set(1.5, 1.3, 0.9); lob.position.set(C3A.cx, 1.3, (a + b) / 2); escena.add(lob);
  zonas[z] = { p, lob };
}
// Etiqueta de posición en el larguero del rack destino
const texPos = lienzo(320, 96, (g) => { g.fillStyle = '#fff'; g.fillRect(0, 0, 320, 96); g.fillStyle = '#1f1b1a'; g.font = fuente(800, 40); g.fillText('C3A-R07-N3', 14, 46); for (let x = 14; x < 300; x += 4) g.fillRect(x, 60, (x * 5) % 3 + 1, 26); });
const etiquetaRack = caja(0.01, 0.18, 0.6, 82.06, 3.38, C3A.rack[2], new THREE.MeshBasicMaterial({ map: texPos }), escena, false);

// Montacargas con su operador (chamarra para el frío)
const mc = crearMontacargas(THREE, mergeGeometries, true);
const operador = persona({ ropa: CHAMARRA, casco: 0xc59b39 });
escena.remove(operador.g); operador.g.scale.setScalar(0.8); operador.g.position.set(0, 0.45, -0.55); mc.grupo.add(operador.g);
escena.add(mc.grupo);

// Rayo del escáner y aro de lectura
const rayo = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1, 8), new THREE.MeshBasicMaterial({ color: 0xe0202f }));
const aro = new THREE.Mesh(new THREE.RingGeometry(0.16, 0.22, 32), new THREE.MeshBasicMaterial({ color: 0xe0202f, transparent: true, side: THREE.DoubleSide }));
escena.add(rayo, aro);
const cam = new THREE.PerspectiveCamera(34, innerWidth / innerHeight, 0.3, 600);
function disparar(de, a, u) {
  rayo.visible = aro.visible = u >= 0 && u <= 1;
  if (!rayo.visible) return;
  const d = a.clone().sub(de);
  rayo.position.copy(de).addScaledVector(d, 0.5); rayo.scale.set(1, d.length(), 1);
  rayo.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
  aro.position.copy(a); aro.lookAt(cam.position); aro.scale.setScalar(1 + 1.5 * (u * 3 % 1)); aro.material.opacity = 1 - (u * 3 % 1);
}
const v = new THREE.Vector3(), w = new THREE.Vector3();
const lect = lecturasPortal();
let sombraLista = false;

// ---------- Estado en el segundo t ----------
function render(t) {
  const paso = pasoEn(t);
  camion.position.set(17.5, 0, camionEn(t));
  const c = canalEn(t);
  canal.position.set(c.x, c.y, c.z); canal.rotation.set(0, 0, c.giro);
  const e = 1 - 0.85 * c.corte; canal.scale.set(e, e, e); canal.visible = c.corte < 1;
  gancho.position.set(c.x, c.y + 0.12, c.z); gancho.visible = c.giro > -0.05;
  fila.forEach((f, k) => f.position.set(...filaEn(k + 1, t)));
  receptor.der.rotation.x = t > 6.2 && t < 7.8 ? -1.2 : -0.2;
  cortadores.forEach((p, k) => { const activo = t > 13.5 && t < 22.5; p.der.rotation.x = activo ? -0.9 + 0.55 * Math.sin(t * 9 + k * 1.7) : -0.15; p.izq.rotation.x = activo ? -0.7 : -0.1; });
  etiquetadores.forEach((p, k) => { p.der.rotation.x = t > 16 && t < 31.5 ? -1.1 + 0.4 * Math.sin(t * 5 + k * 2) : -0.15; });
  const apilando = t > 22 && t < 32;
  empacador.der.rotation.x = empacador.izq.rotation.x = apilando ? -1.0 + 0.5 * Math.sin(t * 6) : -0.1;

  const m = montacargasEn(t);
  mc.grupo.position.set(m.x, 0, m.z); mc.grupo.rotation.y = m.ang; mc.alzar(m.lift);
  if (t < 37.2) { tarima.position.set(TARIMA0[0], 0, TARIMA0[1]); tarima.rotation.y = 0; }
  else if (t < SUELTA) { tarima.position.set(m.x + Math.sin(m.ang) * 1.45, m.lift, m.z + Math.cos(m.ang) * 1.45); tarima.rotation.y = m.ang; }
  else { tarima.position.set(...C3A.rack); tarima.rotation.y = -Math.PI / 2; }
  tarima.updateMatrixWorld(true);
  cajas.forEach((b, i) => {
    const s = cajaEn(i, t), bolsa = s && s.banda && (s.mundo[0] < X_CAJA || s.mundo[2] < 43);
    bolsas[i].visible = !!bolsa;
    if (bolsa) bolsas[i].position.set(s.mundo[0], 0.92, s.mundo[2]);
    if (!s || bolsa) { b.visible = false; return; }
    b.visible = true;
    if (s.local) b.position.set(...s.local); else b.position.copy(tarima.worldToLocal(v.set(...s.mundo)));
  });
  const ue = Math.min(1, Math.max(0, (t - 31.7) / 1.3));
  emplaye.visible = ue > 0; emplaye.scale.set(1, Math.max(0.01, ue), 1); emplaye.position.y = 0.14 + 0.72 * ue;
  etiqueta.visible = t > 33.1;

  for (const z of ['A', 'B']) {
    const tz = lect[z], b = tz !== null && t >= tz ? Math.max(0, 1 - (t - tz) / 1.8) : 0;
    zonas[z].p.material.opacity = 0.5 + 0.5 * b; zonas[z].lob.material.opacity = 0.28 * b;
  }
  etiquetaRack.material.color.set(t > 71.6 && t < 74.5 ? 0xd8ecff : 0xffffff);

  mc.grupo.updateMatrixWorld(true);
  const ojo = () => operador.g.getWorldPosition(w).add(v.set(0, 1.0, 0));
  if (t > 6.4 && t < 7.8) disparar(receptor.der.getWorldPosition(new THREE.Vector3()).add(v.set(0, -0.45, 0)), canal.position.clone().add(new THREE.Vector3(0, -1.1, 0.3)), (t - 6.4) / 1.4);
  else if (t > 35.3 && t < 36.8) disparar(ojo(), etiqueta.getWorldPosition(new THREE.Vector3()), (t - 35.3) / 1.5);
  else if (t > 71.6 && t < 73.2) disparar(ojo(), etiquetaRack.getWorldPosition(new THREE.Vector3()), (t - 71.6) / 1.6);
  else disparar(v, v, -1);

  const k = camaraEn(t);
  cam.position.set(...k.pos); cam.lookAt(...k.mira);
  cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix();
  renderer.shadowMap.needsUpdate = true; sombraLista = true;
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
  $('quien').textContent = t < 15 ? 'Computadora de recepción' : 'Terminal del montacargas';
  const tel = t > 7.2 && t < 11.8 ? 'canal' : t > 36 && t < 41.5 ? 'tarima' : t > 72.4 && t < 77 ? 'rack' : null;
  ver('telefono', tel);
  document.querySelectorAll('#telefono [data-v]').forEach((d) => { d.hidden = d.dataset.v !== tel; });
  ver('bitacora', t > 52 && t < 66);
  $('lA').hidden = !(lect.A !== null && t >= lect.A); $('lB').hidden = !(lect.B !== null && t >= lect.B);
  $('dec').hidden = !(lect.B !== null && t >= lect.B + 0.4);
  ver('pantalla', t > 76 && t < 83.5);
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
