// Actores que se mueven con los eventos de la simulación: canales, tarimas, montacargas,
// búsqueda por ubicación fantasma (Hoy) y portal RFID (UbicaJC + RFID).
import { COLORES } from './escena.js';
import { enRuta, azar, asignarViajes } from './ruta.js';

const OCUPACION = { cong: 0.49, fresco: 0.11 }; // ley de Little del modelo; decorativo (ver ledger)
const ESTACIONES = [[53.6, 35.5], [53.6, 41.5]]; // embalaje
const ESPERA = [57.5, 49.5];
const ESTACIONAMIENTO = [[64, 53.2], [69, 53.2]];
const Z_PASILLO = 54.2;

// Tarima de madera con su carga de cajas master envuelta en película (textura dibujada aquí mismo).
export function geometriaTarima(THREE, mergeGeometries) {
  const piezas = [];
  const madera = (w, h, d, x, y, z) => piezas.push([new THREE.BoxGeometry(w, h, d).translate(x, y, z), 0.62]);
  madera(1.15, 0.03, 0.9, 0, 0.125, 0);
  for (const z of [-0.39, 0, 0.39]) madera(1.15, 0.1, 0.12, 0, 0.055, z);
  madera(1.15, 0.02, 0.9, 0, 0.01, 0);
  const carga = new THREE.BoxGeometry(1.06, 1.08, 0.86).translate(0, 0.14 + 0.54, 0);
  piezas.push([carga, 1]);
  return mergeGeometries(piezas.map(([g, c]) => {
    g.setAttribute('color', new THREE.Float32BufferAttribute(Array(g.attributes.position.count * 3).fill(c), 3));
    if (c < 1) g.setAttribute('uv', new THREE.Float32BufferAttribute(Array(g.attributes.position.count * 2).fill(0.01), 2));
    return g;
  }));
}
export function texturaMasters(THREE) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 256);
  const [cols, filas] = [2, 3], [w, h] = [256 / cols, 256 / filas];
  for (let i = 0; i < cols; i++) for (let j = 0; j < filas; j++) {
    const x = i * w, y = j * h;
    g.fillStyle = '#c4c0ba'; g.fillRect(x, y, w, 3); g.fillRect(x, y, 3, h);  // juntas entre masters
    g.fillStyle = '#e9e6e1'; g.fillRect(x + 3, y + h * 0.5, w - 3, 4);         // cinta
    g.fillStyle = '#fbfbfb'; g.fillRect(x + w * 0.56, y + h * 0.16, w * 0.32, h * 0.26); // etiqueta
    g.fillStyle = '#9b958e'; for (let k = 0; k < 4; k++) g.fillRect(x + w * 0.6, y + h * (0.2 + k * 0.05), w * (0.24 - k * 0.04), 2);
  }
  g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.moveTo(0, 60); g.lineTo(256, 0); g.lineTo(256, 30); g.lineTo(0, 92); g.fill(); // película
  g.fillRect(0, 0, 4, 4);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
// Medio canal de res colgando: perfil girado y aplanado; lado de grasa (crema) hacia +z, corte (rojo) hacia -z.
function geometriaCanal(THREE) {
  const perfil = [[0.02, -2.2], [0.17, -2.06], [0.29, -1.78], [0.35, -1.42], [0.31, -1.06], [0.28, -0.82], [0.34, -0.5], [0.3, -0.24], [0.15, -0.08], [0.04, 0]]
    .map(([r, y]) => new THREE.Vector2(r, y));
  const g = new THREE.LatheGeometry(perfil, 18).scale(1, 1, 0.42);
  const pos = g.attributes.position, col = [];
  for (let i = 0; i < pos.count; i++) col.push(...(pos.getZ(i) > 0.02 ? [0.93, 0.84, 0.74] : [0.74, 0.27, 0.25]));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
}

export function crearActores(THREE, mergeGeometries, { planta, datos, esc, rfid }) {
  const grupo = new THREE.Group();
  const ev = datos.eventos[esc];
  const rnd = azar(11);
  const color = new THREE.Color(), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), eje = new THREE.Vector3(0, 1, 0);
  const escala1 = new THREE.Vector3(1, 1, 1), cero = new THREE.Vector3(0, 0, 0), v = new THREE.Vector3();
  const poner = (malla, i, x, y, z, ang = 0, esc = escala1) => malla.setMatrixAt(i, m4.compose(v.set(x, y, z), q.setFromAxisAngle(eje, ang), esc));
  const esconder = (malla, i) => malla.setMatrixAt(i, m4.compose(v.set(0, -50, 0), q.identity(), cero));

  // ---- Tarimas: inventario de fondo (cartón) + las 26 del día (rojo) ----
  const deHoy = ev.filter((e) => e.tipo === 'tarima' && e.etapa === 'camara');
  const ocupadas = new Set(deHoy.map((e) => `${e.cam}:${e.pos}`));
  const inventario = [];
  for (const [cam, { racks, tipo }] of Object.entries(datos.camaras)) {
    for (let r = 0; r < racks; r++) for (let n = 0; n < 5; n++) for (let s = 0; s < 3; s++) {
      if (rnd() < OCUPACION[tipo] && !ocupadas.has(`${cam}:${[r, n, s]}`)) inventario.push({ cam, p: planta.posicionRack(cam, r, n, s), tono: 0.9 + rnd() * 0.12 });
    }
  }
  const geo = geometriaTarima(THREE, mergeGeometries);
  const matTarima = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, map: texturaMasters(THREE) });
  const inv = new THREE.InstancedMesh(geo, matTarima, inventario.length);
  inventario.forEach((t, i) => { poner(inv, i, t.p.x, t.p.y, t.p.z); inv.setColorAt(i, color.set(COLORES.carton).multiplyScalar(t.tono)); });
  const hoy = new THREE.InstancedMesh(geo, matTarima.clone(), deHoy.length);
  for (let i = 0; i < deHoy.length; i++) hoy.setColorAt(i, color.set(COLORES.rojo));
  for (const m of [inv, hoy]) { m.castShadow = false; m.receiveShadow = true; grupo.add(m); }

  // ---- Viajes de montacargas ----
  const porId = new Map();
  for (const e of ev) if (e.tipo === 'tarima' && e.etapa !== 'anden') (porId.get(e.id) ?? porId.set(e.id, {}).get(e.id))[e.etapa] = e;
  // Entra por la puerta, recorre el pasillo central de la cámara y mete la tarima de lado en su rack.
  const rutaRack = (cam, p) => {
    const { cx } = planta.filasCamara(cam);
    return [[cx, Z_PASILLO], [cx, p.z], [p.x, p.z]];
  };
  const viajes = [];
  deHoy.forEach((c, i) => {
    const { espera } = porId.get(c.id);
    const p = planta.posicionRack(c.cam, ...c.pos);
    viajes.push({ ini: espera.t, fin: c.t, tipo: 'entra', i, cam: c.cam, y: p.y, puntos: [ESPERA, [ESPERA[0], Z_PASILLO], ...rutaRack(c.cam, p)] });
  });
  const salidas = ev.filter((e) => e.tipo === 'tarima' && e.etapa === 'anden');
  const tomadas = new Set();
  salidas.forEach((s, k) => {
    // Ruling: el evento no trae la tarima; se toma una del inventario de esa cámara de forma determinista.
    const cand = inventario.map((t, i) => [t, i]).filter(([t, i]) => t.cam === s.cam && !tomadas.has(i));
    const [t, i] = cand[(s.id * 7) % cand.length];
    tomadas.add(i);
    const dur = datos.supuestos.transito_s[s.cam] / 60;
    const carril = 94.5 + (k % 4) * 9;
    viajes.push({ ini: s.t, fin: s.t + dur, tipo: 'sale', inv: i, y0: t.p.y, cam: s.cam,
      puntos: [...rutaRack(s.cam, t.p).reverse(), [carril, Z_PASILLO], [carril, 50.5 - Math.floor(k / 4) * 1.5]] });
  });
  const asignados = asignarViajes(viajes, 2);

  // ---- Montacargas ----
  const montacargas = [0, 1].map(() => {
    const g = new THREE.Group();
    const cuerpo = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.25, 1.9).translate(0, 0.75, -0.25), new THREE.MeshStandardMaterial({ color: 0x24282e, roughness: 0.55 }));
    const techo = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.08, 1.2).translate(0, 2.2, -0.1), new THREE.MeshStandardMaterial({ color: COLORES.vino, roughness: 0.5 }));
    const mastil = new THREE.Mesh(new THREE.BoxGeometry(0.9, 2.6, 0.12).translate(0, 1.3, 0.75), cuerpo.material);
    // Ruedas, protección de cabina y horquillas: geometría combinada para no multiplicar draw calls.
    const ruedas = [];
    for (const x of [-.60,.60]) for (const z of [-.82,.52]) ruedas.push(new THREE.CylinderGeometry(.34,.34,.18,16).rotateZ(Math.PI/2).translate(x,.34,z));
    const tren = new THREE.Mesh(mergeGeometries(ruedas), new THREE.MeshStandardMaterial({color:0x252524,roughness:.93}));
    const perfiles = [];
    for (const x of [-.46,.46]) {
      perfiles.push(new THREE.BoxGeometry(.075,1.15,.075).translate(x,1.59,.4));
      perfiles.push(new THREE.BoxGeometry(.075,1.15,.075).translate(x,1.59,-.57));
      perfiles.push(new THREE.BoxGeometry(.11,.07,1.12).translate(x,.18,1.25));
    }
    const guardas = new THREE.Mesh(mergeGeometries(perfiles), new THREE.MeshStandardMaterial({color:0x747c83,metalness:.35,roughness:.58}));
    for (const m of [cuerpo, techo, mastil, tren, guardas]) g.add(m);
    grupo.add(g);
    return g;
  });

  // ---- Canales (120) ----
  const canales = new Map();
  for (const e of ev) if (e.tipo === 'canal') (canales.get(e.id) ?? canales.set(e.id, {}).get(e.id))[e.etapa] = e.t;
  const listaC = [...canales.values()];
  const geoC = geometriaCanal(THREE);
  const canal = new THREE.InstancedMesh(geoC, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55 }), listaC.length);
  grupo.add(canal);

  // ---- Efectos: búsqueda (Hoy) y portales RFID (UbicaJC) ----
  const haz = new THREE.Group();
  const cono = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 11, 32, 1, true).translate(0, 5.5, 0),
    new THREE.MeshBasicMaterial({ color: COLORES.rojo, transparent: true, opacity: 0.36, depthWrite: false, side: THREE.DoubleSide }));
  const anillo = new THREE.Mesh(new THREE.RingGeometry(1.4, 1.75, 48).rotateX(-Math.PI / 2).translate(0, 0.06, 0), new THREE.MeshBasicMaterial({ color: COLORES.rojo }));
  const pin = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.3, 24).rotateX(Math.PI).translate(0, 12, 0), new THREE.MeshBasicMaterial({ color: COLORES.rojo }));
  haz.add(cono, anillo, pin); haz.visible = false; grupo.add(haz);
  const huellas = new THREE.InstancedMesh(new THREE.CircleGeometry(0.22, 12).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: COLORES.rojo }), 60);
  huellas.count = 0; grupo.add(huellas);

  const camarasL = Object.keys(datos.camaras);
  let portales = null, ondas = null;
  if (rfid) {
    const arco = [new THREE.BoxGeometry(0.22, 4.6, 0.22).translate(-2.3, 2.3, 0), new THREE.BoxGeometry(0.22, 4.6, 0.22).translate(2.3, 2.3, 0),
      new THREE.BoxGeometry(4.82, 0.26, 0.26).translate(0, 4.6, 0)];
    portales = new THREE.InstancedMesh(mergeGeometries(arco), new THREE.MeshBasicMaterial({ color: 0xffffff }), camarasL.length);
    ondas = new THREE.InstancedMesh(new THREE.RingGeometry(0.92, 1, 64).rotateX(-Math.PI / 2).translate(0, 0.07, 0), new THREE.MeshBasicMaterial({ color: 0xffffff }), camarasL.length);
    grupo.add(portales, ondas);
  }
  const dim = new THREE.Color(0x8fb4d6), vivo = new THREE.Color(COLORES.azul), piso = new THREE.Color(0xe9e6e0);

  // ---- Estado en tMin ----
  const acostado = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, Math.PI / 2, 'XYZ'));
  const lecturas = Object.fromEntries(camarasL.map((c) => [c, 0]));
  function actualizar(tMin) {
    const alertas = [];
    // canales: descarga (recepción→corte), cola colgada en canaleras, mesa de corte (11 min) y vacío
    const CORTE = datos.supuestos.corte_min;
    const cola = listaC.filter((c) => tMin >= c.corte && tMin < c.vacio - CORTE).sort((x, y) => x.vacio - y.vacio);
    const lugar = new Map(cola.map((c, j) => [c, j]));
    listaC.forEach((c, i) => {
      const { recepcion: r, corte: k, vacio: va } = c;
      if (r == null || tMin < r || tMin > va + 6) return esconder(canal, i);
      if (tMin < k) { const f = (tMin - r) / Math.max(k - r, 0.01); return poner(canal, i, 5 + (i % 3) * 6, 4.15, 1 + f * 3); }
      if (lugar.has(c)) { const j = lugar.get(c); return poner(canal, i, 5 + (j % 3) * 6, 4.15, 26.5 - Math.floor(j / 3) * 0.95); }
      if (tMin < va) { const f = (tMin - (va - CORTE)) / CORTE; return canal.setMatrixAt(i, m4.compose(v.set(23 + f * 14, 1.15, (i % 2 ? 33.8 : 40.8)), acostado, escala1)); }
      const f = (tMin - va) / 6;
      return poner(canal, i, 44, 1.7 + 1.2 * Math.max(0.05, 1 - f), i % 2 ? 33.5 : 40.5, 0, v.clone().setScalar(Math.max(0.05, 1 - f)));
    });
    canal.instanceMatrix.needsUpdate = true;

    // captura en recepción: Hoy es triple, con UbicaJC es una lectura con escáner
    if (listaC.some((c) => tMin >= c.recepcion && tMin < c.corte + 20)) alertas.push(rfid
      ? { texto: 'Una captura con escáner', pos: [11, 6.5, 26], clase: 'rfid' }
      : { texto: 'Captura en Odoo, hoja y Excel', pos: [11, 6.5, 26], clase: 'alerta' });
    // tarimas del día
    deHoy.forEach((c, i) => {
      const { embalaje, espera } = porId.get(c.id);
      if (!embalaje || tMin < embalaje.t) return esconder(hoy, i);
      const [ex, ez] = ESTACIONES[c.id % 2];
      if (tMin < espera.t) { const f = (tMin - embalaje.t) / (espera.t - embalaje.t); return poner(hoy, i, ex, 0, ez, 0, v.clone().set(1, Math.max(0.1, f), 1)); }
      if (tMin < c.t) return; // la mueve el montacargas
      const p = planta.posicionRack(c.cam, ...c.pos);
      poner(hoy, i, p.x, p.y, p.z);
    });
    // inventario que sale al andén
    for (const vj of asignados) if (vj.tipo === 'sale' && tMin < vj.ini) { const t = inventario[vj.inv]; poner(inv, vj.inv, t.p.x, t.p.y, t.p.z); }
    // viajes en curso
    const ocupado = [null, null];
    for (const vj of asignados) {
      if (tMin >= vj.ini && tMin <= vj.fin) ocupado[vj.montacargas] = vj;
      if (vj.tipo === 'sale' && tMin > vj.fin) { if (tMin > vj.fin + 45) esconder(inv, vj.inv); else { const [x, z] = vj.puntos.at(-1); poner(inv, vj.inv, x, 0, z); } }
      if (vj.tipo === 'entra' && tMin < vj.ini && tMin >= porId.get(deHoy[vj.i].id).espera.t) poner(hoy, vj.i, ESPERA[0], 0, ESPERA[1]);
    }
    montacargas.forEach((g, k) => {
      const vj = ocupado[k];
      if (!vj) { g.position.set(ESTACIONAMIENTO[k][0], 0, ESTACIONAMIENTO[k][1]); g.rotation.y = Math.PI; return; }
      const f = (tMin - vj.ini) / Math.max(vj.fin - vj.ini, 0.01);
      const [x, z, ang] = enRuta(vj.puntos, f);
      const final = vj.tipo === 'entra' ? vj.y : 0, inicial = vj.tipo === 'sale' ? vj.y0 : 0;
      const y = vj.tipo === 'entra' ? (f > 0.88 ? final * Math.min(1, (f - 0.88) / 0.1) : 0) : (f < 0.1 ? inicial * (1 - f / 0.1) : 0);
      g.position.set(x - Math.sin(ang) * 1.45, 0, z - Math.cos(ang) * 1.45); g.rotation.y = ang;
      if (vj.tipo === 'entra') poner(hoy, vj.i, x, y + 0.12, z, ang); else poner(inv, vj.inv, x, y + 0.12, z, ang);
      // portal RFID: lectura al cruzar la puerta
      const d = planta.puertas.get(vj.cam);
      const cerca = Math.hypot(x - d.x, z - (planta.Z_CAM + 0.2));
      if (portales && cerca < 2.5) lecturas[vj.cam] = Math.max(lecturas[vj.cam], 1);
    });
    hoy.instanceMatrix.needsUpdate = true; inv.instanceMatrix.needsUpdate = true;

    if (portales) camarasL.forEach((cam, i) => {
      const d = planta.puertas.get(cam), a = lecturas[cam];
      poner(portales, i, d.x, 0, planta.Z_CAM + 0.15);
      portales.setColorAt(i, color.copy(dim).lerp(vivo, a));
      poner(ondas, i, d.x, 0, planta.Z_CAM + 2, 0, v.clone().setScalar(1.2 + (1 - a) * 5));
      ondas.setColorAt(i, color.copy(vivo).lerp(piso, 1 - a));
      if (a > 0.3) alertas.push({ texto: 'Leída en puerta', pos: [d.x, 6.2, planta.Z_CAM], clase: 'rfid' });
      lecturas[cam] *= 0.9;
    });
    if (portales) { for (const m of [portales, ondas]) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; } }

    // búsqueda por ubicación fantasma
    const b = ev.find((e) => e.tipo === 'busqueda' && tMin >= e.t && tMin < e.t + e.min);
    haz.visible = !!b;
    if (b) {
      const z0 = planta.zonas.get(b.cam), u = tMin - b.t;
      const cx = (z0.min.x + z0.max.x) / 2, mid = (planta.Z_CAM + 3 + z0.max.z) / 2, amp = (z0.max.z - planta.Z_CAM - 5) / 2, zz = mid + amp * Math.sin(u * 2.2);
      haz.position.set(cx, 0, zz);
      cono.material.opacity = 0.22 + 0.12 * Math.sin(u * 9);
      const n = Math.min(60, Math.floor(u * 8));
      huellas.count = n;
      for (let j = 0; j < n; j++) poner(huellas, j, cx + Math.sin(j * 1.7) * 0.4, 0, mid + amp * Math.sin((j / 8) * 2.2));
      huellas.instanceMatrix.needsUpdate = true;
      alertas.push({ texto: `Buscando tarima · ${u.toFixed(0)} de ${b.min.toFixed(0)} min`, pos: [cx, 13.5, zz], clase: 'alerta' });
    } else huellas.count = 0;
    return alertas;
  }
  return { grupo, actualizar };
}
