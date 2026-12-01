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

**Exactitud de inventario y conteo dirigido.** La literatura sobre operaciones de almacén distingue recepción, almacenamiento, preparación de pedidos y expedición [3]. Las decisiones de asignación de ubicaciones y rutas afectan el tiempo de preparación [4]. Kök y Shang estudian políticas de inspección y reposición bajo registros inexactos, mostrando por qué importa seleccionar cuándo verificar físicamente el inventario [5]. Esto fundamenta comparar conteo aleatorio, reglas de supervisión y detección de anomalías con el mismo presupuesto diario; los resultados externos no fijan la tasa de discrepancias de Carnes JC.

**Trazabilidad alimentaria e interoperabilidad.** ISO 22005 establece principios de diseño de sistemas de trazabilidad alimentaria [6]; la NOM-251-SSA1-2009 aporta el marco mexicano de prácticas de higiene [7]. La guía GS1 de carne y aves contempla identificar unidades logísticas mediante SSCC [8], mientras EPCIS permite representar eventos de visibilidad interoperables [9]. UbicaJC conserva la master existente y propone mapear identidad, lugar y evento a un estándar, sin afirmar que la etiqueta actual cumpla GS1 ni que el prototipo esté certificado.

**Captura de evidencia física en frío.** Los trabajos de Laniel y colaboradores examinan el efecto de la carga y de la ubicación de antenas sobre la lectura RFID en contenedores refrigerados [10], [11]. El MFRC522 es un lector HF de corto alcance [12]; el protocolo UHF EPC Gen2 corresponde a una alternativa de alcance industrial [13]. Por ello se separa la demostración electrónica del diseño industrial y se plantea un ensayo de campo con etiquetas, orientación y zonas de lectura. La lectura de una etiqueta no equivale a confirmar su rack ni su temperatura interna.

**Brecha de aplicación.** Odoo ya ofrece ubicaciones, reglas de acomodo y FEFO [14], [15], [16]. Por eso nuestra aportación no es el mapa digital ni FEFO, que ya existen, sino combinarlos con evidencia de cruces, conciliación física, conteos priorizados por riesgo y simulación de alternativas, trabajando junto con la plataforma que ya tiene Carnes JC.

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
3. **Acomodo y salida por caducidad (FEFO).** El sistema sugiere dónde acomodar según el tipo de cámara, el espacio libre y la fecha de caducidad, y al sacar indica qué tarima debe salir primero. Odoo 19 documenta FEFO conforme a la fecha de retirada asignada al lote [14], que puede anticiparse a su caducidad. El demostrador ordena por fecha de caducidad simulada; antes de integrarlo, Calidad y Sistemas deberán establecer la correspondencia entre ambos campos, incluyendo excepciones y bloqueos. Las reglas de acomodo documentadas por Odoo contemplan criterios por producto, categoría y tipo de paquete [15]; se comprobará su configuración efectiva antes de proponer cambios.
4. **Portal RFID en la cortina de cada cámara.** Un portal industrial registraría el paso de cada tarima por la puerta sin depender de que alguien se acuerde de escanear. Personal de Sistemas nos comentó que estaban evaluando etiquetas RFID para frío, pero no vimos ninguna instalación funcionando. Proponemos pegar la etiqueta **por fuera del emplaye**, porque el agua y el hielo del producto bloquean la señal. Un estudio a 915 MHz en un contenedor marítimo refrigerado leyó 41 de 42 etiquetas con frijoles enlatados, 26 de 42 con carne fresca y 24 de 42 con pan congelado (97.6%, 61.9% y 57.1%) [10]. Ese montaje no es un portal de cortina, así que lo tomamos como señal de que la carga importa, no como la tasa que esperamos. Por eso el piloto mide la lectura real y el código de barras se queda como respaldo. El portal tiene dos zonas de lectura, una afuera (A) y otra adentro (B): si lee A y luego B es una entrada; si lee B y luego A, una salida, y si solo lee una zona el paso se manda a revisión. En un análisis Monte Carlo con 90% de lectura por antena, una sola antena dejó 24.9% de los cruces con la dirección al revés y sin ningún aviso; con dos zonas no hubo direcciones invertidas y 18% de los pasos fue a revisión. El contrato de eventos, el puente y el simulador del portal están en el Anexo A. El RC522 de la demostración lee a centímetros y solo sirve para mostrar el flujo; en planta se necesita UHF.
5. **Conteo cíclico dirigido.** Cuando alguien reporta que una tarima "no está", esa posición queda en verificación y se programa un conteo. Los conteos se ordenan por riesgo: primero las posiciones con más movimientos y más tiempo sin revisar. El personal de Logística nos habló de sus conteos cíclicos; falta conocer su procedimiento y frecuencia.
6. **Funcionamiento sin internet y conexión con Odoo.** El sistema correría en un servidor dentro de la planta y se sincronizaría con Odoo cuando haya red. Un cruce RFID dudoso nunca mueve el inventario por sí solo. Hoy el puente guarda los eventos en SQLite con registro WAL [17]; el inventario del navegador y la sincronización con Odoo son simulados. Para uso industrial hace falta segmentar la red, autenticar, dar permisos mínimos y tener respaldos, como recomienda la guía de seguridad OT de NIST [18]. Diseñamos la conexión con la documentación de las API JSON-2 y RPC de Odoo [19], [20], pero antes de programarla hay que confirmar con Sistemas la versión, los permisos y la forma de integración autorizada. Odoo seguiría siendo la fuente de producto, lote y caducidad, y Sistemas decidiría quién escribe la ubicación oficial: la plataforma actual o UbicaJC, nunca las dos. En la propuesta, las posiciones son ubicaciones de Odoo, las tarimas son paquetes y cada movimiento confirmado es una transferencia interna. Como no tuvimos acceso, se presenta como diseño, con una primera fase de solo lectura sobre una copia de prueba (Anexo J).

**Pantallas para el operador.** El prototipo está organizado por tareas: buscar, acomodar, surtir, mover, verificar y consultar cámaras. Se puede buscar con un lector que funciona como teclado, cada pantalla da instrucciones cortas y hay una sección de práctica con cuatro situaciones que no tocan el inventario. Los indicadores y el laboratorio de escenarios están aparte para no estorbar en la operación. El acceso de usuario es solo de demostración, porque las claves son públicas y todo corre en el navegador; en el piloto se necesitarían cuentas individuales, permisos por rol y registro de auditoría en un servidor. El inventario del prototipo es sintético y se guarda en el navegador, así que no está pensado para varios usuarios a la vez. Que la herramienta sea fácil de aprender es algo que queremos comprobar en el piloto, no algo que ya hayamos medido.

**Analítica de discrepancias y caducidad.** Comparamos varias formas de elegir qué posiciones contar cada día, entre ellas una regla de supervisor y un modelo de IA. El modelo usa Isolation Forest [21], un método que encuentra registros fuera de lo común sin necesitar ejemplos etiquetados; eso importa porque en la planta no se sabe de antemano qué registros están mal. Revisa siete datos que el sistema ya guarda: cuánto tiempo lleva la tarima sin moverse comparada con su producto, si ya salieron tarimas más nuevas del mismo producto (FEFO saltado), si el último movimiento se tecleó en vez de escanearse, si se acomodó de noche, cuánto esperó para acomodarse y los reportes de "no encontrado" en su posición y en su rack. Con el portal se agrega una regla que no es IA: si el portal vio salir una tarima sin orden de surtido, esa posición se cuenta primero. Además, un segundo método estima cuánto sale de cada producto y avisa qué tarimas probablemente no alcanzarán a salir antes de caducar.

**Cómo está programado.** El Isolation Forest está escrito en Python (`proyecto-final/ia/modelo.py`). Cada árbol elige al azar un dato y un punto de corte; un registro que se aísla con pocos cortes es raro y recibe un puntaje alto. Usamos 60 árboles, submuestras de hasta 256 registros y una profundidad máxima de ocho. El puntaje es s(x) = 2^(-E[h(x)]/c(m)); un valor alto indica que el registro es poco común, no la probabilidad de que esté mal. La regla de supervisor ordena por reportes de "no encontrado" en 14 días, captura manual, FEFO saltado y tiempo sin movimiento, y el portal pone primero las salidas sin registro. Cada día se eligen diez posiciones para contar.

**Aviso de caducidad.** Para cada producto suavizamos las salidas de los últimos 30 días con r(t) = 0.3 y(t) + 0.7 r(t-1). Si una tarima ocupa el lugar j en la fila por caducidad, estimamos que saldrá en j/max(r, 0.05) días; si le quedan entre 0 y 10 días de vida y no le alcanzan, se genera un aviso. Contamos un aviso como anticipado si llegó al menos siete días antes de vencer. Como usa salidas registradas, una baja en ventas o un error de registro puede mover el pronóstico; por eso el aviso solo pide revisar, y cualquier excepción la autoriza Calidad.

**Qué encontramos.** Sin registros reales, generamos 30 corridas de 90 días **sintéticos** (30 para entrenar y 60 para probar), con 10 conteos diarios y errores inyectados (Anexo I). Contando al azar quedaron 47.1 ubicaciones fantasma por día y 2,320 búsquedas fallidas en 60 días; con la regla de supervisor, 28.1 y 579; con la regla y el portal, 18.5 y 271; con Isolation Forest, 30.2 y 743, y con el modelo y el portal, 20.5 y 415. La regla con portal encontró errores en 18.8% de sus conteos, contra 8.6% al azar, y el modelo con portal dejó 2.0 fantasmas diarios más que la regla (IC 95%: +1.0 a +2.9). Hay que aclarar que el experimento es circular: los errores se generaron con las mismas señales que se evalúan. Por eso recomendamos empezar el piloto con la regla, que es fácil de explicar, y usar la IA como segunda opinión. El aviso de caducidad detectó con anticipación cerca de 70% de la merma, pero solo 10 a 12% de los avisos terminó en merma. Con datos reales, los pronósticos se evaluarían en orden cronológico y contra una referencia simple, como proponen Hyndman y Athanasopoulos [22].

**Cómo funciona el portal.** La demostración usa un ESP32 con lectores MFRC522 a 13.56 MHz, que leen a centímetros [12]. Para la planta proponemos un lector fijo UHF EPC Gen2 [13] con dos zonas de lectura, etiquetas adecuadas para frío, sensor de puerta y sensor de temperatura ambiente. El gateway del lector envía las lecturas al puente (POST /api/lecturas) y la demostración manda sus eventos por POST /api/eventos. El puente identifica cada evento por dispositivo, arranque y número de secuencia, así que no acepta duplicados; lo guarda en SQLite y lo avisa en vivo al navegador. Un paso con una sola zona, una etiqueta sin dar de alta o una tarima que aparece en otra cámara va a revisión y nunca libera una posición. El sensor DS18B20 mide la temperatura del aire, no la de la carne. El montaje, la potencia, la separación entre zonas y el tipo de etiqueta se definirían con el proveedor y con Calidad. Los detalles y una animación de las reglas del portal están en los anexos A y K.

**Tres experimentos, tres supuestos de lectura.** La simulación de planta supone 80% de lectura del portal, el modelo de conteos 85% y el análisis de dirección 90% por antena. Son supuestos de tres experimentos distintos, no mediciones de un mismo portal, y no deben mezclarse.

### Simulación de la planta
Construimos con SimPy [23] un modelo de eventos discretos de todo el flujo, desde dos camiones con 120 canales hasta el andén, con 6 cámaras y 2 montacargas. Con los supuestos del modelo (250 kg por canal, 70% de rendimiento y 800 kg por tarima) salen unas 26 tarimas por día. Los tiempos y proporciones son supuestos declarados en el Anexo B, así que **los resultados son simulados, no medidos**. Simulamos jornadas de 16 h durante 8 días, descartando los 2 primeros, con 60 réplicas por escenario; los intervalos de confianza reflejan la variación del modelo, no la incertidumbre de los datos reales. El inventario inicial de cada cámara sale de la ley de Little, L = λW [24]. Siguiendo a Sargent [25], comprobamos con pruebas que el modelo hace lo que debe, aunque eso no reemplaza calibrarlo con datos de la planta.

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

Las metas M1 a M9 vienen del anteproyecto y son propuestas, no resultados. Para medir la exactitud se tomaría un corte del inventario en el sistema, se elegirían posiciones ocupadas y vacías de distintas cámaras, turnos y niveles, y se compararían master, posición y existencia física sin que quien verifica sepa qué posiciones marcó el modelo. Reportaríamos el tamaño de la muestra, los aciertos, los fallos y el intervalo de confianza. Con 30 ubicaciones la muestra es pequeña: aun con 30 aciertos no se puede afirmar 97% de exactitud, así que se ampliaría antes de escalar, usando intervalos de Wilson o binomiales exactos [26].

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

**Limitaciones.** UbicaJC todavía es un prototipo académico, probado con pruebas de software y datos sintéticos. No es un sistema de almacén en producción ni una réplica de la planta conectada en tiempo real; la norma ISO 23247-1 [27] nos sirvió de referencia para pensar en una versión futura sincronizada. El puente aún no tiene autenticación ni cifrado y el inventario del prototipo vive en el navegador de cada usuario. Para escalar faltan la prueba UHF, la integración con Odoo, la calibración del modelo, la seguridad de la red y la aprobación de Calidad y Sistemas.

**Evidencia.** El código, los modelos, las pruebas y los resultados están en el repositorio del equipo, con instrucciones para reproducirlos. Las pruebas automáticas corren en GitHub Actions: [validación de software](https://github.com/mauspaces/Carnes-JC-J-venes-Impulsando-la-industia/actions/runs/46575220546), [pruebas de navegador](https://github.com/mauspaces/Carnes-JC-J-venes-Impulsando-la-industia/actions/runs/46557641108) y [compilación del firmware para ESP32](https://github.com/mauspaces/Carnes-JC-J-venes-Impulsando-la-industia/actions/runs/46557078130). Son pruebas de software; ningún equipo físico se ha probado todavía en la planta.

**Lecciones aprendidas.** (1) Validar pronto con la empresa qué sistemas están por implementarse. (2) Pedir las visitas y los datos al inicio, y dejar registro escrito. (3) Cuando no hay datos, modelar con supuestos declarados es mejor que inventar cifras. (4) La participación de varias áreas desde el principio mejora el diseño.

**Sostenimiento.** Se propone el ciclo PDCA (planear la medición, hacer el piloto, verificar con los indicadores, actuar estandarizando) y, si un indicador falla de forma repetida, un análisis 8D [28], [29].

## Referencias

[1] N. DeHoratius y A. Raman, "Inventory record inaccuracy: An empirical analysis," *Management Science*, vol. 54, no. 4, pp. 627–641, 2008. doi:10.1287/mnsc.1070.0789.

[2] C. Swedberg, "Eskimo Cold Storage Recoups RFID Investment in a Flash," *RFID Journal*, 24 de junio de 2014. https://www.rfidjournal.com/news/eskimo-cold-storage-recoups-rfid-investment-in-a-flash/74168/

[3] J. Gu, M. Goetschalckx y L. F. McGinnis, "Research on warehouse operation: A comprehensive review," *European Journal of Operational Research*, vol. 177, no. 1, pp. 1–21, 2007. https://doi.org/10.1016/j.ejor.2006.02.025

[4] R. de Koster, T. Le-Duc y K. J. Roodbergen, "Design and control of warehouse order picking: A literature review," *European Journal of Operational Research*, vol. 182, no. 2, pp. 481–501, 2007. doi:10.1016/j.ejor.2006.07.009.

[5] A. G. Kök y K. H. Shang, "Inspection and replenishment policies for systems with inventory record inaccuracy," *Manufacturing & Service Operations Management*, vol. 9, no. 2, pp. 185–205, 2007. doi:10.1287/msom.1060.0136.

[6] ISO, *ISO 22005:2007, Traceability in the feed and food chain — General principles and basic requirements for system design and implementation*, 2007. https://www.iso.org/standard/36297.html

[7] Secretaría de Salud, "NOM-251-SSA1-2009, Prácticas de higiene para el proceso de alimentos, bebidas o suplementos alimenticios," Diario Oficial de la Federación, 1 mar. 2010. https://sidof.segob.gob.mx/notas/5133449

[8] GS1, *Global Meat and Poultry Traceability Guideline, Part 1: The GS1 System*, rel. 1.0, nov. 2015. https://ref.gs1.org/guidelines/meat-poultry-traceability/

[9] GS1, "EPCIS and CBV standards," repositorio de estándares GS1. https://ref.gs1.org/standards/epcis/

[10] M. Laniel y J.-P. Émond, "Mapping of RFID tag readability in relation to the food content in a refrigerated sea container at 915 MHz," *Innovative Food Science & Emerging Technologies*, vol. 11, no. 4, pp. 703–706, 2010. doi:10.1016/j.ifset.2010.06.005

[11] M. Laniel, J.-P. Émond y A. E. Altunbas, "Effects of antenna position on readability of RFID tags in a refrigerated sea container of frozen bread at 433 and 915 MHz," *Transportation Research Part C: Emerging Technologies*, vol. 19, no. 6, pp. 1071–1077, 2011. https://doi.org/10.1016/j.trc.2011.06.008

[12] NXP Semiconductors, "MFRC522: Standard performance MIFARE and NTAG frontend," hoja de datos. https://www.nxp.com/docs/en/data-sheet/MFRC522.pdf

[13] GS1, *EPC Radio-Frequency Identity Generation-2 UHF RFID Standard*, archivo de especificaciones. https://ref.gs1.org/standards/gen2/archive

[14] Odoo S.A., "FEFO removal strategy," Odoo 19.0 Documentation. https://www.odoo.com/documentation/19.0/applications/inventory_and_mrp/inventory/shipping_receiving/removal_strategies/fefo.html

[15] Odoo S.A., "Putaway rules," Odoo 19.0 Documentation. https://www.odoo.com/documentation/19.0/applications/inventory_and_mrp/inventory/shipping_receiving/daily_operations/putaway.html

[16] Odoo S.A., "Locations," Odoo 19.0 Documentation. https://www.odoo.com/documentation/19.0/applications/inventory_and_mrp/inventory/management/warehouses/use_locations.html

[17] SQLite, "Write-Ahead Logging," documentación técnica. https://www.sqlite.org/wal.html

[18] NIST, *Guide to Operational Technology (OT) Security*, SP 800-82 Rev. 3, 2023. doi:10.6028/NIST.SP.800-82r3.

[19] Odoo S.A., "External JSON-2 API," Odoo 19.0 Documentation. https://www.odoo.com/documentation/19.0/developer/reference/external_api.html

[20] Odoo S.A., "External RPC API," Odoo 19.0 Documentation. https://www.odoo.com/documentation/19.0/developer/reference/external_rpc_api.html

[21] F. T. Liu, K. M. Ting y Z.-H. Zhou, "Isolation Forest," en *Proc. IEEE International Conference on Data Mining (ICDM)*, 2008, pp. 413–422, doi:10.1109/ICDM.2008.17.

[22] R. J. Hyndman y G. Athanasopoulos, *Forecasting: Principles and Practice*, 3a ed. OTexts, 2021. https://otexts.com/fpp3/

[23] SimPy, "Overview," documentación del marco de simulación de eventos discretos, v. 4.1.2. https://simpy.readthedocs.io/en/stable/

[24] J. D. C. Little, "A proof for the queuing formula: L = λW," *Operations Research*, vol. 9, no. 3, pp. 383–387, 1961. doi:10.1287/opre.9.3.383.

[25] R. G. Sargent, "Verification and validation of simulation models," *Journal of Simulation*, vol. 7, pp. 12–24, 2013. doi:10.1057/jos.2012.20.

[26] NIST/SEMATECH, "Confidence intervals for proportions," *e-Handbook of Statistical Methods*, sec. 7.2.4.1. https://www.itl.nist.gov/div898/handbook/prc/section2/prc241.htm

[27] ISO, *ISO 23247-1:2021, Automation systems and integration — Digital twin framework for manufacturing — Part 1: Overview and general principles*, 2021. https://www.iso.org/standard/75066.html

[28] ASQ, "PDCA Cycle," recursos de calidad. https://asq.org/quality-resources/pdca-cycle

[29] ASQ, "Eight Disciplines (8D) Model," recursos de calidad. https://asq.org/quality-resources/eight-disciplines-8d

## Anexo A. Contrato de eventos del portal RFID

El portal (ESP32 con lector, sensor de puerta y sensor de temperatura) envía eventos en formato JSON a un puente local dentro de la planta, que los valida, quita duplicados y los entrega al sistema. El puente persiste eventos en SQLite y deduplica por dispositivo, arranque y número de secuencia. El firmware de demostración mantiene una cola de eventos en RAM y reintenta mientras conserva alimentación; la capacidad es limitada. Una lectura ambigua o inconsistente genera revisión física, no una corrección automática del inventario.

**Tabla A1.** Tipos de evento.

| Tipo | Qué informa | Campos principales |
|---|---|---|
| `paso` | Una tarima cruzó el portal | `tag` (identificador de la etiqueta), `dir` (entrada, salida o desconocida) |
| `puerta` | La cortina cambió de estado | `estado` (abierta o cerrada), `abierta_s` (segundos que estuvo abierta) |
| `temp` | Lectura de temperatura cada 30 s | `c` (grados Celsius) |
| `latido` | La placa sigue funcionando (cada 10 s) | `rssi` (señal WiFi), `cola` (eventos pendientes) |

Con un solo lector la dirección alternada es una hipótesis. Con dos zonas de lectura se usa el orden de detección; una lectura parcial o discrepancia queda a revisión. El puente admite mensajes simulados del gateway UHF y entrega eventos numerados para una lectura incremental. El ensayo industrial aún no se ejecutó. El puente también relaciona la etiqueta con la etiqueta master de la tarima y avisa si la etiqueta no está dada de alta. Se desarrolló con un simulador del portal y pruebas automáticas, sin necesidad de contar con el hardware.

**Nota técnica.** El módulo de referencia para demostrar el contrato es de 13.56 MHz (HF) y solo lee a pocos centímetros. Para leer tarimas en la cortina se necesita un lector UHF (860 a 960 MHz), que se cotizará.

Para explicar estas reglas preparamos una animación 3D del portal con cinco casos: entrada, salida, lectura en una sola zona, tarima que llega a la cortina y se regresa, y tarima esperando junto a la puerta. En cada caso se ve la bitácora de lecturas y la decisión, con la misma ventana de 2 s del firmware. También muestra por qué el lector de la demostración no sirve para la cortina: con un alcance de centímetros, una tarima que pasa no se lee.

![Fig. A1. Animación del portal de dos zonas: la tarima pasa por la zona exterior (A) y luego por la interior (B), y el puente registra una entrada. La posición en el rack se confirma después con el escaneo (ilustración conceptual).](figuras3d/portal-entrada-3d.png)

![Fig. A2. Puertas de C1 y C2 en la simulación de planta, escenario UbicaJC con portal RFID: zonas A y B en el piso y aviso de salida pendiente de confirmar con escaneo (simulado).](figuras3d/puertas-rfid-3d.png)

## Anexo B. Supuestos de la simulación

**Tabla B1.** Valores principales y su origen. "Observado" es lo que vimos o nos informaron; "supuesto" es un valor propio sin medir.

| Parámetro | Valor | Origen |
|---|---|---|
| Canales por día | 120, en 2 camiones | Informado por personal y equipo; no medido |
| Líneas de descarga | 3 | Observado (plano) |
| Líneas de corte en uso | 2 | Observado |
| Montacargas | 2 por turno | Observado |
| Cámaras | 6: C1, C3A, C3B y C4 de congelado; C2 y C5 de fresco | Observado (plano) |
| Racks por cámara | 16 o 32, de 5 niveles | Plano interpretado: 144 racks, 720 niveles; pendiente confirmar con planta |
| Tarimas por nivel | 3 | Informado por personal |
| Super Vac y Smart Vac | 20 s y 1 min por ciclo | Observado |
| Capacidad de captura con escáner | +33% | Estimación del personal |
| Peso de un canal y rendimiento | 250 kg y 70% | Supuesto |
| Peso de una tarima | 800 kg (unas 26 tarimas por día) | Supuesto |
| Proporción de congelado | 60% | Supuesto |
| Tiempos de descarga, captura, corte, vacío y embalaje | 75 s, 60 s, 11 min, 6 min por canal y 8 min por tarima | Supuesto |
| Bolsas por canal | 24 | Supuesto |
| Velocidad del montacargas, maniobra y elevación | 1.2 m/s, 30 s y 12 s por nivel | Supuesto |
| Ubicaciones erróneas (fantasma) | 15% de las salidas (sensibilidad: 5, 8, 10, 12, 15, 20 y 30%) | Supuesto |
| Búsqueda media cuando hay una ubicación errónea | 10 min | Supuesto |
| Cumplimiento del doble escaneo y RFID | 90% y 97% (RFID ponderado por tasa de lectura) | Supuesto |
| Tasa de lectura del portal | 80% (parámetro de simulación, no tasa validada) | Supuesto; [10] muestra variación por contenido en contenedor, no estima el portal de planta |
| Escaneo adicional por movimiento | 15 s con doble escaneo y 3 s con RFID leído | Supuesto |
| Horizonte de simulación | 8 días de 16 h, 2 de calentamiento; 60 réplicas | Diseño experimental |
| Política de surtido de referencia | Cercanía, no verificada en planta | Supuesto; comparar con FEFO |

## Anexo C. Resultados completos y sensibilidades (simulados)

### Escenarios acumulativos

| Indicador | Hoy | + Escáner en recepción | + UbicaJC en cámaras | + Portal RFID |
|---|---|---|---|---|
| Tiempo medio de un canal en recepción (min) | 32.0 ± 0.0 | 24.3 ± 0.0 | 24.3 ± 0.0 | 24.3 ± 0.0 |
| Peor 5% en recepción (min) | 58.9 ± 0.1 | 44.5 ± 0.1 | 44.6 ± 0.0 | 44.6 ± 0.0 |
| Capturas manuales por canal | 3.0 ± 0.0 | 1.0 ± 0.0 | 1.0 ± 0.0 | 1.0 ± 0.0 |
| Búsqueda de tarimas (min por día) | 39.9 ± 2.4 | 38.5 ± 2.9 | 4.7 ± 1.0 | 1.5 ± 0.7 |
| Peor 5% de espera de una tarima antes de entrar a cámara (min) | 5.6 ± 0.8 | 5.4 ± 0.8 | 6.2 ± 0.2 | 5.9 ± 0.2 |
| Tiempo de carga de un camión (min) | 28.8 ± 0.7 | 28.5 ± 0.8 | 26.5 ± 0.3 | 24.9 ± 0.2 |
| Montacargas ocupados (%) | 12.0 ± 0.2 | 11.9 ± 0.3 | 12.9 ± 0.1 | 12.2 ± 0.1 |
| Líneas de corte ocupadas (%) | 68.8 ± 0.1 | 68.7 ± 0.1 | 68.7 ± 0.1 | 68.7 ± 0.1 |
| Estación de vacío ocupada (%) | 75.0 ± 0.0 | 75.0 ± 0.0 | 75.0 ± 0.0 | 75.0 ± 0.0 |

![Escenarios](simulacion/figuras/fig3_planta_escenarios.png)

### Qué dice el modelo

1. **Recepción:** con escáner, el tiempo medio de un canal baja de 32 a 24 min. Sale de la estimación del personal (capacidad +33%), así que es un supuesto sostenido por un testimonio, no una medición. Hay que cronometrarlo.
2. **Cámaras:** la búsqueda de tarimas baja de 40 a 5 min por día con UbicaJC y a 1.5 con el portal RFID. Pero el 15% de ubicaciones fantasma es un supuesto: es lo primero que mediría el piloto.
3. **El doble escaneo tiene un costo:** la espera de las tarimas antes de entrar sube un poco con UbicaJC (más segundos por movimiento). El portal RFID lo compensa casi por completo.
4. **Los montacargas no se saturan** (12% de ocupación) con 26 tarimas por día. Los recursos más cargados son el **vacío (75%)** y el **corte (69%)**, pero ambos tiempos son supuestos; el vacío sale alto por aritmética (4 bolsas por minuto entre las dos máquinas y 24 bolsas por canal, un dato que no tenemos). Es una hipótesis para verificar, no un hallazgo.
5. **Trazabilidad:** el escenario supone 3 capturas manuales por canal frente a 1; no se verificó una tercera captura en planta.

### Sensibilidad: ubicaciones fantasma

| % fantasma | Búsqueda por día: Hoy | +UbicaJC | +RFID | Carga de camión (min): Hoy | +UbicaJC | +RFID |
|---|---|---|---|---|---|---|
| 5 | 12.5 | 1.9 | 0.3 | 21.5 | 25.7 | 24.6 |
| 8 | 20.6 | 2.2 | 0.3 | 23.5 | 25.8 | 24.6 |
| 10 | 25.5 | 3.0 | 1.0 | 24.9 | 25.9 | 24.7 |
| 12 | 29.4 | 3.9 | 1.1 | 25.9 | 26.2 | 24.8 |
| 15 | 38.0 | 4.7 | 1.3 | 28.2 | 26.5 | 24.8 |
| 20 | 51.5 | 5.6 | 2.1 | 31.9 | 26.7 | 25.0 |
| 30 | 77.6 | 7.7 | 3.7 | 38.9 | 27.1 | 25.4 |

### Cuándo NO conviene (condiciones desfavorables)

- **Con pocas ubicaciones que no coinciden, UbicaJC hace más lenta la carga de camiones.** Con 5 % de fantasmas, cargar un camión toma 21.5 min hoy contra 25.7 con UbicaJC y 24.6 con portal RFID: surtir por caducidad (FEFO) obliga a sacar la tarima que caduca primero aunque esté lejos o arriba, y no hay búsquedas que ahorrar.
- **Cruce operativo simulado (no financiero):** UbicaJC empieza a acortar la carga cuando más de ~12 % de las salidas tienen ubicación que no coincide; con portal RFID, desde ~10 % (cruce entre puntos simulados de 5, 8, 10, 12, 15, 20, 30 %). Por eso lo primero que mide el piloto es ese porcentaje: si sale por debajo, ubicar y escanear sigue sin empeorar la carga, pero surtir por caducidad sí: la decisión es de Calidad (cuánto vale no sacar tarde lo que caduca primero).
- **El montacargas no trabaja menos: la búsqueda que se ahorra se va en surtir por caducidad.** Tiempo ocupado de los 2 montacargas por día con 15 % de fantasmas: hoy 227, con UbicaJC 247 y con portal RFID 234 min. Solo con 20 % o más de fantasmas baja el tiempo total (5 %: 186 / 243 / 233, 8 %: 197 / 244 / 232, 10 %: 207 / 245 / 233, 12 %: 213 / 246 / 234, 15 %: 227 / 247 / 234, 20 %: 249 / 248 / 235, 30 %: 291 / 251 / 237; hoy / UbicaJC / RFID). El valor es otro: menos búsquedas en el frío, tiempo de carga más predecible y trazabilidad, no horas de montacargas. Sigue lejos de saturar.
- La búsqueda diaria siempre baja, pero con pocos fantasmas el ahorro absoluto es chico (minutos al día).

### Ubicar contra surtir por caducidad (de dónde sale el costo)

UbicaJC hace dos cosas a la vez: registra bien dónde está cada tarima (escaneo, portal) y surte la que caduca primero (FEFO). El modelo supone que hoy se saca la tarima más cercana. Separando las dos:

| % fantasmas | Indicador | Hoy | UbicaJC sin FEFO | UbicaJC + RFID sin FEFO | UbicaJC con FEFO | UbicaJC + RFID con FEFO |
|---|---|---|---|---|---|---|
| 5 | Carga de camión (min) | 21.5 | 19.8 | 18.9 | 25.7 | 24.6 |
| 5 | Montacargas (min/día) | 186 | 190 | 181 | 243 | 233 |
| 15 | Carga de camión (min) | 28.2 | 20.5 | 18.9 | 26.5 | 24.8 |
| 15 | Montacargas (min/día) | 227 | 195 | 181 | 247 | 234 |

**Lectura:** ubicar y escanear no empeora la carga ni con 5 % de fantasmas, y con 15 % ahorra montacargas. Surtir por caducidad cuesta cerca de 50 min de montacargas al día y algunos minutos por camión: es el precio de cumplir FEFO, una decisión de Calidad e inocuidad, no de logística. Falta confirmar en planta si hoy se surte por cercanía (supuesto del modelo).

### Sensibilidad: peso de la tarima (cambia cuántas tarimas hay por día)

| kg por tarima | Tarimas por día | Carga de camión: Hoy (min) | +RFID (min) | Peor 5% de espera: Hoy | +RFID |
|---|---|---|---|---|---|
| 500 | 42.0 | 42.2 | 38.0 | 16.4 | 12.8 |
| 800 | 26.3 | 28.2 | 24.8 | 5.2 | 5.9 |
| 1000 | 21.0 | 25.2 | 21.0 | 4.2 | 4.5 |

### Sensibilidad: bolsas por canal (carga de la estación de vacío)

| Bolsas por canal | Estación de vacío ocupada (%) |
|---|---|
| 16 | 50 |
| 24 | 75 |
| 32 | 100 |
| 40 | 100 |

### Limitaciones

- Tiempos de descarga, captura, corte, vacío y embalaje, pesos y proporciones son supuestos sin medir.
- No modela mermas, caducidad en pesos, personas por turno ni averías.
- Los resultados no deben citarse como mediciones; sirven para decidir qué medir y para comparar escenarios entre sí.

### Una sola cámara: sensibilidad a las ubicaciones fantasma

| % fantasma | Búsqueda media (min) | Búsqueda por día, Zorro (min) | UbicaJC (min) | Peor 5%, Zorro (min) | UbicaJC (min) | Ciclo medio, Zorro | UbicaJC |
|---|---|---|---|---|---|---|---|
| 5 | 5 | 9.2 | 0.6 | 2.4 | 2.3 | 1.23 | 1.49 |
| 5 | 10 | 18.8 | 1.1 | 5.2 | 2.3 | 1.68 | 1.52 |
| 5 | 20 | 40.2 | 2.3 | 14.7 | 2.3 | 2.99 | 1.59 |
| 10 | 5 | 19.2 | 1.8 | 5.7 | 2.3 | 1.59 | 1.53 |
| 10 | 10 | 35.2 | 3.7 | 10.6 | 2.4 | 2.30 | 1.61 |
| 10 | 20 | 74.6 | 6.7 | 27.5 | 2.5 | 4.90 | 1.78 |
| 20 | 5 | 36.8 | 3.5 | 9.2 | 2.6 | 2.24 | 1.61 |
| 20 | 10 | 71.9 | 7.5 | 19.1 | 2.7 | 3.90 | 1.76 |
| 20 | 20 | 148.9 | 15.3 | 47.0 | 3.4 | 9.18 | 2.24 |
| 30 | 5 | 54.2 | 5.3 | 11.4 | 2.7 | 2.85 | 1.66 |
| 30 | 10 | 110.7 | 10.8 | 24.4 | 3.1 | 5.49 | 1.91 |
| 30 | 20 | 225.6 | 19.4 | 61.2 | 4.5 | 14.16 | 2.45 |

### Una sola cámara: sensibilidad a la carga

| Tarimas/día | Pasillo ocupado Zorro (%) | UbicaJC (%) | Espera Zorro (min) | UbicaJC (min) | Peor 5% Zorro | UbicaJC |
|---|---|---|---|---|---|---|
| 36 | 8.5 | 10.6 | 0.17 | 0.09 | 5.2 | 2.3 |
| 72 | 17.0 | 20.6 | 0.28 | 0.19 | 7.9 | 2.8 |
| 108 | 25.0 | 31.0 | 0.34 | 0.29 | 10.7 | 3.3 |
| 144 | 33.5 | 40.5 | 0.43 | 0.40 | 14.6 | 4.0 |
| 180 | 41.3 | 50.8 | 0.48 | 0.52 | 16.5 | 5.3 |

![Fig. C1. Una sola cámara: tiempo perdido buscando y peor 5% de las salidas, según las ubicaciones fantasma (simulado).](simulacion/figuras/fig1_fantasmas.png)

![Fig. C2. Una sola cámara: ocupación del pasillo según la carga diaria (simulado).](simulacion/figuras/fig2_carga_pasillo.png)


## Anexo D. Bitácora de visitas a Carnes JC

| Visita | Fecha | Asistentes | Actividad y aprendizaje |
|---|---|---|---|
| 1 | Octubre de 2026; día pendiente de confirmar | Mauro, representante del equipo | Recorrido: recepción de canales, corte, vacío, embalaje, valor agregado y cámaras. Se observó captura en Odoo y papel. El personal describió el sistema anterior Zorro y dificultades ante falta de internet. Se identificó el riesgo de discrepancias entre registro y ubicación física. |
| 2 | 26 de octubre de 2026 | Mauro, Héctor y Francisco | Visita de finalistas y reunión con el subdirector. La empresa mostró una plataforma de ubicaciones similar a la propuesta inicial. Se recibió orientación para seguir innovando y buscar valor adicional. |
| 3 | 12 de noviembre de 2026 (fecha programada; confirmar correspondencia con visita realizada) | Mauro | Conversación con Logística y Sistemas: plataforma con vista 3D y varias áreas; se mencionaron conteos cíclicos y evaluación de etiquetas RFID para frío. No se observaron las funciones de analítica propuestas; no se puede concluir que la plataforma carezca de ellas. |

**Evidencia de programación de la visita 2.** Aviso del programa para los equipos de Fase 3: lunes 26 de octubre de 2026, llegada 13:45 h, recorrido de 14:00 a 15:00 h y reunión con el subdirector a partir de las 15:00 h. Se autorizó la participación de todos los integrantes; en la visita anterior solo podía asistir un representante por equipo. Se solicitó actualizar los formatos de acceso para el periodo del 26 de octubre al 8 de diciembre. El aviso acredita la programación, no la entrega efectiva de los formatos ni la duración real de las actividades. La asistencia indicada en la tabla corresponde al relato del equipo.

La fecha exacta de la visita 1, posiblemente anterior a la entrega del anteproyecto, y la correspondencia de la visita 3 realizada con el rol del 12 de noviembre se mantienen pendientes de confirmación.

El rol oficial asignó al equipo 21 una visita el jueves 12 de noviembre de 2026, de 14:40 a 15:10 h, y otra el jueves 26 de noviembre, de 14:40 a 15:10 h. Los roles enumeran integrantes y asesor, pero no certifican asistencia. La visita del 26 de noviembre queda como programada, asistencia no confirmada; no se contabiliza como actividad realizada. Las fotografías y el plano solo deben difundirse con autorización de la empresa.

## Anexo E. Control de cambios

| Cambio | Causa y evidencia | Decisión | Aprobación formal |
|---|---|---|---|
| Reenfoque de alcance | Nueva plataforma interna observada durante el concurso | Complementar con evidencia RFID, conteo dirigido y evaluación de escenarios; no sustituir el sistema vigente | Pendiente de documentar |
| Piloto industrial no ejecutado | Sin acceso a datos operativos ni ambiente de pruebas ERP | Sustituir mediciones industriales por experimentos sintéticos claramente rotulados y diseñar un piloto futuro | Pendiente de documentar |
| Demostración de operación | Necesidad de mostrar efectos de la propuesta sin instalación | Utilizar prototipo web, simulador del portal y visualización 3D de eventos discretos | Decisión técnica del equipo; fecha por confirmar |
| Tecnología RFID | RC522 de corto alcance no representa el desempeño UHF industrial | Mantener RC522 como demostrador; ensayar dos zonas de lectura y cotizar UHF industrial para piloto | Pendiente de validación física |
| Estrategia analítica | Comparación sintética de 30 semillas favorece regla de supervisor + portal | Iniciar con la regla explicable y evaluar IA como segunda opinión con datos reales | Propuesta para el comité |
| Efectos del surtido FEFO | Separación de escenarios simulados muestra costo de recorrido adicional | Medir búsqueda, ciclo total y merma por separado; respetar la política de Calidad | Propuesta para el comité |

## Anexo F. Seguimiento semanal (PPC y PAER)

Definiciones del taller: PPC = tareas completadas ÷ tareas programadas × 100. PAER = acciones semanales realizadas ÷ comprometidas × 100. No se calcula un porcentaje cuando los datos de ejecución no están confirmados. El anteproyecto original conserva su carácter de línea base.

| Semana | Ventana de referencia | Actividad original | Ejecución histórica |
|---|---|---|---|
| S1 | 13–16 oct | Diagnóstico y línea base | Por confirmar |
| S2 | 19–23 oct | Codificación y diseño | Por confirmar |
| S3 | 26–30 oct | Desarrollo I | Visita de finalistas el 26 oct; demás actividades por confirmar |
| S4 | 3–6 nov | Desarrollo II | Por confirmar |
| S5 | 9–13 nov | Integración | Por confirmar |
| S6 | 17–20 nov | Piloto y mediciones | Piloto industrial no realizado |
| S7 | 23–27 nov | Cierre y análisis | Por confirmar fechas de actividades |

**Evidencia técnica disponible al cierre de la revisión del 30 de noviembre:** prototipo de inventario, contrato y puente de eventos RFID, simulador, simulación de planta, comparación analítica, visualización tridimensional, laboratorio de decisiones y fuentes de reporte/presentación. Los archivos y pruebas de GitHub permiten comprobar existencia y versiones; no certifican fechas de ejecución de cada actividad del plan original. La revisión 7d129049 cuenta con 12 pruebas de navegador aprobadas y validación general exitosa: https://github.com/mauspaces/Carnes-JC-J-venes-Impulsando-la-industia/actions/runs/46583176255. Se conserva como evidencia de cierre técnico, sin asignar retrospectivamente porcentajes PPC o PAER.

### Hitos oficiales de cierre del concurso

El aviso de fechas importantes del programa establece: entrega del proyecto final el 30 de noviembre de 2026, hasta las 23:00 h; presentación final el 1 de diciembre de 2026; ceremonia de premiación el 8 de diciembre de 2026. Son fechas programadas, no constancias de entrega o participación. La bitácora conserva la trazabilidad de los cambios sin atribuir cierres históricos sin evidencia.

### Replanificación de referencia

| Paquete | Ventana sugerida | Entregable verificable |
|---|---|---|
| Diagnóstico y riesgos | S1 | Mapa de proceso y observaciones |
| Diseño de solución | S2 | Modelo de posiciones, arquitectura y contrato |
| Prototipo y portal | S3 | Demo de movimientos y eventos |
| Simulación y analítica | S4 | Modelos, supuestos y resultados reproducibles |
| Integración y evaluación | S5 | Pruebas, escenarios de costo y riesgo |
| Diseño del piloto | S6 | Protocolo, KPIs y criterios de aceptación |
| Entrega y cierre | S7 | Reporte, presentación, guion y checklist |

La replanificación no es evidencia retrospectiva. El documento editable `docs/plan-trabajo-editable.md` contiene tareas A01–A13, responsables sugeridos, dependencias, Gantt, control PPC/PAER y riesgos. El equipo registrará únicamente fechas, responsables y cierres respaldados por evidencia.


| Semana | Actividad principal | Evidencia disponible |
|---|---|---|
| S1 | Diagnóstico y riesgos | Registro de la primera visita y mapa del proceso |
| S2 | Diseño de la solución | Codificación de posiciones y arquitectura |
| S3 | Prototipo y portal | Demostrador web y contrato de eventos RFID |
| S4 | Simulación y analítica | Modelos y resultados reproducibles |
| S5 | Integración y evaluación | Pruebas automáticas y escenarios de costo |
| S6 | Diseño del piloto | Protocolo, indicadores y criterios de aceptación |
| S7 | Entrega y cierre | Reporte técnico y presentación |

**Lecciones aprendidas:** confirmar desde el inicio acceso, responsables, calendario, datos y restricciones de publicación; registrar desviaciones conforme ocurren y conservar evidencia verificable. En el piloto futuro se propone revisión semanal PDCA y análisis 8D para desviaciones recurrentes.

## Anexo G. Capturas del prototipo

![Fig. G1. Prototipo web de UbicaJC con datos simulados: mapa de las 6 cámaras y de la cámara C4.](../prototipo/capturas/mapa-escritorio.png)

![Fig. G2. Vista en 3D de una cámara, con la ocupación y las tarimas próximas a caducar.](../prototipo/capturas/vista-3d.png)

![Fig. G3. Gemelo digital 3D, escena de la búsqueda: el sistema indica una posición en la cámara C2 donde la tarima no está y el montacargas recorre el pasillo (simulado).](figuras3d/busqueda-3d.png)

### Conceptos de pantalla (propuestas no implantadas)

Maquetas diseñadas por el equipo para mostrar cómo se vería UbicaJC en uso. **Son conceptos con datos de ejemplo; no son un sistema en operación ni contienen datos reales de la empresa.**

![Fig. G5. Concepto: pantalla del montacarguista, con la posición sugerida y la confirmación por escaneo.](conceptos/concepto-montacargas.png)

![Fig. G6. Concepto: alerta de lotes en riesgo y conteos pendientes.](conceptos/concepto-lotes-en-riesgo.png)

![Fig. G7. Concepto: cadena de frío de una tarima, con los datos que registraría el portal.](conceptos/concepto-cadena-de-frio.png)

![Fig. G8. Concepto: tablero de dirección con indicadores y ocupación de las seis cámaras.](conceptos/concepto-tablero-direccion.png)

## Anexo H. Fuentes y su nivel de confianza

**Tabla H1.** Relación entre investigación documental y decisiones de ingeniería. Se consultaron registros editoriales y resúmenes, fichas oficiales de normas y documentación técnica disponible. No se afirma haber auditado los textos completos de normas de pago ni haber realizado una revisión sistemática.

| Área | Referencias | Decisión que fundamentan | Límite de transferencia |
|---|---|---|---|
| Exactitud y operación de almacenes | [1], [4], [5], [3] | Verificación física, conteo dirigido y comparación de políticas de surtido | Los porcentajes externos no representan Carnes JC |
| Caso industrial comparable | [2] | Complementar el WMS con evidencia RFID | Beneficio declarado por otra empresa |
| Trazabilidad alimentaria | [6], [7], [8], [9] | Identificador logístico, eventos y vínculo con lote | No certifica cumplimiento del prototipo |
| RFID y cadena fría | [10], [12], [13], [11] | Separar demostración HF de piloto UHF; medir orientación y cobertura | Los estudios en contenedores no validan la cortina real |
| ERP e interoperabilidad | [14], [15], [19], [16], [20] | Fuente de verdad, permisos e integración por eventos | Versión y módulos de planta no verificados |
| Persistencia y seguridad | [17], [18] | Registro transaccional, segmentación y controles de acceso | Requisitos industriales aún pendientes |
| Analítica y pronóstico | [21], [22] | Comparar IA contra regla y evaluar cronológicamente | Experimento sintético, sin eficacia industrial demostrada |
| Simulación y madurez | [24], [25], [23], [27] | Ley de Little, verificación, eventos discretos y evolución hacia gemelo | Modelo no calibrado con datos reales |
| Muestreo y sostenimiento | [26], [28], [29] | Incertidumbre de proporciones, PDCA y 8D | Metas de aceptación propuestas |

Se distingue la evidencia experimental de la documentación normativa y comercial. La evidencia de Eskimo procede de declaraciones de la empresa; los estudios de Laniel evalúan contenedores refrigerados, no una cortina de Carnes JC. Ninguna tasa ni ahorro publicado sustituye las mediciones del piloto.


## Anexo I. Modelo de análisis (IA) con datos sintéticos

**Todo lo de este anexo es simulado.** Se generaron 90 días de operación de las seis cámaras con errores de registro inyectados a propósito; como los errores los pusimos nosotros, sabemos qué posiciones son fantasma y podemos medir al modelo. Los primeros 30 días se cuenta al azar y se juntan datos para entrenar; en los 60 siguientes se comparan cinco estrategias con 30 semillas: azar, regla de supervisor, regla con portal, Isolation Forest e Isolation Forest con portal. La evaluación es circular porque los errores sintéticos se inyectan utilizando señales que luego se evalúan; no demuestra eficacia industrial. El modelo solo ve lo que el sistema registra, nunca la ubicación física real. Código y pruebas en `proyecto-final/ia/`.

**Tabla I1.** Supuestos del modelo.

| Parámetro | Valor | Origen |
|---|---|---|
| Tarimas por día y peso | 26 y 800 kg (60% congelado) | Igual que la simulación de planta (Anexo B) |
| Posiciones contadas por día | 10 | Supuesto |
| Movimientos tecleados en vez de escaneados | 5% (20% si la tarima esperó más de 3 h o es de noche) | Supuesto |
| Movimiento tecleado que queda en otra posición | 35% | Supuesto |
| Salidas sin registro | 3% de las tarimas surtidas | Supuesto |
| Reubicaciones sin registro | 0.8 por día | Supuesto |
| El surtidor reporta "no encontrado" | 35% de las veces | Supuesto |
| Lectura del portal RFID | 85% | Supuesto, a medir en el piloto [10] |
| Precio de referencia | $120 por kg | Supuesto del reporte |
| Isolation Forest | 60 árboles, muestra de 256 | Valores usuales del método [21] |


Datos sintéticos, 30 semillas, 60 días de prueba después de 30 de entrenamiento. 10 posiciones contadas por día en todos los casos. Media (mínimo a máximo entre semillas).

| Estrategia | Fantasmas en el sistema (promedio diario) | % de conteos que encuentran un error | % de fantasmas del día encontrados | Búsquedas fallidas en 60 d | Merma (kg en 60 d) |
|---|---|---|---|---|---|
| Conteo al azar (hoy) | 47.1 (37.7 a 55.0) | 8.6 (6.2 a 11.8) | 1.8 (1.4 a 2.4) | 2320 (1756 a 3133) | 11493 (3200 a 30400) |
| Regla de supervisor (sin IA) | 28.1 (20.8 a 39.5) | 16.8 (13.7 a 19.0) | 5.9 (4.0 a 7.4) | 579 (270 a 986) | 4240 (0 a 18400) |
| Regla de supervisor + regla del portal RFID | 18.5 (14.3 a 23.1) | 18.8 (14.8 a 21.7) | 9.7 (7.7 a 11.8) | 271 (150 a 468) | 3547 (0 a 20000) |
| Modelo IA | 30.2 (22.9 a 40.2) | 16.2 (13.2 a 20.2) | 5.4 (3.9 a 7.4) | 743 (425 a 1115) | 4933 (0 a 18400) |
| Modelo IA + regla del portal RFID | 20.5 (15.6 a 24.6) | 18.3 (14.5 a 22.5) | 8.6 (6.3 a 10.8) | 415 (262 a 624) | 4427 (0 a 17600) |

### Lotes en riesgo de caducar (Modelo B)

Alerta cuando, al ritmo pronosticado de salidas, una tarima no alcanza a salir en los próximos 10 días. 'Anticipada' = la alerta llegó al menos 7 días antes de caducar.

| Estrategia de conteo | Merma total | Merma anticipada por la alerta | En pesos (a $120 /kg, supuesto) | Alertas en 60 d | % de alertas que terminaron en merma |
|---|---|---|---|---|---|
| Conteo al azar (hoy) | 11493 (3200 a 30400) kg | 4827 (0 a 25600) kg | $579,200 de $1,379,200 | 63 | 23 % |
| Regla de supervisor (sin IA) | 4240 (0 a 18400) kg | 3093 (0 a 18400) kg | $371,200 de $508,800 | 51 | 10 % |
| Regla de supervisor + regla del portal RFID | 3547 (0 a 20000) kg | 2427 (0 a 14400) kg | $291,200 de $425,600 | 43 | 10 % |
| Modelo IA | 4933 (0 a 18400) kg | 3680 (0 a 17600) kg | $441,600 de $592,000 | 50 | 12 % |
| Modelo IA + regla del portal RFID | 4427 (0 a 17600) kg | 3120 (0 a 13600) kg | $374,400 de $531,200 | 47 | 11 % |

**Falsas alarmas:** la mayoría de las alertas no termina en merma: la tarima alcanza a salir. En el modelo nadie actúa sobre la alerta; en la realidad, adelantar la salida de esas tarimas es justamente su uso, y cambiaría estas cifras. Aun así, son cerca de una alerta diaria para revisar: el piloto debe medir cuántas son útiles antes de automatizar cualquier acción.

### Ejemplo: las 10 posiciones que el modelo manda contar un día

| Posición | Puntaje | ¿Era fantasma? | Por qué |
|---|---|---|---|
| C4-R25-N3 | 0.688 | no | su último movimiento se tecleó, no se escaneó; se acomodó de noche; esperó mucho para acomodarse |
| C2-R16-N4 | 0.681 | no | mucho tiempo sin moverse para su producto; ya salieron tarimas más nuevas de su producto (FEFO saltado); esperó mucho para acomodarse; reportes de 'no encontrado' en su rack esta semana; reportada como 'no encontrada' |
| C3A-R26-N1 | 0.677 | no | su último movimiento se tecleó, no se escaneó; se acomodó de noche; esperó mucho para acomodarse |
| C3B-R05-N5 | 0.651 | no | mucho tiempo sin moverse para su producto; ya salieron tarimas más nuevas de su producto (FEFO saltado); reportes de 'no encontrado' en su rack esta semana; reportada como 'no encontrada' |
| C1-R14-N3 | 0.648 | no | su último movimiento se tecleó, no se escaneó; esperó mucho para acomodarse; reportes de 'no encontrado' en su rack esta semana |
| C4-R15-N5 | 0.629 | no | su último movimiento se tecleó, no se escaneó; esperó mucho para acomodarse; reportes de 'no encontrado' en su rack esta semana |
| C5-R06-N4 | 0.628 | no | mucho tiempo sin moverse para su producto; ya salieron tarimas más nuevas de su producto (FEFO saltado); se acomodó de noche; esperó mucho para acomodarse |
| C3A-R30-N5 | 0.627 | no | su último movimiento se tecleó, no se escaneó; reportes de 'no encontrado' en su rack esta semana; reportada como 'no encontrada' |
| C3B-R08-N2 | 0.624 | no | se acomodó de noche; esperó mucho para acomodarse; reportada como 'no encontrada' |
| C3B-R24-N4 | 0.617 | no | su último movimiento se tecleó, no se escaneó; esperó mucho para acomodarse |

Ese día, 0 de las 10 posiciones elegidas tenía un error. En promedio el modelo encuentra un error en 16% de sus conteos (18% con el portal), contra 9% al azar. Los errores encontrados se corrigen, por eso al día siguiente quedan menos fantasmas por encontrar.

### Comparación pareada (misma semilla, distinta estrategia)

Diferencia media por semilla e intervalo de confianza del 95 %. Si el intervalo cruza el cero, no hay diferencia demostrable.

| Comparación | Δ fantasmas por día | Δ % de conteos con error |
|---|---|---|
| Modelo IA − Regla de supervisor (sin IA) | +2.1 (+0.0 a +4.2) | -0.6 (-1.2 a +0.1) |
| Modelo IA + regla del portal RFID − Regla de supervisor + regla del portal RFID | +2.0 (+1.0 a +2.9) | -0.5 (-1.2 a +0.1) |
| Regla de supervisor + regla del portal RFID − Conteo al azar (hoy) | -28.7 (-30.5 a -26.9) | +10.2 (+9.6 a +10.9) |

### Cómo leer esta comparación

- **Es circular a propósito y hay que decirlo.** El mundo sintético genera los errores con las mismas señales que usa el modelo (movimiento tecleado, acomodo nocturno, espera larga). El experimento muestra que, *si* esas señales anticipan los errores, elegir qué contar con ellas encuentra más errores que contar al azar. Si anticipan o no los errores reales, solo lo dice el piloto.
- **La regla de supervisor (sin IA) es la línea base honesta.** Usa las mismas señales en un orden fijo decidido antes de comparar. En esta corrida, la de mayor % de conteos con error es: **Regla de supervisor (sin IA)** (y con portal: **Regla de supervisor + regla del portal RFID**). Si en el piloto la regla iguala al modelo, conviene empezar con la regla (más barata y explicable) y dejar el modelo como mejora.
- **La regla del portal es la que más aporta**: una salida leída sin orden de surtido es evidencia directa, no una sospecha.
- La merma baja en promedio cuando se cuenta mejor (un sistema corregido surte por FEFO la tarima correcta), pero los rangos entre las 30 semillas se traslapan mucho: es un mecanismo plausible, no una cifra para prometer.

Todo se debe reentrenar y medir con los datos del piloto.

## Anexo J. Diseño de la conexión con Odoo


**Es un diseño, no una integración probada.** No tuvimos acceso al Odoo de Carnes JC; la versión, la edición y los módulos activos se deben confirmar con el área de sistemas.

### Quién manda en cada dato

| Dato | Fuente de verdad | Por qué |
|---|---|---|
| Producto, lote, fechas de producción y caducidad, kilos y cajas | Odoo | Ya se capturan ahí en producción y embalaje |
| Posición física de cada tarima (cámara, rack y nivel) | Plataforma autorizada por Sistemas | Se confirma con doble escaneo y conciliación física; el portal genera evidencia, no autoriza ajustes |
| Pedidos y órdenes de salida | Odoo | UbicaJC solo indica qué tarima sacar (FEFO) y confirma la salida |
| Entradas y salidas por la cortina, puerta y temperatura | Portal RFID → UbicaJC | Son eventos adicionales propuestos; verificar cobertura de la plataforma vigente |

La integración propuesta no debe duplicar el inventario: la plataforma autorizada leerá de Odoo y escribirá solo movimientos confirmados, previa conciliación. La demostración no tiene conexión a Odoo.

### Cómo se representa en Odoo

Se usan funciones estándar del módulo de Inventario, sin programar módulos nuevos dentro de Odoo.

| En UbicaJC | En Odoo | Nota |
|---|---|---|
| Posición `C3A-R07-N3` | Ubicación interna (`stock.location`) hija de la ubicación de la cámara, con el mismo código como código de barras | 720 niveles (144 racks de 5 niveles), con 2,160 plazas teóricas si se confirman tres tarimas por nivel. Validar el plano y definir código de plaza antes de cargar |
| Tarima (etiqueta master) | Paquete (`stock.quant.package`) con el número de la master como nombre | Requiere activar "Paquetes" en Inventario |
| Lote | Lote (`stock.lot`) con fecha de caducidad | Requiere "Lotes y números de serie" y "Fechas de caducidad" |
| Producto `RES-1101` | Producto (`product.product`), referencia interna | Ya existe |
| Acomodo o reubicación | Transferencia interna del paquete a la nueva ubicación | Se crea y se valida en una sola operación |
| Salida | La línea de la orden de salida que ya existe, con el paquete y la ubicación escaneados | Odoo puede sugerir el lote por FEFO [14]; UbicaJC agrega la posición física |
| Tag RFID | Tabla del puente (`portal/puente/tags.json`) o un campo adicional en el paquete | Se decide con sistemas |

### Flujos

| Momento | Dirección | Qué pasa |
|---|---|---|
| Al arrancar y cada 5 minutos | Odoo → UbicaJC | Lee catálogo, lotes con caducidad y paquetes nuevos de embalaje. Se guarda una copia local para trabajar sin internet |
| Al escanear una master desconocida | Odoo → UbicaJC | Consulta ese paquete en el momento; si no hay red, usa los datos de la etiqueta GS1-128 y lo confirma al reconectar |
| Acomodo o reubicación confirmados | UbicaJC → Odoo | Transferencia interna del paquete a la posición |
| Salida confirmada | UbicaJC → Odoo | Valida la línea de la orden de salida con el paquete escaneado |
| Alerta del portal (salida sin orden) o conteo con diferencia | UbicaJC → Odoo | Se registra como ajuste solo cuando el supervisor lo autoriza |

### Sin internet y sin duplicados

- UbicaJC corre en un servidor dentro de la planta. Sin internet sigue operando y guarda los movimientos en una cola, como ya lo muestra el prototipo.
- Se propone una clave de idempotencia global por movimiento, una restricción única en la integración y confirmación transaccional o conciliación antes de reintentar. Buscar una referencia por sí solo no impide duplicados concurrentes. El puente RFID ya deduplica eventos en SQLite, pero la aplicación web no implementa este mecanismo para Odoo.
- Si Odoo rechaza un movimiento (por ejemplo, el paquete ya salió), queda en una bandeja de revisión para el supervisor; no se pierde ni se fuerza.

### Interfaz técnica

- La API externa de Odoo. En la versión 19 se documenta la API JSON-2: `POST /json/2/<modelo>/<método>` (por ejemplo, `stock.quant.package/search_read`), autenticada con una clave de API en el encabezado `Authorization` [19]. La misma documentación marca como obsoletas las interfaces XML-RPC y JSON-RPC, con retiro previsto en Odoo 22 [19]. Si la planta usa una versión anterior, Sistemas evaluará XML-RPC o una interfaz propia según edición, permisos y despliegue. La API externa de Odoo Online requiere un plan compatible.
- Un usuario de integración propio, con permisos solo de Inventario, y su propia clave de API. Nada de contraseñas de personas.
- Conexión solo desde el servidor de la planta, por HTTPS.

### Si la plataforma nueva de sistemas ya maneja ubicaciones

UbicaJC no compite con ella: publica sus eventos (pasos por el portal, movimientos confirmados, alertas de la IA) en el mismo formato del contrato, y esa plataforma decide cómo los guarda en Odoo. Lo que aporta UbicaJC son el portal, la confirmación física y la analítica.

### Implantación por fases

| Fase | Qué se hace | Riesgo para la operación |
|---|---|---|
| 0. Solo lectura | UbicaJC lee de una copia de prueba autorizada y minimizada | Bajo, sujeto a seguridad y acceso |
| 1. Escritura en prueba | Se escriben transferencias en la copia de prueba y se comparan con casos conocidos | Bajo, ambiente aislado |
| 2. Piloto | Una cámara en paralelo; sin escritura productiva hasta autorización expresa | Controlado, con reversión y conciliación |
| 3. Todas las cámaras | Se retira el registro manual | Se decide con los resultados del piloto |

### Lo que necesitamos de sistemas de Carnes JC

1. Versión y edición de Odoo (Community o Enterprise, en servidor propio u Odoo Online).
2. Si ya usan ubicaciones internas, paquetes y lotes con caducidad en Inventario.
3. Un usuario de integración con clave de API y una copia de prueba de la base.
4. Si la plataforma nueva escribe ubicaciones en Odoo, para definir cuál de los dos lo hace.

## Anexo K. Requisitos de implantación y ensayo RFID

### Requisitos del portal UHF (para cotizar)

- **Dos antenas por cortina** (exterior e interior) o dos zonas de lectura: la dirección sale del orden de lectura. Con una sola antena, si se lee el 90 % de los cruces, una cuarta parte de los pasos quedaría con la dirección al revés sin aviso (análisis Monte Carlo); con dos, ninguno, y lo dudoso va a revisión.
- **Etiquetas para frío** (operación a −25 °C o menos y ciclos de condensación) pegadas por fuera del emplaye de la tarima, lejos de la carne: el agua absorbe la señal UHF. En un contenedor marítimo refrigerado, Laniel y Émond (2010; https://doi.org/10.1016/j.ifset.2010.06.005) reportaron 97.6 % de lectura de etiquetas RFID de temperatura en carga de enlatado y 61.9 % en carne fresca. El montaje y tipo de etiqueta no equivalen al portal UHF pasivo propuesto; estos valores no se utilizan como pronóstico de desempeño.
- **Etiquetas para metal** si quedan sobre partes metálicas de la tarima o del rack.
- **Antenas y lector para ambiente frío y húmedo** (IP65 o mejor; verificar rango de temperatura del fabricante) y alimentación por PoE para no llevar contactos a la cortina.
- **Gateway** que hable el SDK del lector y publique `rfid.read` al puente (`POST /api/lecturas`, ver `CONTRATO.md`), con el mapa de antenas en `portal/puente/antenas.json`.
- **Respaldo:** la etiqueta master con código de barras sigue siendo el registro oficial; el portal agrega evidencia, no reemplaza el escaneo de posición.

### Ensayo de aceptación propuesto (antes de comprar para todas las cámaras)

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
