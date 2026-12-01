# Portal UbicaJC: puente local, simulador y referencia del ESP32

```
ESP32 (portal) --POST /api/eventos--> puente.py (laptop) --SSE /api/stream--> prototipo / monitor / Unity
     simulador.py --------^            guarda datos/eventos-AAAAMMDD.jsonl
```

| Archivo | Qué es | Dueño |
|---|---|---|
| `CONTRATO.md` | Formato de los mensajes. **Lo que acuerdan portal y puente** | Pazos + Héctor |
| `puente/puente.py` | Servidor local: recibe, valida, quita duplicados, deduce entrada/salida, reparte en vivo | Héctor |
| `puente/tags.json` | UID del tag → etiqueta master de la tarima | Equipo |
| `puente/monitor.html` | Página para ver los eventos llegar, en `http://localhost:8080/monitor` | Héctor |
| `simulador/simulador.py` | Se hace pasar por el ESP32 para probar sin hardware | Héctor |
| `esp32/portal_referencia/` | Sketch de Arduino que cumple el contrato (punto de partida) | Pazos |
| `pruebas/test_puente.py` | Pruebas automáticas del puente | Héctor |

Todo usa la biblioteca estándar de Python 3.9+, así que no hay nada que instalar con `pip`.

## Cómo correrlo (Windows, PowerShell)

Si `python` no se reconoce, usen la ruta completa (p. ej.
`& "$env:LOCALAPPDATA\Programs\Python\Python313\python.exe"`) o reinstalen Python marcando
**"Add python.exe to PATH"**.

Terminal 1, el puente:

```powershell
python portal/puente/puente.py
```

Al arrancar imprime la dirección que hay que poner en el ESP32 (`ESP32 -> http://192.168.x.x:8080/api/eventos`).
La primera vez Windows pregunta por el firewall: permitir en **redes privadas**.

Abrir `http://localhost:8080/monitor` en el navegador.

Terminal 2, el simulador:

```powershell
python portal/simulador/simulador.py                  # escenario de demo (~2 min)
python portal/simulador/simulador.py --rapido 10      # el mismo, 10 veces más rápido
python portal/simulador/simulador.py --continuo       # tráfico al azar hasta Ctrl+C
python portal/simulador/simulador.py --paso 04A1B2C3  # una sola tarima
python portal/simulador/simulador.py --antenas 2          # el mismo escenario con portal de dos antenas (semáforo en verde)
python portal/simulador/simulador.py --caso salida-irregular  # sale una tarima sin orden (dos antenas)
python portal/simulador/simulador.py --caso lectura-perdida   # entra a C1 y aparece en C2 -> "Revisar"
python portal/simulador/simulador.py --caso una-antena        # solo una antena leyó -> "Revisar"
```

Pruebas:

```powershell
python -m unittest discover -s portal/pruebas -v
```

## El prototipo en vivo

Abrir `http://localhost:8080/prototipo/demo.html` (servido por el puente; abierto como archivo o desde githack no se conecta).
Aparece la franja **Portal RFID en vivo** con puerta y temperatura por cámara, y cada `paso` cambia el inventario:

| Evento | Qué hace el prototipo |
|---|---|
| Entrada de tarima | Queda en **Acomodo → Por acomodar** con la nota "entró por el portal"; el montacarguista confirma la posición con doble escaneo |
| Salida de tarima ya surtida | "Salida confirmada por el portal" en la bitácora |
| Salida **sin** orden de surtido | Alerta roja y la posición pasa a **En verificación** con tarea de conteo (la ubicación fantasma que se evitó) |
| Tag sin alta en `tags.json` | Alerta roja |
| Puerta abierta ≥ 60 s / congelado > -15 °C | Alerta |

Para la demo del "pase sin surtido", poner en `tags.json` el UID de un tag apuntando a una master que esté **almacenada** en el prototipo
(se ve en Buscar), reiniciar el puente y pasar ese tag.

## Red para la demo

La laptop y el ESP32 deben estar en la misma red. Lo más seguro para la presentación es
**no depender del WiFi del lugar**: activar el *Zona con cobertura inalámbrica móvil* de Windows
(o un router de bolsillo) y conectar ahí el ESP32. Con el hotspot de Windows la laptop
casi siempre queda en `192.168.137.1`.

## Para Pazos: cómo probar la placa

1. Cargar `esp32/portal_referencia/portal_referencia.ino` (instrucciones y pines arriba del archivo).
   Poner el nombre y la contraseña del WiFi y la URL que imprimió el puente.
2. Con el puente corriendo, abrir `/monitor`: deben aparecer la placa "en línea", la temperatura cada 30 s
   y un evento por cada tag que acerquen.
3. El monitor muestra el UID de cada tag. Para que salga con su master, agregarlo a `puente/tags.json`
   y reiniciar el puente.
4. Si algo llega mal formado, el puente lo escribe en su terminal como `[rechazado] ...` con el motivo.

El sketch **compila para ESP32 Dev Module** en GitHub Actions (workflow "Firmware ESP32 UbicaJC", con uno y con dos
lectores). Eso no prueba el funcionamiento físico: eso lo da este ensayo con la placa.
También se asocia un tag nuevo sin reiniciar: `POST /api/tags` con `{"tag": "...", "master": "MST-26-000123"}`.

### Demostración en vivo de la dirección con dos lectores RC522

Lo que se ve: el jurado acerca una tarjeta primero al lector de **afuera** y luego al de **adentro**, y en el monitor
aparece **entrada** (confirmada, no deducida); al revés, **salida**. Si solo la acerca a uno, aparece **Revisar**.

| RC522 | SDA/SS | SCK | MOSI | MISO | RST | 3.3V / GND |
|---|---|---|---|---|---|---|
| Exterior | 5 | 18 | 23 | 19 | 22 | 3.3 V / GND |
| Interior | 21 | 18 | 23 | 19 | 22 (mismo) | 3.3 V / GND |

1. En el sketch, `const bool DOS_ANTENAS = true;` y cargar.
2. Pegar los lectores a 30–40 cm, con una etiqueta "AFUERA" y otra "ADENTRO" (como los dos lados de la cortina).
3. Pasar la tarjeta de uno a otro en menos de 2 s (`VENTANA_MS`).
4. Si algo falla en vivo: `python portal/simulador/simulador.py --caso salida-irregular` y decir que es el simulador.

## Limitación que hay que decir en el reporte

El RC522 es RFID de 13.56 MHz y lee a ~3 cm, así que en la demo la tarima se "pasa" acercando el tag al lector.
En planta, un portal real usaría **RFID UHF** (lectura a varios metros y de varias tarimas a la vez),
y hay que validar la lectura a -18 °C y cerca de producto con mucha agua y de racks metálicos.
El contrato no cambia: solo cambia el lector.
