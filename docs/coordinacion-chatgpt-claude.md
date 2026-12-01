# Coordinación simultánea: ChatGPT + Claude Code

## Objetivo compartido

Preparar una entrega competitiva de UbicaJC para Jóvenes Impulsando la Industria. La plataforma de Carnes JC ya incorpora localización y vista 3D; aportar valor incremental mediante verificación física, analítica de riesgo y simulación. Evaluar según la rúbrica del taller: claridad 20, impacto 25, innovación 25, viabilidad 15 y cumplimiento del plan 15. Priorizar una demostración estable y evidencia verificable por encima del número de funciones.

## Ramas y propiedad de archivos

- Rama base de entrega: `ccr-bc79c691-0nmbnx`; conservar intacta hasta revisión final.
- ChatGPT e integración: `mejoras/estabilidad-y-validacion` (PR #2 hacia la base).
- Claude Code: `mejoras/claude-ingenieria` (PR hacia `mejoras/estabilidad-y-validacion`, nunca directamente hacia la base).
- Las ramas de integrantes se conservan; revisar sus cambios antes de integrar. No usar force-push ni reset destructivo.

| Propietario | Archivos principales | Entregables |
|---|---|---|
| ChatGPT | `prototipo/demo.html`, nuevas páginas de UX y decisiones, `proyecto-final/reporte-final.md`, `proyecto-final/anexos.md`, `herramientas/armar-reporte.py`, `herramientas/armar-presentacion.py`, documentación de defensa y gestión | UX, KPIs, pitch, reporte, finanzas, rúbrica, plan editable |
| Claude Code | `portal/`, `proyecto-final/ia/`, `proyecto-final/simulacion/`, `proyecto-final/animacion3d/`, `proyecto-final/animacion/` | Eventos, pruebas, firmware de referencia, modelo, simulación y gemelo |
| Integración coordinada | Contratos, enlaces, workflows, configuración de planta, artefactos generados de `entrega/` | Cambios acordados por PR; evitar edición simultánea |

Si Claude necesita cambiar el HTML principal, proponer un contrato o parche separado y registrar el requisito en el PR. Si ChatGPT requiere modificar un modelo o el puente, abrir una tarea o parche separado. No regenerar binarios en paralelo; el workflow de entregables los genera a partir de la revisión integrada.

## Cola priorizada de trabajo

| ID | Responsable | Trabajo | Aceptación |
|---|---|---|---|
| C01 | Claude | Probar puente y flujo de salida sin orden | Evento simulado genera discrepancia; duplicados no duplican alertas; reinicio y limitaciones documentados |
| C02 | Claude | Verificar el modelo IA y exponer una salida reproducible para UI | JSON documentado con prioridades, razones y origen; distingue inferencia real de heurística y datos sintéticos |
| C03 | Claude | Auditar simulación y animaciones | Correspondencia de cifras, unidades y escenarios; pruebas y respaldo offline; sin cambiar distribución real sin confirmación |
| C04 | Claude | Revisar firmware y requisitos UHF | Evidencia de compilación si es posible; distinguir RC522 de UHF; no declarar validación física inexistente |
| G01 | ChatGPT | Plan y matriz de rúbrica | Actividades y responsables sugeridos, PPC/PAER editables sin historial inventado |
| G02 | ChatGPT | UX, caso guiado y laboratorio de decisiones | Comparación de escenarios con supuestos visibles y análisis financiero editable; controles útiles |
| G03 | ChatGPT | Reporte y presentación | Narrativa y cifras coherentes; costos completos o pendientes explícitos; pitch y preguntas difíciles |
| G04 | ChatGPT | Auditoría y preparación final | Revisar PRs, pruebas, PDF/PPTX y versión de demo; lista de pendientes reales |

## Reglas de integración

1. Antes de trabajar: `git fetch origin`; revisar el último estado, el PR #2 y las ramas de integrantes. Trabajar en la rama asignada.
2. No afirmar cifras medidas ni tareas realizadas que solo sean supuestos, planes o resultados sintéticos. No publicar material de planta sin permiso.
3. Cada commit debe ser pequeño, identificable y acompañado de pruebas relevantes. Registrar en el PR: archivos, qué cambió, comandos y resultados reales, limitaciones, dependencias y siguientes pasos.
4. En caso de cambios en resultados o contrato, dejar el JSON/esquema, unidades, escenario y evidencia reproducible; avisar en el PR para que ChatGPT actualice las cifras del reporte y UI.
5. La integración se revisa en el PR de Claude; después se genera una única versión de entrega y se revisan PDF, PowerPoint y demo. El usuario autoriza el cierre definitivo; no fusionar ni etiquetar una versión final sin revisión.
6. Evitar reescrituras de arquitectura y nuevas dependencias si no contribuyen al criterio de aceptación. Se pueden instalar herramientas necesarias, pero no usar servicios de pago, credenciales o entornos productivos sin autorización específica.

## Referencias compartidas

- `docs/plan-trabajo-editable.md`: plan propuesto y control para completar.
- `docs/plan-mejora-tecnica.md`: criterios de validación técnica.
- `docs/defensa-jurado.md`: narrativa y preguntas difíciles.
- `docs/coordinacion-desarrollo.md`: fuentes canónicas y compilación.
- `docs/PROMPT-CLAUDE-CODE.md`: instrucciones de inicio de Claude.
