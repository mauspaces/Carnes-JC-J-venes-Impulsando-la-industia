import { cargarDatos } from './datos.js';
const leer = (id) => JSON.parse(document.getElementById(id).textContent);
const datos = cargarDatos(leer('datos-anim'), leer('datos-kpi'));
window.__ubica = { datos };
