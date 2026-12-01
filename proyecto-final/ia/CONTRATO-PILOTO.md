# Datos del piloto para el modelo (`piloto.py`)

Un archivo por día, `posiciones-AAAA-MM-DD.csv`, con una fila por posición ocupada según el sistema. Lo puede exportar la plataforma de Carnes JC o UbicaJC; no necesita acceso al modelo ni a internet.

| Columna | Tipo | Qué es |
|---|---|---|
| `posicion` | `C3A-R07-N3` | Cámara, rack y nivel |
| `sku` | texto | Producto de la tarima registrada ahí |
| `dias_sin_mover` | número | Días desde su último movimiento registrado |
| `fefo_saltada` | entero | Cuántas tarimas del mismo producto, guardadas después y que caducan después, ya salieron |
| `captura_manual` | 0 / 1 | Su último movimiento se tecleó en vez de escanearse |
| `nocturno` | 0 / 1 | Se acomodó entre las 22:00 y las 6:00 |
| `espera_h` | número | Horas entre embalaje y acomodo |
| `reportes_rack_7d` | entero | Reportes de "no encontrado" en su rack o en los vecinos en los últimos 7 días |
| `reportes_posicion_14d` | entero | Reportes de "no encontrado" en esa posición en los últimos 14 días |
| `portal_sin_orden` | 0 / 1 | El portal vio salir esa tarima sin orden de surtido |

Uso: `python proyecto-final/ia/piloto.py carpeta/` entrena con todos los días menos el último y deja en `carpeta/salida_piloto.json` la lista del último día, con el mismo formato que `salida_ui.json` y `origen_datos: "piloto"`.

**Cómo se evalúa en el piloto:** cada día se cuentan las posiciones de la lista y, aparte, unas al azar. Si la lista no encuentra más errores que el azar, el modelo no se usa. También se compara la regla de supervisor contra las sugerencias del Isolation Forest, igual que en `resultados.md`.

**Pendiente:** los lotes en riesgo de caducar necesitan el historial de salidas y las fechas de caducidad; se agregan cuando el piloto los exporte.
