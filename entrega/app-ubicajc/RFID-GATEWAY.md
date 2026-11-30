# Interfaz de gateway RFID para UbicaJC

## 1. Arquitectura

`Lector RFID UHF → adaptador del fabricante → gateway en la red local → WebSocket → UbicaJC`

El navegador no accede directamente al puerto USB, Ethernet propietario ni SDK del lector. El gateway debe encargarse de hablar el protocolo del fabricante, normalizar las lecturas y publicarlas por WebSocket.

No se ha especificado todavía el modelo del lector RFID. Por eso este documento define el contrato entre el gateway y UbicaJC, pero no afirma compatibilidad con un hardware concreto.

## 2. Mensaje esperado

El gateway debe enviar un mensaje JSON por cada observación de etiqueta:

```json
{
  "type": "rfid.read",
  "epc": "E2801191A5030061A1B2C3D4",
  "camera": "C1",
  "antenna": "ANT-01",
  "rssi": -48,
  "seenAt": "2026-11-30T18:00:00.000Z"
}
```

| Campo | Requerido | Descripción |
|---|---|---|
| `type` | Sí | `rfid.read` para etiquetas o `sensor.temperature` para telemetría térmica. |
| `epc` | Sí | EPC en hexadecimal, de 8 a 64 caracteres. |
| `camera` | Sí | Una de estas zonas: `C1`, `C2`, `C3A`, `C3B`, `C4`, `C5`. |
| `antenna` | No | Identificador de antena. |
| `rssi` | No | Intensidad recibida, normalmente expresada en dBm. |
| `seenAt` | No | Fecha ISO 8601 o marca de tiempo Unix. Si se omite se usa la hora del navegador. |

El gateway debe asignar `camera` a partir de la instalación física: por ejemplo, todas las antenas que cubren la cámara C3A deben reportar `C3A`. No debe inferir el rack a partir del RSSI sin un modelo espacial calibrado.

### Evento de temperatura

El mismo WebSocket puede enviar telemetría de sensores ambientales:

### Evento de humedad y puerta

Cada cámara también puede reportar humedad relativa y el estado de su puerta:

```json
{
  "type": "sensor.environment",
  "camera": "C1",
  "sensor": "ENV-01",
  "humidityPct": 76.5,
  "door": "closed",
  "seenAt": "2026-11-30T18:00:00.000Z"
}
```

`camera` debe ser una de las seis cámaras, `humidityPct` un número entre 0 y 100 y `door` debe ser `open` o `closed`. UbicaJC conserva la última lectura por cámara y muestra ambos valores. El estado abierto es informativo: no se genera una alarma por duración hasta acordar y validar el tiempo máximo permitido con la operación.



```json
{
  "type": "sensor.temperature",
  "camera": "C1",
  "sensor": "TEMP-01",
  "celsius": -18.3,
  "seenAt": "2026-11-30T18:00:00.000Z"
}
```

`camera` debe ser una zona válida y `celsius` debe ser un valor numérico entre -60 y 60. UbicaJC conserva la última lectura por cámara y muestra el sensor y la hora. Las lecturas de temperatura no generan alarmas ni alteran los valores térmicos simulados del mapa: los límites de operación deben definirse con Carnes JC antes de activar alarmas.

## 3. Comportamiento del navegador

- Reconoce eventos `rfid.read` y valida EPC y cámara.
- Reconoce eventos `sensor.temperature` y conserva la última lectura recibida por cada cámara.
- Reconoce eventos `sensor.environment` y conserva humedad relativa y estado de puerta por cámara.
- Agrupa lecturas repetidas de la misma combinación EPC–cámara–antena durante aproximadamente 1.8 segundos.
- Permite asociar un EPC con una etiqueta master que exista en el inventario local.
- Compara la cámara detectada con la cámara de la ubicación de inventario.
- Si detecta discrepancia, permite iniciar el flujo normal de reubicación. El operador debe confirmar la ubicación exacta.
- La lectura RFID por sí sola no cambia posiciones, estados ni movimientos del inventario.
- La telemetría térmica no genera alarmas hasta que se definan y validen límites de operación.
- La humedad y el estado de puerta se muestran por cámara; una puerta abierta no dispara una alarma temporizada hasta configurar un umbral validado.

Las asociaciones EPC–master, las últimas lecturas RFID y la última temperatura por cámara se guardan en `localStorage` del navegador. Los vínculos EPC–master se pueden exportar e importar con un archivo JSON. No son una base de datos compartida y se pueden perder al limpiar los datos del sitio.

## 4. Red y despliegue

- Desarrollo local: se puede configurar un endpoint `ws://IP:PUERTO` dentro de una red confiable.
- GitHub Pages sirve la interfaz mediante HTTPS. En ese escenario, el gateway debe publicar `wss://` con un certificado TLS que el navegador confíe.
- No expongas un gateway sin autenticación a Internet. Para producción se requiere autenticación, control de origen, TLS, registros de auditoría y reglas de firewall.
- La reconexión del navegador usa espera incremental, con un máximo aproximado de 30 segundos.

## 5. Datos que faltan para completar el adaptador físico

Antes de escribir el controlador del lector se requiere identificar:

1. Marca y modelo exacto del lector RFID.
2. Interfaz disponible: Ethernet, USB, serial o Wi-Fi.
3. Protocolo/SDK del fabricante y sistema operativo del gateway.
4. Número y ubicación de antenas por cámara.
5. Mapeo físico de antena a cámara y pruebas de lectura con las puertas abiertas/cerradas.

## 6. Pruebas recomendadas

1. Conectar el gateway y verificar apertura WebSocket.
2. Leer una etiqueta conocida y revisar el EPC recibido.
3. Asociar el EPC con su master.
4. Detectar la etiqueta en la cámara registrada: debe mostrarse **Cámara coincide**.
5. Detectarla desde otra cámara de prueba: debe mostrarse **Revisar ubicación**.
6. Iniciar la reubicación desde la alerta y confirmar manualmente el rack-nivel correcto.
7. Verificar que una lectura de prueba aparezca marcada como **Prueba** y no se contabilice como lectura física.
