# Portal RFID: de la demostración al piloto industrial

Este documento separa lo que **ya está probado**, lo que **solo está diseñado** y lo que **hay que medir**. No hay ensayo físico todavía.

## Qué está probado y qué no

| Pieza | Estado | Evidencia |
|---|---|---|
| Contrato de eventos y puente | Probado en software | 41 pruebas automáticas (`portal/pruebas`) |
| Firmware ESP32 (uno o dos lectores) | Compila para ESP32 Dev Module | Workflow "Firmware ESP32 UbicaJC" en GitHub Actions; prueba de host que valida cada JSON contra el puente |
| Gateway UHF → puente | Probado con mensajes simulados | Pruebas `GatewayUHF` (pasadas, dirección por antenas, puerta, temperatura) |
| Lectura RFID en la cortina, en frío, con carne | **No probado** | Solo literatura; se mide en el piloto |
| Dirección con dos antenas en planta | **No probado** | Análisis Monte Carlo (`portal/analisis/`), no medición |

## Por qué el RC522 es solo para la demostración

El RC522 trabaja en HF (13.56 MHz, ISO 14443) y lee a unos centímetros: sirve para mostrar el flujo de eventos acercando una tarjeta, no para detectar tarimas que cruzan una cortina. El portal real es **UHF**: EPC Gen2 (ISO 18000-63), banda de 902 a 928 MHz en México, lector fijo con antenas de polarización circular.

## Requisitos del portal UHF (para cotizar)

- **Dos antenas por cortina** (exterior e interior) o dos zonas de lectura: la dirección sale del orden de lectura. Con una sola antena, si se lee el 90 % de los cruces, una cuarta parte de los pasos quedaría con la dirección al revés sin aviso (análisis Monte Carlo); con dos, ninguno, y lo dudoso va a revisión.
- **Etiquetas para frío** (operación a −25 °C o menos y ciclos de condensación) pegadas por fuera del emplaye de la tarima, lejos de la carne: el agua absorbe la señal UHF. En un contenedor marítimo refrigerado, Laniel y Émond (2010; https://doi.org/10.1016/j.ifset.2010.06.005) reportaron 97.6 % de lectura de etiquetas RFID de temperatura en carga de enlatado y 61.9 % en carne fresca. El montaje y tipo de etiqueta no equivalen al portal UHF pasivo propuesto; estos valores no se utilizan como pronóstico de desempeño.
- **Etiquetas para metal** si quedan sobre partes metálicas de la tarima o del rack.
- **Antenas y lector para ambiente frío y húmedo** (IP65 o mejor; verificar rango de temperatura del fabricante) y alimentación por PoE para no llevar contactos a la cortina.
- **Gateway** que hable el SDK del lector y publique `rfid.read` al puente (`POST /api/lecturas`, ver `CONTRATO.md`), con el mapa de antenas en `portal/puente/antenas.json`.
- **Respaldo:** la etiqueta master con código de barras sigue siendo el registro oficial; el portal agrega evidencia, no reemplaza el escaneo de posición.

## Ensayo de aceptación propuesto (antes de comprar para todas las cámaras)

En una cortina, con el lector y las etiquetas candidatos, operando en paralelo al proceso actual.

| Variable | Cómo se mide | Criterio de aceptación propuesto |
|---|---|---|
| Lectura por pasada | Pasadas leídas ÷ pasadas reales (verdad: hoja de registro o video) | ≥ 99 % con dos antenas |
| Dirección correcta | Pasos con dirección correcta ÷ pasos leídos | ≥ 95 %; 0 % al revés sin marca de revisión |
| A revisión | Pasos `desconocida` ÷ pasos leídos | ≤ 5 % (es carga de trabajo del supervisor) |
| Lecturas falsas | Pasos de etiquetas que no cruzaron (p. ej. tarimas en espera junto a la cortina) | ≤ 1 % |
| Latencia | Del cruce al evento en el monitor | < 3 s |
| Eventos perdidos | Campo `perdidos` del puente | 0 en operación normal |

El puente calcula estas variables solo, salvo la verdad de campo (pasadas reales y lecturas falsas): `GET /api/metricas`.

Muestra exploratoria: 200 pasadas por condición (congelado, fresco y tarima vacía; etiqueta en dos posiciones). Con cero fallos en 200 pasadas independientes, el límite inferior binomial unilateral al 95% es 98.51%; se requieren al menos 299 pasadas independientes sin fallos para alcanzar un límite inferior de 99%. Reportar además la matriz de dirección (entrada, salida, desconocida frente a verdad independiente), lecturas falsas por ventanas sin cruce y latencia por pasada (mediana, P90 y máximo). Las pasadas repetidas sobre una misma tarima no son necesariamente independientes; alternar productos, etiquetas, orientaciones, velocidades y turnos, y registrar bloques de ensayo. Si no se cumplen los criterios, se prueba otra posición de etiqueta o antena; si sigue sin cumplirse, el portal no se instala y se queda la parte sin hardware (doble escaneo y conteos dirigidos).

Las cifras de este documento son requisitos propuestos, no resultados. Los precios se cotizan con proveedores.
