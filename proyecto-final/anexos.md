# Anexos D, E y F (BORRADOR)

> Borrador para completar. Lo que está en negritas dentro de corchetes, como **[fecha]**, es un dato que solo el equipo conoce. El contenido de cada visita está tomado de lo que Mauro nos contó; no se inventó nada.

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
