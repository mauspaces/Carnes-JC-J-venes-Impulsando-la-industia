# Coordinación del desarrollo y entrega

## Ramas

- Base de entrega: `ccr-bc79c691-0nmbnx`.
- Revisión técnica y estratégica: `mejoras/estabilidad-y-validacion` (PR #2).
- Cada nueva sesión de desarrollo parte del último commit disponible; usar otra rama si se trabaja en paralelo. No ejecutar force-push ni regenerar binarios sobre cambios no revisados.
- Integrar por PR tras revisar el diff y los checks; evitar editar el mismo archivo a la vez.

## Fuentes canónicas

| Área | Fuente | Artefacto |
|---|---|---|
| Informe | proyecto-final/reporte-final.md + anexos.md + resultados | reporte-pdf.md generado; PDF y DOCX en entrega |
| Presentación | herramientas/armar-presentacion.py | PPTX generado |
| Aplicación | prototipo/demo.html | entrega/app-ubicajc/index.html (copia, actualizar solo al liberar) |
| Gemelo | proyecto-final/animacion3d/src/ | index.html generado |
| IA | proyecto-final/ia/modelo.py | resultados.md/json |
| Estrategia | docs/defensa-jurado.md | guion y respuestas |

## Trabajo en curso

Prioridad 1: cerrar los datos pendientes del informe (fechas y seguimiento real, costos cotizados y distribución de racks por cámara), comprobar el flujo RFID en demo y revisar visualmente los PDF/PPTX regenerados.

Prioridad 2: mejorar la demostración de discrepancia → verificación → conteo → conciliación. No presentar heurísticas del navegador como Isolation Forest integrado. Las simulaciones no son mediciones reales.

Prioridad 3: añadir escenarios de sensibilidad operativa y financiera reproducibles, con límites claros. Posponer grandes refactorizaciones y conexiones al ERP productivo hasta después de la entrega.

## Entregables

El workflow `Generar entregables UbicaJC` recompila los documentos a partir de fuentes y publica un ZIP de revisión en Actions cuando termina satisfactoriamente. Revisar visualmente los archivos antes de declarar la versión definitiva. La compilación local requiere Python, python-pptx, Node con el paquete docx y LibreOffice; ejecutar `sh herramientas/armar-pdf.sh` y `python herramientas/armar-presentacion.py`.

## Registro de cada sesión

Al terminar una sesión, dejar en el PR: archivos modificados, pruebas ejecutadas y resultados, supuestos nuevos, pendientes y bloqueos. No introducir cifras de planta sin indicar si son observación, testimonio, supuesto o medición validada. No sustituir datos faltantes por evidencia inventada.
