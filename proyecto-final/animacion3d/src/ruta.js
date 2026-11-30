// Utilidades puras (sin THREE) para mover actores.

// Punto a una fracción f (0..1) del largo de una polilínea [[x,z], ...]; regresa [x, z, angulo].
export function enRuta(puntos, f) {
  const largos = puntos.slice(1).map((p, i) => Math.hypot(p[0] - puntos[i][0], p[1] - puntos[i][1]));
  let d = Math.min(Math.max(f, 0), 1) * largos.reduce((a, b) => a + b, 0);
  for (let i = 0; i < largos.length; i++) {
    const [a, b] = [puntos[i], puntos[i + 1]];
    if (d <= largos[i] || i === largos.length - 1) {
      const u = largos[i] ? Math.min(d / largos[i], 1) : 1;
      return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, Math.atan2(b[0] - a[0], b[1] - a[1])];
    }
    d -= largos[i];
  }
  return [puntos[0][0], puntos[0][1], 0];
}

// Generador determinista (mulberry32).
export function azar(semilla) {
  let s = semilla >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Reparte viajes {ini, fin} entre n montacargas: cada viaje va al primero que esté libre.
export function asignarViajes(viajes, n) {
  const libre = Array(n).fill(-Infinity);
  return [...viajes].sort((a, b) => a.ini - b.ini).map((v) => {
    let k = libre.findIndex((t) => t <= v.ini);
    if (k < 0) k = libre.indexOf(Math.min(...libre));
    libre[k] = Math.max(libre[k], v.fin);
    return { ...v, montacargas: k };
  });
}

// Minutos de búsqueda acumulados hasta tMin (solo la parte ya transcurrida de cada búsqueda).
export function minutosBuscando(eventos, tMin) {
  return eventos.filter((e) => e.tipo === 'busqueda' && e.t <= tMin).reduce((s, e) => s + Math.min(e.min, tMin - e.t), 0);
}
