// Planta en 3D como maqueta de arquitecto (corte a 2.4 m). Medidas aproximadas tomadas del plano de la
// planta y del layout esquemático; x = este, z = sur, metros.

export const COLORES = {
  rojo: 0xab1a2d, vino: 0x7a1121, hielo: 0xcfe0ee, fresco: 0xd9e8d3, azul: 0x1e6fb8,
  suelo: 0xefebe5, nave: 0xf1ede7, anden: 0xefe5d4, muro: 0xfbfaf8, tinta: 0x1f1b1a,
  acero: 0x434c57, viga: 0x6f7b88, inox: 0xc3cad0, carton: 0xd6bf98, tarima: 0xb08a5a, canal: 0xd08f8a,
};

const MODULO = 3.1, NIVEL = 1.65, RACK_X = 1.2, ALTO_RACK = 8.4, CORTE = 2.4;
const Z_CAM = 56, FONDO = 28, Z_RACK = Z_CAM + 2.2;
// Fila de cámaras: el ancho depende de cuántas filas de racks caben (8 racks por fila).
function filasX(racks) {
  return racks > 16 ? { ancho: 12, filas: [0.9, 5.2, 6.8, 11.1] } : { ancho: 7, filas: [0.9, 6.1] };
}

export function crearPlanta(THREE, { camaras }) {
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
  piso(COLORES.suelo, -60, 200, -60, 140, 0.001);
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
  };
  camion(8, -1); camion(14, -1);
  for (const x of [98.5, 105.5, 119.5]) camion(x, 27.6);

  // Cámaras con racks de 5 niveles y 3 tarimas por nivel
  const racksMalla = [];
  let x = 56;
  const inicioRack = {};
  for (const [cam, { racks, tipo }] of Object.entries(camaras)) {
    const { ancho, filas } = filasX(racks);
    const [x0, x1] = [x, x + ancho];
    zonas.set(cam, caja(x0, x1, 0, 12, Z_CAM, Z_CAM + FONDO));
    piso(tipo === 'cong' ? COLORES.hielo : COLORES.fresco, x0, x1, Z_CAM, Z_CAM + FONDO, 0.03);
    const cx = (x0 + x1) / 2;
    rect(x0, x1, Z_CAM, Z_CAM + FONDO, CORTE, [[cx - 2, cx + 2]]);
    bloque(tipo === 'cong' ? 0x2c5a80 : 0x3f6b36, cx - 2.2, cx + 2.2, 3.9, 4.3, Z_CAM, Z_CAM + 0.3); // dintel
    bloque(COLORES.muro, cx - 2.4, cx - 2.0, 0, 4.3, Z_CAM, Z_CAM + 0.3); bloque(COLORES.muro, cx + 2.0, cx + 2.4, 0, 4.3, Z_CAM, Z_CAM + 0.3);
    puertas.set(cam, new THREE.Vector3(cx, 0, 54.5));
    inicioRack[cam] = { x0, filas };
    filas.forEach((fx) => {
      for (let k = 0; k <= 8; k++) {
        const z = Z_RACK + k * MODULO;
        for (const dx of [0, RACK_X]) racksMalla.push([x0 + fx - RACK_X / 2 + dx, z]);
      }
    });
    etiquetas.push({ texto: cam, pos: [cx, 9.4, Z_CAM + 4], zona: cam, clase: tipo });
    x = x1 + 0.4;
  }
  layout.camaras = caja(56, x - 0.4, 0, 12, Z_CAM, Z_CAM + FONDO);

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
  const postes = new THREE.InstancedMesh(new THREE.BoxGeometry(0.1, ALTO_RACK, 0.1).translate(0, ALTO_RACK / 2, 0), mat(COLORES.acero, { roughness: 0.6, metalness: 0.3 }), racksMalla.length);
  racksMalla.forEach(([px, pz], i) => postes.setMatrixAt(i, m4.makeTranslation(px, 0, pz)));
  const largo = 8 * MODULO;
  const vz = [];
  for (const [cam, { filas, x0 }] of Object.entries(inicioRack)) filas.forEach((fx) => {
    for (let n = 0; n < 5; n++) for (const dx of [0, RACK_X]) vz.push([x0 + fx - RACK_X / 2 + dx, n * NIVEL + 0.08 + 0.07]);
  });
  const vigasM = new THREE.InstancedMesh(new THREE.BoxGeometry(0.08, 0.14, largo).translate(0, 0, largo / 2), mat(COLORES.viga, { roughness: 0.6, metalness: 0.3 }), vz.length);
  vz.forEach(([px, py], i) => vigasM.setMatrixAt(i, m4.makeTranslation(px, py, Z_RACK)));
  for (const m of [postes, vigasM]) { m.castShadow = true; m.receiveShadow = true; grupo.add(m); }

  const posicionRack = (cam, rack, nivel, slot) => {
    const { x0, filas } = inicioRack[cam];
    const fila = Math.floor(rack / 8), k = rack % 8;
    return new THREE.Vector3(x0 + filas[fila], nivel * NIVEL + 0.22, Z_RACK + k * MODULO + 0.6 + slot * 0.95);
  };

  for (const [k, v] of Object.entries(layout)) if (!zonas.has(k)) zonas.set(k, v);
  return { grupo, puertas, posicionRack, zonas, etiquetas, Z_CAM, filasCamara: (cam) => inicioRack[cam] };
}
