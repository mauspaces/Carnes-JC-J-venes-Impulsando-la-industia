# Defensa técnica: RFID, IA, simulación y gemelo

Respuestas cortas a las preguntas difíciles de un jurado de Sistemas, Logística, Calidad y Finanzas. Cada cifra es **simulada o sintética** y dice de dónde sale. Complementa `docs/defensa-jurado.md`.

## RFID y portal

**¿El RFID sabe si la tarima entra o sale?**
Con un lector, no: lo deduce y se puede equivocar. Si cada antena lee 90 % de los cruces, una cuarta parte de los pasos quedaría al revés sin aviso (24.9 %, `portal/analisis/resultados.md`). Por eso proponemos **dos antenas** (afuera y adentro): la dirección sale del orden de lectura y lo dudoso va a revisión (0 % al revés en el mismo análisis). El firmware ya soporta los dos modos.

**¿Y si se pierde una lectura o se cae la red?**
La placa guarda los eventos en una cola y los reintenta. El puente no acepta un evento dos veces (`dispositivo, arranque, seq` único en SQLite), cuenta los que nunca llegaron (`perdidos`) y, si el navegador se desconecta, le reenvía lo que se perdió. Lo que la placa tenía en memoria si se va la luz **no se puede detectar**: hay que guardar la cola en flash (pendiente).

**¿El portal cambia el inventario por su cuenta?**
No. El paso que no cuadra (tarima en otra cámara, salida sin entrada, una sola antena) sale marcado **"Revisar"** para un conteo. El inventario oficial cambia con el escaneo de posición.

**¿Ya lo probaron en frío?**
No. El firmware **compila** para ESP32 (GitHub Actions) y el software tiene 51 pruebas, pero no hay ensayo físico. El RC522 es solo para la demo; en planta va UHF. `portal/UHF-VALIDACION.md` tiene el ensayo: 200 pasadas por condición, criterios (≥ 99 % de lectura, ≥ 95 % de dirección confirmada) y el monitor ya calcula esos indicadores.

**¿Se conecta con su plataforma?**
Por diseño: `GET /api/eventos?desde=N` permite que su sistema lea eventos de forma incremental, y el gateway del lector UHF entra por `POST /api/lecturas`. No está conectado a Odoo ni a su plataforma: falta acceso a un ambiente de pruebas.

## Inteligencia artificial

**¿Por qué IA si una regla podría hacerlo?**
En nuestro experimento sintético, **una regla de supervisor iguala o supera al modelo**: con el portal, el Isolation Forest deja 2.0 fantasmas diarios más que la regla (IC 95 %: +1.0 a +2.9). Lo que más aporta es la evidencia del portal. Por eso el piloto arranca con la regla y el modelo se compara con datos reales (`proyecto-final/ia/resultados.md`).

**¿El experimento no es circular?**
Sí, y lo decimos: los errores se generan con las mismas señales que el modelo usa. El experimento muestra el método, no su efecto real. `piloto.py` ya recibe los datos reales del piloto (un CSV por día) para medirlo.

**¿Cuántas falsas alarmas da la alerta de caducidad?**
Muchas: solo 10–23 % de las alertas terminó en merma en el modelo (unas 45–60 en 60 días). Es cerca de una alerta diaria para revisar; el piloto mide cuántas sirven antes de automatizar algo.

## Simulación y gemelo

**¿Cuándo no conviene UbicaJC?**
Si menos de ~10 % de las ubicaciones no coincide, la carga de camiones se alarga. La causa no es el escaneo: es **surtir por caducidad (FEFO)**, que obliga a sacar la tarima que caduca primero aunque esté lejos. Con 15 % de fantasmas, ubicar con escaneo y portal sin FEFO deja la carga en 18.9 min (hoy 28.2) y el montacargas en 181 min/día (hoy 227); con FEFO, 24.8 y 234 (`proyecto-final/simulacion/resultados_planta.md`).

**¿Entonces ahorra horas de montacargas?**
Solo si se sigue surtiendo por cercanía, o con 20 % o más de fantasmas. Con FEFO, el valor es otro: menos búsquedas en el frío, carga más predecible y no sacar tarde lo que caduca primero, que es una decisión de Calidad.

**¿El modelo de simulación está verificado?**
Contra cuentas a mano: la ocupación del vacío coincide con la ley de utilización, las tarimas salen de la masa procesada, es determinista con la misma semilla y cada capa reduce la búsqueda (8 pruebas en CI). Los tiempos de proceso son supuestos; no está calibrado con datos de planta.

**¿El gemelo 3D usa datos reales?**
Usa el plano para la planta y las cámaras (`config/camaras.json`) y los eventos de un día de la simulación. Cada tarima, montacargas y búsqueda que se ve es un evento del modelo, no una ilustración. Dice "SIMULADO" en pantalla.
