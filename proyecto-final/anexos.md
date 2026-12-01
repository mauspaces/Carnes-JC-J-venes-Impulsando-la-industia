# Anexos D, E y F. Registro de gestión

Las fechas, aprobaciones y avances históricos no comprobados se identifican como pendientes. El plan actualizado es una propuesta editable, no una reconstrucción de actividades ejecutadas.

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
