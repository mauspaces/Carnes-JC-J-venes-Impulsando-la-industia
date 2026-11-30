# PROYECTO FINAL

**UbicaJC: trazabilidad y ubicación de tarimas en las cámaras de Carnes JC**
Reto: Gestión y Administración de Inventarios · Jóvenes Impulsando la Industria 2026
Instituto Tecnológico de Hermosillo (TecNM)
Héctor Rafael Esquer Camacho · Mauro Acuña Olivarria · Francisco Efraín Pazos Quintero
Asesor: Jesús Renato Montoya Morales

> BORRADOR 1. Lo marcado con [V] debe verificarse antes de entregar. Lo marcado con [DATO] falta confirmar con el equipo.

## Introducción

Carnes JC es una empresa sonorense con unos 40 años de trayectoria y alrededor de 450 colaboradores. Procesa carne en Hermosillo, la distribuye en varios estados y exporta a Japón, Estados Unidos, Canadá, Rusia y Vietnam. Para una empresa así, saber qué producto tiene, en qué lote está y dónde se encuentra no es un detalle de almacén: de eso depende cumplir con sus clientes y con la inocuidad.

En el reto que plantearon, la empresa nos preguntó cómo mejorar la identificación, ubicación y gestión del inventario para hacer más eficiente la operación de los almacenes. Este proyecto responde a esa pregunta en las seis cámaras de conservación, que es donde se pierde el vínculo entre lo que dice el sistema y lo que hay en los racks.

Presentamos UbicaJC, un sistema que asigna una dirección a cada posición de rack, obliga a confirmar cada movimiento de tarima, sugiere dónde acomodar según la fecha de caducidad y puede registrar entradas y salidas de forma automática con RFID en la cortina de cada cámara. Lo acompañamos con una simulación de la operación y con un modelo de análisis de datos, que sirven para estimar el efecto de la propuesta y para decidir cómo validarla en un piloto.

Queremos ser claros desde el principio: no tuvimos acceso a datos de operación medidos por nosotros. Lo que presentamos se apoya en lo que observamos en nuestras visitas, en investigación con fuentes y en un modelo con supuestos declarados. Los resultados de la simulación son estimaciones y así se indican en todo el documento.

## Descripción del problema y justificación

### Lo que observamos

Hicimos entre tres y cuatro visitas a la planta. Seguimos el recorrido del producto desde la recepción de canales hasta las cámaras.

- **Recepción.** Llegan unos 120 canales al día. Cada canal se captura en Odoo, en una hoja a mano y en un archivo de Excel. No hay escáner, y la etiqueta del canal parece no traer código de barras [DATO].
- **Corte, vacío y embalaje.** Las cajas se etiquetan, se arma la tarima y se emplaya. La tarima lleva una etiqueta master con código de barras. El montacarguista ya usa una pistola para leerla.
- **Cámaras.** Según el plano de la planta, son seis: C1 (congelado nacional), C3A, C3B y C4 (conservación de congelado), C2 (fresco nacional) y C5 (conservación de fresco). Las de congelado trabajan alrededor de -18 °C. Tienen 16 o 32 racks de cinco niveles y, según nos explicaron, caben tres tarimas por nivel [DATO]. Hay dos montacargas por turno.
- **El sistema de ubicaciones.** Durante la primera visita el personal usaba un software al que llaman Zorro: antiguo, sin conexión con Odoo y dependiente de internet. Nos contaron que cuando se cae la conexión, se quedan sin sistema.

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

Un caso cercano al nuestro es Eskimo Cold Storage, un almacén de congelados en Estados Unidos que instaló lectores RFID y etiquetas por tarima. Reportó una línea base de 3% de las tarimas mal manejadas y una inversión de 100,000 dólares con retorno de unos cuatro meses [2] [V]. La información proviene de la empresa y del integrador, sin una auditoría independiente.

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

## Referencias (borrador)

[1] N. DeHoratius y A. Raman, "Inventory record inaccuracy: An empirical analysis," *Management Science*, vol. 54, no. 4, pp. 627–641, 2008.
[2] RFID Journal, caso Eskimo Cold Storage, 2014. https://www.rfidjournal.com/?p=74168 [V]
