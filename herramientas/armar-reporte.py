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
sens = plan[plan.index("## Sensibilidad: ubicaciones fantasma"):plan.index("## Limitaciones")]
sens = sens.replace("](figuras/", "](simulacion/figuras/").replace("## ", "### ")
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

Con un solo lector no se conoce la dirección: el puente la deduce (si el último paso de esa etiqueta fue una entrada, el siguiente es una salida) y lo marca como inferido. El puente también relaciona la etiqueta con la etiqueta master de la tarima y avisa si la etiqueta no está dada de alta. Se desarrolló con un simulador del portal y pruebas automáticas, sin necesidad de contar con el hardware.

**Nota técnica.** El módulo de prueba que usaremos para demostrar el contrato es de 13.56 MHz (HF) y solo lee a pocos centímetros. Para leer tarimas en la cortina se necesita un lector UHF (860 a 960 MHz), que se cotizará.

## Anexo B. Supuestos de la simulación

**Tabla B1.** Valores principales y su origen. "Observado" es lo que vimos o nos informaron; "supuesto" es un valor propio sin medir.

| Parámetro | Valor | Origen |
|---|---|---|
| Canales por día | 120, en 2 camiones | Observado (informado por el equipo) |
| Líneas de descarga | 3 | Observado (plano) |
| Líneas de corte en uso | 2 | Observado |
| Montacargas | 2 por turno | Observado |
| Cámaras | 6: C1, C3A, C3B y C4 de congelado; C2 y C5 de fresco | Observado (plano) |
| Racks por cámara | 16 o 32, de 5 niveles | Observado; asignación por cámara: supuesto |
| Tarimas por nivel | 3 | Observado |
| Super Vac y Smart Vac | 20 s y 1 min por ciclo | Observado |
| Capacidad de captura con escáner | +33% | Estimación del personal |
| Peso de un canal y rendimiento | 250 kg y 70% | Supuesto |
| Peso de una tarima | 800 kg (unas 26 tarimas por día) | Supuesto |
| Proporción de congelado | 60% | Supuesto |
| Tiempos de descarga, captura, corte, vacío y embalaje | 75 s, 60 s, 11 min, 7 min por canal y 8 min por tarima | Supuesto |
| Bolsas por canal | 24 | Supuesto |
| Velocidad del montacargas, maniobra y elevación | 1.2 m/s, 30 s y 12 s por nivel | Supuesto |
| Ubicaciones erróneas (fantasma) | 15% de las salidas (se prueba 5% y 30%) | Supuesto |
| Búsqueda media cuando hay una ubicación errónea | 10 min | Supuesto |
| Errores que evita el doble escaneo y el RFID | 90% y 97% | Supuesto |
| Tasa de lectura del portal | 80% (rango publicado entre 62% y 98%) | Supuesto, apoyado en [5] |
| Escaneo adicional por movimiento | 15 s con doble escaneo y 3 s con RFID | Supuesto |

## Anexo C. Resultados completos y sensibilidades (simulados)

'''
C = sens + "\n" + una
G = r'''
## Anexo G. Capturas del prototipo

![Fig. G1. Prototipo web de UbicaJC con datos simulados: mapa de las 6 cámaras y de la cámara C4.](../prototipo/capturas/mapa-escritorio.png)

![Fig. G2. Vista en 3D de una cámara, con la ocupación y las tarimas próximas a caducar.](../prototipo/capturas/vista-3d.png)

![Fig. G3. Gemelo digital 3D, escena de la búsqueda: el sistema indica una posición en la cámara C2 donde la tarima no está y el montacargas recorre el pasillo (simulado).](figuras3d/busqueda-3d.png)

## Anexo G2. Conceptos de pantalla (propuestas, no existen)

Maquetas diseñadas por el equipo para mostrar cómo se vería UbicaJC en uso. **Son conceptos con datos de ejemplo; no son un sistema en operación ni contienen datos reales de la empresa.**

![Fig. G5. Concepto: pantalla del montacarguista, con la posición sugerida y la confirmación por escaneo.](conceptos/concepto-montacargas.png)

![Fig. G6. Concepto: alerta de lotes en riesgo y conteos pendientes.](conceptos/concepto-lotes-en-riesgo.png)

![Fig. G7. Concepto: cadena de frío de una tarima, con los datos que registraría el portal.](conceptos/concepto-cadena-de-frio.png)

![Fig. G8. Concepto: tablero de dirección con indicadores y ocupación de las seis cámaras.](conceptos/concepto-tablero-direccion.png)

## Anexo H. Fuentes y su nivel de confianza

**Tabla H1.** Fuentes en las que se apoya el reporte. Las cifras se tomaron de resúmenes de búsqueda y deben confirmarse en el texto completo antes de citarse.

| Fuente | Qué aporta | Tipo | Confianza |
|---|---|---|---|
| Eskimo Cold Storage (RFID Journal, 2014) | El caso más parecido: almacén de congelados con lectores RFID en 20 pasillos; costo y ahorro de unos 100,000 USD en cuatro meses | Prensa especializada; cifras de la empresa | Media |
| DeHoratius y Raman (2008) | 65% de ~370,000 registros de inventario inexactos | Artículo revisado, comercio minorista | Alta |
| Laniel y Émond (2010) | Lectura RFID a 915 MHz en contenedor refrigerado: 97.6% con vegetales enlatados, 61.9% con carne fresca y 57.1% con pan congelado | Artículo revisado | Alta |
| Universidad de Arkansas (2008) | 13% menos inventario subestimado con RFID | Estudio, comercio minorista | Alta |
| Proyecto Zipper (GS1 US y Auburn) | Exactitud de inventario de 63% a 95% con RFID | Estudio, comercio minorista | Media-alta |
| Odoo 19, documentación | Lotes con caducidad, FEFO, ubicaciones y paquetes | Documentación del fabricante | Alta |
| GS1, guía de carne y aves | Etiquetado de tarimas con SSCC | Estándar | Alta |

No se citan cifras de ahorro de fabricantes sin estudio de respaldo ni resultados de lectura en portales con tarimas de carne congelada, porque no existe un dato público; el piloto lo mediría.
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
final = rep + A + C + "\n" + anx.rstrip() + "\n" + G + I + ia + odoo
final = final.replace("Seguimiento semanal con PPC y PAER (`anexos.md`)", "Seguimiento semanal con PPC y PAER")
open(os.path.join(raiz, "reporte-pdf.md"), "w", encoding="utf-8").write(final)
print(len(final.split()), "palabras")
