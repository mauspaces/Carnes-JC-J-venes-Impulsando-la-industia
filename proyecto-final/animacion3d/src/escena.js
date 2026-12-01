// Planta en 3D como maqueta de arquitecto (corte a 2.4 m). Medidas aproximadas tomadas del plano de la
// planta y del layout esquemático; x = este, z = sur, metros.

export const COLORES = {
  rojo: 0xab1a2d, vino: 0x7a1121, hielo: 0xcfe0ee, fresco: 0xd9e8d3, azul: 0x1e6fb8,
  suelo: 0xf2efea, nave: 0xf1ede7, anden: 0xefe5d4, muro: 0xfbfaf8, tinta: 0x1f1b1a,
  acero: 0x7d8a97, viga: 0x9aa6b2, inox: 0xc3cad0, carton: 0xd6bf98, tarima: 0xb08a5a, canal: 0xc98b84,
  antracita: 0x34383e, gris: 0x8d8a86, ambar: 0xc59b39, panel: 0xf5f6f6, pvc: 0xb9d0de,
};

// Según el plano: cada cámara es un pasillo con una línea de racks a cada lado (8 o 16 racks por lado);
// cada rack tiene 5 niveles y 3 tarimas de fondo por nivel.
const PASO = 1.9, FONDO_LINEA = 3.8, PASILLO = 2.6, MURO = 0.2, NIVEL = 1.65, ALTO_RACK = 8.4, CORTE = 2.4;
const ANCHO_CAM = 2 * MURO + 2 * FONDO_LINEA + PASILLO;
const Z_CAM = 56, FRENTE = 3, Z_RACK = Z_CAM + FRENTE;
const SLOT = FONDO_LINEA / 3;

export function crearPlanta(THREE, { camaras, rfid = false }) {
  const grupo = new THREE.Group();
  const zonas = new Map(), puertas = new Map(), etiquetas = [], layout = {};
  const caja = (x0, x1, y0, y1, z0, z1) => new THREE.Box3(new THREE.Vector3(x0, y0, z0), new THREE.Vector3(x1, y1, z1));
  const mat = (c, extra = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.92, metalness: 0, ...extra });

  // Todas las cajas estáticas de un mismo material van en un solo InstancedMesh.
  const lotes = new Map();
  const bloque = (color, x0, x1, y0, y1, z0, z1, opts = {}) => {
    const k = color + JSON.stringify(opts);
    if (!lotes.has(k)) lotes.set(k, { color, opts, cajas: [] });
    lotes.get(k).cajas.push([x0, x1, y0, y1, z0, z1]);
  };
  // Muro cortado: blanco con la cara de corte en tinta, como en un plano de arquitectura.
  const muro = (x0, x1, z0, z1, alto = CORTE) => {
    bloque(COLORES.muro, x0, x1, 0, alto, z0, z1);
    bloque(COLORES.tinta, x0, x1, alto, alto + 0.08, z0, z1, { sombra: false });
  };
  const rect = (x0, x1, z0, z1, alto = CORTE, puertasN = []) => {
    const g = 0.3;
    // Muro norte con huecos de puerta [[xa, xb], ...]
    let x = x0;
    for (const [a, b] of [...puertasN].sort((p, q) => p[0] - q[0])) { if (a > x) muro(x, a, z0, z0 + g, alto); x = b; }
    if (x < x1) muro(x, x1, z0, z0 + g, alto);
    muro(x0, x1, z1 - g, z1, alto); muro(x0, x0 + g, z0, z1, alto); muro(x1 - g, x1, z0, z1, alto);
  };
  const piso = (color, x0, x1, z0, z1, y = 0.02) => bloque(color, x0, x1, 0, y, z0, z1, { recibe: true });

  // Terreno y patio de maniobras
  piso(COLORES.suelo, -400, 500, -400, 500, 0.001) // grande: una cámara justo en el borde de esta caja rompe el render en SwiftShader;
  piso(0xdcd5cb, -6, 132, -22, -6, 0.01);

  // 02 Canaleras: 3 líneas de riel (los canales los mueve actores.js); camiones al norte.
  layout.canaleras = caja(0, 22, 0, 6, 0, 28);
  piso(COLORES.nave, 0, 22, 0, 28); rect(0, 22, 0, 28, CORTE, [[3, 19]]);
  for (let i = 0; i < 3; i++) {
    const x = 5 + i * 6;
    bloque(COLORES.acero, x - 0.08, x + 0.08, 4.2, 4.35, 1, 30);
  }
  etiquetas.push({ texto: '02 Canaleras', pos: [11, 5.5, 8], zona: 'canaleras' });

  // 03A Procesos: corte, vacío, embalaje y valor agregado. 10 Almacén de cartón al norte.
  layout.corte = caja(18, 50, 0, 6, 28, 52); layout.embalaje = caja(50, 62, 0, 6, 28, 52);
  layout.valor = caja(62, 86, 0, 6, 28, 52); layout.anden = caja(86, 130, 0, 6, 28, 52);
  piso(COLORES.nave, 18, 86, 28, 52); piso(COLORES.anden, 86, 130, 28, 52);
  rect(18, 130, 28, 56, CORTE, [[96, 101], [103, 108], [110, 115], [117, 122]]);
  muro(50, 50.3, 28, 40); muro(62, 62.3, 28, 40); muro(86, 86.3, 28, 38);
  for (const z of [33, 40]) { // 2 líneas de corte
    bloque(COLORES.inox, 22, 40, 0, 0.95, z, z + 1.6);
    for (let k = 0; k < 6; k++) bloque(COLORES.tinta, 23 + k * 3, 23.5 + k * 3, 0, 1.7, z + 2, z + 2.5);
  }
  bloque(COLORES.inox, 42, 46, 0, 1.6, 32, 35); bloque(COLORES.inox, 42, 46, 0, 1.6, 39, 42); // vacío
  for (const z of [32, 38]) { bloque(COLORES.inox, 52, 60, 0, 0.9, z, z + 2); bloque(COLORES.tarima, 53, 54.2, 0, 0.15, z + 3, z + 4); }
  for (let k = 0; k < 3; k++) bloque(COLORES.inox, 65 + k * 7, 70 + k * 7, 0, 0.95, 33, 36);
  for (let k = 0; k < 4; k++) piso(0xe2d6c0, 92 + k * 9, 97 + k * 9, 36, 50, 0.03); // carriles de embarque
  piso(COLORES.suelo - 0x050505, 50, 86, 0, 28, 0.015); rect(50, 86, 0, 28, 1.2);
  etiquetas.push({ texto: 'Corte y vacío', pos: [32, 4, 36], zona: 'corte' }, { texto: 'Embalaje', pos: [56, 4, 35], zona: 'embalaje' },
    { texto: '10 Almacén de cartón', pos: [68, 3, 12], zona: 'almacen' }, { texto: '07 Andén', pos: [108, 4, 42], zona: 'anden' },
    { texto: 'Valor agregado', pos: [74, 4, 35], zona: 'valor' });

  // Pasillo de montacargas
  const pasillo = caja(50, 124, 0, 12, 52, 56);
  zonas.set('pasillo', pasillo);
  for (let x = 51; x < 123; x += 3) piso(0xd9cfc0, x, x + 1.6, 53.85, 54.15, 0.035);

  // Camiones: 2 en canaleras (recepción) y 3 en andén (salida)
  const camion = (x, z) => {
    const [w, l] = [2.5, 12];
    bloque(0xf7f6f3, x - w / 2, x + w / 2, 1.1, 4.0, z - l, z);
    bloque(COLORES.vino, x - w / 2, x + w / 2, 0.5, 3.0, z - l - 2.6, z - l - 0.2);
    bloque(COLORES.tinta, x - w / 2 - 0.05, x + w / 2 + 0.05, 0, 1.0, z - l - 2.4, z - 1);
    for (const lado of [-1,1]) {
      const xx=x+lado*1.23;
      for (const zz of [z-l-1.9,z-2.05,z-3.3]) {
        bloque(COLORES.tinta, xx-.16, xx+.16, .05, .86, zz-.44, zz+.44);
        bloque(COLORES.inox, xx-.18, xx+.18, .29, .61, zz-.19, zz+.19);
      }
    }
    bloque(0x71848f,x-.94,x+.94,1.85,2.62,z-l-2.64,z-l-2.60);
  };
  camion(8, -1); camion(14, -1);
  for (const x of [98.5, 105.5, 119.5]) camion(x, 27.6);

  // Cámaras C1..C5 en fila al sur del pasillo; cuartos R1-R3 junto a C1 (como en el plano)
  for (let k = 0; k < 3; k++) { const z0 = Z_CAM + k * 5.4; rect(50.3, 55.7, z0, z0 + 5.4); piso(COLORES.hielo, 50.3, 55.7, z0, z0 + 5.4, 0.03); }
  etiquetas.push({ texto: 'R1 · R2 · R3', pos: [53, 3.5, Z_CAM + 8], zona: 'cuartos' });
  const postesP = [], vigasFrente = [], vigasFondo = [], diagonales = [], placas = [], guardas = [];
  let x = 56;
  const inicioRack = {}, cortinas = [];
  for (const [cam, { racks, tipo }] of Object.entries(camaras)) {
    const porLado = racks / 2, largoL = porLado * PASO;
    const [x0, x1, z1] = [x, x + ANCHO_CAM, Z_RACK + largoL + 0.6];
    zonas.set(cam, caja(x0, x1, 0, 12, Z_CAM, z1));
    piso(tipo === 'cong' ? COLORES.hielo : COLORES.fresco, x0, x1, Z_CAM, z1, 0.03);
    const cx = (x0 + x1) / 2;
    rect(x0, x1, Z_CAM, z1, CORTE, [[cx - 1.6, cx + 1.6]]);
    cortinas.push(cx);
    bloque(tipo === 'cong' ? 0x2c5a80 : 0x3f6b36, cx - 1.8, cx + 1.8, 3.9, 4.3, Z_CAM, Z_CAM + 0.3); // dintel
    bloque(COLORES.muro, cx - 2.0, cx - 1.6, 0, 4.3, Z_CAM, Z_CAM + 0.3); bloque(COLORES.muro, cx + 1.6, cx + 2.0, 0, 4.3, Z_CAM, Z_CAM + 0.3);
    puertas.set(cam, new THREE.Vector3(cx, 0, 54.5));
    // Detalle visual conceptual: defensas de puerta, umbral y zonas de lectura.
    // No cambia rutas, dimensiones ni capacidad del modelo.
    piso(0xc9b27f, cx - 1.65, cx + 1.65, Z_CAM - 0.16, Z_CAM + 0.16, 0.038);
    for (const signo of [-1, 1]) {
      const px = cx + signo * 2.08;
      bloque(0xc59b39, px - .11, px + .11, 0, 1.05, Z_CAM - .48, Z_CAM - .26);
      bloque(COLORES.tinta, px - .115, px + .115, .78, .94, Z_CAM - .49, Z_CAM - .25);
    }
    if (rfid) {
      for (const [z, lado] of [[Z_CAM - .7, -1], [Z_CAM + .95, 1]]) {
        const px = cx + lado * 1.54;
        bloque(COLORES.acero, px-.05, px+.05, 0, 3.45, z-.05, z+.05);
        bloque(COLORES.vino, px-.16, px+.16, 2.55, 2.95, z-.12, z+.12);
        bloque(0xf1f1ed, px-.12, px+.12, 2.60, 2.90, z-.14, z-.12);
      }
    }
    // líneas: izquierda de x0+MURO a x0+MURO+FONDO_LINEA; derecha simétrica
    const lineas = [x0 + MURO, x1 - MURO - FONDO_LINEA];
    // Marcas de circulación y separación de pasillo, solo representativas.
    for (const lx of [cx - PASILLO / 2 + .12, cx + PASILLO / 2 - .12]) {
      piso(0xbda15e, lx-.025, lx+.025, Z_RACK, z1-.35, .039);
    }
    inicioRack[cam] = { x0, cx, porLado, lineas };
    for (const lx of lineas) {
      const jPasillo = lx < cx ? 3 : 0; // poste del lado del pasillo central
      for (let k = 0; k <= porLado; k++) {
        const z = Z_RACK + k * PASO;
        for (let j = 0; j <= 3; j++) { postesP.push([lx + j * SLOT, z]); placas.push([lx + j * SLOT, z]); }
        guardas.push([lx + jPasillo * SLOT, z]);
        // Marco: diagonales en zigzag entre postes consecutivos (solo visual; no cambia posiciones ni capacidad).
        for (let j = 0; j < 3; j++) for (let d = 0; d < 5; d++) diagonales.push([lx + j * SLOT, z, d]);
      }
      for (let n = 0; n < 5; n++) for (let j = 0; j <= 3; j++) (j === jPasillo ? vigasFrente : vigasFondo).push([lx + j * SLOT, n * NIVEL + 0.15, largoL]);
    }
    etiquetas.push({ texto: cam, pos: [cx, 9.4, Z_CAM + 2], zona: cam, clase: tipo });
    x = x1 + 0.3;
  }
  layout.camaras = caja(56, x - 0.3, 0, 12, Z_CAM, Z_CAM + 40);

  // Instancias: cajas estáticas por material
  const unidad = new THREE.BoxGeometry(1, 1, 1).translate(0.5, 0.5, 0.5);
  const m4 = new THREE.Matrix4();
  for (const { color, opts, cajas } of lotes.values()) {
    const malla = new THREE.InstancedMesh(unidad, mat(color), cajas.length);
    cajas.forEach(([x0, x1, y0, y1, z0, z1], i) => malla.setMatrixAt(i, m4.makeScale(x1 - x0, y1 - y0, z1 - z0).setPosition(x0, y0, z0)));
    malla.castShadow = opts.recibe ? false : opts.sombra !== false;
    malla.receiveShadow = true;
    grupo.add(malla);
  }
  // Racks: postes antracita, larguero del pasillo en vino (lectura rápida de cada línea), interiores gris cálido.
  const metal = (c) => mat(c, { roughness: 0.48, metalness: 0.55 });
  const instancias = (geo, material, lista, poner, sombra = true) => {
    const m = new THREE.InstancedMesh(geo, material, lista.length);
    lista.forEach((d, i) => m.setMatrixAt(i, poner(d)));
    m.castShadow = sombra; m.receiveShadow = true; grupo.add(m); return m;
  };
  instancias(new THREE.BoxGeometry(0.09, ALTO_RACK, 0.09).translate(0, ALTO_RACK / 2, 0), metal(COLORES.antracita), postesP, ([px, pz]) => m4.makeTranslation(px, 0, pz));
  const viga = new THREE.BoxGeometry(0.07, 0.13, 1).translate(0, 0, 0.5);
  instancias(viga, metal(COLORES.vino), vigasFrente, ([px, py, l]) => m4.makeScale(1, 1, l).setPosition(px, py, Z_RACK));
  instancias(viga, metal(COLORES.gris), vigasFondo, ([px, py, l]) => m4.makeScale(1, 1, l).setPosition(px, py, Z_RACK));
  const tramo = ALTO_RACK / 5, largoDiag = Math.hypot(SLOT, tramo), angDiag = Math.atan2(tramo, SLOT);
  const rz = new THREE.Matrix4();
  instancias(new THREE.BoxGeometry(1, 0.035, 0.035).translate(0.5, 0, 0), metal(COLORES.antracita), diagonales, ([px, pz, d]) => {
    const sube = d % 2 === 0;
    rz.makeRotationZ(sube ? angDiag : -angDiag).scale(new THREE.Vector3(largoDiag, 1, 1));
    return m4.makeTranslation(px, d * tramo + (sube ? 0.2 : tramo), pz).multiply(rz);
  }, false);
  instancias(new THREE.BoxGeometry(0.2, 0.025, 0.2), mat(0x2a2c30), placas, ([px, pz]) => m4.makeTranslation(px, 0.04, pz), false);
  instancias(new THREE.BoxGeometry(0.24, 0.45, 0.24).translate(0, 0.225, 0), mat(COLORES.ambar, { roughness: 0.55 }), guardas, ([px, pz]) => m4.makeTranslation(px, 0, pz));
  // Cortina de tiras de PVC en cada puerta de cámara (traslúcida: el montacargas se ve al cruzar).
  const tiras = [];
  for (const cx of cortinas) for (let k = 0; k < 12; k++) tiras.push(cx - 1.5 + k * 0.273);
  const pvc = new THREE.MeshStandardMaterial({ color: COLORES.pvc, roughness: 0.25, metalness: 0, transparent: true, opacity: 0.32, depthWrite: false, side: THREE.DoubleSide });
  instancias(new THREE.BoxGeometry(0.3, 3.7, 0.012).translate(0, 0.15 + 1.85, Z_CAM + 0.15), pvc, tiras, (tx) => m4.makeTranslation(tx, 0, 0), false);

  // rack r: lado izquierdo si r < porLado; slot 0 es la tarima junto al pasillo, 2 la del fondo
  const posicionRack = (cam, rack, nivel, slot) => {
    const { porLado, lineas } = inicioRack[cam];
    const lado = rack < porLado ? 0 : 1, k = rack % porLado;
    const x = lado === 0 ? lineas[0] + FONDO_LINEA - SLOT * (slot + 0.5) : lineas[1] + SLOT * (slot + 0.5);
    return new THREE.Vector3(x, nivel * NIVEL + 0.22, Z_RACK + k * PASO + PASO / 2);
  };

  for (const [k, v] of Object.entries(layout)) if (!zonas.has(k)) zonas.set(k, v);
  return { grupo, puertas, posicionRack, zonas, etiquetas, Z_CAM, filasCamara: (cam) => inicioRack[cam] };
}
