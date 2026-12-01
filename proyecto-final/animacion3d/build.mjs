// Arma index.html: un solo archivo, sin internet (JS, datos y fuente incrustados).
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';

const leer = (p) => readFileSync(new URL(p, import.meta.url));
const json = (p) => JSON.stringify(JSON.parse(leer(p))).replace(/</g, '\\u003c');
const js = (await build({ entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'iife', write: false, absWorkingDir: new URL('.', import.meta.url).pathname }))
  .outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const html = leer('plantilla.html').toString()
  .replace('__FUENTE__', () => leer('node_modules/@fontsource-variable/archivo/files/archivo-latin-wdth-normal.woff2').toString('base64'))
  .replace('__ANIM__', () => json('../simulacion/animacion_datos.json'))
  .replace('__KPI__', () => json('../simulacion/planta_completa_resultados.json'))
  .replace('__IA__', () => json('../ia/salida_ui.json'))
  .replace('__JS__', () => js);
writeFileSync(new URL('index.html', import.meta.url), html);
console.log(`index.html ${(html.length / 1024).toFixed(0)} KB`);

// Explicador del portal RFID: misma fuente y paleta, sin datos de la simulación.
const jsPortal = (await build({ entryPoints: ['src/portal.js'], bundle: true, minify: true, format: 'iife', write: false, absWorkingDir: new URL('.', import.meta.url).pathname }))
  .outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const portal = leer('plantilla-portal.html').toString()
  .replace('__FUENTE__', () => leer('node_modules/@fontsource-variable/archivo/files/archivo-latin-wdth-normal.woff2').toString('base64'))
  .replace('__JS__', () => jsPortal);
writeFileSync(new URL('portal-rfid.html', import.meta.url), portal);
console.log(`portal-rfid.html ${(portal.length / 1024).toFixed(0)} KB`);

// Historia del proceso (del canal al rack), con la captura real del prototipo incrustada.
const jsHistoria = (await build({ entryPoints: ['src/historia.js'], bundle: true, minify: true, format: 'iife', write: false, absWorkingDir: new URL('.', import.meta.url).pathname }))
  .outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const historia = leer('plantilla-historia.html').toString()
  .replace('__FUENTE__', () => leer('node_modules/@fontsource-variable/archivo/files/archivo-latin-wdth-normal.woff2').toString('base64'))
  .replace('__CAPTURA__', () => leer('recursos/app-mapa.jpg').toString('base64'))
  .replace('__JS__', () => jsHistoria);
writeFileSync(new URL('historia.html', import.meta.url), historia);
console.log(`historia.html ${(historia.length / 1024).toFixed(0)} KB`);
