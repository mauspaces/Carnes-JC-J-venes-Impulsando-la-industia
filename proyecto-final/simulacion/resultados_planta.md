# Resultados de la planta completa (SIMULADOS, no medidos)

> Gemelo digital con supuestos propios. Parte de lo observado: **2 camiones y 120 canales por día**. Los supuestos y su fuente (observado o supuesto) están en `planta_completa.py`. 60 réplicas por escenario; ± es el intervalo del 95% de la media.

## De los 120 canales a las tarimas

120 canales × 250 kg × 70% de rendimiento ÷ 800 kg por tarima ≈ **26.2 tarimas por día** (supuesto: pesos de canal y de tarima sin medir; la sensibilidad abajo lo mueve). 60% congelado y 40% fresco (supuesto). El inventario inicial de cada cámara sale de la ley de Little: ocupación = flujo × estancia ÷ capacidad.

## Escenarios acumulativos

| Indicador | Hoy | + Escáner en recepción | + UbicaJC en cámaras | + Portal RFID |
|---|---|---|---|---|
| Tiempo medio de un canal en recepción (min) | 32.0 ± 0.0 | 24.3 ± 0.0 | 24.3 ± 0.0 | 24.3 ± 0.0 |
| Peor 5% en recepción (min) | 58.9 ± 0.1 | 44.5 ± 0.1 | 44.6 ± 0.0 | 44.6 ± 0.0 |
| Capturas manuales por canal | 3.0 ± 0.0 | 1.0 ± 0.0 | 1.0 ± 0.0 | 1.0 ± 0.0 |
| Búsqueda de tarimas (min por día) | 39.9 ± 2.4 | 38.5 ± 2.9 | 4.7 ± 1.0 | 1.5 ± 0.7 |
| Peor 5% de espera de una tarima antes de entrar a cámara (min) | 5.6 ± 0.8 | 5.4 ± 0.8 | 6.2 ± 0.2 | 5.9 ± 0.2 |
| Tiempo de carga de un camión (min) | 28.8 ± 0.7 | 28.5 ± 0.8 | 26.5 ± 0.3 | 24.9 ± 0.2 |
| Montacargas ocupados (%) | 12.0 ± 0.2 | 11.9 ± 0.3 | 12.9 ± 0.1 | 12.2 ± 0.1 |
| Líneas de corte ocupadas (%) | 68.8 ± 0.1 | 68.7 ± 0.1 | 68.7 ± 0.1 | 68.7 ± 0.1 |
| Estación de vacío ocupada (%) | 75.0 ± 0.0 | 75.0 ± 0.0 | 75.0 ± 0.0 | 75.0 ± 0.0 |

![Escenarios](figuras/fig3_planta_escenarios.png)

## Qué dice el modelo

1. **Recepción:** con escáner, el tiempo medio de un canal baja de 32 a 24 min. Sale de la estimación del personal (capacidad +33%), así que es un supuesto sostenido por un testimonio, no una medición. Hay que cronometrarlo.
2. **Cámaras:** la búsqueda de tarimas baja de 40 a 5 min por día con UbicaJC y a 1.5 con el portal RFID. Pero el 15% de ubicaciones fantasma es un supuesto: es lo primero que mediría el piloto.
3. **El doble escaneo tiene un costo:** la espera de las tarimas antes de entrar sube un poco con UbicaJC (más segundos por movimiento). El portal RFID lo compensa casi por completo.
4. **Los montacargas no se saturan** (12% de ocupación) con 26 tarimas por día. Los recursos más cargados son el **vacío (75%)** y el **corte (69%)**, pero ambos tiempos son supuestos; el vacío sale alto por aritmética (4 bolsas por minuto entre las dos máquinas y 24 bolsas por canal, un dato que no tenemos). Es una hipótesis para verificar, no un hallazgo.
5. **Trazabilidad:** de 3 capturas manuales por canal a 1.

## Sensibilidad: ubicaciones fantasma

| % fantasma | Búsqueda por día: Hoy | +UbicaJC | +RFID | Carga de camión (min): Hoy | +UbicaJC | +RFID |
|---|---|---|---|---|---|---|
| 5 | 12.5 | 1.9 | 0.3 | 21.5 | 25.7 | 24.6 |
| 8 | 20.6 | 2.2 | 0.3 | 23.5 | 25.8 | 24.6 |
| 10 | 25.5 | 3.0 | 1.0 | 24.9 | 25.9 | 24.7 |
| 12 | 29.4 | 3.9 | 1.1 | 25.9 | 26.2 | 24.8 |
| 15 | 38.0 | 4.7 | 1.3 | 28.2 | 26.5 | 24.8 |
| 20 | 51.5 | 5.6 | 2.1 | 31.9 | 26.7 | 25.0 |
| 30 | 77.6 | 7.7 | 3.7 | 38.9 | 27.1 | 25.4 |

## Cuándo NO conviene (condiciones desfavorables)

- **Con pocas ubicaciones que no coinciden, UbicaJC hace más lenta la carga de camiones.** Con 5 % de fantasmas, cargar un camión toma 21.5 min hoy contra 25.7 con UbicaJC y 24.6 con portal RFID: el doble escaneo agrega segundos a cada movimiento y no hay búsquedas que ahorrar.
- **Punto de equilibrio:** UbicaJC empieza a acortar la carga cuando más de ~12 % de las salidas tienen ubicación que no coincide; con portal RFID, desde ~10 % (cruce entre puntos simulados de 5, 8, 10, 12, 15, 20, 30 %). Por eso lo primero que mide el piloto es ese porcentaje: si sale por debajo, el doble escaneo no se paga en tiempo de carga y conviene quedarse con la captura única en recepción y los conteos dirigidos.
- **Montacargas:** con 5 % de fantasmas, su ocupación sube de 10 % a 13 % con UbicaJC. Sigue lejos de saturar.
- La búsqueda diaria siempre baja, pero con pocos fantasmas el ahorro absoluto es chico (minutos al día) y puede no pagar el tiempo de escaneo.

## Sensibilidad: peso de la tarima (cambia cuántas tarimas hay por día)

| kg por tarima | Tarimas por día | Carga de camión: Hoy (min) | +RFID (min) | Peor 5% de espera: Hoy | +RFID |
|---|---|---|---|---|---|
| 500 | 42.0 | 42.2 | 38.0 | 16.4 | 12.8 |
| 800 | 26.3 | 28.2 | 24.8 | 5.2 | 5.9 |
| 1000 | 21.0 | 25.2 | 21.0 | 4.2 | 4.5 |

## Sensibilidad: bolsas por canal (carga de la estación de vacío)

| Bolsas por canal | Estación de vacío ocupada (%) |
|---|---|
| 16 | 50 |
| 24 | 75 |
| 32 | 100 |
| 40 | 100 |

## Limitaciones

- Tiempos de descarga, captura, corte, vacío y embalaje, pesos y proporciones son supuestos sin medir.
- No modela mermas, caducidad en pesos, personas por turno ni averías.
- Los resultados no deben citarse como mediciones; sirven para decidir qué medir y para comparar escenarios entre sí.
