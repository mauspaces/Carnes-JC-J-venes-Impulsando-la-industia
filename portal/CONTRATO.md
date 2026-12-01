# Contrato de eventos del portal UbicaJC (v1)

Acuerdo entre el **portal** (ESP32 + RFID + sensores, Pazos) y el **puente** (laptop, Héctor).
Si algo de aquí cambia, se sube `v` y se avisa a los dos lados.

## Cómo viaja

- El ESP32 hace `POST http://<IP-de-la-laptop>:8080/api/eventos`
  con `Content-Type: application/json`.
- El cuerpo es **un evento** (objeto) o **varios** (arreglo, hasta 100). El arreglo sirve
  para mandar de golpe lo que se acumuló mientras no hubo WiFi.
- Todo corre en la red local de la laptop (hotspot o router propio). No se necesita internet.

Respuestas del puente:

| Código | Significado | Qué hace el ESP32 |
|---|---|---|
| `200` | `{"ok":true,"aceptados":N,"duplicados":D,"errores":[...]}` | Borra **todos** los eventos que mandó de su cola |
| `400` | `{"ok":false,"errores":[...]}` | El cuerpo no es JSON válido: **no** reintentar, revisar el código |
| sin respuesta / timeout | Puente caído o sin WiFi | Guardar en cola y reintentar cada 5 s |

En un arreglo, los eventos válidos se aceptan aunque otros vengan mal. Los malos aparecen en
`errores` con su posición (`{"i":3,"error":"..."}`) y no se deben reintentar, porque volverían a fallar.

## Campos comunes (todos los eventos)

| Campo | Tipo | Obligatorio | Ejemplo | Nota |
|---|---|---|---|---|
| `v` | int | sí | `1` | Versión del contrato |
| `tipo` | texto | sí | `"paso"` | `paso`, `puerta`, `temp` o `latido` |
| `dispositivo` | texto | sí | `"portal-c3a"` | Nombre fijo de la placa |
| `camara` | texto | sí | `"C3A"` | `C1`, `C2`, `C3A`, `C3B`, `C4` o `C5` |
| `arranque` | int ≥ 0 | sí | `2841907733` | Número al azar que la placa elige al encender (`esp_random()`) y no cambia hasta reiniciarse |
| `seq` | int ≥ 0 | sí | `118` | Contador que sube +1 por evento desde 0 en cada arranque |
| `ms` | int ≥ 0 | no | `5231002` | `millis()` del ESP32 al ocurrir el evento |

La hora real la pone el puente al recibir (`recibido`). El ESP32 no necesita reloj ni NTP.
Un evento repetido (mismo `dispositivo` + `arranque` + `seq`) se cuenta como duplicado y se ignora,
así que reintentar siempre es seguro. Como `arranque` cambia en cada encendido, que `seq` vuelva a 0
no se confunde con un duplicado.

## Tipos de evento

### `paso`: una tarima cruzó el portal

```json
{"v":1,"tipo":"paso","dispositivo":"portal-c3a","camara":"C3A","arranque":2841907733,"seq":118,"ms":5231002,
 "tag":"04A1B2C3","dir":"desconocida"}
```

- `tag` (obligatorio): UID del tag RFID en hexadecimal, **mayúsculas, sin espacios ni `:`**
  (4 a 32 bytes, o sea 8 a 64 caracteres: el UID de una tarjeta HF del RC522 tiene 8 a 20; el EPC de una etiqueta UHF, normalmente 24).
- `antenas` (opcional): `1` o `2`, cuántos lectores tiene el portal. Con `2`, un paso `"desconocida"` significa que solo leyó una antena: el puente lo manda a revisión.
- `dir` (opcional): `"entrada"`, `"salida"` o `"desconocida"`. Con un solo lector no se sabe
  la dirección, así que se manda `"desconocida"` (o se omite). El puente la deduce:
  si el último paso de ese tag fue *entrada* a esa cámara, ahora es *salida*, y si no, *entrada*.
  En ese caso el evento sale con `"dir_inferida": true`.
- Si el lector ve el mismo tag varias veces seguidas, el ESP32 manda **un solo** `paso`
  (ignorar el mismo UID durante 3 s).

### `puerta`: la cortina cambió de estado (sensor magnético)

```json
{"v":1,"tipo":"puerta","dispositivo":"portal-c3a","camara":"C3A","arranque":2841907733,"seq":119,"estado":"cerrada","abierta_s":47}
```

- `estado` (obligatorio): `"abierta"` o `"cerrada"`.
- `abierta_s` (obligatorio al cerrar): cuántos segundos estuvo abierta.
- Se manda solo cuando cambia (con antirrebote de ~50 ms).

### `temp`: lectura de temperatura (DS18B20)

```json
{"v":1,"tipo":"temp","dispositivo":"portal-c3a","camara":"C3A","arranque":2841907733,"seq":120,"c":-17.8}
```

- `c` (obligatorio): grados Celsius, entre -55 y 125 (el rango del DS18B20).
- Cada 30 s. Si el sensor falla (lee -127 u 85 al arrancar), **no** mandar la lectura.

### `latido`: la placa sigue viva

```json
{"v":1,"tipo":"latido","dispositivo":"portal-c3a","camara":"C3A","arranque":2841907733,"seq":121,"rssi":-61,"cola":0}
```

- `rssi` (opcional): señal WiFi en dBm.
- `cola` (opcional): eventos pendientes en la cola local.
- Cada 10 s. Si el puente no recibe nada de una placa en 30 s, la marca **desconectada**.

## Qué agrega el puente

A cada evento aceptado el puente le añade:

| Campo | Ejemplo | Nota |
|---|---|---|
| `id` | `"portal-c3a:2841907733:118"` | Único |
| `recibido` | `"2026-11-30T17:42:05.123-07:00"` | Hora de la laptop |
| `master` | `"MST-26-000123"` o `null` | Solo en `paso`, sale de `portal/puente/tags.json` |
| `tag_conocido` | `true` | Solo en `paso`. `false` = tarima sin alta, se manda igual (posible alerta) |
| `dir_inferida` | `true` | Solo en `paso`, cuando el puente dedujo la dirección |
| `perdidos` (en `placas` de `/api/estado`) | `2` | Eventos de ese arranque que nunca llegaron, por huecos en `seq` (cola llena en la placa o red). Si un evento atrasado llega después, deja de contarse. **No detecta** lo que la placa tenía en memoria si se reinicia (corte de luz): esos eventos nunca tuvieron un `seq` visible para el puente. Para eso hay que guardar la cola en flash (pendiente) |
| `n` | `118` | Número consecutivo de evento aceptado; continúa tras reiniciar el puente. Es el `id` del SSE |
| `revision` | `"figuraba dentro de C1; su salida de C1 no se leyó"` | Solo en `paso`, cuando el paso no cuadra con lo registrado: la tarima aparece en otra cámara, sale sin haber entrado o entra dos veces. **Pide verificación física; el puente no corrige el inventario por su cuenta** |

**Límite de la dirección inferida.** Con un solo lector, el puente alterna entrada/salida por tarima. Si una lectura se pierde, la alternancia queda invertida en esa misma cámara y el puente no lo puede notar (solo lo nota si la tarima aparece en otra cámara). Por eso un `paso` con `dir_inferida: true` es una hipótesis: el inventario oficial solo cambia con el escaneo de posición. La dirección confiable requiere dos antenas (exterior e interior) y el orden de lectura; ver `portal/analisis/`.

## Qué ofrece el puente (para el prototipo, el monitor y Unity)

| Ruta | Qué da |
|---|---|
| `GET /api/stream` | Eventos en vivo (Server-Sent Events). Al conectarse llega un `estado` inicial. Cada `portal` lleva `id: n`; si el navegador se reconecta, `EventSource` manda `Last-Event-ID` y el puente reenvía lo que se perdió (de los últimos 200 eventos en memoria) |
| `GET /api/eventos?desde=N` | Eventos con número mayor que `N` (hasta 1000, en orden). Para que otro sistema (p. ej. la plataforma de Carnes JC) lea de forma incremental: guarda el último `n` y vuelve a pedir desde ahí; repetir la consulta no duplica nada |
| `GET /api/metricas` | Indicadores del ensayo de aceptación (`portal/UHF-VALIDACION.md`) calculados de la bitácora: por cámara, pasos, % con dirección confirmada, % a revisión, aperturas y tiempo abierto, temperatura mínima y máxima; y eventos perdidos de las placas en línea |
| `GET /api/estado` | Foto actual en JSON: placas (en línea o no), puertas, última temperatura, últimos 200 eventos |
| `GET /api/tags` | El mapa de tag a master |
| `POST /api/tags` | `{"tag": "E280…", "master": "MST-26-000123"}` vincula un tag (UID o EPC) con una tarima y lo guarda en `tags.json` (reemplazo atómico). Un tag, una tarima; una tarima, un tag: si choca, responde **409** con el motivo; formato inválido, **400**. Así todas las tabletas usan la misma asociación (hoy el módulo del navegador la guarda solo en ese navegador) |
| `GET /monitor` | Página para ver los eventos llegar (para probar el ESP32) |
| `GET /prototipo/demo.html` | El prototipo servido desde la laptop |

## Bitácora

El puente guarda cada evento aceptado en `portal/puente/datos/eventos.db` (SQLite, modo WAL): cada `(dispositivo, arranque, seq)`
se guarda una sola vez y cada escritura es una transacción. Al reiniciar, de ahí recupera duplicados, numeración y quién está
dentro de cada cámara, y el reenvío SSE (`Last-Event-ID`) sale de la base, no solo de la memoria. También escribe
`eventos-AAAAMMDD.jsonl` para leerlo a mano; si solo existe el JSONL (versión anterior), lo migra a la base al arrancar.

## Gateway UHF (`POST /api/lecturas`)

Un lector UHF industrial no habla este contrato: su gateway (ver `entrega/app-ubicajc/RFID-GATEWAY.md`) publica mensajes
`rfid.read`, `sensor.temperature` y `sensor.environment`. El puente los recibe en `POST /api/lecturas` (uno o un lote) y los
traduce a `paso`, `temp` y `puerta`, de modo que pasan por la misma deduplicación, revisión, bitácora y SSE que el ESP32.

- **Pasadas:** un UHF lee la misma etiqueta muchas veces por segundo. Las lecturas del mismo EPC separadas por menos de 2 s
  son una sola pasada y producen un solo `paso`.
- **Dirección:** `portal/puente/antenas.json` dice qué antena de cada cortina está afuera y cuál adentro. Si la primera en
  leer fue la exterior y luego leyó la interior, es `entrada`; al revés, `salida`. Si solo leyó una, el `paso` sale
  `desconocida` con `antenas: 2` y el puente lo marca para revisión. Sin mapa, cada pasada sale sin dirección (`antenas: 1`).
- **Puerta:** `sensor.environment` con `door` produce `puerta` solo cuando cambia; al cerrar se calcula `abierta_s`.
- **Pendiente:** la humedad no tiene campo en el contrato v1 y se ignora hasta acordar límites con Calidad. El gateway
  manda por HTTP (no WebSocket) hacia el puente; la conexión directa del navegador al gateway se salta la deduplicación y
  la bitácora, por eso se recomienda pasar por el puente.
