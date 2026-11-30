// Escena de portada: un rack de 3 módulos x 5 niveles x 3 tarimas de fondo y un montacargas
// con su operador (bata blanca) metiendo la última tarima en su lugar. Fondo transparente.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { geometriaTarima, texturaMasters } from './actores.js';
import { COLORES } from './escena.js';

const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
r.setPixelRatio(devicePixelRatio); r.setSize(innerWidth, innerHeight);
r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMapping = THREE.NeutralToneMapping;
document.body.appendChild(r.domElement);
const escena = new THREE.Scene();
escena.add(new THREE.HemisphereLight(0xfff6f0, 0x8a2a33, 1.7));
const sol = new THREE.DirectionalLight(0xffffff, 2.4);
sol.position.set(-7, 16, 11); sol.castShadow = true; sol.shadow.mapSize.set(4096, 4096);
Object.assign(sol.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14 }); sol.shadow.bias = -0.0005; sol.shadow.radius = 5;
escena.add(sol);
const piso = new THREE.Mesh(new THREE.PlaneGeometry(90, 90).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ color: 0x3a0610, opacity: 0.32 }));
piso.receiveShadow = true; escena.add(piso);

const MOD = 1.3, NIV = 1.65, FONDO = 3.8, N = 3, ALTO = 8.4;
const m4 = new THREE.Matrix4();
const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, metalness: 0.15, ...o });
const sombra = (m) => { m.castShadow = true; m.receiveShadow = true; escena.add(m); return m; };

// Rack
const acero = mat(0x2f363f, { metalness: 0.4, roughness: 0.5 });
const postes = [];
for (let k = 0; k <= N; k++) for (const z of [0, FONDO / 2, FONDO]) postes.push([k * MOD, z]);
const P = sombra(new THREE.InstancedMesh(new THREE.BoxGeometry(0.09, ALTO, 0.09).translate(0, ALTO / 2, 0), acero, postes.length));
postes.forEach(([x, z], i) => P.setMatrixAt(i, m4.makeTranslation(x, 0, z)));
const vig = [];
for (let n = 0; n < 5; n++) for (const z of [0, FONDO]) vig.push([n * NIV + 0.15, z]);
const V = sombra(new THREE.InstancedMesh(new THREE.BoxGeometry(N * MOD, 0.13, 0.07).translate(N * MOD / 2, 0, 0), mat(0xe9e2d6), vig.length));
vig.forEach(([y, z], i) => V.setMatrixAt(i, m4.makeTranslation(0, y, z)));

// Tarimas: el lugar (1, 2, 2) queda vacío; esa tarima la trae el montacargas.
const META = [1, 2, 2];
const vacias = new Set(['0,4,2', '2,4,1', '2,4,2', '0,0,2', '2,1,2']);
const lugares = [];
for (let k = 0; k < N; k++) for (let n = 0; n < 5; n++) for (let s = 0; s < 3; s++) {
  const c = `${k},${n},${s}`;
  if (!vacias.has(c) && c !== META.join()) lugares.push([k, n, s]);
}
const geo = geometriaTarima(THREE, mergeGeometries).rotateY(Math.PI / 2);
const matT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, map: texturaMasters(THREE) });
const T = sombra(new THREE.InstancedMesh(geo, matT, lugares.length + 1));
const col = new THREE.Color();
const enRack = (k, n, s) => [k * MOD + MOD / 2, n * NIV + 0.22, s * (FONDO / 3) + FONDO / 6];
lugares.forEach(([k, n, s], i) => { T.setMatrixAt(i, m4.makeTranslation(...enRack(k, n, s))); T.setColorAt(i, col.set(COLORES.carton).multiplyScalar(0.95 + ((k * 7 + n * 3 + s) % 4) * 0.02)); });
// La tarima del montacargas, a medio entrar en su lugar
const [mx, my, mz] = enRack(...META);
const zTarima = mz + 1.05;
T.setMatrixAt(lugares.length, m4.makeTranslation(mx, my, zTarima));
T.setColorAt(lugares.length, col.set(0xf1e4cf));

// Montacargas con operador, de frente al rack (mira hacia -z)
const mont = new THREE.Group();
const cuerpo = mat(0x1d2126, { roughness: 0.45 }), crema = mat(0xf3ede4), llanta = mat(0x121212, { roughness: 0.9 });
const caja = (m, w, h, d, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); mont.add(o); return o; };
const hF = my;                                       // altura de las horquillas
caja(cuerpo, 0.08, 3.9, 0.12, -0.42, 1.95, 0); caja(cuerpo, 0.08, 3.9, 0.12, 0.42, 1.95, 0);   // mástil
caja(cuerpo, 0.08, 0.12, 0.12, 0, 3.85, 0).scale.x = 11;
caja(crema, 1.0, 0.55, 0.06, 0, hF + 0.3, -0.08);                                          // carro
for (const x of [-0.3, 0.3]) caja(cuerpo, 0.11, 0.05, 1.15, x, hF + 0.03, -0.62);          // horquillas
caja(crema, 1.16, 0.95, 1.85, 0, 0.75, 1.25);                                              // chasis
caja(cuerpo, 1.18, 0.75, 0.55, 0, 0.95, 2.25);                                             // contrapeso
caja(cuerpo, 1.18, 0.08, 1.9, 0, 1.24, 1.25);
for (const [x, z] of [[-0.52, 0.45], [0.52, 0.45], [-0.52, 1.95], [0.52, 1.95]]) caja(cuerpo, 0.06, 1.15, 0.06, x, 1.85, z); // poste del toldo
caja(cuerpo, 1.12, 0.06, 1.6, 0, 2.43, 1.2);                                               // toldo
for (const [x, z] of [[-0.6, 0.45], [0.6, 0.45], [-0.6, 2.0], [0.6, 2.0]]) {
  const w = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.24, 24).rotateZ(Math.PI / 2), llanta); w.position.set(x, 0.3, z); mont.add(w);
}
// Operador: bata blanca, casco blanco, brazos al volante
const piel = mat(0xc9906c, { roughness: 0.8 }), bata = mat(0xfbfaf7, { roughness: 0.85 }), pantalon = mat(0x2a3140);
caja(cuerpo, 0.55, 0.12, 0.5, 0, 1.36, 1.55);                                               // asiento
caja(cuerpo, 0.55, 0.5, 0.1, 0, 1.6, 1.82);
const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.42, 6, 16), bata); torso.position.set(0, 1.78, 1.6); torso.rotation.x = -0.12; mont.add(torso);
const cabeza = new THREE.Mesh(new THREE.SphereGeometry(0.15, 24, 16), piel); cabeza.position.set(0, 2.2, 1.55); mont.add(cabeza);
const casco = new THREE.Mesh(new THREE.SphereGeometry(0.165, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), bata); casco.position.set(0, 2.24, 1.55); mont.add(casco);
for (const x of [-0.2, 0.2]) {
  const brazo = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.4, 4, 8), bata); brazo.position.set(x, 1.75, 1.3); brazo.rotation.x = 1.1; mont.add(brazo);
  const pierna = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.42, 4, 8), pantalon); pierna.position.set(x * 0.6, 1.42, 1.25); pierna.rotation.x = 1.45; mont.add(pierna);
}
const volante = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.025, 8, 24), cuerpo); volante.position.set(0, 1.72, 1.05); volante.rotation.x = 1.0; mont.add(volante);
mont.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
mont.position.set(mx, 0, zTarima + 0.62 + 0.55);
escena.add(mont);

const a = innerWidth / innerHeight, h = 7.1;
const cam = new THREE.OrthographicCamera(-h * a, h * a, h, -h, 0.1, 200);
cam.position.set(N * MOD / 2 + 19, 12.5, FONDO + 10); cam.lookAt(N * MOD / 2 + 0.2, 3.7, FONDO / 2 + 1.5);
r.render(escena, cam);
window.__listo = true;
