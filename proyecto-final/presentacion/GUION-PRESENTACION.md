# UbicaJC · Guion de la presentación final

Jóvenes Impulsando la Industria 2026 · Reto Carnes JC: Gestión y Administración de Inventarios
Equipo: Héctor Rafael Esquer Camacho · Mauro Acuña Olivarria · Francisco Efraín Pazos Quintero · Asesor: Jesús Renato Montoya Morales

**Expone: Héctor Rafael Esquer Camacho, en representación del equipo.** El guion habla en plural («nosotros») porque es trabajo de los tres.

Idea que guía todo: **no partimos de una tecnología buscando un problema; partimos de un problema industrial buscando la tecnología adecuada.**

## 1. Manual rápido de presentación

1. Abrir la presentación (enlace del artefacto en claude.ai) en Chrome, con sesión iniciada.
2. Botón **Present** (o tecla F) para pantalla completa. Flechas ← → o barra espaciadora para avanzar.
3. Los videos (láminas 3 y 8) **solo se reproducen en modo Present**: se inician al llegar a la lámina y se detienen al salir. En la vista de edición y en el PDF se ve la imagen fija.
4. Los videos no tienen audio: narramos encima.
5. La presentación tiene 15 láminas; para preguntas usar la sección 5 de este guion.
6. **Si falla internet:** usar el PowerPoint descargado, con `historia-proceso.mp4` (lámina 3) y `historia-funcionamiento.mp4` (lámina 8) insertados a mano.
7. **Si falla la demo en vivo:** seguir con la lámina «Lo que ya funciona» y la animación de la lámina 8; no improvisar.
8. Exportar a PowerPoint: menú Download → PPTX. La exportación no incrusta los videos: insertarlos a mano (Insertar → Video → Este dispositivo; Reproducción → Iniciar automáticamente).

## 2. Tiempos

Objetivo: **entre 9:00 y 9:30**. Total del guion: **9:20**.

| # | Lámina | Tiempo | Acumulado |
|---|---|---|---|
| 1 | Portada | 0:15 | 0:15 |
| 2 | ¿De qué sirve saber cuánto hay si no sabemos dónde está? | 0:25 | 0:40 |
| 3 | El proceso de Carnes JC (video) | 0:50 | 1:30 |
| 4 | El sistema dice que la tarima está aquí. | 0:30 | 2:00 |
| 5 | Lo que vimos en tres visitas | 0:30 | 2:30 |
| 6 | No partimos de una tecnología: partimos del problema | 0:45 | 3:15 |
| 7 | UbicaJC: cuatro piezas que cierran el hueco | 0:40 | 3:55 |
| 8 | Cómo funciona UbicaJC (video) | 0:50 | 4:45 |
| 9 | Lo que ya funciona | 1:00 | 5:45 |
| 10 | El día simulado, en números | 0:45 | 6:30 |
| 11 | Primero la regla; la IA se gana su lugar | 0:35 | 7:05 |
| 12 | Viabilidad: se mide en proporción de su operación | 0:30 | 7:35 |
| 13 | Cada pieza se mantiene o se cambia por separado | 0:30 | 8:05 |
| 14 | Cuatro semanas en una cámara | 0:40 | 8:45 |
| 15 | UbicaJC · Cada tarima en su lugar | 0:35 | 9:20 |

Si el tiempo aprieta: acortar la demo a 45 s y decir solo la primera frase de «Cada pieza se mantiene».

## 3. Guion resumido (palabras clave, para exponer sin leer)

1. Portada — Héctor, en representación de Mauro y Francisco · asesor · reto de inventarios · UbicaJC.
2. Pregunta — ¿de qué sirve saber cuánto, si no sabemos dónde? · confiabilidad, búsqueda, trazabilidad.
3. Proceso (video) — canaleras · gancho · escáner en recepción · corte azul · vacío · embalaje rojo · 2 etiquetadores · tarima con master · la diferencia nace al mover sin registrar.
4. Problema — «no está» · búsqueda a −18 °C · lote equivocado · trazabilidad rota.
5. Diagnóstico — 120 canales · 3 capturas · 144 racks · 2,160 plazas · causa raíz: nada obliga a confirmar.
6. Alternativas — manual · código de barras · RFID pasivo · UWB · combinar: barras confirma posición, RFID ve la puerta · no la más avanzada, la adecuada.
7. Solución — dirección por lugar · doble confirmación · portal 2 zonas · conteo dirigido · servidor local · Odoo sigue siendo la fuente.
8. Funcionamiento (video) — escanea · asigna C3A-R07-N3 · A luego B = entrada · RFID no es GPS · 3 por nivel · tarima + posición.
9. Demo — simulación antes de comprar · buscar · doble escaneo · no encontrado → conteo · sin internet · siguiente paso: RFID en planta.
10. Resultados — simulado · 60 réplicas · búsqueda 39.9 → 1.5 min · supuesto 90 % · con 50 % baja menos.
11. IA — regla con portal 18.5 mejor que IA 20.5 · empezamos con la regla · la IA se gana su lugar.
12. Viabilidad — en %: −96 % búsqueda (simulado) · −67 % capturas · −14 % carga · piloto con equipo básico · portal después del ensayo · Finanzas convierte a pesos.
13. Mantenimiento — etiquetas sin batería · lector falla → doble escaneo · sin internet sigue · código y manuales.
14. Piloto — 4 semanas · semana 1 mide · paralelo · decidir con números · metas propuestas.
15. Cierre — no es poner RFID o IA · resolver un problema · simulación + prototipo · UbicaJC, cada tarima en su lugar.

## 4. Discurso completo por lámina

### 1. Portada  ·  0:15

**Objetivo:** Presentarse en representación del equipo y nombrar el reto.  
**Señalar:** Nombre UbicaJC y lema.  
**Transición:** “Empezamos con una pregunta.”

Buenas tardes. Mi nombre es Héctor Esquer y presento en representación de mi equipo, Mauro Acuña y Francisco Pazos, y de nuestro asesor, Jesús Renato Montoya, del Tecnológico de Hermosillo. Les presentamos UbicaJC, nuestra propuesta para el reto de gestión de inventarios de Carnes JC.

### 2. ¿De qué sirve saber cuánto hay si no sabemos dónde está?  ·  0:25

**Objetivo:** Abrir con la pregunta que guía todo el proyecto.  
**Señalar:** Leer la pregunta en voz alta y hacer una pausa.  
**Transición:** “Para entenderlo, recorrimos el proceso.”

Durante el desarrollo de este proyecto nos planteamos una pregunta: ¿de qué sirve conocer la cantidad de producto disponible si no podemos garantizar dónde se encuentra físicamente? (pausa) A partir del análisis de las necesidades de Carnes JC desarrollamos UbicaJC, una propuesta tecnológica orientada a mejorar la confiabilidad de la ubicación del inventario, reducir los tiempos de búsqueda y fortalecer la trazabilidad de los movimientos. TRANSICIÓN: Para entender el problema, primero recorrimos el proceso.

### 3. El proceso de Carnes JC (video)  ·  0:50

**Objetivo:** Demostrar que entendimos el proceso real antes de proponer.  
**Señalar:** Recepción con escáner, corte (azul), línea de vacío y embalaje (rojo), los dos etiquetadores y la tarima con su master.  
**Transición:** “¿Y qué pasa cuando esa tarima entra a la cámara?”

(Iniciar el video: recreación animada, 33 segundos.) Para comprender la problemática, primero analizamos el flujo operativo de Carnes JC, desde la recepción de los canales hasta el almacenamiento en las cámaras. El camión llega a canaleras; cada canal baja colgado de su gancho y se registra en la computadora de recepción. Por el riel llega al área de corte, donde el personal de azul deshuesa; las piezas van en bolsas por la línea, pasan por la máquina de vacío y entran a embalaje, donde el personal de rojo las pone en cajas y dos etiquetadores, uno de cada lado, las etiquetan. Con las cajas se arma la tarima, que sale con su etiqueta master. Cada movimiento genera la necesidad de mantener actualizado el inventario. Pero que un producto exista en el sistema no garantiza que su ubicación física coincida con la registrada. El punto crítico es cuando la tarima entra a la cámara y se mueve entre racks: ahí, si un movimiento no se registra, nace la diferencia entre la información digital y la realidad. Es justo en esa diferencia donde enfocamos el proyecto. (Es una recreación animada, no una grabación de la planta.)

### 4. El sistema dice que la tarima está aquí.  ·  0:30

**Objetivo:** Definir la ubicación fantasma y sus consecuencias.  
**Señalar:** La frase “No está.”  
**Transición:** “Esto es lo que vimos en las visitas.”

Este es el problema en una imagen. El sistema dice que una tarima está en cierta posición del rack, el montacargas llega y no está. Esto pasa cuando alguien mueve o saca una tarima y no lo registra en el momento. El personal nos confirmó que ocurre, aunque nadie ha medido con qué frecuencia. ¿Qué provoca? Búsquedas largas entre racks a 18 grados bajo cero, el riesgo de que salga un lote que no tocaba antes del que caduca primero, y que se pierda la trazabilidad de la tarima aunque el lote esté bien etiquetado.

### 5. Lo que vimos en tres visitas  ·  0:30

**Objetivo:** Dar los datos de la planta y la causa raíz.  
**Señalar:** 3 capturas por canal; 2,160 plazas; nada obliga a confirmar el movimiento.  
**Transición:** “Con esa causa raíz, comparamos tecnologías.”

Hicimos tres visitas a la planta y seguimos el recorrido de recepción a cámaras. Llegan unos 120 canales al día; vimos que cada uno se captura en Odoo y en una hoja, y había un Excel abierto que no confirmamos. Hay seis cámaras de frío con 144 racks de cinco niveles; según nos explicaron caben tres tarimas por nivel, o sea unas 2,160 plazas, pero eso falta confirmarlo. Trabajan con dos montacargas por turno. Dos cosas importantes: la tarima ya sale de embalaje con su etiqueta master y código de barras, y la empresa está estrenando una plataforma interna. Por eso UbicaJC no viene a reemplazar nada: viene a complementar lo que ya existe.

### 6. No partimos de una tecnología: partimos del problema  ·  0:45

**Objetivo:** Justificar la selección tecnológica sin exagerar.  
**Señalar:** Fila “Confirma la posición en el rack”: por eso se combinan.  
**Transición:** “Así queda la solución.”

No partimos de una tecnología buscando un problema; partimos del problema buscando la tecnología. Comparamos cuatro opciones. El registro manual es lo de hoy y depende de la memoria. El código de barras ya existe en la etiqueta master: es barato y, si se escanea también la posición del rack, confirma exactamente dónde quedó la tarima, pero necesita que alguien lo escanee. El RFID pasivo UHF no necesita ver la etiqueta ni baterías, pero no da la posición exacta en el rack: lo que sí ve muy bien es el cruce por una puerta. Y UWB da posición continua, pero requiere batería en cada tarima y antenas en toda la cámara, a 18 bajo cero; es más de lo que el problema pide. Por eso combinamos: código de barras para confirmar la posición y RFID solo en puertas para que ningún cruce pase sin evidencia. Ojo: esto es un análisis cualitativo; el comportamiento del RFID con agua, metal y frío lo medimos en el piloto antes de comprar.

### 7. UbicaJC: cuatro piezas que cierran el hueco  ·  0:40

**Objetivo:** Explicar la arquitectura en cuatro piezas y la relación con Odoo.  
**Señalar:** Doble confirmación y portal; Odoo sigue siendo la fuente.  
**Transición:** “Véanlo funcionando.”

UbicaJC son cuatro piezas que trabajan juntas. Uno: cada plaza del rack tiene una dirección única, por ejemplo C3A, rack 7, nivel 3, tarima 2. Dos: doble confirmación; el montacarguista escanea la etiqueta de la tarima, que ya existe, y la etiqueta de la posición. Si no hay dos lecturas, el movimiento no cuenta. Eso ataca directamente la causa de las tarimas perdidas. Tres: un portal RFID en la puerta de cada cámara, que registra cuándo entra o sale una tarima aunque alguien olvide escanear. Y cuatro: conteo dirigido; en lugar de contar todo, se cuenta primero donde es más probable el error. Todo corre en un servidor dentro de la planta, sigue funcionando si se cae internet y está diseñado para conectarse con Odoo; esa conexión la dejamos como diseño porque no tuvimos acceso.

### 8. Cómo funciona UbicaJC (video)  ·  0:50

**Objetivo:** Mostrar el ciclo escaneo → portal → rack → mapa.  
**Señalar:** Lectura A antes que B; “Tarima + posición”.  
**Transición:** “Esto es animación; ahora el prototipo real.”

(Iniciar el video: animación del funcionamiento propuesto, 50 segundos.) Así funciona UbicaJC desde que la tarima sale de embalaje. Uno: el montacarguista escanea la etiqueta master y UbicaJC le asigna lugar según cámara, espacio libre y caducidad: aquí, cámara C3A, rack 07, nivel 3. Dos: al cruzar la puerta, el portal RFID lee primero la zona de afuera y luego la de adentro; el servidor valida el orden, descarta lecturas duplicadas y registra una entrada. Ojo: el RFID no es un GPS; el portal no sabe en qué rack quedó la tarima. Tres: por nivel caben tres tarimas; la acomoda al frente y escanea la etiqueta de la posición. Con la master y la posición, el movimiento queda confirmado. Cuatro: la posición aparece ocupada en el mapa. Si la tarima no aparece donde dice el sistema, esa posición se manda a conteo. Es una animación del proceso propuesto; la lectura física del RFID en frío se valida en el piloto.

### 9. Lo que ya funciona  ·  1:00

**Objetivo:** Mostrar el prototipo y su nivel real de validación.  
**Señalar:** Buscar, acomodar con doble escaneo, “No encontrado”, sin internet.  
**Transición:** “¿Y cuánto ayudaría? Lo simulamos.”

Para validar la propuesta antes de comprar infraestructura industrial, desarrollamos un entorno de simulación que reproduce eventos de movimiento de inventario y evalúa la respuesta del sistema. La siguiente etapa es validar la lectura física del RFID en las instalaciones de Carnes JC. DEMO EN VIVO (45 s, prototipo con datos sintéticos): 1) buscar una tarima y mostrar su posición; 2) acomodar con doble escaneo: master y posición; 3) mostrar una ubicación fantasma: la búsqueda dice No encontrado y la posición se manda a conteo; 4) mostrar que sin internet sigue operando. Si falla la demo, seguir con esta lámina. — Esto no es solo una idea: ya funciona en software. La app del operador está organizada por tareas: buscar, acomodar, surtir por caducidad y verificar; funciona en computadora y en la terminal de mano. Debajo hay un puente local que recibe los eventos del portal, valida cada uno, descarta los duplicados, los guarda en una base de datos y los avisa en vivo a la pantalla. El firmware del portal para ESP32 compila automáticamente en cada cambio, y tenemos una simulación de toda la planta con su vista 3D. Todo esto tiene más de cien pruebas automáticas. Lo que todavía no hay es equipo instalado en la planta: el inventario es sintético. Si hay tiempo, abrimos la app en vivo y buscamos una tarima.

### 10. El día simulado, en números  ·  0:45

**Objetivo:** Presentar resultados simulados con sus supuestos.  
**Señalar:** 39.9 → 1.5 min y el supuesto del 90 %.  
**Transición:** “¿Y la IA?”

En números, promediando 60 días simulados: la búsqueda de tarimas baja de casi 40 minutos al día a minuto y medio; las capturas por canal bajan de tres a una; el canal en recepción, contando la fila, pasa de 32 a 24 minutos, y la carga de un camión baja de 29 a 25 minutos. Quiero ser muy claro: esto es simulado, con supuestos que declaramos en el reporte. Y supone que el escaneo se cumple 90 por ciento de las veces; si se cumple solo la mitad, la búsqueda queda en 26 minutos con doble escaneo y en 7 con el portal. Por eso proponemos medirlo.

### 11. Primero la regla; la IA se gana su lugar  ·  0:35

**Objetivo:** Mostrar que se eligió el método por evidencia, no por moda.  
**Señalar:** La regla con portal (18.5) supera a la IA (20.5).  
**Transición:** “¿Cuánto cuesta probarlo?”

También construimos un modelo de análisis para decidir qué posiciones contar cada día. Comparamos cinco formas con el mismo esfuerzo, diez posiciones diarias. Contando al azar quedan 47 ubicaciones fantasma por día. Un modelo de inteligencia artificial, Isolation Forest, baja a 30. Pero una regla sencilla de supervisor, como contar primero donde hubo reportes de no encontrado o capturas tecleadas, baja a 28, y con el portal baja a 18.5, mejor que la IA con portal. Podríamos haber vendido la IA como la estrella, pero los datos dicen otra cosa: empezamos con la regla, que cualquiera entiende, y la IA solo entra si con datos reales demuestra que agrega valor. Y lo decimos claro: el experimento es sintético y circular, sirve para elegir el método, no para prometer resultados.

### 12. Viabilidad: se mide en proporción de su operación  ·  0:30

**Objetivo:** Mostrar la viabilidad en proporción de su operación, sin pesos.  
**Señalar:** −96 % y “Carnes JC convierte a pesos con sus costos”.  
**Transición:** “¿Y quién lo mantiene?”

¿Es viable? Preferimos hablar en proporción de su operación, porque los pesos dependen de sus costos reales, que nosotros no conocemos. En el modelo, el tiempo de montacargas buscando tarimas baja 96 %, suponiendo que el escaneo se cumple el 90 % de las veces; si se cumple menos, el ahorro es menor, y por eso el piloto lo mide. Las capturas a mano por canal bajan 67 % y la carga de un camión 14 %. La inversión inicial es solo el equipo básico de una cámara, y el portal UHF no se compra hasta que el ensayo demuestre que funciona en frío. Carnes JC convierte esos porcentajes a pesos con sus propios costos; el piloto le da los porcentajes medidos.

### 13. Cada pieza se mantiene o se cambia por separado  ·  0:30

**Objetivo:** Responder mantenimiento y continuidad antes de que lo pregunten.  
**Señalar:** Columna “Si falla”.  
**Transición:** “Por eso proponemos ir paso a paso.”

Una pregunta natural de cualquier planta es: ¿y quién lo mantiene? UbicaJC es modular. Las etiquetas pasivas no tienen batería; se cambia solo la que se daña, y mientras tanto la tarima se confirma con su código de barras. Los lectores necesitan inspección y limpieza; si uno falla, la operación sigue con doble escaneo. El servidor está en la planta, con respaldos y respaldo de energía, así que sin internet sigue funcionando. Si la IA se equivoca, la regla de supervisor sigue operando. Y entregamos código, manuales y capacitación a Sistemas, para que la empresa no dependa de nosotros. No damos años de vida útil: eso sale de las fichas del equipo que se elija.

### 14. Cuatro semanas en una cámara  ·  0:40

**Objetivo:** Dar la ruta de implementación y los criterios de aceptación.  
**Señalar:** Semana 1 solo mide; metas propuestas, no logradas.  
**Transición:** “Para cerrar…”

Lo que proponemos es un piloto corto y controlado: cuatro semanas en una sola cámara. La primera semana no cambiamos nada: medimos. Cronometramos veinte búsquedas, auditamos treinta ubicaciones al azar y contamos las tarimas no encontradas. Ese es el número que hoy nadie tiene. En la segunda y tercera semana operamos en paralelo: etiquetas de posición, doble escaneo y un portal de prueba en una cortina, pero el sistema actual sigue siendo el oficial; nadie pierde nada. Y en la cuarta semana se decide con números: escalar, ajustar o detener. Las metas son las de nuestro anteproyecto: bajar a la mitad el tiempo de localización, 97 por ciento de ubicaciones correctas y que el portal lea al menos el 99 por ciento de las pasadas antes de comprar uno para cada cámara.

### 15. UbicaJC · Cada tarima en su lugar  ·  0:35

**Objetivo:** Cerrar con la idea central y el lema.  
**Señalar:** UbicaJC — Cada tarima en su lugar.  
**Transición:** —

Nuestra propuesta no consiste simplemente en incorporar RFID o inteligencia artificial a Carnes JC. Consiste en resolver una problemática operativa con una solución diseñada para sus necesidades, considerando el entorno industrial, los recursos existentes, los costos y la continuidad operativa. Los resultados de simulación respaldan el potencial de la propuesta, y el prototipo permite demostrar su lógica de funcionamiento. Por eso consideramos que UbicaJC es una alternativa técnicamente fundamentada, escalable y con potencial de generar mejoras medibles en la gestión de inventarios de Carnes JC. UbicaJC: cada tarima en su lugar. Gracias.


## 5. Preguntas difíciles del jurado

| Pregunta | Respuesta recomendada |
|---|---|
| ¿Por qué RFID y no QR? | QR y código de barras sí los usamos: confirman la posición en el rack. Pero dependen de que alguien escanee. El RFID en la puerta deja evidencia de cada cruce sin que nadie haga nada; por eso combinamos. |
| ¿Por qué no mejorar Odoo directamente? | Odoo sigue siendo la fuente de producto, lote y caducidad. Lo que falta es el evento físico de movimiento y su confirmación; UbicaJC lo genera y se integra. Sistemas decide quién escribe la ubicación oficial. |
| ¿Por qué no UWB? | Da posición continua, pero requiere batería en cada tarima y antenas en toda la cámara a −18 °C. Es más costo y mantenimiento de lo que el problema pide. |
| ¿Qué precisión tiene? ¿Cómo saben dónde está la tarima? | La posición se confirma escaneando la etiqueta del rack: es exacta a nivel de posición. El portal solo dice si entró o salió de la cámara; no es un GPS. |
| ¿Y si una etiqueta no se lee? | Si el portal lee solo una zona, el cruce no se adivina: va a revisión. La tarima siempre se puede confirmar con su código de barras. En el Monte Carlo, con 90 % de lectura por antena, 0 % quedó al revés y 18 % fue a revisión. |
| ¿RFID en frío, con agua y metal? | El agua y el metal afectan la lectura UHF. No lo hemos medido: por eso el piloto incluye un ensayo en una cortina antes de comprar el portal. |
| ¿Cómo evitan lecturas duplicadas? | El puente descarta la misma etiqueta dentro de 3 segundos y decide la dirección solo si A y B llegan dentro de 2 segundos. Está probado con pruebas automáticas de software. |
| ¿Cómo detectan movimientos incorrectos? | Sin las dos lecturas (master y posición) no hay movimiento. Si alguien busca y no encuentra, la posición se manda a conteo. |
| ¿Si se cae internet o falla un lector? | El servidor está en la planta: sigue funcionando sin internet y sincroniza al volver. Si falla un lector, la operación sigue con doble escaneo. |
| ¿Sin electricidad? | El presupuesto del piloto incluye respaldo de energía para el servidor. Si cae toda la planta, se registra con escaneo al volver y se audita. |
| ¿Cada cuánto se cambia el RFID? ¿Cuánto dura? | Las etiquetas pasivas no tienen batería; se cambian cuando se dañan. La vida útil la fija la ficha del modelo que se elija; no damos una cifra sin esa ficha. |
| ¿Cuánto cuesta mantenerlo? | Etiquetas de reposición, limpieza e inspección de lectores y el tiempo de Sistemas. El costo real se mide en el piloto, con sus tarifas. |
| ¿Costo real? ¿Recuperación? | Hablamos en porcentajes de su operación porque los pesos dependen de sus costos reales: −96 % de búsqueda en el modelo, −67 % de capturas, −14 % en la carga. El piloto es solo equipo básico de una cámara (el desglose en pesos del anteproyecto está en el reporte) y el portal UHF se compra después del ensayo. No damos retorno de inversión: Finanzas lo calcula con los porcentajes medidos en el piloto. |
| ¿Qué hace la IA? ¿Por qué usarla si una regla funciona? | Prioriza qué posiciones contar. En nuestro experimento la regla de supervisor fue mejor, así que empezamos con la regla. La IA entra solo si demuestra valor con datos reales. |
| ¿Si la IA se equivoca? | Solo sugiere qué contar; no mueve inventario. La regla sigue operando y una persona confirma. |
| ¿Qué es real y qué es simulado? | Real: el software, sus pruebas automáticas y el firmware que compila. Simulado: los tiempos y la comparación de métodos. Propuesto: el portal UHF en planta y las metas del piloto. |
| ¿Cómo validaron sin hardware? | Con simulación de eventos discretos, Monte Carlo del portal y el puente procesando eventos simulados. La lectura física del RFID es la siguiente etapa. |
| ¿Qué falta para implementarlo? | Ensayo RFID en frío, etiquetas de posición, servidor local, acceso de lectura a Odoo y el piloto de cuatro semanas. |
| ¿Qué pasa cuando ustedes se vayan? | Se entrega código, documentación, manuales y capacitación a Sistemas. Es software estándar en un servidor local. |
| ¿Cómo se protege la información? | Corre en la red interna de la planta, con respaldos. Los permisos por usuario se definen con Sistemas en el piloto, y Odoo se lee sin escribir. |
| ¿Cómo se escala a otras cámaras? | Igual que el piloto: etiquetas de posición y, si el ensayo lo justifica, un portal por puerta. Se escala solo si se cumplen las metas. |
| ¿Principales limitaciones? | No hay mediciones en planta: las cifras son simuladas. No se ha medido RFID en frío. La distribución de racks es nuestra interpretación del plano. |
| ¿Por qué es adecuada para Carnes JC? | Usa lo que ya existe (master con código de barras, Odoo), ataca la causa raíz, cuesta poco probarla y se decide con números. |

## 6. Qué es implementado, simulado y propuesto

- **Implementado:** app del operador (buscar, acomodar, surtir por caducidad, verificar), puente local que valida eventos y descarta duplicados, firmware ESP32 que compila, simulación 3D, más de 100 pruebas automáticas. Con datos sintéticos; no está conectado a la planta ni a Odoo.
- **Simulado:** tiempos de búsqueda y carga (SimPy, 60 réplicas), Monte Carlo del portal, comparación regla contra IA (30 corridas de 90 días, sintético).
- **Propuesto:** portal UHF en planta, integración con Odoo, metas del piloto.

## 7. Limitaciones y pendientes

- Los videos son recreaciones animadas, no grabaciones de la planta.
- No hay grabación de respaldo de la demo en vivo: si falla, usar la lámina «Lo que ya funciona» y la animación.
- La comparación de tecnologías es cualitativa; el reporte no tiene una matriz ponderada.
- La vida útil de etiquetas y lectores no se cita: depende del modelo que se elija.
