# Salida del modelo para la interfaz (`salida_ui.json`)

Se genera con `python proyecto-final/ia/modelo.py` (o `modelo.salida_ui(semilla)`). Es determinista: misma versión y semilla, mismo archivo. **Los datos son sintéticos.** La interfaz debe mostrarlo así ("simulado") y no presentar el puntaje como medición.

| Campo | Tipo | Qué es |
|---|---|---|
| `origen_datos` | `"sintetico"` | Con datos del piloto cambiará a `"piloto"` |
| `version_modelo` | `"if-xxxxxxxxxx"` | Huella de supuestos, variables, cámaras y método. Si cambia, cambiaron los resultados |
| `semilla`, `dia_simulado` | entero | Qué corrida y qué día del mundo sintético |
| `posiciones_evaluadas` | entero | Posiciones ocupadas según el sistema ese día |
| `conteo_de_hoy[]` | lista (10) | **Lista recomendada** de posiciones a contar hoy |
| `sugerencias_ia[]` | lista (3) | Posiciones que el modelo marca como poco comunes y que la lista no incluye |
| `lotes_en_riesgo[]` | lista (≤ 20) | Tarimas que, al ritmo pronosticado de salidas, no alcanzan a salir antes de caducar |

Cada posición (`conteo_de_hoy` y `sugerencias_ia`):

| Campo | Ejemplo | Nota |
|---|---|---|
| `posicion`, `camara`, `rack`, `nivel` | `"C4-R10-N3"`, `"C4"`, `10`, `3` | El modelo trabaja a nivel de rack y nivel; la posición de tarima (P1–P3) aún no se modela |
| `metodo` | `"regla_portal"`, `"regla_supervisor"` o `"isolation_forest"` | Por qué entró a la lista |
| `puntaje_anomalia` | `0.587` | Isolation Forest: cerca de 1 = poco común; 0.5 o menos = normal. **No es una probabilidad de error** |
| `percentil_anomalia` | `98.3` | Lugar del puntaje entre todas las posiciones del día |
| `factores` | `{"captura_manual": 1.0, ...}` | Valores de las 7 variables (ver `VARIABLES` en `modelo.py`) |
| `explicacion` | `["su último movimiento se tecleó, no se escaneó"]` | Texto para el supervisor |

Cada lote en riesgo: `posicion`, `sku`, `producto`, `dias_para_caducar`, `kg`.

## Por qué la lista recomendada no es "la IA"

En el experimento sintético (`resultados.md`, 30 semillas) la regla de supervisor más la regla del portal encontró más errores que el Isolation Forest con la misma regla del portal. Por eso la lista recomendada usa las reglas, y el modelo aporta una segunda opinión (`puntaje_anomalia`) y tres sugerencias aparte. En el piloto se comparan las tres con datos reales; si el modelo no supera a la regla, se queda la regla.

No viaja a la interfaz la verdad sintética (si la posición era fantasma): eso solo sirve para evaluar el método.
