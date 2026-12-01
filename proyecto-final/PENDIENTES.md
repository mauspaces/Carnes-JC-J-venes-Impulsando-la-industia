# Pendientes antes de entregar el PDF

Actualizado el 30 de noviembre. Se revisó contra `reporte-final.md` y `anexos.md`. Esta lista no se actualiza sola: cuando resuelvas algo, bórralo de aquí.

Después de cualquier cambio en el reporte, vuelve a armar el PDF con `sh herramientas/armar-pdf.sh`.

## Verificar en el navegador

| Dónde | Qué | Quién |
|---|---|---|
| Costos (`reporte-final.md`, línea 143) | Precio del portal Zebra, unos 4,050 USD `[V]`. La tienda bloquea la lectura automática: https://www.cdw.com/product/zebra-rfid-portal-with-fx9600-4-port-fixed-reader-for-d820-dock-door/7286237 . Si coincide, borra el `[V]`. | Cualquiera |

## Datos que solo el equipo conoce

| Dónde | Qué | Quién |
|---|---|---|
| Lo que observamos (línea 32) | `[DATO]` ¿La etiqueta del canal trae código de barras? | Equipo |
| Lo que observamos (línea 34) | `[DATO]` ¿Caben tres tarimas por nivel de rack? | Equipo |
| Costos (línea 143) | `[DATO]` Costo del portal de prueba (ESP32 y RC522) | Pazos |
| Anexo J | ¿Cuántas posiciones hay? El texto dice unas 800 (rack × nivel); si cada nivel tiene 3 tarimas con posición propia, son 2,400. Hoy no coinciden: la lámina 5 del deck cuenta 3 por nivel («240 posiciones en una cámara de 16 racks») y el Anexo J cuenta 1. | Confirmar con sistemas de Carnes JC |
| Anexo D, visitas 1 a 3 | `**[fecha]**` de cada visita | Mauro |
| Anexo D, visita 4 | Fecha (o "no asistimos"), quién fue y confirmar que no se asistió por estar fuera de la ciudad | Mauro |
| Anexo D | Foto de la visita 2: solo con autorización de Carnes JC | Mauro |
| Anexo E, cambio 2 | Fecha en que la empresa puso en marcha su plataforma nueva de ubicaciones | Mauro |
| Anexo E, cambio 3 | Anexar los mensajes o correos de las visitas acordadas o canceladas, y confirmar con el asesor | Mauro |
| Anexo F, semanas 1 a 5 | Qué se hizo en remoto y las casillas de PPC y PAER | Mauro |
| Anexo F, semana 7 | Casillas de PPC y PAER | Mauro |

## Al final

- Quitar la nota «BORRADOR» del inicio de `reporte-final.md`.
- Decidir qué presentación se entrega: `entrega/Presentacion_UbicaJC_borrador.pptx` o `proyecto-final/presentacion/deck.html`.
- Decidir si la animación se publica en una página con enlace o solo se entregan el video y las capturas.
- Confirmar el nombre final (UbicaJC) y los nombres y carreras del equipo.
- Leer el PDF completo en voz alta entre los tres para revisar el tono.
- Plano de la planta: solo si Carnes JC lo autoriza. Hoy no se incluye y no tiene letra de anexo (la H ahora es Fuentes).
