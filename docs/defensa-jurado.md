# Defensa ejecutiva de UbicaJC

Reto Gestión y Administración de Inventarios · Carnes JC · Jóvenes Impulsando la Industria 2026

## Posicionamiento

La empresa avanzó durante el concurso: en la segunda visita encontramos una plataforma de ubicaciones nueva, y en la tercera conocimos su alcance más amplio. No afirmamos que carezca de funciones que no pudimos inspeccionar. UbicaJC pasa de competir por la interfaz a complementar el sistema mediante verificación física, eventos RFID, conteo cíclico dirigido por riesgo y simulación de decisiones.

## Pitch principal (aproximadamente 3 minutos)

**Problema.** Imaginen una orden lista y un montacarguista que llega a la posición indicada por el sistema. La tarima no está allí. El registro digital no coincide con la realidad física. Durante nuestras visitas el personal nos describió esa situación; todavía no sabemos su frecuencia real.

**Adaptación.** Nuestra propuesta inicial era digitalizar ubicaciones. Durante el concurso, Carnes JC incorporó su propia plataforma, incluso con vistas 3D. En vez de duplicarla, estudiamos cómo agregar valor a lo que ya existe: detectar discrepancias, priorizar verificaciones y anticipar riesgos. No necesitamos reemplazar Odoo ni el sistema actual.

**Solución.** La etiqueta master existente vincula las cajas con la tarima. La posición se confirma por escaneo. Un portal RFID industrial, sujeto a validación, detectaría cruces no registrados; ante una discrepancia, el supervisor recibe una tarea de conteo. Una regla explicable prioriza conteos; la IA experimental se conserva como segunda opinión y para anticipar lotes en riesgo. Mostramos una salida irregular y su alerta mediante el simulador del portal; el inventario de la demo es sintético.

**Evidencia.** En la simulación de planta completa, la búsqueda diaria pasa de 39.9 a 4.7 minutos con UbicaJC y a 1.5 con portal RFID, bajo los supuestos declarados. En 30 corridas sintéticas, la regla de supervisor con RFID pasó de 47.1 a 18.5 ubicaciones fantasma por día frente al azar; el modelo con RFID dejó 20.5. Empezaremos con la regla y validaremos si la IA añade valor. Si solo 5% de ubicaciones no coincide, el surtido FEFO aumenta la carga simulada de 21.5 a 25.7 min sin portal y a 24.6 con portal. Sin FEFO, con RFID serían 18.9 min. Calidad debe decidir conforme a sus procedimientos; no recomendamos omitir FEFO. No son resultados medidos; por eso la primera decisión del piloto depende de la incidencia real.

**Petición.** Solicitamos un piloto de cuatro semanas en una cámara, en paralelo con el registro oficial. Mediremos exactitud, búsquedas, tiempo adicional de escaneo, lectura RFID, adopción y ahorro neto. El equipo básico se estima entre 6,600 y 15,700 pesos, sin incluir implantación UHF ni todos los costos de integración. El comité podrá escalar, ajustar o detener la solución según resultados. No pedimos que crean en una proyección: pedimos que nos permitan comprobarla.

## Preguntas difíciles

| Perfil | Pregunta | Respuesta |
|---|---|---|
| Dirección | ¿Por qué no comprar otro software? | Evaluar también proveedores y la plataforma interna; nuestro piloto prueba el valor incremental antes de comprometer una inversión. |
| Sistemas | ¿Por qué otra interfaz si ya tenemos una? | La interfaz es un demostrador. Proponemos intercambiar eventos y resultados analíticos con su plataforma, sin duplicar la fuente oficial. |
| Sistemas | ¿Ya se conecta con Odoo? | No. Existe un diseño de integración; falta confirmar versión, permisos y base de pruebas. |
| Logística | ¿RFID sabe el rack exacto? | No: detecta cruces. Dos zonas de lectura permiten inferir el sentido por su orden; las lecturas ambiguas se verifican. El rack se confirma mediante escaneo y conteo. |
| Sistemas | ¿Para qué IA si la regla funciona mejor? | El experimento sintético favorece la regla + portal y es circular. Usaremos la alternativa simple de inicio, y la IA como segunda opinión hasta demostrar valor incremental en datos reales. |
| Finanzas | ¿En qué escenario no conviene? | En la simulación, con 5% de ubicaciones erróneas, la carga con FEFO empeora aun con RFID; la causa principal es el recorrido adicional para surtir por caducidad. Mediremos incidencia, ciclo completo y merma con Calidad. No sugerimos saltar FEFO. |
| Logística | ¿Qué son los conteos cíclicos? | Revisiones físicas parciales y periódicas; priorizamos posiciones con señales de riesgo sin aumentar necesariamente el número de conteos. |
| Finanzas | ¿Cuál es el ROI? | No hay ROI medido. Se calcula con inversión total, costo recurrente y pérdida económica realmente evitada. |
| RH | ¿Cómo medir desempeño sin perjudicar al personal? | Medir procesos, turnos, carga y condiciones; evitar rankings individuales sin contexto ni sanciones automáticas. |
| Calidad | ¿El sensor garantiza inocuidad? | No. Es monitoreo de ambiente experimental, no certificación ni medición de temperatura interna de producto. |
| Dirección | ¿Qué pasa si falla el piloto? | Se mantiene el proceso oficial; ajustar o detener sin afectar el inventario de producción. |

## Demostración y respaldo

Preparar el puente, simulador y asociación UID/master el día de la presentación. Usar una copia nueva del inventario sintético v7 con las cuatro etiquetas de prueba C3A. Desde la raíz: `python portal/puente/puente.py`; en otra terminal `python portal/simulador/simulador.py --caso salida-irregular`. Abrir `http://localhost:8080/prototipo/demo.html`. Verificar previamente el caso con dos antenas simuladas y mostrar que `--caso una-antena` solo genera revisión. Mostrar un caso completo de salida no registrada y tarea de verificación. Si falla el equipo físico, identificar explícitamente el simulador. Si falla la conexión local, abrir demo estática y capturas. No presentar el RC522 como portal industrial.

## Evidencia y supuestos

- Observación: captura manual en Odoo y hoja física en recepción; se observó Excel abierto, pero no se confirmó su uso.
- Reportado por personal: alrededor de 120 canales/día, dos montacarguistas por turno, racks de 16 o 32 con cinco niveles y tres tarimas por nivel.
- Hipótesis: acumulación de cajas como posible espera; falta cronometrar.
- Configuración física: 144 racks y 720 niveles según interpretación del plano; confirmar con la empresa antes del piloto. El prototipo aún representa un nivel, no cada una de las tres plazas físicas.
- Resultados: simulaciones sintéticas, no mediciones; nunca presentar antigüedad de desarrollo ni visitas no realizadas como hechos.
