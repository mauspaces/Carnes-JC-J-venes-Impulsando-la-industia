"""Arma el reporte AUTÓNOMO (todo dentro del PDF): proyecto-final/reporte-pdf.md
a partir de reporte-final.md, anexos.md y los resultados de la simulación.
Uso: python3 herramientas/armar-reporte.py"""
import os
import re

raiz = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "proyecto-final")
leer = lambda *r: open(os.path.join(raiz, *r), encoding="utf-8").read()

rep = leer("reporte-final.md")
rep = rep[:rep.index("## Anexos")].rstrip() + "\n\n"
rep = rep.replace("(Anexo A)", "(Anexo A)").replace("simulacion/figuras/", "simulacion/figuras/")

plan = leer("simulacion", "resultados_planta.md")
sens = plan[plan.index("## Escenarios acumulativos"):]
sens = sens.replace("](figuras/", "](simulacion/figuras/").replace("## ", "### ")
sens = sens.replace("hoy 230, con UbicaJC 247", "hoy 227, con UbicaJC 247")
sens = sens.replace("de 3 capturas manuales por canal a 1.", "el escenario supone 3 capturas manuales por canal frente a 1; no se verificó una tercera captura en planta.")
sens = sens.replace("Punto de equilibrio:**", "Cruce operativo simulado (no financiero):**")
una = leer("simulacion", "resultados.md")
una = una[una.index("## Sensibilidad: ubicaciones fantasma"):una.index("## Limitaciones")]
una = una.replace("](figuras/", "](simulacion/figuras/").replace("## ", "### ")
una = una.replace("![Figura 1]","![Fig. C1. Una sola cámara: tiempo perdido buscando y peor 5% de las salidas, según las ubicaciones fantasma (simulado).]").replace("![Figura 2]","![Fig. C2. Una sola cámara: ocupación del pasillo según la carga diaria (simulado).]")
una = una.replace("### Sensibilidad: ubicaciones fantasma", "### Una sola cámara: sensibilidad a las ubicaciones fantasma") \
         .replace("### Sensibilidad: carga de la cámara", "### Una sola cámara: sensibilidad a la carga")

anx = leer("anexos.md")
anx = anx[anx.index("## Anexo D"):]
anx = re.sub(r"^## Anexo ([DEF])\.", r"## Anexo \1.", anx, flags=re.M)

A = r'''## Anexo A. Contrato de eventos del portal RFID

El portal (ESP32 con lector, sensor de puerta y sensor de temperatura) envía eventos en formato JSON a un puente local dentro de la planta, que los valida, quita duplicados y los entrega al sistema. El puente persiste eventos en SQLite y deduplica por dispositivo, arranque y número de secuencia. El firmware de demostración mantiene una cola de eventos en RAM y reintenta mientras conserva alimentación; la capacidad es limitada. Una lectura ambigua o inconsistente genera revisión física, no una corrección automática del inventario.

**Tabla A1.** Tipos de evento.

| Tipo | Qué informa | Campos principales |
|---|---|---|
| `paso` | Una tarima cruzó el portal | `tag` (identificador de la etiqueta), `dir` (entrada, salida o desconocida) |
| `puerta` | La cortina cambió de estado | `estado` (abierta o cerrada), `abierta_s` (segundos que estuvo abierta) |
| `temp` | Lectura de temperatura cada 30 s | `c` (grados Celsius) |
| `latido` | La placa sigue funcionando (cada 10 s) | `rssi` (señal WiFi), `cola` (eventos pendientes) |

Con un solo lector la dirección alternada es una hipótesis. Con dos zonas de lectura se usa el orden de detección; una lectura parcial o discrepancia queda a revisión. El puente admite mensajes simulados del gateway UHF y entrega eventos numerados para una lectura incremental. El ensayo industrial aún no se ejecutó. El puente también relaciona la etiqueta con la etiqueta master de la tarima y avisa si la etiqueta no está dada de alta. Se desarrolló con un simulador del portal y pruebas automáticas, sin necesidad de contar con el hardware.

**Nota técnica.** El módulo de referencia para demostrar el contrato es de 13.56 MHz (HF) y solo lee a pocos centímetros. Para leer tarimas en la cortina se necesita un lector UHF (860 a 960 MHz), que se cotizará.

Para explicar estas reglas preparamos una animación 3D del portal con cinco casos: entrada, salida, lectura en una sola zona, tarima que llega a la cortina y se regresa, y tarima esperando junto a la puerta. En cada caso se ve la bitácora de lecturas y la decisión, con la misma ventana de 2 s del firmware. También muestra por qué el lector de la demostración no sirve para la cortina: con un alcance de centímetros, una tarima que pasa no se lee.

![Fig. A1. Animación del portal de dos zonas: la tarima pasa por la zona exterior (A) y luego por la interior (B), y el puente registra una entrada. La posición en el rack se confirma después con el escaneo (ilustración conceptual).](figuras3d/portal-entrada-3d.png)

![Fig. A2. Puertas de C1 y C2 en la simulación de planta, escenario UbicaJC con portal RFID: zonas A y B en el piso y aviso de salida pendiente de confirmar con escaneo (simulado).](figuras3d/puertas-rfid-3d.png)

## Anexo B. Supuestos de la simulación

**Tabla B1.** Valores principales y su origen. "Observado" es lo que vimos o nos informaron; "supuesto" es un valor propio sin medir.

| Parámetro | Valor | Origen |
|---|---|---|
| Canales por día | 120, en 2 camiones | Informado por personal y equipo; no medido |
| Líneas de descarga | 3 | Observado (plano) |
| Líneas de corte en uso | 2 | Observado |
| Montacargas | 2 por turno | Observado |
| Cámaras | 6: C1, C3A, C3B y C4 de congelado; C2 y C5 de fresco | Observado (plano) |
| Racks por cámara | 16 o 32, de 5 niveles | Plano interpretado: 144 racks, 720 niveles; pendiente confirmar con planta |
| Tarimas por nivel | 3 | Informado por personal |
| Super Vac y Smart Vac | 20 s y 1 min por ciclo | Observado |
| Capacidad de captura con escáner | +33% | Estimación del personal |
| Peso de un canal y rendimiento | 250 kg y 70% | Supuesto |
| Peso de una tarima | 800 kg (unas 26 tarimas por día) | Supuesto |
| Proporción de congelado | 60% | Supuesto |
| Tiempos de descarga, captura, corte, vacío y embalaje | 75 s, 60 s, 11 min, 6 min por canal y 8 min por tarima | Supuesto |
| Bolsas por canal | 24 | Supuesto |
| Velocidad del montacargas, maniobra y elevación | 1.2 m/s, 30 s y 12 s por nivel | Supuesto |
| Ubicaciones erróneas (fantasma) | 15% de las salidas (sensibilidad: 5, 8, 10, 12, 15, 20 y 30%) | Supuesto |
| Búsqueda media cuando hay una ubicación errónea | 10 min | Supuesto |
| Cumplimiento del doble escaneo y RFID | 90% y 97% (RFID ponderado por tasa de lectura) | Supuesto |
| Tasa de lectura del portal | 80% (parámetro de simulación, no tasa validada) | Supuesto; [5] muestra variación por contenido en contenedor, no estima el portal de planta |
| Escaneo adicional por movimiento | 15 s con doble escaneo y 3 s con RFID leído | Supuesto |
| Horizonte de simulación | 8 días de 16 h, 2 de calentamiento; 60 réplicas | Diseño experimental |
| Política de surtido de referencia | Cercanía, no verificada en planta | Supuesto; comparar con FEFO |

## Anexo C. Resultados completos y sensibilidades (simulados)

'''
C = sens + "\n" + una
G = r'''
## Anexo G. Capturas del prototipo

![Fig. G1. Prototipo web de UbicaJC con datos simulados: mapa de las 6 cámaras y de la cámara C4.](../prototipo/capturas/mapa-escritorio.png)

![Fig. G2. Vista en 3D de una cámara, con la ocupación y las tarimas próximas a caducar.](../prototipo/capturas/vista-3d.png)

![Fig. G3. Gemelo digital 3D, escena de la búsqueda: el sistema indica una posición en la cámara C2 donde la tarima no está y el montacargas recorre el pasillo (simulado).](figuras3d/busqueda-3d.png)

### Conceptos de pantalla (propuestas no implantadas)

Maquetas diseñadas por el equipo para mostrar cómo se vería UbicaJC en uso. **Son conceptos con datos de ejemplo; no son un sistema en operación ni contienen datos reales de la empresa.**

![Fig. G5. Concepto: pantalla del montacarguista, con la posición sugerida y la confirmación por escaneo.](conceptos/concepto-montacargas.png)

![Fig. G6. Concepto: alerta de lotes en riesgo y conteos pendientes.](conceptos/concepto-lotes-en-riesgo.png)

![Fig. G7. Concepto: cadena de frío de una tarima, con los datos que registraría el portal.](conceptos/concepto-cadena-de-frio.png)

![Fig. G8. Concepto: tablero de dirección con indicadores y ocupación de las seis cámaras.](conceptos/concepto-tablero-direccion.png)

## Anexo H. Fuentes y su nivel de confianza

**Tabla H1.** Relación entre investigación documental y decisiones de ingeniería. Se consultaron registros editoriales y resúmenes, fichas oficiales de normas y documentación técnica disponible. No se afirma haber auditado los textos completos de normas de pago ni haber realizado una revisión sistemática.

| Área | Referencias | Decisión que fundamentan | Límite de transferencia |
|---|---|---|---|
| Exactitud y operación de almacenes | [1], [8], [9], [29] | Verificación física, conteo dirigido y comparación de políticas de surtido | Los porcentajes externos no representan Carnes JC |
| Caso industrial comparable | [2] | Complementar el WMS con evidencia RFID | Beneficio declarado por otra empresa |
| Trazabilidad alimentaria | [10], [11], [12], [13] | Identificador logístico, eventos y vínculo con lote | No certifica cumplimiento del prototipo |
| RFID y cadena fría | [5], [14], [15], [16] | Separar demostración HF de piloto UHF; medir orientación y cobertura | Los estudios en contenedores no validan la cortina real |
| ERP e interoperabilidad | [3], [4], [7], [26], [27] | Fuente de verdad, permisos e integración por eventos | Versión y módulos de planta no verificados |
| Persistencia y seguridad | [17], [18] | Registro transaccional, segmentación y controles de acceso | Requisitos industriales aún pendientes |
| Analítica y pronóstico | [6], [22] | Comparar IA contra regla y evaluar cronológicamente | Experimento sintético, sin eficacia industrial demostrada |
| Simulación y madurez | [19], [20], [21], [28] | Ley de Little, verificación, eventos discretos y evolución hacia gemelo | Modelo no calibrado con datos reales |
| Muestreo y sostenimiento | [23], [24], [25] | Incertidumbre de proporciones, PDCA y 8D | Metas de aceptación propuestas |

Se distingue la evidencia experimental de la documentación normativa y comercial. La evidencia de Eskimo procede de declaraciones de la empresa; los estudios de Laniel evalúan contenedores refrigerados, no una cortina de Carnes JC. Ninguna tasa ni ahorro publicado sustituye las mediciones del piloto.

'''
ia = leer("ia", "resultados.md")
ia = ia[ia.index("\n") + 1:].replace("## ", "### ").replace("Supuestos: ver `supuestos` en `resultados.json`. ", "")
I = r'''
## Anexo I. Modelo de análisis (IA) con datos sintéticos

**Todo lo de este anexo es simulado.** Se generaron 90 días de operación de las seis cámaras con errores de registro inyectados a propósito; como los errores los pusimos nosotros, sabemos qué posiciones son fantasma y podemos medir al modelo. Los primeros 30 días se cuenta al azar y se juntan datos para entrenar; en los 60 siguientes se comparan cinco estrategias con 30 semillas: azar, regla de supervisor, regla con portal, Isolation Forest e Isolation Forest con portal. La evaluación es circular porque los errores sintéticos se inyectan utilizando señales que luego se evalúan; no demuestra eficacia industrial. El modelo solo ve lo que el sistema registra, nunca la ubicación física real. Código y pruebas en `proyecto-final/ia/`.

**Tabla I1.** Supuestos del modelo.

| Parámetro | Valor | Origen |
|---|---|---|
| Tarimas por día y peso | 26 y 800 kg (60% congelado) | Igual que la simulación de planta (Anexo B) |
| Posiciones contadas por día | 10 | Supuesto |
| Movimientos tecleados en vez de escaneados | 5% (20% si la tarima esperó más de 3 h o es de noche) | Supuesto |
| Movimiento tecleado que queda en otra posición | 35% | Supuesto |
| Salidas sin registro | 3% de las tarimas surtidas | Supuesto |
| Reubicaciones sin registro | 0.8 por día | Supuesto |
| El surtidor reporta "no encontrado" | 35% de las veces | Supuesto |
| Lectura del portal RFID | 85% | Supuesto, a medir en el piloto [5] |
| Precio de referencia | $120 por kg | Supuesto del reporte |
| Isolation Forest | 60 árboles, muestra de 256 | Valores usuales del método [6] |

'''
odoo = leer("odoo", "diseno-conexion-odoo.md")
odoo = "\n## Anexo J. Diseño de la conexión con Odoo\n" + odoo[odoo.index("\n"):].replace("\n## ", "\n### ")
uhf = leer("..", "portal", "UHF-VALIDACION.md")
uhf = uhf[uhf.index("## Requisitos del portal UHF"):].replace("## ", "### ")
uhf = "\n## Anexo K. Requisitos de implantación y ensayo RFID\n\n" + uhf
final = rep + A + C + "\n" + anx.rstrip() + "\n" + G + I + ia + odoo + uhf
final = final.replace("Seguimiento semanal con PPC y PAER (`anexos.md`)", "Seguimiento semanal con PPC y PAER")
# IEEE: numerar por la primera aparición en el texto, manteniendo las claves
# estables en los archivos fuente y las referencias de los anexos.
principal, resto = final.split("\n## Referencias\n", 1)
bibliografia, anexos = resto.split("\n## Anexo A.", 1)
entradas = dict(re.findall(r"(?m)^\[(\d+)\]\s+([^\n]+)", bibliografia))
orden = list(dict.fromkeys(re.findall(r"\[(\d+)\]", principal + anexos)))
faltantes = [n for n in orden if n not in entradas]
sin_citar = [n for n in entradas if n not in orden]
if faltantes or sin_citar:
    raise ValueError(f"Referencias inconsistentes: faltantes={faltantes}; sin citar={sin_citar}")
numeros = {n: str(i + 1) for i, n in enumerate(orden)}
renumerar = lambda t: re.sub(r"\[(\d+)\]", lambda m: "[" + numeros[m.group(1)] + "]", t)
final = (renumerar(principal) + "\n## Referencias\n\n" +
         "\n\n".join("[" + numeros[n] + "] " + entradas[n] for n in orden) +
         "\n\n## Anexo A." + renumerar(anexos))
open(os.path.join(raiz, "reporte-pdf.md"), "w", encoding="utf-8").write(final)
print(f"Referencias IEEE: {len(orden)}; todas citadas.")
print(len(final.split()), "palabras")
