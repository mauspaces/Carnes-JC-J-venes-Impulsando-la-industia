# Resultados de la planta completa (SIMULADOS, no medidos)

> Gemelo digital con supuestos propios. Parte de lo observado: **2 camiones y 120 canales por día**. Los supuestos y su fuente (observado o supuesto) están en `planta_completa.py`. 60 réplicas por escenario; ± es el intervalo del 95% de la media.

## De los 120 canales a las tarimas

120 canales × 250 kg × 70% de rendimiento ÷ 800 kg por tarima ≈ **26.2 tarimas por día** (supuesto: pesos de canal y de tarima sin medir; la sensibilidad abajo lo mueve). 60% congelado y 40% fresco (supuesto). El inventario inicial de cada cámara sale de la ley de Little: ocupación = flujo × estancia ÷ capacidad.

## Escenarios acumulativos

| Indicador | Hoy | + Escáner en recepción | + UbicaJC en cámaras | + Portal RFID |
|---|---|---|---|---|
| Tiempo medio de un canal en recepción (min) | 32.0 ± 0.0 | 24.3 ± 0.0 | 24.3 ± 0.0 | 24.4 ± 0.0 |
| Peor 5% en recepción (min) | 59.0 ± 0.1 | 44.5 ± 0.1 | 44.6 ± 0.1 | 44.6 ± 0.0 |
| Capturas manuales por canal | 3.0 ± 0.0 | 1.0 ± 0.0 | 1.0 ± 0.0 | 1.0 ± 0.0 |
| Búsqueda de tarimas (min por día) | 39.6 ± 2.7 | 38.8 ± 3.0 | 5.2 ± 1.3 | 1.6 ± 0.6 |
| Peor 5% de espera de una tarima antes de entrar a cámara (min) | 5.4 ± 0.7 | 4.9 ± 0.4 | 6.3 ± 0.2 | 5.7 ± 0.2 |
| Tiempo de carga de un camión (min) | 28.9 ± 0.8 | 28.6 ± 0.9 | 27.0 ± 0.5 | 25.2 ± 0.2 |
| Montacargas ocupados (%) | 12.0 ± 0.2 | 11.9 ± 0.3 | 13.2 ± 0.1 | 12.5 ± 0.1 |
| Líneas de corte ocupadas (%) | 68.8 ± 0.1 | 68.7 ± 0.1 | 68.8 ± 0.1 | 68.7 ± 0.1 |
| Estación de vacío ocupada (%) | 75.0 ± 0.0 | 75.0 ± 0.0 | 75.0 ± 0.0 | 75.0 ± 0.0 |

![Escenarios](figuras/fig3_planta_escenarios.png)

## Qué dice el modelo

1. **Recepción:** con escáner, el tiempo medio de un canal baja de 32 a 24 min. Sale de la estimación del personal (capacidad +33%), así que es un supuesto sostenido por un testimonio, no una medición. Hay que cronometrarlo.
2. **Cámaras:** la búsqueda de tarimas baja de 40 a 5 min por día con UbicaJC y a 1.6 con el portal RFID. Pero el 15% de ubicaciones fantasma es un supuesto: es lo primero que mediría el piloto.
3. **El doble escaneo tiene un costo:** la espera de las tarimas antes de entrar sube un poco con UbicaJC (más segundos por movimiento). El portal RFID lo compensa casi por completo.
4. **Los montacargas no se saturan** (12% de ocupación) con 26 tarimas por día. Los recursos más cargados son el **vacío (75%)** y el **corte (69%)**, pero ambos tiempos son supuestos; el vacío sale alto por aritmética (4 bolsas por minuto entre las dos máquinas y 24 bolsas por canal, un dato que no tenemos). Es una hipótesis para verificar, no un hallazgo.
5. **Trazabilidad:** de 3 capturas manuales por canal a 1.

## Sensibilidad: ubicaciones fantasma

| % fantasma | Búsqueda por día: Hoy | +UbicaJC | +RFID | Carga de camión (min): Hoy | +UbicaJC | +RFID |
|---|---|---|---|---|---|---|
| 5 | 13.5 | 1.5 | 0.4 | 21.7 | 26.1 | 24.8 |
| 15 | 40.2 | 4.4 | 1.5 | 29.1 | 26.7 | 25.1 |
| 30 | 82.7 | 8.2 | 3.0 | 39.7 | 27.7 | 25.5 |

## Sensibilidad: peso de la tarima (cambia cuántas tarimas hay por día)

| kg por tarima | Tarimas por día | Carga de camión: Hoy (min) | +RFID (min) | Peor 5% de espera: Hoy | +RFID |
|---|---|---|---|---|---|
| 500 | 42.0 | 43.0 | 38.0 | 16.9 | 13.1 |
| 800 | 26.3 | 29.1 | 25.1 | 5.6 | 5.6 |
| 1000 | 21.0 | 25.6 | 21.0 | 3.9 | 5.2 |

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
