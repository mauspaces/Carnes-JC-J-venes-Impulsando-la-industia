import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { cargarDatos, tarimasEn, equilibrio } from './datos.js';
import { crearPlanta } from './escena.js';
import { crearActores } from './actores.js';
import { minutosBuscando } from './ruta.js';
import { ESCENAS, DURACION, escenaEn, camaraEn } from './guion.js';

const $ = (id) => document.getElementById(id);
const leer = (id) => JSON.parse($(id).textContent);
const datos = cargarDatos(leer('datos-anim'), leer('datos-kpi'));
const K = datos.kpis;

// ---------- WebGL ----------
const prueba = document.createElement('canvas');
if (!prueba.getContext('webgl2')) {
  document.body.innerHTML = '<p class="sinwebgl">Esta animación necesita WebGL 2. Ábrela en Chrome o Edge actualizados, o usa el video MP4 que viene en la misma carpeta.</p>';
  throw new Error('sin WebGL2');
}
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
renderer.toneMapping = THREE.NeutralToneMapping;
document.body.prepend(renderer.domElement);
// Entorno neutro (sin archivos externos) para que el acero de racks y montacargas tenga reflejos suaves.
const entorno = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;

function crearMundo(esc, rfid) {
  const escena = new THREE.Scene();
  escena.background = new THREE.Color(0xf6f3ef); // tras el tone mapping queda en #F3F0EB, el papel del HUD
  escena.fog = new THREE.Fog(0xf6f3ef, 220, 480);
  escena.environment = entorno; escena.environmentIntensity = 0.35;
  escena.add(new THREE.HemisphereLight(0xffffff, 0xe2ddd5, 1.45));
  const sol = new THREE.DirectionalLight(0xffffff, 2.4);
  sol.position.set(-10, 120, 90); sol.target.position.set(65, 0, 45);
  sol.castShadow = true; sol.shadow.mapSize.set(4096, 4096);
  Object.assign(sol.shadow.camera, { left: -90, right: 90, top: 90, bottom: -90, near: 10, far: 300 });
  sol.shadow.bias = -0.0004; sol.shadow.normalBias = 0.04;
  escena.add(sol, sol.target);
  const planta = crearPlanta(THREE, { camaras: datos.camaras, rfid });
  const actores = crearActores(THREE, mergeGeometries, { planta, datos, esc, rfid });
  escena.add(planta.grupo, actores.grupo);
  return { esc, escena, planta, actores, alertas: [] };
}
const mundos = [crearMundo('S0', false), crearMundo('S3', true)];

// Lista de conteo de hoy (proyecto-final/ia/salida_ui.json, datos sintéticos): se ilumina en la vista UbicaJC
// al final del día. Es del mundo sintético del modelo, no de la simulación de planta: se rotula como tal.
const IA = leer('datos-ia');
const T_CONTEO = 780;   // min del día (19:00) desde que se muestra la lista
const resalte = new THREE.InstancedMesh(new THREE.BoxGeometry(3.9, 1.55, 1.85),
  new THREE.MeshBasicMaterial({ color: 0x1e6fb8, transparent: true, opacity: 0.55, depthWrite: false }), IA.conteo_de_hoy.length);
const pines = new THREE.InstancedMesh(new THREE.ConeGeometry(0.7, 1.6, 20).rotateX(Math.PI), new THREE.MeshBasicMaterial({ color: 0x1e6fb8 }), IA.conteo_de_hoy.length);
const enRack = IA.conteo_de_hoy.map((x) => {
  const p = mundos[1].planta.posicionRack(x.camara, x.rack - 1, x.nivel - 1, 1);
  return [p.x, p.y + 0.72, p.z];
});
enRack.forEach(([x, y, z], i) => {
  resalte.setMatrixAt(i, new THREE.Matrix4().makeTranslation(x, y, z));
  pines.setMatrixAt(i, new THREE.Matrix4().makeTranslation(x, 10.2, z));
});
resalte.visible = pines.visible = false;
mundos[1].escena.add(resalte, pines);

const cam = new THREE.PerspectiveCamera(30, innerWidth / innerHeight, 1, 900);
const controles = new OrbitControls(cam, renderer.domElement);
controles.enabled = false; controles.enableDamping = true; controles.maxPolarAngle = 1.45;

// ---------- HUD ----------
const reloj = (t) => { const m = Math.round(6 * 60 + t); return `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
const f1 = (x) => x.toLocaleString('es-MX', { maximumFractionDigits: 1, minimumFractionDigits: x < 10 && x % 1 ? 1 : 0 });
function tarjetas(id) {
  $(id).innerHTML = ['buscando', 'capturas', 'acomodadas', 'recepcion'].map((k) => `<div class="kpi"><div class="v" data-k="${k}"></div><div class="n" data-n="${k}"></div></div>`).join('');
}
tarjetas('kpisIzq'); tarjetas('kpisDer');
function pintarKpis(id, esc, tMin) {
  const ev = datos.eventos[esc], k = K[esc];
  const canales = ev.filter((e) => e.tipo === 'canal' && e.etapa === 'recepcion' && e.t <= tMin).length;
  const vals = {
    buscando: [f1(minutosBuscando(ev, tMin)), 'min', 'buscando tarimas en este día'],
    capturas: [f1(canales * k.capturas_por_canal), '', `capturas a mano (${f1(k.capturas_por_canal)} por canal)`],
    acomodadas: [tarimasEn(ev, tMin).filter((p) => p.estado === 'camara').length, '', 'tarimas acomodadas hoy'],
    recepcion: [f1(k.recepcion_min), 'min', 'por canal en recepción (promedio)'],
  };
  for (const [key, [v, u, n]] of Object.entries(vals)) {
    $(id).querySelector(`[data-k="${key}"]`).innerHTML = `${v}<small>${u}</small>`;
    $(id).querySelector(`[data-n="${key}"]`).textContent = n;
  }
}
function pintarFinal() {
  const raw = leer('datos-kpi').base;
  const eq = equilibrio(leer('datos-kpi').sens_fantasma, 'S3', 'carga_camion_min');
  const fila = (t, k, d = 1) => {
    const [a, b] = [raw.S0[k], raw.S3[k]];
    const fmt = ([m, h]) => `${m.toFixed(d)}${h >= 0.05 ? `<small> ± ${h.toFixed(1)}</small>` : ''}`;
    return `<div>${t}</div><div class="a">${fmt(a)}</div><div class="b">${fmt(b)}</div>`;
  };
  $('final').innerHTML = `<div class="caja"><h1>Mismo día, misma planta: <em>menos tiempo buscando</em> y una sola captura.</h1>
    <div class="tabla"><div class="h">Indicador (promedio de 60 réplicas, IC 95 %)</div><div class="h">Hoy</div><div class="h">UbicaJC + RFID</div>
    ${fila('Búsqueda por ubicación que no coincide (min/día)', 'busqueda_min_dia')}
    ${fila('Recepción por canal (min)', 'recepcion_min')}
    ${fila('Capturas a mano por canal', 'capturas_por_canal', 0)}
    ${fila('Carga de un camión de salida (min)', 'carga_camion_min')}</div>
    ${eq ? `<p class="cuando"><b>Cuándo conviene:</b> cuando más de ${eq[0]} a ${eq[1]} % de las ubicaciones no coincide. Por debajo, surtir por caducidad (FEFO) cuesta más tiempo de carga del que se ahorra en búsquedas; ubicar y escanear, no. Es lo primero que mide el piloto.</p>` : ''}
    <p class="nota">Resultados de una simulación de eventos discretos con supuestos declarados (Anexo B). Es un diseño para validar con un piloto en una cámara; no son mediciones de Carnes JC.</p></div>`;
}
pintarFinal();

// Etiquetas HTML proyectadas desde 3D
const capa = $('etiquetas');
const pool = new Map();
function etiqueta(clave, texto, clase, x, y, visible) {
  let el = pool.get(clave);
  if (!el) { el = document.createElement('div'); capa.appendChild(el); pool.set(clave, el); }
  el.className = `etq ${clase || ''} ${visible ? '' : 'oculto'}`;
  if (el.textContent !== texto) el.textContent = texto;
  el.style.left = `${x}px`; el.style.top = `${y}px`;
  el.dataset.usada = '1';
}
const proy = new THREE.Vector3();
function etiquetasVista(mundo, x0, ancho, alto, conZonas, sufijo) {
  const lista = [...(conZonas ? mundo.planta.etiquetas : mundo.planta.etiquetas.filter((e) => datos.camaras[e.zona])), ...mundo.alertas];
  lista.forEach((e, i) => {
    proy.fromArray(e.pos).project(cam);
    const ok = proy.z < 1 && Math.abs(proy.x) < 0.96 && Math.abs(proy.y) < 0.9;
    etiqueta(`${sufijo}${e.clave ?? (e.clase === 'alerta' || e.clase === 'rfid' ? e.clase + e.pos[0].toFixed(0) : i)}`, e.texto, e.clase, x0 + (proy.x + 1) / 2 * ancho, (1 - proy.y) / 2 * alto, ok);
    const el = pool.get(`${sufijo}${e.clave ?? i}`);
    if (el && datos.camaras[e.zona]) el.dataset.zona = e.zona;
  });
}

// ---------- Estado y render ----------
let foto = null;
let s = 0, reproduciendo = true, libre = false, tLibre = 300, ultimo = performance.now();
let velocidad = 1, vistaLibre = 'dividida', vuelo = null;
const VELOCIDADES = [0.5, 1, 2, 4];
// Las sombras son de la planta (estática): se calculan una vez por mundo.
function dibujar(m) {
  renderer.shadowMap.needsUpdate = !m.sombraLista; m.sombraLista = true;
  renderer.render(m.escena, cam);
}
function render() {
  const w = innerWidth, h = innerHeight;
  const e = foto ? { modo: foto.modo || 'una', tMin: foto.tMin, zonas: foto.zonas, mundo: foto.mundo ?? 0 }
    : libre ? { modo: vistaLibre === 'dividida' ? 'dividida' : 'una', mundo: vistaLibre === 'S3' ? 1 : 0, tMin: tLibre, zonas: true }
      : escenaEn(s, K, datos.supuestos);
  const tMin = e.tMin;
  for (const m of mundos) m.alertas = m.actores.actualizar(tMin);
  resalte.visible = pines.visible = (e.modo === 'dividida' || libre) && tMin >= T_CONTEO;
  if (resalte.visible) mundos[1].alertas.push({ texto: `Contar hoy: ${enRack.length} posiciones (lista del modelo, simulada)`, pos: [enRack[0][0], enRack[0][1] + 3, enRack[0][2]], clase: 'rfid' });
  if (foto) { cam.position.fromArray(foto.pos); cam.lookAt(...foto.mira); }
  else if (!libre) { const c = camaraEn(s); cam.position.fromArray(c.pos); cam.lookAt(...c.mira); controles.target.fromArray(c.mira); }
  else if (vuelo) {
    const u = Math.min(1, (performance.now() - vuelo.t0) / vuelo.dur), k = u * u * (3 - 2 * u);
    cam.position.lerpVectors(vuelo.desde.pos, vuelo.hasta.pos, k);
    controles.target.lerpVectors(vuelo.desde.mira, vuelo.hasta.mira, k);
    cam.lookAt(controles.target);
    if (u >= 1) vuelo = null;
  } else controles.update();
  pool.forEach((el) => { el.dataset.usada = ''; });
  const dividida = e.modo === 'dividida';
  renderer.setScissorTest(dividida);
  if (dividida) {
    cam.aspect = (w / 2) / h; cam.updateProjectionMatrix();
    mundos.forEach((m, i) => {
      renderer.setViewport(i * w / 2, 0, w / 2, h); renderer.setScissor(i * w / 2, 0, w / 2, h);
      dibujar(m);
      etiquetasVista(m, i * w / 2, w / 2, h, false, `m${i}`);
    });
  } else {
    cam.aspect = w / h; cam.updateProjectionMatrix();
    renderer.setViewport(0, 0, w, h);
    const m = mundos[e.mundo ?? 0];
    dibujar(m);
    etiquetasVista(m, 0, w, h, e.zonas, 'm0');
  }
  pool.forEach((el) => { if (!el.dataset.usada || (e.final && !libre)) el.classList.add('oculto'); });

  // HUD
  // Opacidades atadas al segundo del recorrido (no a transiciones CSS) para que el video sea idéntico cuadro a cuadro.
  const local = (libre || foto) ? 99 : s - e.s0, resta = (libre || foto) ? 99 : e.s1 - s;
  const entra = (x) => Math.max(0, Math.min(1, x / 0.8));
  const panel = dividida ? (libre ? 1 : e.final ? 1 - entra(local) : entra(local)) : 0;
  for (const id of ['divisor', 'ladoIzq', 'ladoDer', 'kpisIzq', 'kpisDer']) $(id).style.opacity = panel;
  if (dividida) { pintarKpis('kpisIzq', 'S0', tMin); pintarKpis('kpisDer', 'S3', tMin); }
  $('reloj').firstChild.textContent = reloj(tMin);
  $('avance').style.width = `${(libre ? tLibre / datos.diaMin : s / DURACION) * 100}%`;
  $('pista').setAttribute('aria-valuenow', Math.round(libre ? tLibre : s));
  document.body.classList.toggle('explorando', libre); document.body.classList.toggle('dividida', dividida);
  const r = $('relato'), or = e.relato && !libre ? Math.min(entra(local - 0.3), entra(resta)) : 0;
  r.style.opacity = or; r.style.transform = `translateY(${(1 - or) * 14}px)`;
  if (e.relato) { r.querySelector('h3').textContent = e.relato[0]; r.querySelector('p').textContent = e.relato[1]; }
  $('final').style.opacity = e.final && !libre ? entra(local - 0.2) : 0;
}

function cuadro(ahora) {
  const dt = Math.min((ahora - ultimo) / 1000, 0.1); ultimo = ahora;
  if (reproduciendo) {
    if (libre) tLibre = (tLibre + dt * 12 * velocidad) % datos.diaMin;
    else s = (s + dt * velocidad) % DURACION;
  }
  render();
  requestAnimationFrame(cuadro);
}

// Controles
const btnPlay = $('btnPlay'), btnVista = $('btnVista'), btnVel = $('btnVel');
const alternar = () => { reproduciendo = !reproduciendo; btnPlay.textContent = reproduciendo ? 'Pausa' : 'Reproducir'; btnPlay.setAttribute('aria-pressed', String(!reproduciendo)); };
btnPlay.onclick = alternar;
btnVel.onclick = () => { velocidad = VELOCIDADES[(VELOCIDADES.indexOf(velocidad) + 1) % VELOCIDADES.length]; btnVel.textContent = `${velocidad}×`; };

// Vistas predefinidas (modo Explorar) y vuelo suave entre ellas.
const VISTAS = {
  planta: [[-20, 150, 205], [66, 0, 38]], recepcion: [[-8, 58, 72], [18, 0, 20]], procesos: [[44, 50, 96], [52, 0, 40]],
  camaras: [[89, 120, 150], [89, 0, 64]], puertas: [[56, 33, 37], [66.5, 0, 58.5]],
};
function volar(pos, mira, dur = 1200) {
  vuelo = { desde: { pos: cam.position.clone(), mira: controles.target.clone() }, hasta: { pos: new THREE.Vector3(...pos), mira: new THREE.Vector3(...mira) }, t0: performance.now(), dur };
}
const NOMBRE_CAM = { C1: 'Congelado nacional', C2: 'Fresco nacional', C3A: 'Conservación de congelado', C3B: 'Conservación de congelado', C4: 'Conservación de congelado', C5: 'Conservación de fresco' };
function ficha(zona) {
  const el = $('ficha');
  if (!zona) {
    const racks = Object.values(datos.camaras).reduce((a, c) => a + c.racks, 0);
    el.innerHTML = `<h4>Capacidad interpretada del plano</h4><p><b>6</b> cámaras · <b>${racks}</b> racks · <b>${racks * 5}</b> niveles · <b>${(racks * 15).toLocaleString('es-MX')}</b> plazas teóricas (3 tarimas por nivel).</p>
      <p class="mini">El demostrador web identifica rack y nivel (${racks * 5}); esta vista dibuja las 3 plazas. Ocupación dibujada: ilustrativa (ley de Little del modelo). Capacidad efectiva y dimensiones: por confirmar con Carnes JC.</p>`;
    return;
  }
  const c = datos.camaras[zona];
  el.innerHTML = `<h4>${zona} · ${NOMBRE_CAM[zona] ?? ''}</h4><p><b>${c.racks}</b> racks (${c.racks / 2} por lado) · <b>${c.racks * 5}</b> niveles · <b>${c.racks * 15}</b> plazas teóricas</p>
    <p class="mini">Distribución interpretada del plano; pendiente de confirmación. Puerta con cortina de tiras${vistaLibre !== 'S0' ? ' y, en UbicaJC, portal de dos zonas (A afuera, B adentro)' : ''}.</p>`;
}
function volarCamara(zona) {
  const z = mundos[0].planta.zonas.get(zona); if (!z) return;
  const cx = (z.min.x + z.max.x) / 2, largo = z.max.z - z.min.z;
  volar([cx + 14, 30 + largo * 0.6, z.min.z - 22 - largo * 0.3], [cx, 1.5, z.min.z + largo * 0.45]);
  ficha(zona);
}
function fijarVista(v) {
  vistaLibre = v;
  document.querySelectorAll('[data-vista]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.vista === v)));
  ficha(null);
}
function explorar(on) {
  libre = on; controles.enabled = libre; btnVista.textContent = libre ? 'Recorrido guiado' : 'Explorar';
  document.body.classList.toggle('explorando', libre);
  if (libre) { tLibre = Math.max(300, Math.round(escenaEn(s).tMin)); fijarVista(vistaLibre); volar(...VISTAS.camaras); }
}
btnVista.textContent = 'Explorar';
btnVista.onclick = () => explorar(!libre);
document.querySelectorAll('[data-vista]').forEach((b) => { b.onclick = () => fijarVista(b.dataset.vista); });
document.querySelectorAll('[data-toma]').forEach((b) => { b.onclick = () => { ficha(null); volar(...VISTAS[b.dataset.toma]); }; });
capa.addEventListener('click', (ev) => { const z = ev.target.closest('[data-zona]'); if (z && libre) volarCamara(z.dataset.zona); });

// Línea de tiempo: clic o arrastre; teclado con flechas.
const pista = $('pista');
const irA = (clientX) => {
  const r = pista.getBoundingClientRect(), f = Math.min(1, Math.max(0, (clientX - r.left) / r.width));
  if (libre) tLibre = f * datos.diaMin; else s = Math.min(DURACION - 0.01, f * DURACION);
  if (!reproduciendo) render();
};
pista.addEventListener('pointerdown', (ev) => { pista.setPointerCapture(ev.pointerId); irA(ev.clientX); });
pista.addEventListener('pointermove', (ev) => { if (pista.hasPointerCapture(ev.pointerId)) irA(ev.clientX); });
const paso = (d) => { if (libre) tLibre = Math.min(datos.diaMin - 1, Math.max(0, tLibre + d * 6)); else s = Math.min(DURACION - 0.01, Math.max(0, s + d)); if (!reproduciendo) render(); };
addEventListener('keydown', (ev) => {
  if (ev.target.closest && ev.target.closest('button') && (ev.key === ' ' || ev.key === 'Enter')) return;
  if (ev.key === ' ') { ev.preventDefault(); alternar(); }
  if (ev.key === 'ArrowRight') paso(5);
  if (ev.key === 'ArrowLeft') paso(-5);
  if (ev.key.toLowerCase() === 'r') { s = 0; tLibre = 0; }
  if (ev.key.toLowerCase() === 'e') explorar(!libre);
});
addEventListener('resize', () => renderer.setSize(innerWidth, innerHeight));

const auto = !new URLSearchParams(location.search).has('quieto');
window.__ubica = {
  // Render limpio para portadas y figuras: foto({pos, mira, tMin, mundo, modo, hud, etiquetas})
  foto(cfg) { foto = cfg; document.body.classList.add('foto'); $('hud').style.display = cfg.hud ? '' : 'none'; capa.style.display = cfg.etiquetas ? '' : 'none'; render(); },
  datos, escenas: ESCENAS, duracion: DURACION,
  estado: () => ({ s, libre, vista: vistaLibre, velocidad, reproduciendo, tMin: libre ? tLibre : escenaEn(s).tMin, volando: !!vuelo }),
  cruces: () => mundos[1].actores.cruces,
  setTime(x) { s = x; }, renderOnce: render, play() { reproduciendo = true; }, pause() { reproduciendo = false; },
  drawCalls: () => renderer.info.render.calls,
  conteo: () => ({ posiciones: resalte.count, visible: resalte.visible, origen: IA.origen_datos }),
  hud: () => ({ izq: $('kpisIzq').querySelector('[data-k="buscando"]').textContent, der: $('kpisDer').querySelector('[data-k="buscando"]').textContent }),
};
if (auto) requestAnimationFrame(cuadro); else { reproduciendo = false; render(); }
