# PROYECTO FINAL

**Proyecto:** UbicaJC: trazabilidad y ubicación de tarimas en las cámaras de Carnes JC
**Reto:** Gestión y Administración de Inventarios · Jóvenes Impulsando la Industria 2026
**Institución:** Instituto Tecnológico de Hermosillo (TecNM)
**Integrantes:** Héctor Rafael Esquer Camacho · Mauro Acuña Olivarria · Francisco Efraín Pazos Quintero
**Asesor:** Jesús Renato Montoya Morales
**Lema:** «Tradición trazable: cada tarima en su lugar»

> BORRADOR. Lo marcado con [V] debe verificarse antes de entregar. Lo marcado con [DATO] falta confirmar con el equipo.

**Resumen.** Este trabajo presenta UbicaJC, una propuesta de ubicación y trazabilidad de tarimas para las seis cámaras de Carnes JC, en respuesta al reto de gestión y administración de inventarios del programa Jóvenes Impulsando la Industria 2026. Con base en visitas a la planta se identificó que las tarimas llegan identificadas, pero su ubicación depende de un registro manual, lo que produce ubicaciones erróneas, búsquedas largas, doble captura y dependencia de internet. Se propone asignar un código a cada posición de rack, confirmar cada movimiento con doble lectura, sugerir el acomodo según la fecha de caducidad y registrar entradas y salidas con un portal RFID en la cortina de cada cámara. Se desarrollaron un prototipo web, un contrato de eventos con simulador para el portal y un modelo de simulación de eventos discretos de la planta con 120 canales por día. Los resultados son simulados y dependen de supuestos declarados: la búsqueda de tarimas pasaría de unos 40 a menos de 5 minutos por día, y el beneficio crece con la frecuencia de las ubicaciones erróneas. Se propone un piloto de cuatro semanas para medir esas variables.

**Palabras clave.** trazabilidad, RFID, cadena de frío, simulación de eventos discretos, inventario, FEFO.

## Introducción

Carnes JC es una empresa sonorense con unos 40 años de trayectoria y alrededor de 450 colaboradores. Procesa carne en Hermosillo, la distribuye en varios estados y exporta a Japón, Estados Unidos, Canadá, Rusia y Vietnam. Para una empresa así, saber qué producto tiene, en qué lote está y dónde se encuentra no es un detalle de almacén: de eso depende cumplir con sus clientes y con la inocuidad.

En el reto que plantearon, la empresa nos preguntó cómo mejorar la identificación, ubicación y gestión del inventario para hacer más eficiente la operación de los almacenes. Este proyecto responde a esa pregunta en las seis cámaras de conservación, que es donde se pierde el vínculo entre lo que dice el sistema y lo que hay en los racks.

Presentamos UbicaJC, un sistema que asigna una dirección a cada posición de rack, obliga a confirmar cada movimiento de tarima, sugiere dónde acomodar según la fecha de caducidad y puede registrar entradas y salidas de forma automática con RFID en la cortina de cada cámara. Lo acompañamos con una simulación de la operación y con un modelo de análisis de datos, que sirven para estimar el efecto de la propuesta y para decidir cómo validarla en un piloto.

Queremos ser claros desde el principio: no tuvimos acceso a datos de operación medidos por nosotros. Lo que presentamos se apoya en lo que observamos en nuestras visitas, en investigación con fuentes y en un modelo con supuestos declarados. Los resultados de la simulación son estimaciones y así se indican en todo el documento.

## Descripción del problema y justificación

### Lo que observamos

El equipo asistió a tres visitas descritas: Mauro participó como representante en la primera, los tres integrantes asistieron a la segunda y Mauro sostuvo el diálogo técnico de la tercera con personal de Logística y Sistemas. Una cuarta visita se recuerda como posible, sin asistencia confirmada. Seguimos el recorrido desde recepción hasta las cámaras.

- **Recepción.** Llegan unos 120 canales al día. Se observó captura en Odoo y en una hoja física; también había una ventana de Excel abierta, pero no se confirmó su uso. No hay escáner, y la etiqueta del canal parece no traer código de barras [DATO].
- **Corte, vacío y embalaje.** Las cajas se etiquetan, se arma la tarima y se emplaya. La tarima lleva una etiqueta master con código de barras. El montacarguista ya usa una pistola para leerla.
- **Cámaras.** Según el plano de la planta, son seis: C1 (congelado nacional), C3A, C3B y C4 (conservación de congelado), C2 (fresco nacional) y C5 (conservación de fresco). Las de congelado trabajan alrededor de -18 °C. Tienen 16 o 32 racks de cinco niveles y, según nos explicaron, caben tres tarimas por nivel [DATO]. Hay dos montacargas por turno.
- **El sistema de ubicaciones.** Durante la primera visita el personal usaba un software al que llaman Zorro: antiguo, sin conexión con Odoo y dependiente de internet. Nos contaron que cuando se cae la conexión, se quedan sin sistema.

![Fig. 1. La planta en el gemelo digital 3D, trazada a partir del plano: canaleras (02), corte y vacío, embalaje, valor agregado, andén (07) y las seis cámaras. La distribución de racks mostrada es un supuesto de la simulación; falta reconciliarla con el plano y el prototipo.](figuras3d/layout-3d.png)

Entre nuestra primera y segunda visita, el área de sistemas de Carnes JC implementó una nueva plataforma, con vista en 3D y alcance en varias áreas. Lo vemos como una buena noticia: confirma que la necesidad era real. Nuestro proyecto no pretende sustituirla; busca complementarla en lo que, hasta donde pudimos ver, aún no cubre: RFID en las cámaras de frío, análisis de datos para encontrar cuellos de botella y simulación de la operación. Es posible que existan funciones que no nos mostraron.

### El problema

En las cámaras, la tarima llega identificada pero su ubicación depende de que alguien la registre en el momento. Cuando una tarima se mueve o sale sin registrarse, el sistema sigue indicando un lugar donde ya no está. Esta situación, que el personal nos confirmó que ocurre, produce:

1. Búsquedas largas en pasillos a bajas temperaturas.
2. Riesgo de que un lote caduque o de embarcar uno distinto al que correspondía, porque la rotación (primero en caducar, primero en salir) depende de la memoria del personal.
3. Doble captura y dependencia de internet.
4. Poca trazabilidad por lote, que las normas y los clientes de exportación exigen.

Estas son las causas que identificamos: nada obliga a registrar un movimiento en el momento en que ocurre, las posiciones de los racks no están codificadas de forma uniforme, la información se captura en más de un lugar y el sistema depende de la conexión.

### Justificación

La inexactitud de los registros de inventario no es exclusiva de esta empresa. DeHoratius y Raman revisaron cerca de 370,000 registros de 37 tiendas de un minorista y encontraron que el 65% no coincidía con la existencia física [1]. Para un frigorífico, donde además hay lotes con fecha de caducidad y exportación, el costo de no saber dónde está el producto es mayor.

Un caso cercano al nuestro es Eskimo Cold Storage, un almacén de congelados en Estados Unidos que instaló lectores RFID en la entrada de 20 pasillos y etiqueta las tarimas de sus dos clientes principales. Según la empresa, el sistema costó unos 100,000 dólares y unos cuatro meses después de instalarse ya había ahorrado esa cantidad, sobre todo en horas de búsqueda de tarimas perdidas [2]. Las cifras las dio la propia empresa, sin una auditoría independiente.

Resolver el problema permite reducir el tiempo que el personal pasa buscando producto, evitar mermas por caducidad, fortalecer la trazabilidad y disminuir la exposición del personal al frío.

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

### Propuesta de mejora: UbicaJC

UbicaJC no sustituye a Odoo ni a la plataforma nueva de sistemas; es una capa de ubicación y trazabilidad por tarima, pensada para cubrir lo que, hasta donde pudimos ver, aún no existe en las cámaras de frío. Tiene seis partes.

1. **Código por posición.** Cada lugar de rack tiene un código único (por ejemplo, C3A-R07-N3-P02: cámara, rack, nivel y posición de tarima; el prototipo actual identifica hasta rack y nivel). Con 16 racks de 5 niveles y 3 tarimas por nivel, una cámara chica tiene 240 posiciones y una de 32 racks tiene 480.
2. **Doble confirmación.** Toda entrada, salida o cambio de lugar se confirma leyendo la etiqueta de la posición y la etiqueta master de la tarima. Sin las dos lecturas, el movimiento no se da por registrado. Esto ataca la causa de las ubicaciones fantasma.
3. **Acomodo y salida por caducidad (FEFO).** El sistema sugiere dónde acomodar según el tipo de cámara, el espacio libre y la fecha de caducidad, y al sacar indica qué tarima debe salir primero. Odoo ya maneja lotes con caducidad y la estrategia de salida FEFO [3], pero su documentación de reglas de acomodo describe criterios por producto, categoría y tipo de paquete, no por caducidad [4].
4. **Portal RFID en la cortina de cada cámara.** Un portal industrial, sujeto a validación de cobertura y dirección de paso, registraría los cruces de tarimas, de modo que el registro no dependa de que alguien se acuerde de escanear. Es la parte que el personal de sistemas nos comentó que aún no tiene en las cámaras de frío. Se propone que el portal lea la etiqueta pegada **por fuera del emplaye**, porque el agua y el hielo del producto reducen la lectura: en un estudio a 915 MHz en un contenedor marítimo refrigerado se leyó 97.6% de las etiquetas con vegetales enlatados, 61.9% con carne fresca y 57.1% con pan congelado [5]. Por eso lo proponemos con un piloto que mida la tasa de lectura real, y con el código de barras como respaldo. Para el prototipo definimos un contrato de eventos entre el portal (ESP32) y un puente local, con simulador y pruebas automáticas (Anexo A).
5. **Conteo cíclico dirigido.** Cuando alguien reporta que una tarima "no está", la posición queda en verificación y se programa un conteo. Los conteos se priorizan por riesgo (posiciones con más movimientos y más tiempo sin revisar). El personal de logística mencionó los conteos cíclicos, así que esto coincide con su práctica.
6. **Funcionamiento sin internet y conexión con Odoo.** El sistema corre en un servidor dentro de la planta y sincroniza con Odoo cuando hay red. Odoo sigue siendo la fuente de verdad de producto, lote y caducidad, y UbicaJC la de la posición física: cada posición de rack se da de alta como ubicación de Odoo, cada tarima como paquete, y cada movimiento confirmado se escribe como transferencia interna, con un identificador que evita duplicados al reintentar. No tuvimos acceso, así que se presenta como diseño, con una implantación por fases que empieza en solo lectura sobre una copia de prueba (Anexo J).

**Modelo de análisis (IA).** Construimos un modelo que cada día decide qué posiciones contar, en lugar de contarlas al azar. Usa Isolation Forest [6], un método de aprendizaje automático que detecta registros fuera de lo común sin necesitar ejemplos etiquetados; eso importa porque en la planta no se sabe de antemano qué registros están mal. Revisa siete variables que el sistema ya registra: el tiempo que la tarima lleva sin moverse comparado con su producto, si ya salieron tarimas más nuevas del mismo producto (FEFO saltado), si el último movimiento se tecleó en vez de escanearse, si se acomodó de noche, cuánto esperó para acomodarse y los reportes de "no encontrado" en su posición y en su rack. Con el portal RFID se suma una regla, que no es IA: si el portal vio salir una tarima sin orden de surtido, esa posición se cuenta primero. Un segundo modelo pronostica las salidas de cada producto y avisa qué tarimas no alcanzarán a salir antes de caducar.

Como no tuvimos datos de la operación, lo probamos con 90 días **sintéticos** de las seis cámaras, con errores de registro inyectados a tasas supuestas (Anexo I). Con el mismo número de conteos (10 posiciones por día), las ubicaciones fantasma en el sistema bajan en promedio de 43 a 28, y a 21 con la regla del portal; las búsquedas fallidas bajan entre 68% y 79%, y la alerta de caducidad anticipó con al menos 7 días cerca del 70% de los kilos que se perdieron. Son resultados de un modelo con supuestos, no mediciones: el modelo se reentrenaría con los datos del piloto.

### Simulación de la planta
Construimos un modelo de eventos discretos (SimPy) de todo el flujo, desde la llegada de los 2 camiones con 120 canales hasta el andén, con 6 cámaras y 2 montacargas. De los 120 canales sale la carga logística: con los supuestos del modelo (250 kg por canal, 70% de rendimiento y 800 kg por tarima) son unas 26 tarimas por día. Todos los tiempos de proceso y las proporciones son supuestos nuestros, declarados en el Anexo B; **los resultados son simulados, no medidos**.

**Tabla I.** Escenarios acumulativos (promedio de 60 réplicas, supuestos del Anexo B).

| Indicador | Hoy | + Escáner en recepción | + UbicaJC | + Portal RFID |
|---|---|---|---|---|
| Tiempo medio de un canal en recepción (min) | 32 | 24 | 24 | 24 |
| Capturas manuales por canal | 3 | 1 | 1 | 1 |
| Búsqueda de tarimas en cámaras (min por día) | 40 | 39 | 5 | 1.5 |
| Tiempo de carga de un camión (min) | 29 | 29 | 27 | 25 |

![Fig. 2. Escenarios acumulativos de la simulación (simulado).](simulacion/figuras/fig3_planta_escenarios.png)

Qué nos dice el modelo y qué no:
- El escáner en recepción acorta el tiempo de un canal porque se apoya en la estimación del personal (capacidad +33%); hay que cronometrarlo.
- El efecto en las cámaras depende de cuántas ubicaciones fantasma haya. Con 5% de fantasmas se pierden 13 min de búsqueda por día; con 15%, unos 40, y con 30%, 78. **No sabemos cuál es el valor real**, y es lo primero que mediría el piloto.
- El doble escaneo agrega segundos a cada movimiento; el portal RFID los compensa. Cuando el cumplimiento humano del escaneo baja, el RFID gana más: con 50% de cumplimiento, la búsqueda diaria es de 26 min con doble escaneo y de 7 con RFID (modelo de una cámara).
- Los montacargas no se saturan con unas 26 tarimas por día (12% de ocupación). En el modelo, lo más cargado son el corte y el vacío, pero esos tiempos son supuestos y no lo presentamos como hallazgo.

Con los eventos del modelo construimos un **gemelo digital en 3D** de la planta: un archivo HTML que funciona sin internet y muestra, en pantalla dividida, el mismo día de operación "hoy" y con UbicaJC más portal RFID. Cada canal, tarima, montacargas, búsqueda y lectura RFID que se ve es un evento de la simulación, no una ilustración (Fig. 3). Entregamos también un video de 80 segundos con el recorrido.

![Fig. 3. Gemelo digital 3D, mismo día simulado a las 18:20: a la izquierda, "hoy" ya acumula 35 min buscando tarimas y 360 capturas a mano; a la derecha, UbicaJC con portal RFID, sin búsquedas y con una captura por canal. Las tarimas rojas son las que entraron ese día (simulado).](figuras3d/comparacion-3d.png)

### Plan de piloto y validación
Proponemos un piloto de cuatro semanas en una cámara de congelado de 16 racks, elegida con Carnes JC.

- **Semana 1: línea base.** Se miden 20 búsquedas de tarimas (desde la solicitud hasta tenerla en la cortina), se auditan 30 ubicaciones elegidas al azar y se cuentan las "no encontradas" por turno.
- **Semanas 2 y 3: operación en paralelo con el sistema actual**, con etiquetas de posición, doble escaneo y portal RFID de prueba. El sistema actual sigue siendo el registro oficial.
- **Semana 4: medición y decisión.**

**Tabla II.** Indicadores del piloto.

| Indicador | Fórmula | Meta propuesta |
|---|---|---|
| Tiempo de localización | Promedio de 20 búsquedas, antes y durante | Reducir al menos 50% (a confirmar con la línea base) |
| Exactitud de ubicación | Ubicaciones correctas ÷ auditadas | 97% o más |
| Tasa de lectura del portal | Tarimas leídas solas ÷ tarimas que pasan | Medir; 90% o más para continuar |
| Movimientos con doble confirmación | Confirmados ÷ observados | 100% |
| Operación sin internet | Pruebas superadas ÷ realizadas | 100% |

La decisión de escalar, ajustar o detener se toma con los resultados de la semana 4.

**Criterios de decisión del comité.** Además de las metas anteriores, Logística registrará mediana y percentil 90 de búsqueda, tiempo total por movimiento (incluido escaneo) y errores de salida, con muestras comparables por turno y producto. Recursos Humanos validará un procedimiento breve de capacitación, uso con guantes y retroalimentación anónima; no se usarán registros para sanciones automáticas. Sistemas comprobará reinicios, pérdida de red, duplicados, permisos y conciliación con el registro oficial; una dirección RFID inferida no constituye confirmación física. Calidad establecerá los umbrales térmicos y la forma de verificar FEFO. Finanzas validará el costo total y los beneficios monetizables. Se escalará solo si se cumplen los umbrales acordados, no se degrada la seguridad ni la operación y existe un caso económico defendible; de lo contrario, ajustar o detener sin reemplazar el sistema vigente.

### Costos
El equipo para un piloto con las pistolas actuales se estimó entre $6,600 y $15,700 MXN (etiquetas para congelación, mini PC, no break e imprevistos). El portal RFID de prueba con módulos económicos se cotizará [DATO]; un portal industrial de lista cuesta unos 4,050 USD [V]. Los precios son de tiendas en línea, a cotizar con proveedores.

**Evaluación financiera y punto de equilibrio.** La estimación de $6,600–$15,700 MXN corresponde al equipo básico del piloto, no a una implantación industrial completa. Deben cotizarse etiquetas de reposición, instalación, capacitación, integración, mantenimiento y soporte; el lector UHF se evalúa por separado. El valor de venta de una tarima no es ahorro: solo se reconoce la pérdida económica efectivamente evitada, neta de recuperación y disposición, validada por Finanzas. Las horas liberadas representan capacidad operativa; se convierten en ahorro monetario únicamente cuando reducen un desembolso real.

Para decidir, se calcula beneficio neto mensual = ahorro monetizable por tiempo + pérdida económica evitada − costos recurrentes. Recuperación simple (meses) = inversión inicial / beneficio neto mensual, solo si es positivo. Ejemplo de sensibilidad, no pronóstico: con inversión inicial de $15,700 y costos recurrentes hipotéticos de $1,000/mes, beneficios brutos de $0, $2,000 y $5,000/mes implican beneficios netos de −$1,000, $1,000 y $4,000; recuperación no alcanzada, 15.7 y 3.9 meses, respectivamente. La empresa deberá sustituir todos los valores hipotéticos por cotizaciones y datos del piloto; no se suman beneficios que correspondan al mismo evento.

### Hoja de ruta de innovación

Además de lo que diseñamos y modelamos, proponemos una línea de crecimiento en tres horizontes. **Son propuestas: no están construidas ni medidas**, y se indica su madurez para que el comité vea qué es diseño, qué es siguiente paso y qué es visión.

**Tabla III.** Líneas de innovación propuestas.

| Idea | Qué problema ataca | Madurez |
|---|---|---|
| Portal RFID con sensores de puerta y temperatura en cada cortina | Registro automático de entradas y salidas; cuánto tiempo estuvo abierta la puerta y a qué temperatura cruzó cada tarima | Contrato de eventos y simulador hechos; falta el lector UHF |
| Eventos compatibles con el estándar EPCIS de GS1 | Compartir la trazabilidad (qué, dónde, cuándo y por qué) con Odoo, con la plataforma de sistemas y con clientes de exportación sin rehacer el formato | Diseño: el contrato actual se puede mapear |
| Conteo cíclico dirigido por riesgo | Revisar primero las posiciones donde es más probable un error, en lugar de contar todo | Diseño; se entrenaría con los datos del piloto |
| Alertas de caducidad y de "lote en riesgo" con datos de Odoo | Evitar que un lote venza sin salir a tiempo | Diseño |
| Acomodo dinámico por rotación (ABC) y por pedidos de exportación | Dejar cerca de la puerta lo que más sale y lo que se embarca pronto | Se modeló en la simulación solo por caducidad |
| Simulación "qué pasaría si" para decidir cambios | Probar cuántos montacargas, qué acomodo o qué horario conviene antes de cambiarlo en la planta | Hecha como base; falta calibrarla con datos reales |
| Lectura del número del canal con la cámara de una tablet (OCR) | Eliminar la captura manual en recepción sin esperar a que el proveedor imprima código de barras | Por prototipar |
| Capacitación con realidad virtual (recepción, corte y seguridad en cámaras) | El operador de corte tarda unos 3 meses en capacitarse | Visión; ya se cuenta con visores para una primera prueba |
| Medición de la exposición al frío por turno | Cuidar al personal: cuánto tiempo pasa dentro de cámaras a -18 °C | Visión; se apoyaría en el portal y exigiría cuidar la privacidad |
| Extensión a las demás plantas (Nogales y Cd. Obregón) | Llevar el mismo modelo de ubicación y trazabilidad a toda la empresa | Visión |

**Cómo se priorizaría.** Primero, lo que más cambia con menos riesgo: etiquetas de posición, doble confirmación y conteo cíclico (no requieren hardware nuevo). Segundo, el portal RFID y su medición. Tercero, la analítica y la capacitación, que dependen de los datos que deje el piloto.

## Impacto del proyecto

Los impactos se redactan en futuro y dependen de que el piloto confirme los supuestos.

**Tabla IV.** Impactos esperados por tipo.

| Tipo | Impacto esperado |
|---|---|
| Económico | Permitirá reducir las horas de búsqueda y de montacargas y la merma por producto que caduca sin encontrarse. En la simulación de planta completa, la búsqueda pasaría de 39.9 a 4.7 min por día con UbicaJC, bajo los supuestos del modelo; el ahorro en pesos se calculará con los datos del piloto. |
| Organizacional | Contribuirá a eliminar la triple captura de los canales y la dependencia de internet, y a que logística, sistemas y calidad trabajen con el mismo dato de ubicación. |
| Calidad e inocuidad | Permitirá saber qué lote está en qué posición y sacar primero lo que caduca antes, apoyando la trazabilidad que piden las normas y los clientes de exportación. |
| Social y seguridad | Reducirá el tiempo que el personal pasa buscando dentro de las cámaras a bajas temperaturas. No pretende vigilar a las personas: los datos son de tarimas, no de trabajadores. |
| Ambiental | Contribuirá a mantener cerradas las puertas de las cámaras durante menos tiempo, con un posible ahorro de energía de refrigeración que se medirá en el piloto. |

**Beneficio por área.** Logística (ubicación y menos búsquedas), Sistemas (eventos y conexión con Odoo), Calidad (trazabilidad y FEFO), Recursos Humanos (capacitación más sencilla y menos exposición al frío), Mantenimiento (estado del portal y de las puertas) y Dirección (indicadores comparables).

## Conclusiones y recomendaciones

**Conclusiones.**
1. El problema central, las ubicaciones fantasma por movimientos sin registrar, es real y se puede atacar con un procedimiento de doble confirmación y con registro automático en la cortina.
2. Presentamos un diseño completo y un modelo de simulación que permite comparar escenarios. **No presentamos resultados medidos**, porque no tuvimos acceso a datos de la operación.
3. El beneficio depende de dos cifras que hoy no existen: qué porcentaje de las salidas tiene ubicación errónea y cuánto cuesta cada búsqueda. Si son bajas, el sistema aporta menos; si son altas, aporta mucho.
4. El RFID en carne congelada tiene un riesgo técnico real (la lectura baja con agua y hielo). Por eso se plantea con etiqueta exterior, respaldo de código de barras y un piloto que mida la tasa de lectura.

**Recomendaciones.**
1. Medir primero, en dos semanas y sin inversión: 20 tiempos de búsqueda, 30 ubicaciones auditadas y las tarimas "no encontradas". Con eso se sabe si el problema justifica el sistema.
2. Hacer el piloto en una cámara de 16 racks, en paralelo con el sistema actual.
3. Integrarse con la plataforma de sistemas en lugar de duplicarla: el contrato de eventos del portal es abierto y puede alimentar cualquier sistema.
4. Cronometrar la captura en recepción antes de comprar escáneres, y revisar si el proveedor puede imprimir código de barras en la etiqueta del canal.
5. Acordar con el TecNM y con Carnes JC la titularidad de lo desarrollado.

**Lecciones aprendidas.** (1) Validar pronto con la empresa qué sistemas están por implementarse. (2) Pedir las visitas y los datos al inicio, y dejar registro escrito. (3) Cuando no hay datos, modelar con supuestos declarados es mejor que inventar cifras. (4) La participación de varias áreas desde el principio mejora el diseño.

**Sostenimiento.** Se propone el ciclo PDCA (planear la medición, hacer el piloto, verificar con los indicadores, actuar estandarizando) y, si un indicador falla de forma repetida, un análisis 8D.

## Referencias


[1] N. DeHoratius y A. Raman, "Inventory record inaccuracy: An empirical analysis," *Management Science*, vol. 54, no. 4, pp. 627–641, 2008.

[2] C. Swedberg, "Eskimo Cold Storage Recoups RFID Investment in a Flash," *RFID Journal*, 24 de junio de 2014. https://www.rfidjournal.com/?p=74168

[3] Odoo S.A., "FEFO removal strategy," Odoo 19.0 Documentation. https://www.odoo.com/documentation/19.0/applications/inventory_and_mrp/inventory/shipping_receiving/removal_strategies/fefo.html

[4] Odoo S.A., "Putaway rules," Odoo 19.0 Documentation. https://www.odoo.com/documentation/19.0/applications/inventory_and_mrp/inventory/shipping_receiving/daily_operations/putaway.html

[5] M. Laniel y J.-P. Émond, "Mapping of RFID tag readability in relation to the food content in a refrigerated sea container at 915 MHz," *Innovative Food Science & Emerging Technologies*, vol. 11, no. 4, pp. 703–706, 2010. doi:10.1016/j.ifset.2010.06.005

[6] F. T. Liu, K. M. Ting y Z.-H. Zhou, "Isolation Forest," en *Proc. IEEE International Conference on Data Mining (ICDM)*, 2008, pp. 413–422.

[7] Odoo S.A., "External JSON-2 API," Odoo 19.0 Documentation. https://www.odoo.com/documentation/19.0/developer/reference/external_api.html [V]

## Anexo A. Contrato de eventos del portal RFID

El portal (ESP32 con lector, sensor de puerta y sensor de temperatura) envía eventos en formato JSON a un puente local dentro de la planta, que los valida, quita duplicados y los entrega al sistema. Un evento repetido (mismo dispositivo, arranque y número de secuencia) se ignora, así que reintentar siempre es seguro. Si no hay red, el portal guarda los eventos en una cola y los reenvía.

**Tabla A1.** Tipos de evento.

| Tipo | Qué informa | Campos principales |
|---|---|---|
| `paso` | Una tarima cruzó el portal | `tag` (identificador de la etiqueta), `dir` (entrada, salida o desconocida) |
| `puerta` | La cortina cambió de estado | `estado` (abierta o cerrada), `abierta_s` (segundos que estuvo abierta) |
| `temp` | Lectura de temperatura cada 30 s | `c` (grados Celsius) |
| `latido` | La placa sigue funcionando (cada 10 s) | `rssi` (señal WiFi), `cola` (eventos pendientes) |

Con un solo lector no se conoce la dirección: el puente la deduce (si el último paso de esa etiqueta fue una entrada, el siguiente es una salida) y lo marca como inferido. El puente también relaciona la etiqueta con la etiqueta master de la tarima y avisa si la etiqueta no está dada de alta. Se desarrolló con un simulador del portal y pruebas automáticas, sin necesidad de contar con el hardware.

**Nota técnica.** El módulo de prueba que usaremos para demostrar el contrato es de 13.56 MHz (HF) y solo lee a pocos centímetros. Para leer tarimas en la cortina se necesita un lector UHF (860 a 960 MHz), que se cotizará.

## Anexo B. Supuestos de la simulación

**Tabla B1.** Valores principales y su origen. "Observado" es lo que vimos o nos informaron; "supuesto" es un valor propio sin medir.

| Parámetro | Valor | Origen |
|---|---|---|
| Canales por día | 120, en 2 camiones | Observado (informado por el equipo) |
| Líneas de descarga | 3 | Observado (plano) |
| Líneas de corte en uso | 2 | Observado |
| Montacargas | 2 por turno | Observado |
| Cámaras | 6: C1, C3A, C3B y C4 de congelado; C2 y C5 de fresco | Observado (plano) |
| Racks por cámara | 16 o 32, de 5 niveles | Observado; asignación por cámara: supuesto |
| Tarimas por nivel | 3 | Observado |
| Super Vac y Smart Vac | 20 s y 1 min por ciclo | Observado |
| Capacidad de captura con escáner | +33% | Estimación del personal |
| Peso de un canal y rendimiento | 250 kg y 70% | Supuesto |
| Peso de una tarima | 800 kg (unas 26 tarimas por día) | Supuesto |
| Proporción de congelado | 60% | Supuesto |
| Tiempos de descarga, captura, corte, vacío y embalaje | 75 s, 60 s, 11 min, 7 min por canal y 8 min por tarima | Supuesto |
| Bolsas por canal | 24 | Supuesto |
| Velocidad del montacargas, maniobra y elevación | 1.2 m/s, 30 s y 12 s por nivel | Supuesto |
| Ubicaciones erróneas (fantasma) | 15% de las salidas (se prueba 5% y 30%) | Supuesto |
| Búsqueda media cuando hay una ubicación errónea | 10 min | Supuesto |
| Errores que evita el doble escaneo y el RFID | 90% y 97% | Supuesto |
| Tasa de lectura del portal | 80% (rango publicado entre 62% y 98%) | Supuesto, apoyado en [5] |
| Escaneo adicional por movimiento | 15 s con doble escaneo y 3 s con RFID | Supuesto |

## Anexo C. Resultados completos y sensibilidades (simulados)

### Sensibilidad: ubicaciones fantasma

| % fantasma | Búsqueda por día: Hoy | +UbicaJC | +RFID | Carga de camión (min): Hoy | +UbicaJC | +RFID |
|---|---|---|---|---|---|---|
| 5 | 12.5 | 1.9 | 0.3 | 21.5 | 25.7 | 24.6 |
| 15 | 38.0 | 4.7 | 1.3 | 28.2 | 26.5 | 24.8 |
| 30 | 77.6 | 7.7 | 3.7 | 38.9 | 27.1 | 25.4 |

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

| # | Fecha | Asistentes | Qué se hizo | Qué se aprendió o decidió |
|---|---|---|---|---|
| 1 | **[fecha]** | Mauro (representante del equipo) | Recorrido por la planta: recepción de canales, corte, vacío, embalaje, valor agregado y cámaras. Conversación con personal de logística. | Se conoció el flujo completo y el sistema de ubicaciones de las cámaras (Zorro: antiguo, sin conexión con Odoo y dependiente de internet). Se dio a conocer el problema de las ubicaciones registradas que ya no coinciden con lo que hay en el rack. |
| 2 | **[fecha]** | Mauro, Héctor y Francisco | Visita de los equipos finalistas (cuatro equipos). Recorrido y preguntas al personal. Reunión posterior con el subdirector. | La empresa ya había cambiado de sistema y tenía algo parecido a lo propuesto en el anteproyecto. El subdirector pidió seguir innovando. Se decidió reenfocar el proyecto hacia lo que la nueva plataforma aún no cubre. |
| 3 | **[fecha]** | Mauro | Conversación con una persona de logística y con el área de sistemas, que mostraron su plataforma. | La plataforma cubre varias áreas y tiene vista en 3D; no vimos RFID instalado (lo están considerando, con el reto de etiquetas que aguanten el frío), ni análisis de datos para cuellos de botella. Se mencionaron los conteos cíclicos. El asesor recomendó la simulación de procesos. |
| 4 | **[fecha o "no asistimos"]** | **[quién]** | Hubo una cuarta visita a la que no se pudo asistir por estar fuera de la ciudad **[confirmar]**. | — |

Fotografía de la visita 2 (equipo con las batas de la empresa): **[anexar solo con autorización de Carnes JC]**.

## Anexo E. Control de cambios

| # | Cambio | Fecha | Causa | Decisión y efecto | Quién lo aprobó |
|---|---|---|---|---|---|
| 1 | Entrega del anteproyecto con prórroga | 5 de octubre de 2026 | Suspensión de actividades por clima los días 29 y 30 de septiembre; el COECYT amplió el plazo | Se entregó el anteproyecto el 5 de octubre | COECYT |
| 2 | La empresa implementó una plataforma nueva de ubicaciones | **[fecha]** | Sistemas de Carnes JC la puso en operación después de nuestro anteproyecto | El proyecto deja de proponer lo que ya existe y se enfoca en RFID en cámaras de frío, análisis de datos y simulación de procesos | Equipo, con la orientación del subdirector de Carnes JC |
| 3 | Las visitas semanales de los viernes no se concretaron | Octubre y noviembre | El plan de la convocatoria preveía trabajar con la empresa de forma periódica y los equipos contábamos con visitas los viernes; la empresa no las pudo concretar, y solo hubo 3 o 4 visitas en total **[anexar los mensajes o correos donde se acordaron o se cancelaron las visitas]** | No hubo acceso a datos de la operación ni a la cámara. El alcance cambia de "piloto en una cámara" a "diseño validado por simulación más plan de piloto" y los resultados se presentan como simulados | Equipo y asesor **[confirmar]** |
| 4 | Se descarta la realidad virtual en Unity | 12 de noviembre | Falta de tiempo y de equipo propio; la plataforma de la empresa ya tiene vista 3D | Se sustituye por una animación web de la simulación, que muestra "hoy" contra "UbicaJC más RFID" | Equipo |
| 5 | Se cambia de lector RFID de prueba | 30 de noviembre | El módulo RC522 es de 13.56 MHz y solo lee a centímetros; no sirve para tarimas | Se mantiene para demostrar el contrato de eventos; el portal real será UHF y se cotizará | Equipo |

## Anexo F. Seguimiento semanal (PPC y PAER)

Definiciones del taller: **PPC** = tareas completadas ÷ tareas programadas × 100. **PAER** = acciones semanales realizadas ÷ comprometidas × 100.

Plan original del anteproyecto (13 de octubre a 27 de noviembre), y lo que se hizo:

| Sem. | Programado (anteproyecto) | Realizado | Tareas prog. | Tareas comp. | PPC | Observaciones |
|---|---|---|---|---|---|---|
| 1 | Línea base y alcance con la empresa | Visita de los viernes no realizada: la empresa no pudo recibirnos. **[completar con lo que se hizo en remoto]** | **[ ]** | **[ ]** | **[ ]** | **[ ]** |
| 2 | Codificación, pruebas de etiquetas, cotización | Sin acceso a la planta ni a Odoo (ver Anexo E, cambio 3). **[completar con lo que se hizo en remoto]** | **[ ]** | **[ ]** | **[ ]** | **[ ]** |
| 3 | Lectura de Odoo y registro de entradas | Sin acceso a la planta ni a Odoo (ver Anexo E, cambio 3). **[completar con lo que se hizo en remoto]** | **[ ]** | **[ ]** | **[ ]** | **[ ]** |
| 4 | Acomodo, salidas, conteos y mapa | Sin acceso a la planta ni a Odoo (ver Anexo E, cambio 3). **[completar con lo que se hizo en remoto]** | **[ ]** | **[ ]** | **[ ]** | **[ ]** |
| 5 | Pruebas completas, manual y capacitación | Sin acceso a la planta ni a Odoo (ver Anexo E, cambio 3). **[completar con lo que se hizo en remoto]** | **[ ]** | **[ ]** | **[ ]** | **[ ]** |
| 6 | Piloto y mediciones | No se realizó (ver Anexo E, cambio 3) | — | — | — | Reemplazado por simulación |
| 7 | Análisis, costo-beneficio e informe | Simulación de la planta, animación, reporte y prototipo (30 de noviembre) | **[ ]** | **[ ]** | **[ ]** | Trabajo concentrado en pocos días |

Hechos que sí constan en el repositorio y pueden apoyar el seguimiento: anteproyecto y prototipo web (5 de octubre); contrato de eventos, puente local y simulador del portal RFID (Héctor, 30 de noviembre); simulación de la planta y de una cámara (30 de noviembre).

**Lección aprendida:** conviene dejar por escrito, desde el inicio, el calendario de visitas y los datos que la empresa pondrá a disposición, y avisar a tiempo cuando no se cumpla.

## Anexo G. Capturas del prototipo

![Fig. G1. Prototipo web de UbicaJC con datos simulados: mapa de las 6 cámaras y de la cámara C4.](../prototipo/capturas/mapa-escritorio.png)

![Fig. G2. Vista en 3D de una cámara, con la ocupación y las tarimas próximas a caducar.](../prototipo/capturas/vista-3d.png)

![Fig. G3. Gemelo digital 3D, escena de la búsqueda: el sistema indica una posición en la cámara C2 donde la tarima no está y el montacargas recorre el pasillo (simulado).](figuras3d/busqueda-3d.png)

## Anexo G2. Conceptos de pantalla (propuestas, no existen)

Maquetas diseñadas por el equipo para mostrar cómo se vería UbicaJC en uso. **Son conceptos con datos de ejemplo; no son un sistema en operación ni contienen datos reales de la empresa.**

![Fig. G5. Concepto: pantalla del montacarguista, con la posición sugerida y la confirmación por escaneo.](conceptos/concepto-montacargas.png)

![Fig. G6. Concepto: alerta de lotes en riesgo y conteos pendientes.](conceptos/concepto-lotes-en-riesgo.png)

![Fig. G7. Concepto: cadena de frío de una tarima, con los datos que registraría el portal.](conceptos/concepto-cadena-de-frio.png)

![Fig. G8. Concepto: tablero de dirección con indicadores y ocupación de las seis cámaras.](conceptos/concepto-tablero-direccion.png)

## Anexo H. Fuentes y su nivel de confianza

**Tabla H1.** Fuentes en las que se apoya el reporte. Las cifras se tomaron de resúmenes de búsqueda y deben confirmarse en el texto completo antes de citarse.

| Fuente | Qué aporta | Tipo | Confianza |
|---|---|---|---|
| Eskimo Cold Storage (RFID Journal, 2014) | El caso más parecido: almacén de congelados con lectores RFID en 20 pasillos; costo y ahorro de unos 100,000 USD en cuatro meses | Prensa especializada; cifras de la empresa | Media |
| DeHoratius y Raman (2008) | 65% de ~370,000 registros de inventario inexactos | Artículo revisado, comercio minorista | Alta |
| Laniel y Émond (2010) | Lectura RFID a 915 MHz en contenedor refrigerado: 97.6% con vegetales enlatados, 61.9% con carne fresca y 57.1% con pan congelado | Artículo revisado | Alta |
| Universidad de Arkansas (2008) | 13% menos inventario subestimado con RFID | Estudio, comercio minorista | Alta |
| Proyecto Zipper (GS1 US y Auburn) | Exactitud de inventario de 63% a 95% con RFID | Estudio, comercio minorista | Media-alta |
| Odoo 19, documentación | Lotes con caducidad, FEFO, ubicaciones y paquetes | Documentación del fabricante | Alta |
| GS1, guía de carne y aves | Etiquetado de tarimas con SSCC | Estándar | Alta |

No se citan cifras de ahorro de fabricantes sin estudio de respaldo ni resultados de lectura en portales con tarimas de carne congelada, porque no existe un dato público; el piloto lo mediría.

## Anexo I. Modelo de análisis (IA) con datos sintéticos

**Todo lo de este anexo es simulado.** Se generaron 90 días de operación de las seis cámaras con errores de registro inyectados a propósito; como los errores los pusimos nosotros, sabemos qué posiciones son fantasma y podemos medir al modelo. Los primeros 30 días se cuenta al azar y se juntan datos para entrenar; en los 60 siguientes se comparan tres formas de elegir las 10 posiciones a contar cada día. El modelo solo ve lo que el sistema registra, nunca la ubicación física real. Código y pruebas en `proyecto-final/ia/`.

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
| Lectura del portal RFID | 85% | Supuesto, a medir en el piloto [5] |
| Precio de referencia | $120 por kg | Supuesto del reporte |
| Isolation Forest | 60 árboles, muestra de 256 | Valores usuales del método [6] |


Datos sintéticos, 5 semillas, 60 días de prueba después de 30 de entrenamiento. 10 posiciones contadas por día en todos los casos. Media (mínimo a máximo entre semillas).

| Estrategia | Fantasmas en el sistema (promedio diario) | % de conteos que encuentran un error | % de fantasmas del día encontrados | Búsquedas fallidas en 60 d | Merma (kg en 60 d) |
|---|---|---|---|---|---|
| Conteo al azar (hoy) | 43.3 (32.5 a 55.0) | 8.8 (6.2 a 10.3) | 2.1 (1.2 a 2.8) | 2070 (1407 a 3054) | 30400 (16000 a 45600) |
| Modelo IA | 28.5 (21.6 a 32.8) | 14.4 (13.2 a 17.0) | 5.1 (4.4 a 6.0) | 670 (349 a 958) | 15840 (3200 a 23200) |
| Modelo IA + regla del portal RFID | 21.2 (15.4 a 28.5) | 18.4 (15.7 a 21.5) | 8.7 (7.0 a 10.7) | 441 (248 a 642) | 19840 (1600 a 27200) |

### Lotes en riesgo de caducar (Modelo B)

Alerta cuando, al ritmo pronosticado de salidas, una tarima no alcanza a salir en los próximos 10 días. 'Anticipada' = la alerta llegó al menos 7 días antes de caducar.

| Estrategia de conteo | Merma total | Merma anticipada por la alerta | En pesos (a $120 /kg, supuesto) |
|---|---|---|---|
| Conteo al azar (hoy) | 30400 (16000 a 45600) kg | 21280 (7200 a 35200) kg | $2,553,600 de $3,648,000 |
| Modelo IA | 15840 (3200 a 23200) kg | 11200 (1600 a 20800) kg | $1,344,000 de $1,900,800 |
| Modelo IA + regla del portal RFID | 19840 (1600 a 27200) kg | 14080 (800 a 23200) kg | $1,689,600 de $2,380,800 |

### Ejemplo: las 10 posiciones que el modelo manda contar un día

| Posición | Puntaje | ¿Era fantasma? | Por qué |
|---|---|---|---|
| C4-R21-N3 | 0.704 | no | su último movimiento se tecleó, no se escaneó; se acomodó de noche; esperó mucho para acomodarse |
| C3A-R15-N1 | 0.701 | no | su último movimiento se tecleó, no se escaneó; se acomodó de noche |
| C5-R27-N2 | 0.684 | no | mucho tiempo sin moverse para su producto; se acomodó de noche; esperó mucho para acomodarse; reportes de 'no encontrado' en su rack esta semana |
| C2-R24-N2 | 0.678 | no | su último movimiento se tecleó, no se escaneó; se acomodó de noche; esperó mucho para acomodarse |
| C1-R24-N2 | 0.663 | no | se acomodó de noche; esperó mucho para acomodarse |
| C3A-R16-N1 | 0.654 | no | se acomodó de noche; esperó mucho para acomodarse |
| C1-R18-N5 | 0.651 | no | se acomodó de noche; esperó mucho para acomodarse; reportada como 'no encontrada' |
| C4-R29-N1 | 0.649 | no | mucho tiempo sin moverse para su producto; ya salieron tarimas más nuevas de su producto (FEFO saltado); su último movimiento se tecleó, no se escaneó; reportada como 'no encontrada' |
| C4-R20-N4 | 0.646 | sí | su último movimiento se tecleó, no se escaneó; esperó mucho para acomodarse; reportada como 'no encontrada' |
| C1-R27-N3 | 0.646 | no | se acomodó de noche; esperó mucho para acomodarse |

Ese día, 1 de las 10 posiciones elegidas tenía un error. En promedio el modelo encuentra un error en 14% de sus conteos (18% con el portal), contra 9% al azar. Los errores encontrados se corrigen, por eso al día siguiente quedan menos fantasmas por encontrar.

Todo se debe reentrenar y medir con los datos del piloto.

## Anexo J. Diseño de la conexión con Odoo


**Es un diseño, no una integración probada.** No tuvimos acceso al Odoo de Carnes JC; la versión, la edición y los módulos activos se deben confirmar con el área de sistemas.

### Quién manda en cada dato

| Dato | Fuente de verdad | Por qué |
|---|---|---|
| Producto, lote, fechas de producción y caducidad, kilos y cajas | Odoo | Ya se capturan ahí en producción y embalaje |
| Posición física de cada tarima (cámara, rack y nivel) | UbicaJC | Se confirma con doble escaneo o con el portal RFID, en el momento del movimiento |
| Pedidos y órdenes de salida | Odoo | UbicaJC solo indica qué tarima sacar (FEFO) y confirma la salida |
| Entradas y salidas por la cortina, puerta y temperatura | Portal RFID → UbicaJC | Son eventos que hoy no registra ningún sistema |

UbicaJC no duplica el inventario: lee de Odoo lo que ya existe y le escribe solo los movimientos confirmados.

### Cómo se representa en Odoo

Se usan funciones estándar del módulo de Inventario, sin programar módulos nuevos dentro de Odoo.

| En UbicaJC | En Odoo | Nota |
|---|---|---|
| Posición `C3A-R07-N3` | Ubicación interna (`stock.location`) hija de la ubicación de la cámara, con el mismo código como código de barras | Unas 800 posiciones (160 racks de 5 niveles); se cargan una vez desde un archivo |
| Tarima (etiqueta master) | Paquete (`stock.quant.package`) con el número de la master como nombre | Requiere activar "Paquetes" en Inventario |
| Lote | Lote (`stock.lot`) con fecha de caducidad | Requiere "Lotes y números de serie" y "Fechas de caducidad" |
| Producto `RES-1101` | Producto (`product.product`), referencia interna | Ya existe |
| Acomodo o reubicación | Transferencia interna del paquete a la nueva ubicación | Se crea y se valida en una sola operación |
| Salida | La línea de la orden de salida que ya existe, con el paquete y la ubicación escaneados | Odoo puede sugerir el lote por FEFO [3]; UbicaJC agrega la posición física |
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
- Cada movimiento tiene un identificador único (`MOV-000123`) que se guarda como referencia en la transferencia de Odoo. Antes de crearla se busca esa referencia: si ya existe, no se repite. Así reintentar siempre es seguro, igual que en el contrato del portal (Anexo A).
- Si Odoo rechaza un movimiento (por ejemplo, el paquete ya salió), queda en una bandeja de revisión para el supervisor; no se pierde ni se fuerza.

### Interfaz técnica

- La API externa de Odoo. En la versión 19 se documenta la API JSON-2: `POST /json/2/<modelo>/<método>` (por ejemplo, `stock.quant.package/search_read`), autenticada con una clave de API en el encabezado `Authorization` [7] [V]. La misma documentación marca como obsoletas las interfaces XML-RPC y JSON-RPC, con retiro previsto en Odoo 22 [7] [V]. Si la planta usa una versión anterior, se usaría XML-RPC.
- Un usuario de integración propio, con permisos solo de Inventario, y su propia clave de API. Nada de contraseñas de personas.
- Conexión solo desde el servidor de la planta, por HTTPS.

### Si la plataforma nueva de sistemas ya maneja ubicaciones

UbicaJC no compite con ella: publica sus eventos (pasos por el portal, movimientos confirmados, alertas de la IA) en el mismo formato del contrato, y esa plataforma decide cómo los guarda en Odoo. Lo que aporta UbicaJC son el portal, la confirmación física y la analítica.

### Implantación por fases

| Fase | Qué se hace | Riesgo para la operación |
|---|---|---|
| 0. Solo lectura | UbicaJC lee de Odoo en una copia de prueba de la base | Ninguno |
| 1. Escritura en prueba | Se escriben transferencias en la copia de prueba y se comparan con lo físico | Ninguno |
| 2. Piloto | Una cámara en producción, con el registro actual en paralelo | Bajo: se puede apagar sin perder datos |
| 3. Todas las cámaras | Se retira el registro manual | Se decide con los resultados del piloto |

### Lo que necesitamos de sistemas de Carnes JC

1. Versión y edición de Odoo (Community o Enterprise, en servidor propio u Odoo Online).
2. Si ya usan ubicaciones internas, paquetes y lotes con caducidad en Inventario.
3. Un usuario de integración con clave de API y una copia de prueba de la base.
4. Si la plataforma nueva escribe ubicaciones en Odoo, para definir cuál de los dos lo hace.
