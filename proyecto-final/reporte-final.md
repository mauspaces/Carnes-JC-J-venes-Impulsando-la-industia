# PROYECTO FINAL

**Proyecto:** UbicaJC: trazabilidad y ubicación de tarimas en las cámaras de Carnes JC
**Reto:** Gestión y Administración de Inventarios · Jóvenes Impulsando la Industria 2026
**Institución:** Instituto Tecnológico de Hermosillo (TecNM)
**Integrantes:** Héctor Rafael Esquer Camacho · Mauro Acuña Olivarria · Francisco Efraín Pazos Quintero
**Asesor:** Jesús Renato Montoya Morales
**Lema:** «Tradición trazable: cada tarima en su lugar»

> Proyecto de diseño y validación experimental. Las cifras de simulación no son mediciones industriales; las metas y costos son propuestas sujetas a validación de Carnes JC.

**Resumen.** UbicaJC propone complementar el sistema de inventario de Carnes JC mediante verificación física de tarimas, eventos RFID, conteo dirigido y simulación de decisiones. A partir de tres visitas se identificaron riesgos de discrepancia entre ubicación registrada y física; su incidencia real no se midió. Se desarrollaron un prototipo web, un puente local de eventos con SQLite, un simulador de planta y un laboratorio de decisiones. En la simulación de 60 réplicas por escenario, la búsqueda diaria disminuyó de 39.9 a 1.5 min con la alternativa RFID, bajo supuestos explícitos. En otro experimento de 30 corridas sintéticas, una regla de supervisor con RFID redujo las ubicaciones fantasma de 47.1 a 18.5 por día; Isolation Forest con RFID obtuvo 20.5. La evaluación identificó además el costo operativo del surtido por caducidad (FEFO). Se propone un piloto de cuatro semanas con criterios de aceptación, control de riesgos y evaluación económica. Los resultados no constituyen mediciones industriales ni beneficios garantizados.

**Palabras clave.** trazabilidad, RFID, cadena de frío, simulación de eventos discretos, inventario, FEFO.

## Introducción

Carnes JC realiza operaciones de procesamiento, almacenamiento frigorífico y distribución de productos cárnicos en Hermosillo, Sonora. En esta operación, identificar el producto, su lote y su ubicación física facilita la preparación de pedidos, la rotación por caducidad y la trazabilidad. La solución propuesta se concentra en la continuidad de esa información entre embalaje y almacenamiento.

En el reto que plantearon, la empresa nos preguntó cómo mejorar la identificación, ubicación y gestión del inventario para hacer más eficiente la operación de los almacenes. Este proyecto responde a esa pregunta en las seis cámaras de conservación, donde el personal reportó discrepancias entre la ubicación registrada y la ubicación física.

Presentamos UbicaJC, un sistema que asigna una dirección a cada posición de rack, obliga a confirmar cada movimiento de tarima, sugiere dónde acomodar según la fecha de caducidad y propone registrar evidencia de cruces mediante RFID en la cortina de cada cámara. Lo acompañamos con una simulación de la operación y con un modelo de análisis de datos, que sirven para estimar el efecto de la propuesta y para decidir cómo validarla en un piloto.

El diagnóstico se fundamentó en visitas a planta, información proporcionada por el personal y revisión documental. Al no contar con una línea base instrumentada, se recurrió a simulación para estudiar el comportamiento de las alternativas bajo condiciones definidas. Los resultados se interpretan dentro de ese alcance.

## Descripción del problema y justificación

### Levantamiento y observaciones de campo

El equipo asistió a tres visitas descritas: Mauro participó como representante en la primera, los tres integrantes asistieron a la segunda y Mauro sostuvo el diálogo técnico de la tercera con personal de Logística y Sistemas. Una cuarta visita se recuerda como posible, sin asistencia confirmada. Seguimos el recorrido desde recepción hasta las cámaras.

- **Recepción.** El personal informó alrededor de 120 canales al día. Se observó captura en Odoo y en una hoja física; también había una ventana de Excel abierta, pero no se confirmó su uso. No se observó escáner en esa visita; se desconoce si las etiquetas de recepción incorporan un código aprovechable.
- **Corte, vacío y embalaje.** Las cajas se etiquetan, se arma la tarima y se emplaya. La tarima lleva una etiqueta master con código de barras. El montacarguista ya usa una pistola para leerla.
- **Cámaras.** Según el plano de la planta, son seis: C1 (congelado nacional), C3A, C3B y C4 (conservación de congelado), C2 (fresco nacional) y C5 (conservación de fresco). Las de congelado trabajan alrededor de -18 °C. Tienen 16 o 32 racks de cinco niveles y, según nos explicaron, caben tres tarimas por nivel; capacidad efectiva y dimensiones pendientes de confirmar. Hay dos montacargas por turno.
- **El sistema de ubicaciones.** Durante la primera visita se describió un software denominado Zorro, respecto al cual el personal reportó dependencia de internet. No se verificó técnicamente su integración con Odoo ni su comportamiento ante una interrupción.

![Fig. 1. Representación tridimensional conceptual de la planta, trazada a partir del plano: canaleras (02), corte y vacío, embalaje, valor agregado, andén (07) y las seis cámaras. La distribución de racks se interpreta del plano compartido por el equipo (144 racks, 720 niveles); pendiente confirmación de Carnes JC. El prototipo representa niveles, no las tres posiciones individuales por nivel.](figuras3d/layout-3d.png)

En la segunda visita se presentó una nueva plataforma interna; en la tercera se observó su vista 3D y su alcance en varias áreas. No conocemos la fecha de implantación ni el estado de todas sus funciones. Esta evolución cambia el alcance de nuestra propuesta: resulta prioritario complementar capacidades existentes en lugar de replicarlas. Se propone complementar esa plataforma mediante evidencia de cruces RFID, conciliación de discrepancias y evaluación de alternativas logísticas. La cobertura funcional del sistema existente deberá confirmarse con Sistemas antes de integrar componentes.

### El problema

En las cámaras, la tarima llega identificada pero su ubicación depende de que alguien la registre en el momento. Cuando una tarima se mueve o sale sin registrarse, el sistema sigue indicando un lugar donde ya no está. Esta situación, que el personal nos confirmó que ocurre, produce:

1. Búsquedas largas en pasillos a bajas temperaturas.
2. Riesgo de que un lote caduque o de embarcar uno distinto al que correspondía, si una discrepancia impide localizar el lote correspondiente. No se verificó la política real de surtido por caducidad (FEFO).
3. Posible retrabajo por captura repetida y dificultades de continuidad ante interrupciones de red.
4. Riesgo de perder la trazabilidad de la ubicación física, aun cuando el lote esté correctamente identificado.

Las hipótesis de causa son omisión de registros de movimiento, errores de captura, falta de confirmación cruzada entre tarima y ubicación y dependencia de la conectividad. Se observaron códigos de rack y lectores existentes; su cobertura, uniformidad y obligatoriedad de uso no se auditaron. La incidencia de cada causa deberá verificarse mediante observación y conteos físicos.

### Justificación

La inexactitud de los registros de inventario no es exclusiva de esta empresa. DeHoratius y Raman revisaron cerca de 370,000 registros de 37 tiendas de un minorista y encontraron que el 65% no coincidía con la existencia física [1]. En una operación frigorífica, la discrepancia puede afectar también la rotación por caducidad; la magnitud económica local debe medirse.

Un caso cercano al nuestro es Eskimo Cold Storage, un almacén de congelados en Estados Unidos que instaló lectores RFID en la entrada de 20 pasillos y etiqueta las tarimas de sus dos clientes principales. Según la empresa, el sistema costó unos 100,000 dólares y unos cuatro meses después de instalarse ya había ahorrado esa cantidad, sobre todo en horas de búsqueda de tarimas perdidas [2]. Las cifras las dio la propia empresa, sin una auditoría independiente.

Resolver estas discrepancias podría reducir búsquedas y retrabajos, mejorar la trazabilidad y favorecer una rotación oportuna. Su efecto sobre merma y exposición al frío debe verificarse.

### Antecedentes técnicos y estado del arte

**Exactitud de inventario y conteo dirigido.** La literatura sobre operaciones de almacén distingue recepción, almacenamiento, preparación de pedidos y expedición [29]. Las decisiones de asignación de ubicaciones y rutas afectan el tiempo de preparación [8]. Kök y Shang estudian políticas de inspección y reposición bajo registros inexactos, mostrando por qué importa seleccionar cuándo verificar físicamente el inventario [9]. Esto fundamenta comparar conteo aleatorio, reglas de supervisión y detección de anomalías con el mismo presupuesto diario; los resultados externos no fijan la tasa de discrepancias de Carnes JC.

**Trazabilidad alimentaria e interoperabilidad.** ISO 22005 establece principios de diseño de sistemas de trazabilidad alimentaria [10]; la NOM-251-SSA1-2009 aporta el marco mexicano de prácticas de higiene [11]. La guía GS1 de carne y aves contempla identificar unidades logísticas mediante SSCC [12], mientras EPCIS permite representar eventos de visibilidad interoperables [13]. UbicaJC conserva la master existente y propone mapear identidad, lugar y evento a un estándar, sin afirmar que la etiqueta actual cumpla GS1 ni que el prototipo esté certificado.

**Captura de evidencia física en frío.** Los trabajos de Laniel y colaboradores examinan el efecto de la carga y de la ubicación de antenas sobre la lectura RFID en contenedores refrigerados [5], [16]. El MFRC522 es un lector HF de corto alcance [14]; el protocolo UHF EPC Gen2 corresponde a una alternativa de alcance industrial [15]. Por ello se separa la demostración electrónica del diseño industrial y se plantea un ensayo de campo con etiquetas, orientación y zonas de lectura. La lectura de una etiqueta no equivale a confirmar su rack ni su temperatura interna.

**Brecha de aplicación.** Odoo ya ofrece ubicaciones, políticas de acomodo y FEFO [3], [4], [26]. Por tanto, un mapa digital o FEFO por sí solos no constituyen nuestra innovación. El valor diferencial propuesto es combinar evidencia de cruces, conciliación física, selección de conteos por riesgo y evaluación de alternativas con restricciones de calidad, en coordinación con la plataforma actual de Carnes JC.

## Objetivo

### Objetivo general
Diseñar y validar mediante simulación un sistema de ubicación y trazabilidad de tarimas para las cámaras de Carnes JC, que complemente la plataforma actual, y definir un piloto medible para comprobarlo en la operación.

### Objetivos específicos
1. Documentar el flujo de la planta, desde la recepción hasta las cámaras, y sus puntos de pérdida de información.
2. Diseñar una codificación única de las posiciones de rack y un procedimiento de doble confirmación de cada movimiento.
3. Proponer un portal RFID en la cortina de cada cámara, compatible con el frío, y definir cómo se mide su desempeño.
4. Simular la operación actual y la propuesta, con supuestos declarados, para estimar el efecto en tiempo de localización, ubicaciones erróneas y cuellos de botella.
5. Construir un modelo de análisis de datos para detectar anomalías de inventario y alertar sobre lotes próximos a caducar.
6. Entregar un plan de piloto con indicadores, un análisis de costos y una ruta de escalamiento a las seis cámaras.

## Alcance

**Incluye:** el diagnóstico de la planta con base en nuestras visitas y en el plano de la empresa; el diseño de UbicaJC; un prototipo web con datos simulados; el contrato de eventos y un puente local para un portal RFID, con simulador; la simulación de la operación; el modelo de análisis; el análisis de costos y el plan de piloto.

**No incluye:** la instalación en las cámaras, mediciones propias en la planta, cambios en Odoo ni en el sistema actual de la empresa, ni resultados de un piloto. Lo que reportamos como resultado es **simulado** y se identifica así. La conexión con Odoo se presenta como diseño, porque no tuvimos acceso.

## Desarrollo del proyecto

### Cómo trabajamos
Seguimos las etapas del taller del programa (planeación, programación, ejecución, control, cierre y sostenimiento). En la práctica: visitamos la planta para entender el proceso, levantamos el diagnóstico, diseñamos UbicaJC, construimos un prototipo web y un puente local para un portal RFID, modelamos la operación en una simulación y definimos cómo se validaría en un piloto. Los cambios que tuvo el plan (menos visitas de las previstas y la nueva plataforma de la empresa) están en el Anexo E.

**Participación del equipo.** Mauro Acuña Olivarria representó al equipo en las visitas, levantó el diagnóstico, coordinó el plan y fue responsable del prototipo web, del reporte y de la presentación. Héctor Rafael Esquer Camacho programó el contrato de eventos del portal RFID, el puente local que valida los eventos, descarta duplicados, los guarda en SQLite y los envía en vivo al prototipo, y el simulador del portal con sus pruebas; además construyó la primera versión del modelo de análisis con datos sintéticos, diseñó la conexión con Odoo (Anexo J) y verificó las citas contra sus fuentes. Francisco Efraín Pazos Quintero desarrolló el módulo de pasarela RFID/IoT del prototipo, que recibe lecturas de etiquetas y telemetría de prueba de temperatura, humedad y apertura de puerta por cámara, con su documentación.

### Recursos, control de cambios y entregables

El anteproyecto estimó 315 horas disponibles para tres integrantes durante siete semanas, 268 horas programadas y 47 de reserva. Son horas planeadas, no registradas. La falta de acceso a un ambiente de operación y la nueva plataforma motivaron una adaptación: se mantuvieron el objetivo de trazabilidad y las metas originales como criterios de piloto, sustituyendo la implantación por una validación experimental. La bitácora, control de cambios y programación de referencia están en los anexos D–F; no se asigna un PPC histórico sin evidencia.

**Tabla I.** Correspondencia de objetivos con entregables y estado de verificación.

| Objetivo | Evidencia de la revisión | Estado |
|---|---|---|
| 1. Diagnóstico | Visitas, mapa de proceso, registro de supuestos | Cualitativo; sin línea base medida |
| 2. Ubicación | Prototipo web y pruebas de movimientos | Demostración con inventario sintético |
| 3. RFID | Puente, contrato, firmware compilado y simulador | Verificación de software; ensayo físico pendiente |
| 4. Simulación | SimPy, sensibilidad, gemelo digital y video | Resultados reproducibles; calibración pendiente |
| 5. Analítica | Comparación de cinco estrategias y contrato de datos del piloto | Evaluación sintética; validación real pendiente |
| 6. Viabilidad | Laboratorio de decisiones, protocolo y análisis financiero | Diseño; costos y resultados por confirmar |

### Propuesta de mejora: UbicaJC

UbicaJC no sustituye a Odoo ni a la plataforma nueva de sistemas; es una capa de ubicación y trazabilidad por tarima, diseñada para complementar las capacidades existentes con verificación física y análisis de decisiones, sin afirmar ausencia de funciones que no se auditaron. Tiene seis partes.

1. **Código por posición.** Cada lugar de rack tiene un código único (por ejemplo, C3A-R07-N3-P02: cámara, rack, nivel y posición de tarima; el prototipo actual identifica hasta rack y nivel). Con 16 racks de 5 niveles y 3 tarimas por nivel, una cámara chica tendría 240 plazas y una de 32 racks, 480. La configuración interpretada del plano suma 144 racks, 720 niveles y 2,160 plazas teóricas; la capacidad efectiva debe confirmarse. El demostrador de inventario representa una tarima por nivel, mientras que la simulación representa las tres plazas.
2. **Doble confirmación.** El procedimiento propuesto exige confirmar entradas, salidas y cambios de ubicación mediante lectura de la etiqueta master y la posición correspondiente; el portal añade evidencia de cruce. Sin las dos lecturas, el movimiento no se da por registrado. Esto ataca la causa de las ubicaciones fantasma.
3. **Acomodo y salida por caducidad (FEFO).** El sistema sugiere dónde acomodar según el tipo de cámara, el espacio libre y la fecha de caducidad, y al sacar indica qué tarima debe salir primero. Odoo 19 documenta FEFO conforme a la fecha de retirada asignada al lote [3], que puede anticiparse a su caducidad. El demostrador ordena por fecha de caducidad simulada; antes de integrarlo, Calidad y Sistemas deberán establecer la correspondencia entre ambos campos, incluyendo excepciones y bloqueos. Las reglas de acomodo documentadas por Odoo contemplan criterios por producto, categoría y tipo de paquete [4]; se comprobará su configuración efectiva antes de proponer cambios.
4. **Portal RFID en la cortina de cada cámara.** Un portal industrial, sujeto a validación de cobertura y dirección de paso, registraría los cruces de tarimas, de modo que el registro no dependa de que alguien se acuerde de escanear. El personal de Sistemas mencionó que evaluaba etiquetas RFID resistentes al frío; no se verificó una instalación operativa ni se auditó su plataforma. Se propone que el portal lea la etiqueta pegada **por fuera del emplaye**, porque el agua y el hielo del producto reducen la lectura: un estudio de etiquetas RFID de temperatura a 915 MHz en un contenedor marítimo refrigerado reportó lectura de 41/42 etiquetas en carga de frijoles enlatados, 26/42 en carne fresca y 24/42 en pan congelado (97.6%, 61.9% y 57.1%, respectivamente) [5]. Ese montaje no representa un portal de cortina con etiquetas UHF pasivas; las cifras ilustran el efecto de la carga sobre la propagación, no una tasa de lectura esperada para UbicaJC. Por eso lo proponemos con un piloto que mida la tasa de lectura real, y con el código de barras como respaldo. Para el prototipo definimos un contrato de eventos entre el portal (ESP32) y un puente local con SQLite, simulador y pruebas automáticas (Anexo A). El RC522 de corto alcance es demostrativo, no una solución UHF industrial. En un Monte Carlo de dirección con probabilidad de lectura de 90% por antena, la alternancia de una antena generó 24.9% de cruces invertidos sin aviso; dos antenas dieron 0% invertidos y 18% a revisión bajo los supuestos del modelo. Recomendamos dos zonas de lectura y verificación física de toda dirección ambigua; no se ha validado en planta.
5. **Conteo cíclico dirigido.** Cuando alguien reporta que una tarima "no está", la posición queda en verificación y se programa un conteo. Los conteos se priorizan por riesgo (posiciones con más movimientos y más tiempo sin revisar). El personal de Logística mencionó los conteos cíclicos; su procedimiento, frecuencia y criterios de cierre deben confirmarse.
6. **Funcionamiento sin internet y conexión con Odoo.** Se propone que el sistema corra en un servidor dentro de la planta y sincronice con Odoo cuando hay red. La arquitectura separa adquisición de eventos, registro persistente, revisión de discrepancias y conciliación ERP. Un cruce RFID ambiguo nunca autoriza por sí solo un movimiento; la recuperación tras pérdida de alimentación del firmware y la autenticación de la red local son requisitos de implantación. El puente actual registra eventos localmente mediante transacciones SQLite con registro WAL [17]; el inventario del navegador y la sincronización ERP son simulados. El uso industrial exige segmentación de red, autenticación, mínimos privilegios, respaldo y recuperación verificable, siguiendo como referencia la guía de seguridad OT de NIST [18]. La documentación JSON-2 y RPC de Odoo [7], [27] orienta el diseño. JSON-2 se introdujo en la versión 19 y las interfaces RPC anteriores tienen un calendario de retirada; el acceso externo depende de la modalidad de Odoo. Antes de programar el conector se deberá confirmar versión, modalidad, permisos, campos y mecanismo de integración autorizado por Sistemas. No se presupone disponibilidad de la API. Se propone conservar Odoo como fuente de producto, lote y caducidad. Sistemas deberá designar una única autoridad para la ubicación y la escritura de movimientos: la plataforma actual o UbicaJC, no ambas. La integración propuesta representa posiciones como ubicaciones, tarimas como paquetes y movimientos confirmados como transferencias internas, con una clave de idempotencia verificable. No tuvimos acceso, así que se presenta como diseño, con una implantación por fases que empieza en solo lectura sobre una copia de prueba (Anexo J).

**Experiencia de operación y aprendizaje en el puesto.** UbicaJC se concibe como una plataforma integral con acceso según la tarea: buscar, acomodar, surtir, mover, verificar y consultar cámaras. En el demostrador, la pantalla inicial reúne las seis funciones, permite buscar mediante un lector que actúe como teclado y presenta instrucciones por contexto. Los indicadores y el laboratorio de escenarios quedan separados de la operación cotidiana; los controles de práctica se distinguen de las tareas normales. La ayuda contiene secuencias cortas y cuatro situaciones interactivas sin modificar el inventario. Se busca reducir la dependencia de capacitación extensa mediante lenguaje operativo, códigos visibles, retroalimentación y prevención de errores, sin sustituir la formación obligatoria en seguridad, cadena de frío ni procedimientos de Calidad. La interfaz incorpora acceso local de demostración y cierre de sesión; las credenciales de prueba son públicas y el control se ejecuta en el navegador, por lo que no constituye una barrera de seguridad. La selección de usuario es simulada y no equivale a permisos reales. Para el piloto se requiere autenticación del lado servidor, cuentas individuales, autorización por rol, registros de auditoría y gestión segura de credenciales; no se emplearán las credenciales del demostrador. La facilidad de aprendizaje constituye una hipótesis de diseño, no un resultado medido. La edición operativa incorpora un filtro de incidencias por cámara, master o posición, un resumen de pendientes de la sesión, accesos directos, validación de etiquetas y avisos para órdenes con faltantes; impide sustituir silenciosamente una orden activa y permite reportar una ausencia durante el surtido sin activar la práctica. El inventario continúa siendo sintético y local al navegador. Los movimientos se guardan al terminar la acción, con aviso visible si falla el almacenamiento; no se garantiza consistencia multiusuario. Para evaluar desempeño de interfaz se distingue el tiempo de consulta y ejecución local del tiempo físico de búsqueda, recorrido, manipulación y escaneo. La latencia mostrada en el prototipo mide ejecución JavaScript/DOM, no latencia de red ni renderizado completo. El piloto medirá ambos niveles por separado, con mediana y percentil 90 y equipo identificado.

**Analítica de discrepancias y caducidad.** Se compararon estrategias para priorizar qué posiciones contar cada día, incluyendo una regla de supervisor y un modelo experimental. Usa Isolation Forest [6], un método de aprendizaje automático que detecta registros fuera de lo común sin necesitar ejemplos etiquetados; eso importa porque en la planta no se sabe de antemano qué registros están mal. Revisa siete variables que el sistema ya registra: el tiempo que la tarima lleva sin moverse comparado con su producto, si ya salieron tarimas más nuevas del mismo producto (FEFO saltado), si el último movimiento se tecleó en vez de escanearse, si se acomodó de noche, cuánto esperó para acomodarse y los reportes de "no encontrado" en su posición y en su rack. Con el portal RFID se suma una regla, que no es IA: si el portal vio salir una tarima sin orden de surtido, esa posición se cuenta primero. Un segundo método estima las salidas por producto y señala tarimas cuyo tiempo esperado de espera supera la vida restante. No se trata de una red neuronal ni de una predicción garantizada.

**Implementación del algoritmo.** En `proyecto-final/ia/modelo.py` se implementa Isolation Forest en Python: cada árbol selecciona aleatoriamente una variable y un umbral de partición; la profundidad media necesaria para aislar una observación determina su puntaje. Se utilizaron 60 árboles por bosque, submuestras de hasta 256 registros y profundidad máxima de ocho niveles cuando la submuestra tiene 256 elementos. El puntaje s(x) = 2^(-E[h(x)]/c(m)) emplea la longitud media de aislamiento y la normalización por tamaño m de la submuestra. Un valor alto indica rareza estadística, no probabilidad calibrada de error. El código termina una rama si la variable elegida es constante, una simplificación de esta implementación. La regla de supervisor ordena lexicográficamente por reportes de posición en 14 días, captura manual, FEFO omitido y tiempo relativo sin movimiento; el portal da prioridad a las salidas sin registro. Se seleccionan diez posiciones por día, sin imponer un umbral de probabilidad. Las razones mostradas en el ejemplo se derivan de factores elevados respecto a la distribución, no constituyen atribuciones causales del bosque.

**Pronóstico de caducidad.** Para cada SKU se aplica suavizamiento exponencial a las últimas 30 observaciones diarias de salida registrada, con actualización r(t) = 0.3 y(t) + 0.7 r(t-1), inicializada en cero. Para la tarima situada en el lugar j de la cola ordenada por caducidad, se estima j/max(r, 0.05) días hasta su salida. Se genera una alerta si la vida restante está entre 0 y 10 días y es menor que esa espera estimada. Una alerta se considera anticipada si se emitió al menos siete días antes de vencer. El método utiliza salidas registradas, no demanda insatisfecha; una caída de ventas o una discrepancia de registro puede alterar el pronóstico. El operador no recibe una instrucción automática de despacho a partir de ese puntaje; Calidad debe autorizar excepciones.

**Diseño experimental.** Ante la ausencia de registros industriales, se compararon 30 semillas con 90 días **sintéticos** por corrida (30 de entrenamiento y 60 de prueba), 10 conteos diarios y errores inyectados (Anexo I). Azar: 47.1 ubicaciones fantasma/día y 2,320 búsquedas fallidas en 60 días; regla de supervisor: 28.1 y 579; regla + portal: 18.5 y 271; Isolation Forest: 30.2 y 743; modelo + portal: 20.5 y 415. La regla + portal detectó errores en 18.8% de conteos frente a 8.6% al azar. El modelo + portal dejó 2.0 fantasmas/día más que la regla + portal (IC 95%: +1.0 a +2.9). Recomendamos iniciar el piloto con la regla explicable y probar IA como segunda opinión; el experimento es circular porque inyecta errores usando las señales evaluadas. La alerta de caducidad anticipó cerca de 70% de la merma bajo las estrategias dirigidas, pero solo 10–12% de sus alertas terminó en merma; no prueba ahorro ni merma evitada. La utilidad de ambas herramientas debe medirse con datos reales. Para los pronósticos de salida se recomienda validación cronológica con ventanas de prueba posteriores al entrenamiento, comparación contra una referencia simple y reporte de errores y falsas alertas, de acuerdo con la metodología de evaluación temporal de Hyndman y Athanasopoulos [22]. No se reentrenará con el mismo periodo utilizado para evaluar.

**Arquitectura del portal y conciliación de eventos.** El demostrador emplea ESP32 y MFRC522 a 13.56 MHz, con lectura de proximidad [14]. El diseño industrial contempla un lector fijo UHF EPC Gen2 [15], dos zonas de lectura diferenciadas, etiquetas externas adecuadas al sustrato y al ambiente, sensor de puerta y sensor de temperatura ambiental. El gateway debe asociar el EPC con el master del inventario y enviar observaciones al puente mediante POST /api/lecturas; el demostrador ESP32 utiliza POST /api/eventos. Una secuencia exterior-interior constituye una entrada candidata, e interior-exterior una salida candidata. Una sola zona, dirección inferida, tag sin alta o conflicto de cámara requiere revisión; no autoriza la liberación de una plaza. El puente identifica los eventos mediante dispositivo, arranque y secuencia, almacena los aceptados en SQLite y distribuye las notificaciones mediante SSE. La marca de recepción es del servidor; no equivale a una hora de cruce medida independientemente. El sensor DS18B20 informa temperatura ambiental, no la temperatura interna de la carne. El montaje, potencia, cobertura, separación de zonas, grado de protección y material de etiqueta se definirán con el proveedor y Calidad. La documentación contractual y las pruebas de software están en los anexos A y K.

**Separación de parámetros RFID.** El modelo de planta supone una eficacia de lectura del 80%; el modelo de conteo emplea 85%, y el Monte Carlo de dirección utiliza 90% por antena como escenario ilustrativo. Corresponden a tres experimentos independientes y no a tres mediciones de un mismo portal. No procede trasladar la tasa de un experimento a otro ni inferir cobertura industrial a partir de ellos.

### Simulación de la planta
Construimos un modelo de eventos discretos mediante SimPy [21] de todo el flujo, desde la llegada modelada de dos camiones con 120 canales hasta el andén, con 6 cámaras y 2 montacargas. De los 120 canales sale la carga logística: con los supuestos del modelo (250 kg por canal, 70% de rendimiento y 800 kg por tarima) son unas 26 tarimas por día. Los tiempos de proceso y proporciones se parametrizaron según supuestos declarados en el Anexo B; **los resultados son simulados, no medidos**. Se modelan jornadas de 16 h durante 8 días, con 2 días de calentamiento y 60 réplicas por escenario. Los intervalos de confianza describen variabilidad del modelo, no incertidumbre sobre los parámetros reales de la planta. La ocupación inicial usa la relación L = λW de Little [19], donde L es el inventario medio, λ la tasa de entrada y W la estancia media, bajo condiciones estables. Se distingue la verificación del código de la validación con la operación real, conforme al enfoque metodológico de Sargent [20]: pruebas de consistencia y sensibilidad no sustituyen la calibración con datos industriales.

**Tabla II.** Escenarios acumulativos (promedio de 60 réplicas, supuestos del Anexo B).

| Indicador | Referencia modelada | + Escáner en recepción | + UbicaJC | + Portal RFID |
|---|---|---|---|---|
| Tiempo medio de un canal en recepción (min) | 32 | 24 | 24 | 24 |
| Capturas manuales por canal | 3 | 1 | 1 | 1 |
| Búsqueda de tarimas en cámaras (min por día) | 40 | 39 | 5 | 1.5 |
| Tiempo de carga de un camión (min) | 29 | 29 | 27 | 25 |

![Fig. 2. Escenarios acumulativos de la simulación (simulado).](simulacion/figuras/fig3_planta_escenarios.png)

**Interpretación experimental.** Se comparan cuatro escenarios acumulativos, no un diseño factorial completo. El escenario de referencia supone tres capturas manuales por canal y surtido por cercanía; ninguno de esos procedimientos quedó confirmado como política de planta. La sensibilidad separa FEFO del efecto de ubicación y escaneo. El 15% de discrepancias se introduce como probabilidad por salida, no como porcentaje medido de racks ocupados con error. Los resultados diarios se refieren a toda la planta modelada, mientras que el modelo de una cámara constituye un experimento distinto.

**Interpretación de los resultados y restricciones:**
- El escáner en recepción acorta el tiempo de un canal porque se apoya en la estimación del personal (capacidad +33%); hay que cronometrarlo.
- El efecto en las cámaras depende de cuántas ubicaciones fantasma haya. Con 5% de fantasmas se pierden 13 min de búsqueda por día; con 15%, unos 40, y con 30%, 78. **No sabemos cuál es el valor real**, y es lo primero que mediría el piloto.
- Separando los efectos, el costo principal del ciclo en el modelo no es el escaneo, sino el surtido por caducidad (FEFO) en lugar de por cercanía. Con 5% de fantasmas, la carga pasa de 21.5 a 19.8 min sin FEFO (18.9 con RFID), pero a 25.7 min con FEFO (24.6 con RFID). Con 15%, la variante RFID sin FEFO tarda 18.9 min, contra 24.8 con FEFO y 28.2 de referencia. Manteniendo FEFO, el cruce hacia una carga más rápida se ubica entre 12% y 15% sin portal y entre 8% y 10% con portal. No son umbrales industriales ni financieros medidos. Calidad debe validar el procedimiento actual; no se propone incumplir FEFO por ahorrar tiempo. Cuando el cumplimiento humano del escaneo baja, el RFID gana más: con 50% de cumplimiento, la búsqueda diaria es de 26 min con doble escaneo y de 7 con RFID (modelo de una cámara).
- Los montacargas no se saturan con unas 26 tarimas por día (12% de ocupación). En el modelo, lo más cargado son el corte y el vacío, pero esos tiempos son supuestos y no lo presentamos como hallazgo.

Con los eventos del modelo se construyó una **visualización tridimensional de la planta**: un archivo HTML que funciona sin internet y muestra, en pantalla dividida, el mismo día de operación "hoy" y con UbicaJC más portal RFID. La animación representa eventos y trayectorias del modelo, mediante una visualización conceptual de la planta (Fig. 3); no reproduce mediciones ni una transmisión de sensores de la planta. Entregamos también un video de 80 segundos con el recorrido.

![Fig. 3. Visualización 3D, mismo día simulado a las 18:20: a la izquierda, "hoy" ya acumula 35 min buscando tarimas y 360 capturas a mano; a la derecha, UbicaJC con portal RFID, sin búsquedas y con una captura por canal. Las tarimas rojas son las que entraron ese día (simulado).](figuras3d/comparacion-3d.png)

### Plan de piloto y validación
Proponemos un piloto de cuatro semanas en una cámara de congelado, elegida con Carnes JC. La cámara y el alcance de etiquetas se acuerdan según el flujo, la seguridad y la capacidad de obtener datos comparables.

- **Semana 1: línea base.** Se miden 20 búsquedas de tarimas (desde la solicitud hasta tenerla en la cortina), se auditan 30 ubicaciones elegidas al azar y se cuentan las "no encontradas" por turno.
- **Semanas 2 y 3: operación en paralelo con el sistema actual**, con etiquetas de posición, doble escaneo y portal RFID de prueba. El sistema actual sigue siendo el registro oficial.
- **Semana 4: medición y decisión.**

**Tabla III.** Indicadores del piloto.

| Indicador | Fórmula | Meta propuesta |
|---|---|---|
| Tiempo de localización | Promedio de 20 búsquedas, antes y durante | Reducir al menos 50% (a confirmar con la línea base) |
| Exactitud de ubicación | Ubicaciones correctas ÷ auditadas | 97% o más |
| No encontrado (M3) | Búsquedas fallidas ÷ búsquedas | ≤2%; conteo en el turno |
| Movimientos con doble confirmación (M4) | Confirmados ÷ observados | 100% |
| Continuidad local (M5) | Cortes superados ÷ realizados | 5 pruebas; 100% sin pérdida |
| Captura duplicada (M6) | Datos recapturados por movimiento | 0 |
| Surtido FEFO (M7) | Salidas FEFO o con excepción justificada ÷ salidas | 100% |
| Rastreo por lote (M8) | Tiempo para listar y confirmar tarimas | ≤30 min |
| Seguimiento (M9) | Tareas completadas ÷ programadas | ≥90% PPC semanal, futuro |

Las metas M1–M9 provienen del anteproyecto y se conservan como objetivos propuestos, no resultados obtenidos. Para el registro de exactitud se congelará un corte lógico del inventario, se seleccionarán posiciones ocupadas y vacías por estratos de cámara, turno y nivel, y se cotejarán master, posición y existencia física sin informar al verificador del puntaje de riesgo. Las diferencias se registrarán antes de conciliarlas. Se reportarán tamaño muestral, aciertos, fallos, intervalo de confianza y distribución por estrato; no se extrapolará la muestra de conteo dirigido a toda la población. Para M2, 30 ubicaciones constituyen una muestra exploratoria: incluso 30 aciertos no demuestran estadísticamente una exactitud poblacional de 97%. Se ampliará la muestra y se reportará incertidumbre antes de escalar. Para proporciones se propone utilizar intervalos de Wilson o binomiales exactos en lugar de depender solo de una aproximación normal [23].

**Ensayo RFID propuesto.** Se realizará un registro independiente de pasadas reales, con 200 por condición de producto y posición de etiqueta, comparando los eventos recibidos con la referencia. Criterios de aceptación propuestos: ≥99% de pasadas leídas, ≥95% de dirección correcta entre las leídas, cero direcciones invertidas sin revisión, ≤5% a revisión, ≤1% de lecturas falsas y latencia menor a 3 s. Se mide pérdida de eventos con números de secuencia y se prueba reinicio; una cola RAM no garantiza recuperación tras corte eléctrico. Con 200 pasadas por condición, aun sin fallos, el límite inferior binomial unilateral del 95% es aproximadamente 98.51%; por ello, el criterio puntual del 99% es una puerta exploratoria, no demostración estadística de ese desempeño. Para demostrar al menos 99% con ese límite unilateral y cero fallos se requieren al menos 299 pasadas independientes por condición. Se ampliará el ensayo según la variabilidad y la aprobación de Calidad; si las pasadas están correlacionadas, se considerará un diseño por bloques. Si no se cumplen los requisitos, se conserva el código de barras y no se escala el portal. La decisión de escalar, ajustar o detener se toma con los resultados de la semana 4.

**Criterios de decisión del comité.** Además de las metas anteriores, Logística registrará mediana y percentil 90 de búsqueda, tiempo total por movimiento (incluido escaneo) y errores de salida, con muestras comparables por turno y producto. Recursos Humanos validará un procedimiento breve de capacitación, uso con guantes y retroalimentación anónima. Como protocolo propuesto, se invitará a operadores de los turnos disponibles, se registrará su experiencia previa con lectores y se les pedirá completar búsqueda, acomodo y surtido con datos de prueba, después de una introducción estandarizada de hasta 10 minutos. Se medirá proporción de tareas completadas sin ayuda, tiempo por tarea, número de intervenciones y errores críticos. Meta exploratoria: al menos 90% de tareas completadas sin ayuda y cero registros incorrectos aceptados durante la prueba; reportar número de participantes y tareas, resultados por tarea y limitaciones. No se presentará esta meta como desempeño obtenido; no se usarán registros para sanciones automáticas. Sistemas comprobará reinicios, pérdida de red, duplicados, permisos y conciliación con el registro oficial; una dirección RFID inferida no constituye confirmación física. Calidad establecerá los umbrales térmicos y la forma de verificar FEFO. Finanzas validará el costo total y los beneficios monetizables. Se escalará solo si se cumplen los umbrales acordados, no se degrada la seguridad ni la operación y existe un caso económico defendible; de lo contrario, ajustar o detener sin reemplazar el sistema vigente.

### Costos
El presupuesto preliminar del anteproyecto, con precios de referencia de octubre de 2026, se conserva para la alternativa básica de escaneo. No es una cotización vigente ni incluye el portal UHF, mano de obra, licencias, integración o el costo de ampliar el etiquetado a las posiciones individuales de tarima.

**Tabla IV.** Presupuesto básico histórico (MXN; referencia del anteproyecto).

| Concepto | Estimación inferior | Estimación superior |
|---|---:|---:|
| Etiquetas y material | 1,000 | 4,000 |
| Lectores existentes | 0 | 0 |
| Mini PC | 3,600 | 7,400 |
| UPS | 1,439 | 2,878 |
| Subtotal | 6,039 | 14,278 |
| Reserva 10% | 604 | 1,428 |
| Total aproximado | 6,643 | 15,706 |

El uso de lectores existentes requiere comprobar compatibilidad y condiciones de frío; si se requiere un lector nuevo, el anteproyecto contempló $14,739 adicionales antes de imprevistos. Las referencias comerciales originales fueron Cyberpuerta, Amazon México y estimación de etiquetas. Los precios, adhesivo, instalación, licencias y alcance de etiquetas deben actualizarse mediante cotizaciones. No se asigna un costo a UHF hasta conocer la solución de dos zonas de lectura y su montaje.

**Evaluación financiera y punto de equilibrio.** La estimación de $6,600–$15,700 MXN corresponde al equipo básico del piloto, no a una implantación industrial completa. Deben cotizarse etiquetas de reposición, instalación, capacitación, integración, mantenimiento y soporte; el portal UHF de dos zonas de lectura, antenas, montaje, protecciones y puesta en marcha se evalúa por separado. El valor de venta de una tarima no es ahorro: solo se reconoce la pérdida económica efectivamente evitada, neta de recuperación y disposición, validada por Finanzas. Las horas liberadas representan capacidad operativa; se convierten en ahorro monetario únicamente cuando reducen un desembolso real.

Para decidir, se calcula beneficio neto mensual = ahorro monetizable por tiempo + pérdida económica evitada − costos recurrentes. Recuperación simple (meses) = inversión inicial / beneficio neto mensual, solo si es positivo. Ejemplo de sensibilidad, no pronóstico: con inversión inicial de $15,700 y costos recurrentes hipotéticos de $1,000/mes, beneficios brutos de $0, $2,000 y $5,000/mes implican beneficios netos de −$1,000, $1,000 y $4,000; recuperación no alcanzada, 15.7 y 3.9 meses, respectivamente. La empresa deberá sustituir todos los valores hipotéticos por cotizaciones y datos del piloto; no se suman beneficios que correspondan al mismo evento. Como referencia de decisión, recuperar $15,700 en 12 meses con $1,000 mensuales recurrentes exige un beneficio bruto monetizable de al menos $2,308.33 al mes. Si se opera 26 días por mes, la diferencia simulada de búsqueda de 38.4 min/día representa 16.64 horas mensuales de capacidad potencial; no es una reducción neta de montacargas ni un ingreso. Para la inversión UHF se deberá comparar el costo total incremental respecto a la alternativa sin portal, con el mismo horizonte, incluir mantenimiento y reposición, y evaluar el flujo neto incremental. No se considera el premio del concurso como ingreso operativo.

### Hoja de ruta de innovación

Además de lo que diseñamos y modelamos, proponemos una línea de crecimiento en tres horizontes. **Son propuestas: no están construidas ni medidas**, y se indica su madurez para que el comité vea qué es diseño, qué es siguiente paso y qué es visión.

**Tabla V.** Líneas de innovación propuestas.

| Idea | Qué problema ataca | Madurez |
|---|---|---|
| Portal RFID con sensores de puerta y temperatura en cada cortina | Evidencia de cruces, duración de apertura de la puerta y temperatura ambiental del portal | Contrato de eventos y simulador hechos; falta el lector UHF |
| Eventos compatibles con el estándar EPCIS de GS1 | Compartir la trazabilidad (qué, dónde, cuándo y por qué) con Odoo, con la plataforma de sistemas y con clientes de exportación sin rehacer el formato | Diseño: el contrato actual se puede mapear |
| Conteo cíclico dirigido por riesgo | Revisar primero las posiciones donde es más probable un error, en lugar de contar todo | Regla y modelo experimental probados con datos sintéticos; falta validación real |
| Alertas de caducidad y de "lote en riesgo" con datos de Odoo | Priorizar revisión de lotes en riesgo | Modelo experimental; integración ERP pendiente |
| Acomodo dinámico por rotación (ABC) y por pedidos de exportación | Dejar cerca de la puerta lo que más sale y lo que se embarca pronto | Se modeló en la simulación solo por caducidad |
| Simulación "qué pasaría si" para decidir cambios | Probar cuántos montacargas, qué acomodo o qué horario conviene antes de cambiarlo en la planta | Hecha como base; falta calibrarla con datos reales |
| Lectura del número del canal con la cámara de una tablet (OCR) | Eliminar la captura manual en recepción sin esperar a que el proveedor imprima código de barras | Por prototipar |
| Capacitación con realidad virtual (recepción, corte y seguridad en cámaras) | Apoyar la capacitación en tareas y seguridad | Visión; no es parte del alcance validado |
| Medición de la exposición al frío por turno | Cuidar al personal: cuánto tiempo pasa dentro de cámaras a -18 °C | Visión; se apoyaría en el portal y exigiría cuidar la privacidad |
| Extensión a otras instalaciones autorizadas de la empresa | Llevar el mismo modelo de ubicación y trazabilidad a toda la empresa | Visión |

**Cómo se priorizaría.** Primero, etiquetas de posición, doble confirmación y conteo cíclico, utilizando los lectores existentes únicamente si se acredita su compatibilidad y disponibilidad. Segundo, el portal RFID y su medición. Tercero, la analítica y la capacitación, que dependen de los datos que deje el piloto.

## Impacto del proyecto

Los impactos se redactan en futuro y dependen de que el piloto confirme los supuestos.

**Tabla VI.** Impactos esperados por tipo.

| Tipo | Impacto esperado |
|---|---|
| Económico | La simulación de planta completa estima 39.9 → 4.7 → 1.5 min/día de búsqueda (referencia, UbicaJC, RFID). En la sensibilidad al 15% de fantasmas, los dos montacargas ocupan 227 min/día en la referencia, 181 con RFID sin FEFO y 234 con RFID y FEFO. FEFO agrega aproximadamente 50 min/día respecto a la variante sin FEFO; no se puede prometer un ahorro de horas de montacargas. La merma y el beneficio económico neto se medirán en el piloto. |
| Organizacional | Podrá disminuir la recaptura y mejorar la continuidad local; la cantidad real de capturas y el intercambio con la plataforma vigente deben comprobarse. |
| Calidad e inocuidad | Permitirá saber qué lote está en qué posición y sacar primero lo que caduca antes, apoyando la trazabilidad que piden las normas y los clientes de exportación. |
| Social y seguridad | Podrá reducir búsquedas dentro de cámaras frías. Se medirá exposición por proceso o turno sin rankings individuales ni sanciones automáticas. |
| Ambiental | Podrá reducir aperturas innecesarias asociadas a búsquedas; el efecto térmico y energético se evaluará por separado, con duración de apertura, condiciones ambientales y consumo de refrigeración. No se atribuye un ahorro energético sin medición. |

**Beneficio por área.** Logística (ubicación y menos búsquedas), Sistemas (eventos y conexión con Odoo), Calidad (trazabilidad y FEFO), Recursos Humanos (capacitación más sencilla y menos exposición al frío), Mantenimiento (estado del portal y de las puertas) y Dirección (indicadores comparables).

## Conclusiones y recomendaciones

**Conclusiones.**
1. **Diagnóstico (O1).** Las visitas identificaron un riesgo cualitativo de discrepancia de ubicación. La plataforma interna observada motivó reenfocar el proyecto hacia verificación y conciliación, sin afirmar que sus funciones sean insuficientes.
2. **Codificación (O2).** El demostrador permite representar 720 niveles, ejecutar doble confirmación y registrar discrepancias. El diseño completo distingue las 2,160 plazas teóricas de tarima, cuya capacidad efectiva y codificación deben aprobarse en planta.
3. **RFID (O3).** El contrato, puente persistente, gateway simulado y firmware compilado constituyen evidencia técnica de software. No acreditan alcance UHF ni lectura confiable en frío; el ensayo de aceptación condiciona cualquier adquisición industrial.
4. **Simulación (O4).** En el escenario acumulativo, la búsqueda pasó de 39.9 a 1.5 min/día simulados. La sensibilidad muestra que FEFO puede aumentar el recorrido con pocas discrepancias; se debe medir el ciclo completo y respetar la política de Calidad.
5. **Analítica (O5).** La regla con RFID obtuvo 18.5 fantasmas/día frente a 20.5 con IA y RFID en un experimento sintético circular. La decisión técnicamente más defendible es iniciar con la regla explicable y exigir evidencia incremental para usar IA. Las alertas de caducidad no equivalen a merma evitada.
6. **Viabilidad (O6).** Se establece una ruta de piloto, criterios de aceptación y modelo financiero paramétrico. No se acredita recuperación de inversión, cumplimiento industrial ni implantación. El resultado final es una propuesta verificable, con decisiones explícitas de escalar, ajustar o detener.

**Recomendaciones.**
1. Medir primero en la semana 1: al menos 20 búsquedas, 30 ubicaciones auditadas y las tarimas "no encontradas". Es una línea base exploratoria; ampliar la muestra según la variabilidad y el efecto requerido.
2. Hacer el piloto en una cámara acordada, en paralelo con el sistema actual.
3. Integrarse con la plataforma de sistemas en lugar de duplicarla: el contrato de eventos del portal es abierto y puede alimentar cualquier sistema.
4. Cronometrar la captura en recepción antes de comprar escáneres, y revisar si el proveedor puede imprimir código de barras en la etiqueta del canal.
5. Acordar con el TecNM y con Carnes JC la titularidad de lo desarrollado.

**Limitaciones y madurez.** UbicaJC es un demostrador académico validado por pruebas de software y experimentos sintéticos. No constituye un WMS productivo ni un gemelo digital conectado en tiempo real. ISO 23247-1 [28] se utiliza como referencia conceptual para una futura representación sincronizada de la operación, no como declaración de conformidad. El puente local no cuenta aún con autenticación y cifrado para uso industrial; el inventario del demostrador es local al navegador, no multiusuario. La verificación RFID UHF, integración ERP, calibración del modelo, seguridad de la red y aceptación de usuarios son requisitos pendientes. El escalamiento requiere permisos, soporte, responsable del proceso y aprobación de Calidad y Sistemas.

**Evidencia reproducible.** La revisión 7d129049 obtuvo 12 de 12 pruebas de navegador aprobadas, incluyendo acceso de demostración, escaneo por teclado, filtrado de incidencias, prevención de sustitución de órdenes, aprendizaje interactivo y manejo de eventos RFID ambiguos. En 20 consultas exactas sobre inventario sintético se registraron una mediana de 3.10 ms y P90 de 3.30 ms en Chromium de CI. La revisión anterior c40654b7 registró 2.00 ms y 2.10 ms, respectivamente; ambas mediciones son tiempos de ejecución local, no de búsqueda física ni latencia industrial, y no constituyen una comparación controlada de rendimiento entre versiones. [Registro de la ejecución](https://github.com/mauspaces/Carnes-JC-J-venes-Impulsando-la-industia/actions/runs/46583176255). El código, los modelos, las pruebas y los archivos generados se mantienen en el repositorio del equipo. Evidencia de revisiones previas a esta edición: [validación de software](https://github.com/mauspaces/Carnes-JC-J-venes-Impulsando-la-industia/actions/runs/46575220546), [pruebas de navegador](https://github.com/mauspaces/Carnes-JC-J-venes-Impulsando-la-industia/actions/runs/46557641108) y [compilación de firmware ESP32](https://github.com/mauspaces/Carnes-JC-J-venes-Impulsando-la-industia/actions/runs/46557078130). Cada ejecución corresponde a una revisión identificable; no demuestra que toda versión posterior ni los dispositivos físicos hayan sido validados. Para reproducir los modelos y la interfaz se conservan instrucciones en el repositorio; los datos utilizados son sintéticos.

**Lecciones aprendidas.** (1) Validar pronto con la empresa qué sistemas están por implementarse. (2) Pedir las visitas y los datos al inicio, y dejar registro escrito. (3) Cuando no hay datos, modelar con supuestos declarados es mejor que inventar cifras. (4) La participación de varias áreas desde el principio mejora el diseño.

**Sostenimiento.** Se propone el ciclo PDCA (planear la medición, hacer el piloto, verificar con los indicadores, actuar estandarizando) y, si un indicador falla de forma repetida, un análisis 8D [24], [25].

## Referencias


[1] N. DeHoratius y A. Raman, "Inventory record inaccuracy: An empirical analysis," *Management Science*, vol. 54, no. 4, pp. 627–641, 2008. doi:10.1287/mnsc.1070.0789.

[2] C. Swedberg, "Eskimo Cold Storage Recoups RFID Investment in a Flash," *RFID Journal*, 24 de junio de 2014. https://www.rfidjournal.com/news/eskimo-cold-storage-recoups-rfid-investment-in-a-flash/74168/

[3] Odoo S.A., "FEFO removal strategy," Odoo 19.0 Documentation. https://www.odoo.com/documentation/19.0/applications/inventory_and_mrp/inventory/shipping_receiving/removal_strategies/fefo.html

[4] Odoo S.A., "Putaway rules," Odoo 19.0 Documentation. https://www.odoo.com/documentation/19.0/applications/inventory_and_mrp/inventory/shipping_receiving/daily_operations/putaway.html

[5] M. Laniel y J.-P. Émond, "Mapping of RFID tag readability in relation to the food content in a refrigerated sea container at 915 MHz," *Innovative Food Science & Emerging Technologies*, vol. 11, no. 4, pp. 703–706, 2010. doi:10.1016/j.ifset.2010.06.005

[6] F. T. Liu, K. M. Ting y Z.-H. Zhou, "Isolation Forest," en *Proc. IEEE International Conference on Data Mining (ICDM)*, 2008, pp. 413–422, doi:10.1109/ICDM.2008.17.

[7] Odoo S.A., "External JSON-2 API," Odoo 19.0 Documentation. https://www.odoo.com/documentation/19.0/developer/reference/external_api.html

[8] R. de Koster, T. Le-Duc y K. J. Roodbergen, "Design and control of warehouse order picking: A literature review," *European Journal of Operational Research*, vol. 182, no. 2, pp. 481–501, 2007. doi:10.1016/j.ejor.2006.07.009.

[9] A. G. Kök y K. H. Shang, "Inspection and replenishment policies for systems with inventory record inaccuracy," *Manufacturing & Service Operations Management*, vol. 9, no. 2, pp. 185–205, 2007. doi:10.1287/msom.1060.0136.

[10] ISO, *ISO 22005:2007, Traceability in the feed and food chain — General principles and basic requirements for system design and implementation*, 2007. https://www.iso.org/standard/36297.html

[11] Secretaría de Salud, "NOM-251-SSA1-2009, Prácticas de higiene para el proceso de alimentos, bebidas o suplementos alimenticios," Diario Oficial de la Federación, 1 mar. 2010. https://sidof.segob.gob.mx/notas/5133449

[12] GS1, *Global Meat and Poultry Traceability Guideline, Part 1: The GS1 System*, rel. 1.0, nov. 2015. https://ref.gs1.org/guidelines/meat-poultry-traceability/

[13] GS1, "EPCIS and CBV standards," repositorio de estándares GS1. https://ref.gs1.org/standards/epcis/

[14] NXP Semiconductors, "MFRC522: Standard performance MIFARE and NTAG frontend," hoja de datos. https://www.nxp.com/docs/en/data-sheet/MFRC522.pdf

[15] GS1, *EPC Radio-Frequency Identity Generation-2 UHF RFID Standard*, archivo de especificaciones. https://ref.gs1.org/standards/gen2/archive

[16] M. Laniel, J.-P. Émond y A. E. Altunbas, "Effects of antenna position on readability of RFID tags in a refrigerated sea container of frozen bread at 433 and 915 MHz," *Transportation Research Part C: Emerging Technologies*, vol. 19, no. 6, pp. 1071–1077, 2011. https://doi.org/10.1016/j.trc.2011.06.008

[17] SQLite, "Write-Ahead Logging," documentación técnica. https://www.sqlite.org/wal.html

[18] NIST, *Guide to Operational Technology (OT) Security*, SP 800-82 Rev. 3, 2023. doi:10.6028/NIST.SP.800-82r3.

[19] J. D. C. Little, "A proof for the queuing formula: L = λW," *Operations Research*, vol. 9, no. 3, pp. 383–387, 1961. doi:10.1287/opre.9.3.383.

[20] R. G. Sargent, "Verification and validation of simulation models," *Journal of Simulation*, vol. 7, pp. 12–24, 2013. doi:10.1057/jos.2012.20.

[21] SimPy, "Overview," documentación del marco de simulación de eventos discretos, v. 4.1.2. https://simpy.readthedocs.io/en/stable/

[22] R. J. Hyndman y G. Athanasopoulos, *Forecasting: Principles and Practice*, 3a ed. OTexts, 2021. https://otexts.com/fpp3/

[23] NIST/SEMATECH, "Confidence intervals for proportions," *e-Handbook of Statistical Methods*, sec. 7.2.4.1. https://www.itl.nist.gov/div898/handbook/prc/section2/prc241.htm

[24] ASQ, "PDCA Cycle," recursos de calidad. https://asq.org/quality-resources/pdca-cycle

[25] ASQ, "Eight Disciplines (8D) Model," recursos de calidad. https://asq.org/quality-resources/eight-disciplines-8d

[26] Odoo S.A., "Locations," Odoo 19.0 Documentation. https://www.odoo.com/documentation/19.0/applications/inventory_and_mrp/inventory/management/warehouses/use_locations.html

[27] Odoo S.A., "External RPC API," Odoo 19.0 Documentation. https://www.odoo.com/documentation/19.0/developer/reference/external_rpc_api.html

[28] ISO, *ISO 23247-1:2021, Automation systems and integration — Digital twin framework for manufacturing — Part 1: Overview and general principles*, 2021. https://www.iso.org/standard/75066.html

[29] J. Gu, M. Goetschalckx y L. F. McGinnis, "Research on warehouse operation: A comprehensive review," *European Journal of Operational Research*, vol. 177, no. 1, pp. 1–21, 2007. https://doi.org/10.1016/j.ejor.2006.02.025

## Anexos

- **A.** Contrato de eventos del portal RFID y puente local (`portal/CONTRATO.md`).
- **B.** Supuestos de la simulación y su fuente (observado o supuesto): `simulacion/planta_completa.py`.
- **C.** Resultados completos y sensibilidades: `simulacion/resultados_planta.md` y `simulacion/resultados.md`.
- **D.** Bitácora de visitas (`anexos.md`).
- **E.** Control de cambios (`anexos.md`).
- **F.** Seguimiento semanal con PPC y PAER (`anexos.md`).
- **G.** Capturas del prototipo y de la animación.
- **H.** Fuentes y su nivel de confianza (`proyecto-final/investigacion/`).
- **I.** Modelo de análisis (IA) con datos sintéticos (`proyecto-final/ia/`).
- **J.** Diseño de la conexión con Odoo (`proyecto-final/odoo/`).
- **K.** Requisitos de implantación y ensayo RFID.
- Plano de la planta: solo si la empresa lo autoriza.
