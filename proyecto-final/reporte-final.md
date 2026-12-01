# PROYECTO FINAL

**Proyecto:** UbicaJC: trazabilidad y ubicación de tarimas en las cámaras de Carnes JC
**Reto:** Gestión y Administración de Inventarios · Jóvenes Impulsando la Industria 2026
**Institución:** Instituto Tecnológico de Hermosillo (TecNM)
**Integrantes:** Héctor Rafael Esquer Camacho · Mauro Acuña Olivarria · Francisco Efraín Pazos Quintero
**Asesor:** Jesús Renato Montoya Morales
**Lema:** «Tradición trazable: cada tarima en su lugar»

> Las cifras de simulación no son mediciones de la planta. Las metas y los costos son propuestas que Carnes JC tendría que validar.

**Resumen.** Carnes JC nos planteó cómo mejorar la identificación y la ubicación del inventario en sus almacenes. En tres visitas vimos que la ubicación registrada de una tarima puede no coincidir con la real, aunque no pudimos medir con qué frecuencia ocurre. Proponemos UbicaJC: un código único por posición de rack, doble confirmación de cada movimiento, un portal RFID de dos zonas en la cortina de cada cámara y conteos dirigidos a las posiciones con más riesgo. Construimos un prototipo web, un puente local de eventos con SQLite, una simulación de la planta con su visualización en 3D y un modelo de análisis. En la simulación (60 réplicas, supuestos declarados), la búsqueda diaria de tarimas bajó de 39.9 a 1.5 min con UbicaJC y portal RFID, suponiendo que el escaneo se cumple 90% de las veces; con menos disciplina el ahorro es bastante menor. En un experimento con datos sintéticos, una regla sencilla de supervisor apoyada por el portal redujo las ubicaciones fantasma de 47.1 a 18.5 por día y le ganó al modelo de IA (20.5). También vimos que surtir por caducidad (FEFO) alarga la carga de camiones cuando hay pocas discrepancias. Cerramos con un piloto de cuatro semanas en una cámara para medir lo que hoy la simulación solo supone.

**Palabras clave.** trazabilidad, RFID, cadena de frío, simulación de eventos discretos, inventario, FEFO.

## Introducción

Carnes JC realiza operaciones de procesamiento, almacenamiento frigorífico y distribución de productos cárnicos en Hermosillo, Sonora. En esta operación, identificar el producto, su lote y su ubicación física facilita la preparación de pedidos, la rotación por caducidad y la trazabilidad. La solución propuesta se concentra en la continuidad de esa información entre embalaje y almacenamiento.

En el reto que plantearon, la empresa nos preguntó cómo mejorar la identificación, ubicación y gestión del inventario para hacer más eficiente la operación de los almacenes. Este proyecto responde a esa pregunta en las seis cámaras de conservación, donde el personal reportó discrepancias entre la ubicación registrada y la ubicación física.

Presentamos UbicaJC, un sistema que asigna una dirección a cada posición de rack, obliga a confirmar cada movimiento de tarima, sugiere dónde acomodar según la fecha de caducidad y propone registrar evidencia de cruces mediante RFID en la cortina de cada cámara. Lo acompañamos con una simulación de la operación y con un modelo de análisis de datos, que sirven para estimar el efecto de la propuesta y para decidir cómo validarla en un piloto.

No tuvimos acceso a datos medidos de la operación. El diagnóstico se apoya en lo que vimos en las visitas, en lo que nos explicó el personal y en la literatura, y para comparar alternativas usamos simulación. Las cifras que vienen de ella siempre se señalan como simuladas.

## Descripción del problema y justificación

### Levantamiento y observaciones de campo

Hicimos tres visitas. A la primera fue Mauro como representante del equipo, a la segunda fuimos los tres y en la tercera Mauro platicó con personal de Logística y Sistemas. Hubo una posible cuarta visita, pero no tenemos registro de haber asistido. En cada visita seguimos el recorrido desde recepción hasta las cámaras.

- **Recepción.** Nos dijeron que llegan alrededor de 120 canales al día. Vimos que se capturan en Odoo y en una hoja física; también había un Excel abierto, pero no supimos para qué se usa. No vimos escáner en recepción y no sabemos si la etiqueta del canal trae un código que se pueda leer.
- **Corte, vacío y embalaje.** Las cajas se etiquetan, se arma la tarima y se emplaya. La tarima lleva una etiqueta master con código de barras. El montacarguista ya usa una pistola para leerla.
- **Cámaras.** Según el plano son seis: C1 (congelado nacional), C3A, C3B y C4 (conservación de congelado), C2 (fresco nacional) y C5 (conservación de fresco). Las de congelado trabajan alrededor de -18 °C. Tienen 16 o 32 racks de cinco niveles y, según nos explicaron, caben tres tarimas por nivel; la capacidad efectiva y las medidas no las pudimos confirmar. Hay dos montacargas por turno.
- **El sistema de ubicaciones.** En la primera visita nos hablaron de un software llamado Zorro y nos comentaron que depende de internet. No revisamos cómo se conecta con Odoo ni qué pasa cuando se cae la red.

![Fig. 1. Vista 3D de la planta trazada a partir del plano: canaleras (02), corte y vacío, embalaje, valor agregado, andén (07) y las seis cámaras con 144 racks de cinco niveles. La distribución de los racks es nuestra interpretación del plano y falta que Carnes JC la confirme.](figuras3d/layout-3d.png)

En la segunda visita nos mostraron una plataforma interna nueva y en la tercera vimos su vista en 3D. No sabemos desde cuándo opera ni qué funciones tiene completas. Esto cambió nuestro enfoque: en lugar de proponer otro sistema de ubicaciones, planteamos UbicaJC como complemento, con evidencia de cruces RFID, conciliación de discrepancias y simulación de alternativas. Qué cubre ya esa plataforma es algo que hay que revisar con Sistemas antes de integrar cualquier componente.

### El problema

En las cámaras, la tarima llega identificada pero su ubicación depende de que alguien la registre en el momento. Cuando una tarima se mueve o sale sin registrarse, el sistema sigue indicando un lugar donde ya no está. Esta situación, que el personal nos confirmó que ocurre, produce:

1. Búsquedas largas en pasillos a bajas temperaturas.
2. Riesgo de que un lote caduque o de embarcar uno distinto al que correspondía, si una discrepancia impide localizar el lote correspondiente. No se verificó la política real de surtido por caducidad (FEFO).
3. Posible retrabajo por captura repetida y dificultades de continuidad ante interrupciones de red.
4. Riesgo de perder la trazabilidad de la ubicación física, aun cuando el lote esté correctamente identificado.

Creemos que las causas principales son movimientos que no se registran, errores de captura, que no se confirma la tarima contra la posición y la dependencia de la red. Vimos códigos en los racks y lectores, pero no revisamos qué tan completos están ni si su uso es obligatorio. Cuánto pesa cada causa solo se sabrá observando y contando en planta.

### Justificación

La inexactitud de los registros de inventario no es exclusiva de esta empresa. DeHoratius y Raman revisaron cerca de 370,000 registros de 37 tiendas de un minorista y encontraron que el 65% no coincidía con la existencia física [1]. En una operación frigorífica, la discrepancia puede afectar también la rotación por caducidad; la magnitud económica local debe medirse.

Un caso cercano al nuestro es Eskimo Cold Storage, un almacén de congelados en Estados Unidos que instaló lectores RFID en la entrada de 20 pasillos y etiqueta las tarimas de sus dos clientes principales. Según la empresa, el sistema costó unos 100,000 dólares y unos cuatro meses después de instalarse ya había ahorrado esa cantidad, sobre todo en horas de búsqueda de tarimas perdidas [2]. Las cifras las dio la propia empresa, sin una auditoría independiente.

Resolver estas discrepancias podría reducir búsquedas y retrabajo, mejorar la trazabilidad y ayudar a que salga primero lo que caduca primero. El efecto en merma y en el tiempo que el personal pasa en el frío todavía hay que medirlo.

### Antecedentes técnicos y estado del arte

**Exactitud de inventario y conteo dirigido.** La literatura sobre operaciones de almacén distingue recepción, almacenamiento, preparación de pedidos y expedición [29]. Las decisiones de asignación de ubicaciones y rutas afectan el tiempo de preparación [8]. Kök y Shang estudian políticas de inspección y reposición bajo registros inexactos, mostrando por qué importa seleccionar cuándo verificar físicamente el inventario [9]. Esto fundamenta comparar conteo aleatorio, reglas de supervisión y detección de anomalías con el mismo presupuesto diario; los resultados externos no fijan la tasa de discrepancias de Carnes JC.

**Trazabilidad alimentaria e interoperabilidad.** ISO 22005 establece principios de diseño de sistemas de trazabilidad alimentaria [10]; la NOM-251-SSA1-2009 aporta el marco mexicano de prácticas de higiene [11]. La guía GS1 de carne y aves contempla identificar unidades logísticas mediante SSCC [12], mientras EPCIS permite representar eventos de visibilidad interoperables [13]. UbicaJC conserva la master existente y propone mapear identidad, lugar y evento a un estándar, sin afirmar que la etiqueta actual cumpla GS1 ni que el prototipo esté certificado.

**Captura de evidencia física en frío.** Los trabajos de Laniel y colaboradores examinan el efecto de la carga y de la ubicación de antenas sobre la lectura RFID en contenedores refrigerados [5], [16]. El MFRC522 es un lector HF de corto alcance [14]; el protocolo UHF EPC Gen2 corresponde a una alternativa de alcance industrial [15]. Por ello se separa la demostración electrónica del diseño industrial y se plantea un ensayo de campo con etiquetas, orientación y zonas de lectura. La lectura de una etiqueta no equivale a confirmar su rack ni su temperatura interna.

**Brecha de aplicación.** Odoo ya ofrece ubicaciones, reglas de acomodo y FEFO [3], [4], [26]. Por eso nuestra aportación no es el mapa digital ni FEFO, que ya existen, sino combinarlos con evidencia de cruces, conciliación física, conteos priorizados por riesgo y simulación de alternativas, trabajando junto con la plataforma que ya tiene Carnes JC.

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

El anteproyecto estimó 315 horas para los tres integrantes en siete semanas (268 programadas y 47 de reserva); son horas planeadas, no un registro de horas trabajadas. Como no tuvimos acceso a la operación y apareció la plataforma nueva, cambiamos la implantación por una validación con simulación y conservamos las metas originales como criterios del piloto. La bitácora, el control de cambios y la programación están en los anexos D a F.

**Tabla I.** Correspondencia de objetivos con entregables y estado de verificación.

| Objetivo | Evidencia de la revisión | Estado |
|---|---|---|
| 1. Diagnóstico | Visitas, mapa de proceso, registro de supuestos | Cualitativo; sin línea base medida |
| 2. Ubicación | Prototipo web y pruebas de movimientos | Demostración con inventario sintético |
| 3. RFID | Puente, contrato, firmware compilado y simulador | Verificación de software; ensayo físico pendiente |
| 4. Simulación | SimPy, sensibilidad, visualización 3D y video | Resultados reproducibles; calibración pendiente |
| 5. Analítica | Comparación de cinco estrategias y contrato de datos del piloto | Evaluación sintética; validación real pendiente |
| 6. Viabilidad | Laboratorio de decisiones, protocolo y análisis financiero | Diseño; costos y resultados por confirmar |

### Propuesta de mejora: UbicaJC

UbicaJC no sustituye a Odoo ni a la plataforma nueva. Es una capa de ubicación y trazabilidad por tarima que agrega verificación física y apoyo para decidir. Tiene seis partes.

1. **Código por posición.** Cada lugar de rack tiene un código único, por ejemplo C3A-R07-N3-P02 (cámara, rack, nivel y posición de la tarima). Con 16 racks de cinco niveles y tres tarimas por nivel, una cámara chica tendría 240 plazas y una de 32 racks, 480. Según nuestra lectura del plano son 144 racks, 720 niveles y 2,160 plazas teóricas, pero la capacidad efectiva hay que confirmarla. El prototipo web maneja una tarima por nivel; la simulación y la vista 3D usan las tres plazas.
2. **Doble confirmación.** El procedimiento propuesto exige confirmar entradas, salidas y cambios de ubicación mediante lectura de la etiqueta master y la posición correspondiente; el portal añade evidencia de cruce. Sin las dos lecturas, el movimiento no se da por registrado. Esto ataca la causa de las ubicaciones fantasma.
3. **Acomodo y salida por caducidad (FEFO).** El sistema sugiere dónde acomodar según el tipo de cámara, el espacio libre y la fecha de caducidad, y al sacar indica qué tarima debe salir primero. Odoo 19 documenta FEFO conforme a la fecha de retirada asignada al lote [3], que puede anticiparse a su caducidad. El demostrador ordena por fecha de caducidad simulada; antes de integrarlo, Calidad y Sistemas deberán establecer la correspondencia entre ambos campos, incluyendo excepciones y bloqueos. Las reglas de acomodo documentadas por Odoo contemplan criterios por producto, categoría y tipo de paquete [4]; se comprobará su configuración efectiva antes de proponer cambios.
4. **Portal RFID en la cortina de cada cámara.** Un portal industrial registraría el paso de cada tarima por la puerta sin depender de que alguien se acuerde de escanear. Personal de Sistemas nos comentó que estaban evaluando etiquetas RFID para frío, pero no vimos ninguna instalación funcionando. Proponemos pegar la etiqueta **por fuera del emplaye**, porque el agua y el hielo del producto bloquean la señal. Un estudio a 915 MHz en un contenedor marítimo refrigerado leyó 41 de 42 etiquetas con frijoles enlatados, 26 de 42 con carne fresca y 24 de 42 con pan congelado (97.6%, 61.9% y 57.1%) [5]. Ese montaje no es un portal de cortina, así que lo tomamos como señal de que la carga importa, no como la tasa que esperamos. Por eso el piloto mide la lectura real y el código de barras se queda como respaldo. El portal tiene dos zonas de lectura, una afuera (A) y otra adentro (B): si lee A y luego B es una entrada; si lee B y luego A, una salida, y si solo lee una zona el paso se manda a revisión. En un análisis Monte Carlo con 90% de lectura por antena, una sola antena dejó 24.9% de los cruces con la dirección al revés y sin ningún aviso; con dos zonas no hubo direcciones invertidas y 18% de los pasos fue a revisión. El contrato de eventos, el puente y el simulador del portal están en el Anexo A. El RC522 de la demostración lee a centímetros y solo sirve para mostrar el flujo; en planta se necesita UHF.
5. **Conteo cíclico dirigido.** Cuando alguien reporta que una tarima "no está", esa posición queda en verificación y se programa un conteo. Los conteos se ordenan por riesgo: primero las posiciones con más movimientos y más tiempo sin revisar. El personal de Logística nos habló de sus conteos cíclicos; falta conocer su procedimiento y frecuencia.
6. **Funcionamiento sin internet y conexión con Odoo.** El sistema correría en un servidor dentro de la planta y se sincronizaría con Odoo cuando haya red. Un cruce RFID dudoso nunca mueve el inventario por sí solo. Hoy el puente guarda los eventos en SQLite con registro WAL [17]; el inventario del navegador y la sincronización con Odoo son simulados. Para uso industrial hace falta segmentar la red, autenticar, dar permisos mínimos y tener respaldos, como recomienda la guía de seguridad OT de NIST [18]. Diseñamos la conexión con la documentación de las API JSON-2 y RPC de Odoo [7], [27], pero antes de programarla hay que confirmar con Sistemas la versión, los permisos y la forma de integración autorizada. Odoo seguiría siendo la fuente de producto, lote y caducidad, y Sistemas decidiría quién escribe la ubicación oficial: la plataforma actual o UbicaJC, nunca las dos. En la propuesta, las posiciones son ubicaciones de Odoo, las tarimas son paquetes y cada movimiento confirmado es una transferencia interna. Como no tuvimos acceso, se presenta como diseño, con una primera fase de solo lectura sobre una copia de prueba (Anexo J).

**Pantallas para el operador.** El prototipo está organizado por tareas: buscar, acomodar, surtir, mover, verificar y consultar cámaras. Se puede buscar con un lector que funciona como teclado, cada pantalla da instrucciones cortas y hay una sección de práctica con cuatro situaciones que no tocan el inventario. Los indicadores y el laboratorio de escenarios están aparte para no estorbar en la operación. El acceso de usuario es solo de demostración, porque las claves son públicas y todo corre en el navegador; en el piloto se necesitarían cuentas individuales, permisos por rol y registro de auditoría en un servidor. El inventario del prototipo es sintético y se guarda en el navegador, así que no está pensado para varios usuarios a la vez. Que la herramienta sea fácil de aprender es algo que queremos comprobar en el piloto, no algo que ya hayamos medido.

**Analítica de discrepancias y caducidad.** Comparamos varias formas de elegir qué posiciones contar cada día, entre ellas una regla de supervisor y un modelo de IA. El modelo usa Isolation Forest [6], un método que encuentra registros fuera de lo común sin necesitar ejemplos etiquetados; eso importa porque en la planta no se sabe de antemano qué registros están mal. Revisa siete datos que el sistema ya guarda: cuánto tiempo lleva la tarima sin moverse comparada con su producto, si ya salieron tarimas más nuevas del mismo producto (FEFO saltado), si el último movimiento se tecleó en vez de escanearse, si se acomodó de noche, cuánto esperó para acomodarse y los reportes de "no encontrado" en su posición y en su rack. Con el portal se agrega una regla que no es IA: si el portal vio salir una tarima sin orden de surtido, esa posición se cuenta primero. Además, un segundo método estima cuánto sale de cada producto y avisa qué tarimas probablemente no alcanzarán a salir antes de caducar.

**Cómo está programado.** El Isolation Forest está escrito en Python (`proyecto-final/ia/modelo.py`). Cada árbol elige al azar un dato y un punto de corte; un registro que se aísla con pocos cortes es raro y recibe un puntaje alto. Usamos 60 árboles, submuestras de hasta 256 registros y una profundidad máxima de ocho. El puntaje es s(x) = 2^(-E[h(x)]/c(m)); un valor alto indica que el registro es poco común, no la probabilidad de que esté mal. La regla de supervisor ordena por reportes de "no encontrado" en 14 días, captura manual, FEFO saltado y tiempo sin movimiento, y el portal pone primero las salidas sin registro. Cada día se eligen diez posiciones para contar.

**Aviso de caducidad.** Para cada producto suavizamos las salidas de los últimos 30 días con r(t) = 0.3 y(t) + 0.7 r(t-1). Si una tarima ocupa el lugar j en la fila por caducidad, estimamos que saldrá en j/max(r, 0.05) días; si le quedan entre 0 y 10 días de vida y no le alcanzan, se genera un aviso. Contamos un aviso como anticipado si llegó al menos siete días antes de vencer. Como usa salidas registradas, una baja en ventas o un error de registro puede mover el pronóstico; por eso el aviso solo pide revisar, y cualquier excepción la autoriza Calidad.

**Qué encontramos.** Sin registros reales, generamos 30 corridas de 90 días **sintéticos** (30 para entrenar y 60 para probar), con 10 conteos diarios y errores inyectados (Anexo I). Contando al azar quedaron 47.1 ubicaciones fantasma por día y 2,320 búsquedas fallidas en 60 días; con la regla de supervisor, 28.1 y 579; con la regla y el portal, 18.5 y 271; con Isolation Forest, 30.2 y 743, y con el modelo y el portal, 20.5 y 415. La regla con portal encontró errores en 18.8% de sus conteos, contra 8.6% al azar, y el modelo con portal dejó 2.0 fantasmas diarios más que la regla (IC 95%: +1.0 a +2.9). Hay que aclarar que el experimento es circular: los errores se generaron con las mismas señales que se evalúan. Por eso recomendamos empezar el piloto con la regla, que es fácil de explicar, y usar la IA como segunda opinión. El aviso de caducidad detectó con anticipación cerca de 70% de la merma, pero solo 10 a 12% de los avisos terminó en merma. Con datos reales, los pronósticos se evaluarían en orden cronológico y contra una referencia simple, como proponen Hyndman y Athanasopoulos [22].

**Cómo funciona el portal.** La demostración usa un ESP32 con lectores MFRC522 a 13.56 MHz, que leen a centímetros [14]. Para la planta proponemos un lector fijo UHF EPC Gen2 [15] con dos zonas de lectura, etiquetas adecuadas para frío, sensor de puerta y sensor de temperatura ambiente. El gateway del lector envía las lecturas al puente (POST /api/lecturas) y la demostración manda sus eventos por POST /api/eventos. El puente identifica cada evento por dispositivo, arranque y número de secuencia, así que no acepta duplicados; lo guarda en SQLite y lo avisa en vivo al navegador. Un paso con una sola zona, una etiqueta sin dar de alta o una tarima que aparece en otra cámara va a revisión y nunca libera una posición. El sensor DS18B20 mide la temperatura del aire, no la de la carne. El montaje, la potencia, la separación entre zonas y el tipo de etiqueta se definirían con el proveedor y con Calidad. Los detalles y una animación de las reglas del portal están en los anexos A y K.

**Tres experimentos, tres supuestos de lectura.** La simulación de planta supone 80% de lectura del portal, el modelo de conteos 85% y el análisis de dirección 90% por antena. Son supuestos de tres experimentos distintos, no mediciones de un mismo portal, y no deben mezclarse.

### Simulación de la planta
Construimos con SimPy [21] un modelo de eventos discretos de todo el flujo, desde dos camiones con 120 canales hasta el andén, con 6 cámaras y 2 montacargas. Con los supuestos del modelo (250 kg por canal, 70% de rendimiento y 800 kg por tarima) salen unas 26 tarimas por día. Los tiempos y proporciones son supuestos declarados en el Anexo B, así que **los resultados son simulados, no medidos**. Simulamos jornadas de 16 h durante 8 días, descartando los 2 primeros, con 60 réplicas por escenario; los intervalos de confianza reflejan la variación del modelo, no la incertidumbre de los datos reales. El inventario inicial de cada cámara sale de la ley de Little, L = λW [19]. Siguiendo a Sargent [20], comprobamos con pruebas que el modelo hace lo que debe, aunque eso no reemplaza calibrarlo con datos de la planta.

**Tabla II.** Escenarios acumulativos (promedio de 60 réplicas, supuestos del Anexo B).

| Indicador | Referencia modelada | + Escáner en recepción | + UbicaJC | + Portal RFID |
|---|---|---|---|---|
| Tiempo de un canal en recepción, incluida la fila (min) | 32 | 24 | 24 | 24 |
| Capturas manuales por canal | 3 | 1 | 1 | 1 |
| Búsqueda de tarimas en cámaras (min por día, toda la planta) | 40 | 39 | 5 | 1.5 |
| Tiempo de carga de un camión (min) | 29 | 29 | 27 | 25 |

![Fig. 2. Escenarios acumulativos de la simulación (simulado).](simulacion/figuras/fig3_planta_escenarios.png)

**Cómo leer la tabla.** Son cuatro escenarios que se van sumando, no todas las combinaciones posibles. La referencia supone tres capturas por canal y surtido por cercanía, dos cosas que no pudimos confirmar en planta. El 15% de discrepancias es la probabilidad de que una salida no encuentre la tarima donde dice el sistema; no es un porcentaje medido.

**Lo que dice el modelo y lo que no:**
- El tiempo de recepción incluye la fila. Cada camión trae 60 canales que se registran uno por uno en un solo puesto; el trabajo directo por canal es de unos 2.5 min (descarga, captura y validación, todos supuestos) y el resto es espera. Con escáner, la captura baja de 60 a 45 s según la estimación del personal (33% más capacidad), y el tiempo total pasa de 32 a 24 min. Hay que cronometrarlo en planta.
- La búsqueda depende de cuántas ubicaciones no coincidan. Con unas 26 salidas al día, 15% de discrepancias y 10 min por búsqueda en promedio, salen cerca de 40 min diarios; con 5% serían 13 y con 30%, 78. **No sabemos cuál es el valor real**, y es lo primero que mediría el piloto. La caída a 5 y 1.5 min supone que el doble escaneo se cumple 90% de las veces y que el portal lee 80% de los cruces, supuestos optimistas: si el escaneo se cumple solo la mitad de las veces, la búsqueda queda en 26 min con doble escaneo y en 7 con RFID (modelo de una cámara).
- Al separar los efectos, lo que más alarga el ciclo en el modelo no es escanear, sino surtir por caducidad (FEFO) en lugar de por cercanía. Con 5% de fantasmas, la carga pasa de 21.5 a 19.8 min sin FEFO (18.9 con RFID), pero sube a 25.7 min con FEFO (24.6 con RFID). Con 15%, la variante RFID sin FEFO tarda 18.9 min, contra 24.8 con FEFO y 28.2 en la referencia. Manteniendo FEFO, la carga empieza a ser más rápida entre 12% y 15% de fantasmas sin portal y entre 8% y 10% con portal. Son resultados del modelo, no mediciones, y no proponemos dejar de surtir por caducidad para ganar tiempo: esa política la decide Calidad.
- Los montacargas no se saturan con unas 26 tarimas por día (12% de ocupación). En el modelo lo más cargado son el corte y el vacío, pero esos tiempos son supuestos y no lo presentamos como hallazgo.

Con los eventos del modelo armamos una **visualización 3D de la planta** que funciona sin internet. Muestra el mismo día en pantalla dividida: a la izquierda la referencia y a la derecha UbicaJC con portal RFID (Fig. 3). Se ven los racks con sus tres tarimas por nivel, los montacargas con su ruta, las búsquedas cuando la tarima no está donde dice el sistema y las zonas A y B de cada puerta encendiéndose cuando pasa una tarima. Tiene un recorrido guiado y un modo para explorar: cambiar de escenario, acercarse a una cámara para ver su capacidad y ajustar la velocidad. Todo lo que se mueve es un evento de la simulación, no información en vivo de la planta, y así lo indica la pantalla. También entregamos un video del recorrido.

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

Las metas M1 a M9 vienen del anteproyecto y son propuestas, no resultados. Para medir la exactitud se tomaría un corte del inventario en el sistema, se elegirían posiciones ocupadas y vacías de distintas cámaras, turnos y niveles, y se compararían master, posición y existencia física sin que quien verifica sepa qué posiciones marcó el modelo. Reportaríamos el tamaño de la muestra, los aciertos, los fallos y el intervalo de confianza. Con 30 ubicaciones la muestra es pequeña: aun con 30 aciertos no se puede afirmar 97% de exactitud, así que se ampliaría antes de escalar, usando intervalos de Wilson o binomiales exactos [23].

**Ensayo del portal.** Registraríamos pasadas reales, 200 por cada combinación de producto y posición de etiqueta, y las compararíamos con lo que recibió el puente. Proponemos aceptar el portal si lee al menos 99% de las pasadas, acierta la dirección en 95% o más, no deja ninguna dirección invertida sin revisión, manda a revisión 5% o menos, tiene 1% o menos de lecturas falsas y tarda menos de 3 s. También probaríamos que no se pierdan eventos al reiniciar; hoy la cola de la placa está en memoria y se pierde si se va la luz. Un detalle estadístico: con 200 pasadas sin fallas, el límite inferior de confianza al 95% es de 98.5%, así que para demostrar 99% harían falta al menos 299 pasadas por condición. Si el portal no cumple, se queda el código de barras y no se escala. La decisión se toma con los resultados de la semana 4.

**Cómo se decide al final.** Logística mediría la mediana y el percentil 90 de búsqueda, el tiempo por movimiento con el escaneo incluido y los errores de salida. Con Recursos Humanos probaríamos la capacitación: operadores de distintos turnos harían búsqueda, acomodo y surtido con datos de prueba después de una explicación de 10 minutos, y mediríamos cuántas tareas terminan sin ayuda (meta: 90%) y si se acepta algún registro incorrecto (meta: ninguno). Esos registros no se usarían para sancionar a nadie. Sistemas probaría reinicios, cortes de red, duplicados y permisos; Calidad fijaría los límites de temperatura y la forma de verificar FEFO, y Finanzas validaría costos y beneficios. Solo se escala si se cumplen las metas sin afectar la seguridad ni la operación; si no, se ajusta o se detiene sin tocar el sistema actual.

### Costos
Conservamos el presupuesto del anteproyecto (precios de octubre de 2026) para la opción básica de escaneo. No es una cotización y no incluye el portal UHF, mano de obra, licencias, integración ni etiquetas para cada plaza de tarima.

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

Usar los lectores que ya tienen depende de que sean compatibles y funcionen en frío; si hace falta uno nuevo, el anteproyecto estimó $14,739 adicionales. Los precios salieron de Cyberpuerta, Amazon México y una estimación de etiquetas, y hay que actualizarlos con cotizaciones. Al portal UHF no le ponemos precio hasta definir las dos zonas de lectura y su montaje.

**Evaluación económica.** Los $6,600 a $15,700 MXN alcanzan para el equipo básico del piloto, no para una implantación completa. Faltan etiquetas de reposición, instalación, capacitación, integración y soporte, y el portal UHF se evalúa aparte. Tampoco contamos como ahorro el valor de venta de una tarima, sino solo la pérdida que realmente se evite, y eso lo valida Finanzas. Las horas que se liberan son capacidad disponible y solo se vuelven ahorro si reducen un gasto real.

Para decidir usaríamos: beneficio neto mensual = ahorro por tiempo + pérdida evitada − costos recurrentes, y recuperación (meses) = inversión / beneficio neto mensual. Como ejemplo, no como pronóstico: con $15,700 de inversión y $1,000 al mes de costos, beneficios de $0, $2,000 y $5,000 al mes darían −$1,000, $1,000 y $4,000 netos; es decir, la inversión no se recupera, se recupera en 15.7 meses o en 3.9 meses. Para recuperarla en un año harían falta al menos $2,308 de beneficio al mes. Con 26 días de operación al mes, los 38.4 min diarios de búsqueda que se ahorran en el modelo equivalen a unas 16.6 horas mensuales de montacargas disponibles, que no son un ingreso. El premio del concurso no se cuenta.

### Hoja de ruta de innovación

Además de lo que construimos, proponemos ideas para después del piloto. **Ninguna está construida ni medida**; indicamos qué tan avanzada está cada una.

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

Escribimos los impactos en futuro porque dependen de que el piloto confirme los supuestos.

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
1. **Diagnóstico (O1).** Las visitas mostraron que la ubicación registrada puede no coincidir con la real, aunque no pudimos medir cada cuánto pasa. Al conocer la plataforma nueva de la empresa, enfocamos UbicaJC en verificar y conciliar, no en reemplazarla.
2. **Codificación (O2).** El prototipo maneja los 720 niveles de rack, pide doble confirmación y registra discrepancias. El diseño completo llega a las 2,160 plazas de tarima, cuya capacidad real y código final se tienen que aprobar en planta.
3. **RFID (O3).** El contrato de eventos, el puente, el gateway simulado y el firmware compilado funcionan en software. Falta lo más importante: probar la lectura UHF en frío con tarimas reales antes de comprar equipo.
4. **Simulación (O4).** En el modelo, la búsqueda bajó de 39.9 a 1.5 min al día, pero ese resultado depende de que el escaneo se cumpla casi siempre. También aprendimos que surtir por caducidad alarga la carga cuando hay pocas discrepancias, así que hay que medir el ciclo completo y respetar lo que decida Calidad.
5. **Analítica (O5).** En nuestro experimento, la regla de supervisor con portal (18.5 fantasmas al día) superó al modelo de IA con portal (20.5). Lo sensato es empezar con la regla y usar IA solo si demuestra con datos reales que agrega valor. Los avisos de caducidad tampoco equivalen a merma evitada.
6. **Viabilidad (O6).** Dejamos un plan de piloto con metas, criterios de aceptación y un modelo de costos para decidir. Todavía no hay recuperación de la inversión demostrada ni implantación; el siguiente paso es medir.

**Recomendaciones.**
1. Medir primero, en la semana 1, al menos 20 búsquedas, 30 ubicaciones auditadas y las tarimas "no encontradas", y ampliar la muestra si los resultados varían mucho.
2. Hacer el piloto en una cámara acordada, en paralelo con el sistema actual.
3. Integrarse con la plataforma de sistemas en lugar de duplicarla: el contrato de eventos del portal es abierto y puede alimentar cualquier sistema.
4. Cronometrar la captura en recepción antes de comprar escáneres, y revisar si el proveedor puede imprimir código de barras en la etiqueta del canal.
5. Acordar con el TecNM y con Carnes JC la titularidad de lo desarrollado.

**Limitaciones.** UbicaJC todavía es un prototipo académico, probado con pruebas de software y datos sintéticos. No es un sistema de almacén en producción ni una réplica de la planta conectada en tiempo real; la norma ISO 23247-1 [28] nos sirvió de referencia para pensar en una versión futura sincronizada. El puente aún no tiene autenticación ni cifrado y el inventario del prototipo vive en el navegador de cada usuario. Para escalar faltan la prueba UHF, la integración con Odoo, la calibración del modelo, la seguridad de la red y la aprobación de Calidad y Sistemas.

**Evidencia.** El código, los modelos, las pruebas y los resultados están en el repositorio del equipo, con instrucciones para reproducirlos. Las pruebas automáticas corren en GitHub Actions: [validación de software](https://github.com/mauspaces/Carnes-JC-J-venes-Impulsando-la-industia/actions/runs/46575220546), [pruebas de navegador](https://github.com/mauspaces/Carnes-JC-J-venes-Impulsando-la-industia/actions/runs/46557641108) y [compilación del firmware para ESP32](https://github.com/mauspaces/Carnes-JC-J-venes-Impulsando-la-industia/actions/runs/46557078130). Son pruebas de software; ningún equipo físico se ha probado todavía en la planta.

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
