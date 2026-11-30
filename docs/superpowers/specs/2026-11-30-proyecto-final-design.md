# Proyecto final UbicaJC: diseño de la entrega (30 nov 2026)

## Intención
Entregar hoy a las 23:00 (hora de Hermosillo) el proyecto final del reto "Gestión y Administración de Inventarios" de Carnes JC. Meta: ganar entre 4 equipos finalistas ($50,000), con un proyecto integral que la empresa vea útil y que resista preguntas de logística y sistemas.

## Metas
- Reporte con la estructura oficial (introducción, problema y justificación, objetivos, alcance, propuesta, impacto, conclusiones y recomendaciones, referencias, anexos).
- Simulación de procesos "Zorro hoy contra UbicaJC" con supuestos declarados y análisis de sensibilidad.
- Modelo de IA ligero (anomalías y caducidad) entrenado con datos sintéticos, etiquetado como tal.
- Panel de KPIs antes y después en el prototipo, etiquetado "simulado".
- Propuesta de RFID para -18 °C respaldada con fuentes, y matriz de beneficios por área.
- Presentación (diapositivas) y demo.

## No metas
- Realidad virtual en Unity.
- Aprendizaje profundo sin datos reales.
- Afirmar integración real con el Odoo o el sistema nuevo de JC (solo diseño).

## Anti-metas (fracaso aunque funcione)
- Presentar datos simulados o inventados como mediciones reales.
- Contar trabajo que no se hizo ("un año de trabajo").
- Citar cifras que no se verificaron.

## Restricciones
- Quedan ~11.5 h al iniciar. Tres integrantes en paralelo (Héctor, Pazos y Mauro) más Claude.
- Sin datos medidos propios; solo visitas (3 a 4) y observaciones.
- Hardware RFID no confirmado (Pazos).

## Enfoques considerados
- A. Reporte + prototipo + portal simulado + simulación + IA ligera. **Elegido.**
- B. A + portal ESP32 físico funcionando. Se agrega si el hardware está listo.
- C. B + VR en Unity. Descartado por tiempo, y porque el sistema nuevo de JC ya tiene vista 3D.

## Decisiones de diseño
- Simulación de eventos discretos con SimPy; resultados con rango de corridas y sensibilidad.
- Parámetros reales de la planta: ~120 canales al día, 2 montacargas por turno, 3 tarimas por posición, racks de 5 niveles y cámaras de 16 o 32 racks.
- Todo resultado de modelo lleva la etiqueta "simulado, supuestos en el anexo".
- Control de cambios PMI documentado: menos visitas que las previstas y sistema nuevo de JC.

## Reparto
Héctor: IA e integración del puente RFID. Pazos: hardware, costos RFID y verificación de citas. Mauro: reporte, presentación y coordinación. Claude: simulación, panel de KPIs y borradores.

## Calendario
11:30 a 15:00 simulación y borrador. 15:00 a 18:00 IA, panel y resto del reporte. 18:00 a 20:00 diapositivas y fuentes. 20:00 a 22:00 integración y revisión. 22:00 subir (margen de 1 h).

## Anexo al diseño: animación 3D (aprobado el 30 nov, 13:00)
- Enfoque A: gemelo digital 3D en el navegador con Three.js, en UN solo archivo HTML sin internet (se mostrará en laptop con proyector).
- Datos: los mismos eventos de la simulación (`proyecto-final/simulacion/animacion_datos.json`) y los KPI de `planta_completa_resultados.json`. No se inventan cifras.
- Contenido: planta en 3D basada en el layout esquemático (recepción, corte y vacío, embalaje, andén y 6 cámaras con racks de 5 niveles), tarimas y 2 montacargas que se mueven con los eventos, portal RFID que se ilumina, búsqueda por ubicación fantasma como haz rojo, niebla fría en cámaras de congelado. Comparación "Hoy" contra "UbicaJC + RFID" en pantalla dividida, recorrido de cámara y textos de historia.
- Rótulo "SIMULADO con supuestos" siempre visible; pie que aclara que no es un sistema oficial de Carnes JC.
- Entregas: HTML interactivo, video MP4 de 60 a 90 s a 1920x1080 y capturas para el PDF y la presentación.
- Opción B (render en Blender) solo si sobra tiempo.
