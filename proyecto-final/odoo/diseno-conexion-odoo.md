# Diseño de la conexión de UbicaJC con Odoo

**Es un diseño, no una integración probada.** No tuvimos acceso al Odoo de Carnes JC; la versión, la edición y los módulos activos se deben confirmar con el área de sistemas.

## Quién manda en cada dato

| Dato | Fuente de verdad | Por qué |
|---|---|---|
| Producto, lote, fechas de producción y caducidad, kilos y cajas | Odoo | Ya se capturan ahí en producción y embalaje |
| Posición física de cada tarima (cámara, rack y nivel) | Plataforma autorizada por Sistemas | Se confirma con doble escaneo y conciliación física; el portal genera evidencia, no autoriza ajustes |
| Pedidos y órdenes de salida | Odoo | UbicaJC solo indica qué tarima sacar (FEFO) y confirma la salida |
| Entradas y salidas por la cortina, puerta y temperatura | Portal RFID → UbicaJC | Son eventos adicionales propuestos; verificar cobertura de la plataforma vigente |

La integración propuesta no debe duplicar el inventario: la plataforma autorizada leerá de Odoo y escribirá solo movimientos confirmados, previa conciliación. La demostración no tiene conexión a Odoo.

## Cómo se representa en Odoo

Se usan funciones estándar del módulo de Inventario, sin programar módulos nuevos dentro de Odoo.

| En UbicaJC | En Odoo | Nota |
|---|---|---|
| Posición `C3A-R07-N3` | Ubicación interna (`stock.location`) hija de la ubicación de la cámara, con el mismo código como código de barras | 720 niveles (144 racks de 5 niveles), con 2,160 plazas teóricas si se confirman tres tarimas por nivel. Validar el plano y definir código de plaza antes de cargar |
| Tarima (etiqueta master) | Paquete (`stock.quant.package`) con el número de la master como nombre | Requiere activar "Paquetes" en Inventario |
| Lote | Lote (`stock.lot`) con fecha de caducidad | Requiere "Lotes y números de serie" y "Fechas de caducidad" |
| Producto `RES-1101` | Producto (`product.product`), referencia interna | Ya existe |
| Acomodo o reubicación | Transferencia interna del paquete a la nueva ubicación | Se crea y se valida en una sola operación |
| Salida | La línea de la orden de salida que ya existe, con el paquete y la ubicación escaneados | Odoo puede sugerir el lote por FEFO [3]; UbicaJC agrega la posición física |
| Tag RFID | Tabla del puente (`portal/puente/tags.json`) o un campo adicional en el paquete | Se decide con sistemas |

## Flujos

| Momento | Dirección | Qué pasa |
|---|---|---|
| Al arrancar y cada 5 minutos | Odoo → UbicaJC | Lee catálogo, lotes con caducidad y paquetes nuevos de embalaje. Se guarda una copia local para trabajar sin internet |
| Al escanear una master desconocida | Odoo → UbicaJC | Consulta ese paquete en el momento; si no hay red, usa los datos de la etiqueta GS1-128 y lo confirma al reconectar |
| Acomodo o reubicación confirmados | UbicaJC → Odoo | Transferencia interna del paquete a la posición |
| Salida confirmada | UbicaJC → Odoo | Valida la línea de la orden de salida con el paquete escaneado |
| Alerta del portal (salida sin orden) o conteo con diferencia | UbicaJC → Odoo | Se registra como ajuste solo cuando el supervisor lo autoriza |

## Sin internet y sin duplicados

- UbicaJC corre en un servidor dentro de la planta. Sin internet sigue operando y guarda los movimientos en una cola, como ya lo muestra el prototipo.
- Se propone una clave de idempotencia global por movimiento, una restricción única en la integración y confirmación transaccional o conciliación antes de reintentar. Buscar una referencia por sí solo no impide duplicados concurrentes. El puente RFID ya deduplica eventos en SQLite, pero la aplicación web no implementa este mecanismo para Odoo.
- Si Odoo rechaza un movimiento (por ejemplo, el paquete ya salió), queda en una bandeja de revisión para el supervisor; no se pierde ni se fuerza.

## Interfaz técnica

- La API externa de Odoo. En la versión 19 se documenta la API JSON-2: `POST /json/2/<modelo>/<método>` (por ejemplo, `stock.quant.package/search_read`), autenticada con una clave de API en el encabezado `Authorization` [7]. La misma documentación marca como obsoletas las interfaces XML-RPC y JSON-RPC, con retiro previsto en Odoo 22 [7]. Si la planta usa una versión anterior, Sistemas evaluará XML-RPC o una interfaz propia según edición, permisos y despliegue. La API externa de Odoo Online requiere un plan compatible.
- Un usuario de integración propio, con permisos solo de Inventario, y su propia clave de API. Nada de contraseñas de personas.
- Conexión solo desde el servidor de la planta, por HTTPS.

## Si la plataforma nueva de sistemas ya maneja ubicaciones

UbicaJC no compite con ella: publica sus eventos (pasos por el portal, movimientos confirmados, alertas de la IA) en el mismo formato del contrato, y esa plataforma decide cómo los guarda en Odoo. Lo que aporta UbicaJC son el portal, la confirmación física y la analítica.

## Implantación por fases

| Fase | Qué se hace | Riesgo para la operación |
|---|---|---|
| 0. Solo lectura | UbicaJC lee de una copia de prueba autorizada y minimizada | Bajo, sujeto a seguridad y acceso |
| 1. Escritura en prueba | Se escriben transferencias en la copia de prueba y se comparan con casos conocidos | Bajo, ambiente aislado |
| 2. Piloto | Una cámara en paralelo; sin escritura productiva hasta autorización expresa | Controlado, con reversión y conciliación |
| 3. Todas las cámaras | Se retira el registro manual | Se decide con los resultados del piloto |

## Lo que necesitamos de sistemas de Carnes JC

1. Versión y edición de Odoo (Community o Enterprise, en servidor propio u Odoo Online).
2. Si ya usan ubicaciones internas, paquetes y lotes con caducidad en Inventario.
3. Un usuario de integración con clave de API y una copia de prueba de la base.
4. Si la plataforma nueva escribe ubicaciones en Odoo, para definir cuál de los dos lo hace.
