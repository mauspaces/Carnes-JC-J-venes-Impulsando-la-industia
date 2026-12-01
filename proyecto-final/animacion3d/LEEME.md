# Gemelo digital 3D de UbicaJC

Un solo archivo, `index.html`, que funciona **sin internet**. Para presentar: abrirlo en Chrome o Edge, pantalla completa (F11) y dejar correr el recorrido de 80 s. Si la laptop no tiene WebGL 2, la página lo dice; en ese caso usar el video `UbicaJC_gemelo3d.mp4` (80 s, 1920x1080, en esta carpeta).

## Controles

| Tecla o botón | Qué hace |
|---|---|
| Espacio / **Pausa** | Pausa o reanuda |
| ← / → | Retrocede o adelanta 5 s |
| R | Vuelve al inicio |
| **Explorar** | Cámara libre con el ratón (arrastrar para girar, rueda para acercar) y el día en pantalla dividida |
| Clic en la barra de tiempo | Salta a ese momento |

## Qué se ve y de dónde sale

| Elemento | Fuente |
|---|---|
| Planta, cámaras y racks | Plano de la planta; cámaras y racks de `config/camaras.json` (C1, C2 y C5 con 8 racks por lado; C3A, C3B y C4 con 16) |
| Canales, tarimas, montacargas, búsquedas y lecturas RFID | Eventos de un día de la simulación SimPy (`proyecto-final/simulacion/animacion_datos.json`) |
| Cifras del HUD y de la tarjeta final | `proyecto-final/simulacion/planta_completa_resultados.json` (60 réplicas) |
| "Cuándo conviene" | Sensibilidad a ubicaciones que no coinciden, entre dos puntos simulados, sin interpolar |
| Posiciones azules "Contar hoy" | Lista del modelo `proyecto-final/ia/salida_ui.json` (datos sintéticos de otro experimento; ilustra cómo se vería la lista en la planta) |

Todo es **simulado con supuestos**; el rótulo rojo lo dice en pantalla. No es un sistema oficial de Carnes JC.

## Para desarrolladores

```sh
npm install        # three, esbuild y la fuente Archivo
npm test           # 28 pruebas, 6 en Chromium (requiere Playwright)
node build.mjs     # arma index.html
node ../../herramientas/grabar-video.cjs salida.mp4   # video 1920x1080, 30 fps
```
