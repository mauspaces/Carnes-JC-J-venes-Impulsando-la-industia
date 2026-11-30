// Objeto único para la portada: un rack de 4 módulos x 5 niveles x 3 tarimas de fondo, una sola tarima en rojo.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { geometriaTarima, texturaMasters } from './actores.js';
import { COLORES } from './escena.js';

const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
r.setPixelRatio(devicePixelRatio); r.setSize(innerWidth, innerHeight);
r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMapping = THREE.NeutralToneMapping;
document.body.appendChild(r.domElement);
const escena = new THREE.Scene();
escena.add(new THREE.HemisphereLight(0xffffff, 0xe6e0d8, 1.9));
const sol = new THREE.DirectionalLight(0xffffff, 2.2);
sol.position.set(-6, 14, 9); sol.castShadow = true; sol.shadow.mapSize.set(4096, 4096);
Object.assign(sol.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12 }); sol.shadow.radius = 6; sol.shadow.bias = -0.0005;
escena.add(sol);
const piso = new THREE.Mesh(new THREE.PlaneGeometry(80, 80).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: 0.16 }));
piso.receiveShadow = true; escena.add(piso);

const MOD = 1.3, NIV = 1.65, FONDO = 3.8, N = 4, ALTO = 8.4;
const acero = new THREE.MeshStandardMaterial({ color: COLORES.acero, roughness: 0.55, metalness: 0.35 });
const postes = [], vigas = [];
for (let k = 0; k <= N; k++) for (let j = 0; j <= 1; j++) postes.push([k * MOD, j * FONDO]);
for (let n = 0; n < 5; n++) for (let j = 0; j <= 1; j++) vigas.push([n * NIV + 0.15, j * FONDO]);
const m4 = new THREE.Matrix4();
const P = new THREE.InstancedMesh(new THREE.BoxGeometry(0.09, ALTO, 0.09).translate(0, ALTO / 2, 0), acero, postes.length);
postes.forEach(([x, z], i) => P.setMatrixAt(i, m4.makeTranslation(x, 0, z)));
const V = new THREE.InstancedMesh(new THREE.BoxGeometry(N * MOD, 0.12, 0.07).translate(N * MOD / 2, 0, 0), acero, vigas.length);
vigas.forEach(([y, z], i) => V.setMatrixAt(i, m4.makeTranslation(0, y, z)));
const rieles = new THREE.InstancedMesh(new THREE.BoxGeometry(0.06, 0.06, FONDO).translate(0, 0, FONDO / 2), acero, (N + 1) * 5);
let c = 0; for (let k = 0; k <= N; k++) for (let n = 0; n < 5; n++) rieles.setMatrixAt(c++, m4.makeTranslation(k * MOD, n * NIV + 0.12, 0));
for (const m of [P, V, rieles]) { m.castShadow = true; m.receiveShadow = true; escena.add(m); }

// Ocupación fija (sin azar) para que la portada sea siempre igual; la roja va al centro.
const vacias = new Set(['0,4,0', '0,4,1', '0,4,2', '3,4,0', '3,4,1', '1,3,0', '2,0,0', '3,2,0', '0,1,0', '3,0,1', '1,4,0', '2,4,0']);
const lugares = [];
for (let k = 0; k < N; k++) for (let n = 0; n < 5; n++) for (let s = 0; s < 3; s++) if (!vacias.has(`${k},${n},${s}`)) lugares.push([k, n, s]);
const geo = geometriaTarima(THREE, mergeGeometries).rotateY(Math.PI / 2);
const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, map: texturaMasters(THREE) });
const T = new THREE.InstancedMesh(geo, mat, lugares.length);
const col = new THREE.Color();
lugares.forEach(([k, n, s], i) => {
  T.setMatrixAt(i, m4.makeTranslation(k * MOD + MOD / 2, n * NIV + 0.2, s * (FONDO / 3) + FONDO / 6));
  const roja = k === 2 && n === 2 && s === 0;
  T.setColorAt(i, roja ? col.set(COLORES.rojo) : col.set(COLORES.carton).multiplyScalar(0.94 + ((k * 7 + n * 3 + s) % 5) * 0.02));
});
T.castShadow = true; T.receiveShadow = true; escena.add(T);

const a = innerWidth / innerHeight, h = 7.2;
const cam = new THREE.OrthographicCamera(-h * a, h * a, h, -h, 0.1, 200);
cam.position.set(N * MOD / 2 + 14, 4.2 + 11, FONDO / 2 + 18); cam.lookAt(N * MOD / 2, 4.1, FONDO / 2);
r.render(escena, cam);
window.__listo = true;
