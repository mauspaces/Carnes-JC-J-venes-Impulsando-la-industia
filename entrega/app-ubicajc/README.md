# UbicaJC

Prototipo académico de un sistema de ubicación y trazabilidad de tarimas para las cámaras frigoríficas de Carnes JC.
Propuesta del equipo del Instituto Tecnológico de Hermosillo (TecNM) para el reto "Gestión y Administración de Inventarios"
del programa Jóvenes Impulsando la Industria 2026.

**Todos los datos son simulados.** No es un sistema oficial de Carnes JC. El nombre UbicaJC es una propuesta; la marca JC pertenece a Carnes JC.

## Qué incluye

- Inicio por tarea con buscador para lector de código de barras que funciona como teclado (Enter).
- Controles de práctica separados en Herramientas y confirmación explícita para bajas.
- La selección de usuario es simulada; no constituye autorización ni autenticación.

- Mapa de las 6 cámaras (plano 2D y vista 3D) con semáforo de caducidad.
- Acomodo con asignación sugerida (tipo de cámara, espacio libre y FEFO).
- Búsqueda por producto, lote o etiqueta master.
- Surtido y reubicación con doble escaneo (ubicación + master).
- Reporte de "no encontrado" que genera un conteo cíclico.
- Bitácora de movimientos por lote, indicadores y simulación de caída de internet.

## Cómo usarlo

Acceso local de demostración: usuario `ADMIN`, contraseña `ITH`. Estas credenciales son públicas y la comprobación se realiza en el navegador, no en un servidor. No utilizar con datos reales; el cierre de sesión no borra el inventario de prueba.

Abre `index.html` en un navegador actualizado. La operación simulada funciona sin dependencias ni instalación. Para el centro ejecutivo y el laboratorio conserva el paquete completo con sus carpetas. En una sesión nueva se abre Inicio; cada usuario puede seleccionar su tarea. Para practicar con escaneos sintéticos: Herramientas → Activar práctica guiada. No usar para operaciones reales sin validar etiquetas, usuarios, seguridad y ERP.

Para publicarlo con GitHub Pages: en el repositorio ve a **Settings → Pages**, elige **Deploy from a branch**,
la rama `main` y la carpeta `/ (root)`, y guarda. En un par de minutos queda disponible en
`https://<usuario>.github.io/<repositorio>/`.

## Equipo

- Héctor Rafael Esquer Camacho, Ing. en Sistemas Computacionales
- Mauro Acuña Olivarria, Ing. Mecatrónica
- Francisco Efraín Pazos Quintero, Ing. Mecatrónica
- Asesor: Jesús Renato Montoya Morales

> Nota para el repo del equipo: este `index.html` es una copia de `prototipo/demo.html` hecha para el paquete independiente.
> Los cambios se hacen en `prototipo/demo.html` y se vuelve a copiar aquí solo cuando se quiera actualizar el paquete.
