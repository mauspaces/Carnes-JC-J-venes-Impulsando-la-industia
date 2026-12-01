# Plan de mejora técnica y validación de UbicaJC

Este plan distingue el prototipo académico del piloto industrial. No se consideran implementadas las tareas pendientes. Las decisiones dependientes de Carnes JC requieren confirmación de la empresa.

## Fase 1 — Estabilizar la demostración

| Tarea | Criterio de aceptación | Estado |
|---|---|---|
| Recuperar deduplicación y último paso RFID al reiniciar | Un evento ya registrado no vuelve a aplicarse; se recupera el último paso conocido | Cambio propuesto; pruebas pendientes de ejecución |
| Automatizar pruebas existentes | GitHub Actions ejecuta pruebas Python, compilación y pruebas de módulos 3D | Configuración propuesta |
| Unificar configuración de cámaras | Una tabla validada de cámaras, racks, niveles y posiciones de tarima alimenta los modelos | Pendiente de confirmación |
| Verificar demo completa | Entrada, acomodo, surtido, salida irregular, conteo, desconexión y reconexión | Pendiente |
| Regenerar entregables | Las versiones distribuidas coinciden con las fuentes y resultados vigentes | Pendiente |

No sustituir la demo monolítica antes de contar con pruebas de regresión. Mantener los resultados claramente etiquetados como simulados.

## Fase 2 — Inventario confiable

- Persistencia central local (SQLite como primera opción para un piloto pequeño, PostgreSQL si la concurrencia y el despliegue lo requieren).
- Un modelo de datos para tarimas, lotes, ubicaciones, usuarios y movimientos; restricciones que impidan ocupar una posición incompatible o duplicar una tarima.
- API de inventario con movimientos transaccionales y claves de idempotencia.
- Cola persistente de eventos, reconciliación y recuperación de SSE por identificador de evento.
- Dirección RFID incierta: no confirmar automáticamente un movimiento ambiguo; enviarlo a revisión.
- Autenticación de operadores y dispositivos, permisos por rol y registro de auditoría.
- Pruebas de operaciones concurrentes, reinicio, desconexión y recuperación.

Criterio: dos clientes consultan el mismo estado; ningún movimiento confirmado se pierde ni se aplica dos veces en las pruebas de fallo definidas.

## Fase 3 — Analítica y hardware

- Conectar Isolation Forest al servidor, documentar variables y comparar sus recomendaciones con las heurísticas actuales.
- Evaluar datos reales del piloto por periodos separados de entrenamiento y prueba; comparar con conteo aleatorio y reglas simples.
- Probar firmware físico, persistencia de cola, detección de pérdida de eventos y dirección de paso.
- Evaluar RFID UHF con producto, metal, temperatura y humedad reales; medir lecturas correctas, omitidas y falsas.
- Revisar límites térmicos con responsables de calidad; no tratar sensores de prototipo como sistema certificado de inocuidad.

## Fase 4 — ERP y piloto

Confirmar versión de Odoo, módulos, responsable de escritura de ubicaciones y acceso a una base de pruebas. Implementar lectura antes de escritura, validar movimientos idempotentes y disponer de un procedimiento de reversión. No conectar al ERP productivo sin autorización.

Piloto sugerido: una cámara, operación paralela al proceso habitual, registro de línea base y medición posterior con el mismo método.

| Indicador | Método propuesto |
|---|---|
| Tiempo de búsqueda | Cronometrar desde solicitud hasta confirmación física; informar mediana y percentil 90 |
| Exactitud de ubicación | Posiciones correctas / posiciones verificadas mediante conteo independiente |
| Cobertura RFID | Pasos detectados correctamente / pasos observados |
| Pérdidas y duplicados | Comparar eventos generados, persistidos y aplicados |
| Caducidad | Comparar alertas, anticipación, falsos positivos y merma observada |
| Disponibilidad | Tiempo operativo y recuperación ante interrupciones |
| Economía | Inversión, mantenimiento, horas ahorradas y merma evitada medida; escenarios conservador y base |

## Restricciones actuales

No hay acceso confirmado a Odoo ni datos de producción para validar el impacto. La configuración física presenta discrepancias entre la aplicación y la simulación. El firmware de referencia no acredita validación física. El registro JSONL no garantiza durabilidad transaccional ante fallo de disco; la recuperación propuesta solo reconstruye eventos efectivamente escritos.

## Política de cambios

Trabajar en ramas separadas, revisar cambios por pull request, ejecutar pruebas antes de fusionar y no modificar parámetros físicos sin evidencia. Mantener una versión estable para demostraciones.
