# Animación 3D de la planta (UbicaJC) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Un gemelo digital 3D de la zona de trabajo de Carnes JC, en un solo HTML sin internet, que compara "Hoy" contra "UbicaJC + RFID" con los eventos de la simulación, más un video MP4 de 60 a 90 s y capturas.

**Architecture:** Código fuente en módulos ES dentro de `proyecto-final/animacion3d/src/`, empaquetado con esbuild en un IIFE e incrustado en `index.html` junto con los datos. El reloj es determinista (`window.__ubica.setTime(s)` + `renderOnce()`) para que la grabadora capture cuadro por cuadro con Playwright y ffmpeg arme el MP4.

**Tech Stack:** Three.js (npm), esbuild, Node 22 (`node:test`), Playwright + Chromium (SwiftShader WebGL2), ffmpeg.

**Spec:** `docs/superpowers/specs/2026-11-30-proyecto-final-design.md` (sección "Anexo al diseño: animación 3D").

## Global Constraints
- Un solo archivo `proyecto-final/animacion3d/index.html`; cero peticiones de red (fuentes del sistema, sin Google Fonts).
- Datos solo de `animacion_datos.json` y `planta_completa_resultados.json` (escenarios S0 y S3); ninguna cifra inventada.
- Rótulo visible siempre: "SIMULADO con supuestos. No son mediciones de la planta." Pie: "Propuesta del equipo del Instituto Tecnológico de Hermosillo para el reto de Carnes JC. No es un sistema oficial de la empresa."
- Paleta: rojo #AB1A2D, vino #7A1121, congelado #CFE0EE, fresco #D9E8D3, neutros cálidos; guía de diseño de Impeccable (`craft-floor.md`).
- Debe verse bien a 1920x1080 (proyector) y 1366x768 (laptop).
- Video: 1920x1080, 30 fps, H.264, 60 a 90 s.

## Review Focus
1. Laptop sin GPU dedicada: debe mantener 30 fps → usar InstancedMesh para racks y tarimas (test: número de draw calls < 150).
2. Navegador sin WebGL: mostrar mensaje claro en vez de pantalla negra (test: con WebGL forzado a fallar aparece el aviso).
3. Proyector 1920x1080 y laptop 1366x768: textos del HUD legibles y sin encimarse (captura a ambas resoluciones).
4. Sin internet: cero solicitudes de red al abrir (test con Playwright contando requests salvo `file://`).
5. Honestidad: los KPI mostrados coinciden con `planta_completa_resultados.json` (test que compara los números del HUD).

---

### Task 1: Reloj y datos (base determinista)
**Files:** Create `proyecto-final/animacion3d/src/datos.js`, `proyecto-final/animacion3d/build.mjs`, `proyecto-final/animacion3d/plantilla.html`; Test `proyecto-final/animacion3d/test/datos.test.mjs`
**Interfaces — Produces:** `cargarDatos(json) -> {eventos:{S0:[],S3:[]}, camaras, kpis}`; `tarimasEn(eventos, tMin) -> Array<{id, estado:'espera'|'camara'|'anden', cam?, pos?, desde}>`; `busquedasActivas(eventos, tMin) -> Array<{cam, inicio, dur}>`; `node build.mjs` escribe `index.html`.
- [ ] Test: con los datos reales, `tarimasEn(S0, 960)` incluye tantas tarimas en estado `camara` como eventos `etapa:'camara'` del día; `busquedasActivas(S3, t)` es vacío para todo t (S3 no tiene búsquedas ese día).
- [ ] Correr `node --test test/` → falla. Implementar. Correr → pasa.
- [ ] `build.mjs`: esbuild bundle de `src/main.js` (IIFE, minify) + incrustar datos como `<script type="application/json">`; `index.html` resultante abre sin errores.
- [ ] Commit.

### Task 2: Escena de la planta
**Files:** Create `src/escena.js`; Test `test/escena.test.mjs`
**Interfaces — Consumes:** `camaras` de Task 1. **Produces:** `crearPlanta(THREE, opciones) -> {grupo, puertas: Map<cam, Vector3>, posicionRack(cam, rack, nivel, slot) -> Vector3, zonas: Map<nombre, Box3>}`.
- [ ] Test: `posicionRack('C3A',15,4,2)` está dentro de la caja de la cámara C3A; total de posiciones = suma racks×5×3.
- [ ] Implementar: piso, muros bajos y etiquetas 3D de zonas según `proyecto-final/layout/layout_planta.png` (coordenadas del script `herramientas/dibujar-layout.py`), racks con InstancedMesh, cámaras de congelado con niebla azul.
- [ ] Captura 1920x1080 con Playwright y revisión visual. Commit.

### Task 3: Actores y efectos
**Files:** Create `src/actores.js`, `src/efectos.js`
**Interfaces — Consumes:** Task 1 y 2. **Produces:** `actualizarActores(estado, tMin)`; `pulsoRFID(cam, tMin)`; `hazBusqueda(cam, intensidad)`.
- [ ] Tarimas (InstancedMesh) aparecen en embalaje, esperan, viajan con un montacargas hasta la puerta y entran a su posición; salen al andén. Portal RFID (solo en S3) brilla al paso. Búsqueda (S0) = haz rojo y anillo en la cámara durante `dur`.
- [ ] Test en navegador: a `t=14:22` el HUD de S0 marca minutos perdidos > 0 y el de S3 marca 0. Commit.

### Task 4: Pantalla dividida, HUD y recorrido
**Files:** Create `src/hud.js`, `src/camara.js`, `src/main.js`
**Interfaces — Produces:** `window.__ubica = {setTime(s), renderOnce(), play(), pause()}`.
- [ ] Dos vistas (Hoy | UbicaJC + RFID) con la misma cámara; HUD con reloj, minutos buscando, capturas manuales, tarimas afuera y KPI de `base` (valor ± intervalo); rótulo SIMULADO y pie.
- [ ] Recorrido de cámara de 80 s con 5 escenas y textos de historia; controles reproducir, velocidad y reiniciar.
- [ ] Tests de Review Focus 2, 4 y 5 con Playwright. Capturas a 1920x1080 y 1366x768. Commit.

### Task 5: Video y entregables
**Files:** Create `herramientas/grabar-video.js`; Modify `herramientas/armar-reporte.py`, `herramientas/armar-presentacion.py`
- [ ] Grabar 30 fps × ~80 s con `setTime` + captura PNG, y ffmpeg → `entrega/UbicaJC_animacion3d.mp4` (H.264, yuv420p).
- [ ] Agregar 2 capturas al Anexo G del reporte y una lámina a la presentación; copiar el HTML a `entrega/animacion3d/index.html`.
- [ ] Regenerar PDF IEEE y presentación. Commit y push.
