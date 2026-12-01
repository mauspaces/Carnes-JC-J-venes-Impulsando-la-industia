# Plan de trabajo editable — UbicaJC

**Versión de planificación propuesta para revisión del equipo.** No reconstruye ni certifica actividades pasadas. Los responsables y duraciones son asignaciones sugeridas. Las fechas reales, avances y aprobaciones se registran únicamente cuando el equipo los confirma. Conservar el anteproyecto original como línea base histórica.

## Objetivo y alcance

Diseñar y demostrar una capa complementaria de verificación física e inteligencia operativa de inventarios frigoríficos, documentar su viabilidad y preparar un piloto medible. No comprende instalación productiva, escritura en Odoo ni resultados medidos en planta.

## Plan de trabajo académico (editable)

Las siete semanas son las ventanas del anteproyecto original; el contenido siguiente es una **replanificación de referencia**, no un calendario retrospectivo ejecutado.

| ID | Ventana sugerida | Actividad / paquete | Responsable sugerido | Depende de | Entregable verificable | Fecha real | Estado real |
|---|---|---|---|---|---|---|---|
| A01 | S1 | Confirmar problema, alcance y proceso | Mauro + equipo | — | Mapa de proceso y registro de observaciones | — | Por registrar |
| A02 | S1 | Identificar riesgos y datos necesarios | Francisco + equipo | A01 | Matriz de riesgos y solicitud de datos | — | Por registrar |
| A03 | S2 | Definir modelo de ubicación, etiquetas y eventos | Equipo | A01 | Especificación de cámara/rack/nivel/posición | — | Por registrar |
| A04 | S2 | Diseñar arquitectura y coexistencia con ERP | Héctor | A03 | Diagrama e interfaz de eventos | — | Por registrar |
| A05 | S3 | Construir aplicación de inventario y movimientos | Héctor + Mauro | A03 | Demo de acomodo, búsqueda y surtido | — | Por registrar |
| A06 | S3 | Preparar hardware de referencia y simulador | Francisco + Héctor | A04 | Esquema, contrato, prueba documentada | — | Por registrar |
| A07 | S4 | Modelar flujo de planta y sensibilidad | Mauro + equipo | A01 | Código, supuestos y resultados reproducibles | — | Por registrar |
| A08 | S4 | Diseñar conteos por riesgo y alertas | Héctor | A05 | Modelo experimental y comparación con referencia | — | Por registrar |
| A09 | S5 | Integrar demo y verificar casos de discrepancia | Equipo | A05,A06,A08 | Checklist de pruebas y evidencia | — | Por registrar |
| A10 | S5 | Evaluar costos, riesgos y adopción | Francisco + Mauro | A02,A07 | Costos por confirmar y análisis de sensibilidad | — | Por registrar |
| A11 | S6 | Diseñar piloto y criterios de aceptación | Equipo | A09,A10 | Protocolo de medición y reversión | — | Por registrar |
| A12 | S7 | Preparar reporte, presentación y pitch | Mauro + equipo | A07,A08,A11 | Entregables revisados y consistentes | — | Por registrar |
| A13 | S7 | Ejecutar revisión final y registrar pendientes | Equipo | A12 | Checklist, versión y lecciones aprendidas | — | Por registrar |

## Gantt de referencia (planeado, no ejecutado)

| Paquete | S1 | S2 | S3 | S4 | S5 | S6 | S7 |
|---|---|---|---|---|---|---|---|
| Diagnóstico y riesgos | X | | | | | | |
| Diseño de solución | | X | | | | | |
| Prototipo y portal | | | X | | | | |
| Simulación e IA | | | | X | | | |
| Integración y evaluación | | | | | X | | |
| Diseño del piloto | | | | | | X | |
| Entrega y cierre | | | | | | | X |

Ventanas originales: S1 13–16 oct; S2 19–23 oct; S3 26–30 oct; S4 3–6 nov; S5 9–13 nov; S6 17–20 nov; S7 23–27 nov. Si el equipo cambia la programación, registrar la revisión y su causa, sin modificar la línea base original.

## Control semanal editable

PPC acumulado = tareas originales vencidas completadas / tareas originales vencidas programadas × 100. PAER semanal = acciones comprometidas esa semana realizadas / acciones comprometidas esa semana × 100. No calcular si faltan datos o el denominador es cero. No confundir una actividad iniciada con una completada.

| Semana | Tareas vencidas acumuladas | Completadas acumuladas | PPC | Acciones comprometidas | Realizadas | PAER | Evidencia / desviación / acción |
|---|---|---|---|---|---|---|---|
| S1 | — | — | — | — | — | — | — |
| S2 | — | — | — | — | — | — | — |
| S3 | — | — | — | — | — | — | — |
| S4 | — | — | — | — | — | — | — |
| S5 | — | — | — | — | — | — | — |
| S6 | — | — | — | — | — | — | — |
| S7 | — | — | — | — | — | — | — |

## Riesgos y acciones propuestas

| Riesgo | Prioridad sugerida | Respuesta | Responsable sugerido | Evidencia de cierre |
|---|---|---|---|---|
| Duplicar funciones de la nueva plataforma | Alta | Alinear alcance con Sistemas; demostrar valor incremental | Mauro/Héctor | Validación de interfaz y alcance |
| Falta de datos reales | Alta | Declarar supuestos, sensibilidad y plan de medición | Equipo | Registro de supuestos |
| Lectura RFID insuficiente por frío, agua o metal | Alta | Probar UHF y conservar código de barras de respaldo | Francisco | Ensayo con pasos observados |
| Pérdida o duplicación de eventos | Alta | Identificadores, persistencia y conciliación | Héctor | Pruebas reproducibles |
| Sobrecarga por doble escaneo | Alta | Medir ciclo completo y ergonomía | Logística/RH (propuesto) | Cronometraje y retroalimentación |
| Inversión no recuperable | Alta | Costos totales y escenarios de beneficio neto | Finanzas (propuesto) | Evaluación económica |
| Difusión de datos o diseños no autorizados | Alta | Revisar permisos y excluir información sensible | Equipo | Autorización de publicación |
| Fallo de demostración | Media | Ensayo con simulador y copia local | Equipo | Checklist firmado por equipo |

## Plan de piloto futuro (cuatro semanas a partir de autorización)

| Semana | Acción | Resultado esperado | Responsable por confirmar |
|---|---|---|---|
| P1 | Medir línea base, elegir cámara, acordar metas y costos | Protocolo aprobado y muestra inicial | Logística + Sistemas + Finanzas |
| P2 | Instalar entorno de prueba, capacitar y verificar etiquetas | Validación técnica sin escritura productiva | Sistemas + RH + Mantenimiento |
| P3 | Operar en paralelo y registrar discrepancias | Datos comparables, conteos y tiempos | Logística + Calidad |
| P4 | Analizar resultados, riesgos y retorno; decidir escalar/ajustar/detener | Acta de decisión y plan PDCA | Comité de Carnes JC |

## Cierre y sostenimiento

Revisar criterios oficiales: claridad (20), impacto (25), innovación (25), viabilidad (15), cumplimiento (15). Confirmar que las versiones del informe, presentación y demo coinciden. En piloto, revisar KPIs semanalmente y aplicar PDCA; usar análisis 8D si se repite una desviación. Definir propietario del proceso, respaldo y soporte antes de escalar.

Fuente metodológica: Taller Administración Estratégica de Proyectos, Jóvenes Impulsando la Industria, pp. 4, 10, 21–29, 31, 39–49 y 51–56. Este documento es una herramienta de planificación, no un acta aprobada por la empresa.
