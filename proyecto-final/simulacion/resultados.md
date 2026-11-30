# Resultados de la simulación (SIMULADOS, no medidos)

> Todos los resultados salen de un modelo con supuestos propios del equipo. No son mediciones de la planta ni de un piloto. Los supuestos y sus fuentes están en `simulacion.py` (diccionario `SUPUESTOS`). 100 réplicas por escenario; ± es el intervalo del 95% de la media.

## Qué se modela

Una cámara de congelado de 16 racks x 5 niveles x 3 tarimas (240 posiciones), 2 montacargas y un solo pasillo central. Entran y salen 36 tarimas por día operativo (16 h). **Zorro hoy:** acomodo en el primer hueco cercano, el sistema indica mal el lugar en 5% de las salidas y, cuando eso pasa, hay una búsqueda de ~10 min. **UbicaJC:** doble escaneo (evita 90% de esos errores, con +15 s por movimiento) y acomodo que deja al frente lo que caduca antes.

## Escenario base

| Indicador | Zorro hoy | UbicaJC |
|---|---|---|
| Tiempo medio de una salida (min) | 1.65 ± 0.05 | 1.55 ± 0.03 |
| Peor 5% de las salidas (min) | 4.70 ± 0.48 | 2.32 ± 0.03 |
| Minutos de búsqueda por día | 18.59 ± 0.98 | 1.64 ± 0.34 |
| Salidas con ubicación errónea (%) | 5.12 ± 0.20 | 0.46 ± 0.07 |
| Tarimas 'no encontradas' por día | 0.26 ± 0.03 | 0.03 ± 0.01 |
| Pasillo ocupado (%) | 8.51 ± 0.12 | 10.62 ± 0.09 |

## Lo que dice el modelo

1. **El promedio mejora poco; la cola mejora mucho.** El tiempo medio de una salida baja de 1.65 a 1.55 min, pero el peor 5% baja de 4.7 a 2.3 min. El beneficio está en evitar las búsquedas largas, no en acelerar las normales.
2. **Cuando el problema es leve, UbicaJC puede costar más de lo que ahorra.** Con 5% de errores y búsquedas de 5 min, el doble escaneo y el acomodo al fondo hacen el ciclo medio un poco peor (ver tabla de sensibilidad). El sistema conviene cuando las ubicaciones fantasma son frecuentes o cada una cuesta tiempo. Medir esas dos cifras en la planta es lo primero que haría el piloto.
3. **El pasillo de una cámara no es el cuello de botella** (ni con 180 tarimas al día, 5 veces lo supuesto). Si hay cuellos, hay que buscarlos aguas arriba (por ejemplo, la captura manual en recepción), que este modelo todavía no incluye.
4. **La regla FEFO (primero en caducar, primero en salir) no se reporta como resultado**: el 'incumplimiento' de Zorro en el modelo (98%) viene de suponer que se saca la tarima más cercana. Es una propiedad del diseño de UbicaJC, no una medición.

## Sensibilidad: ubicaciones fantasma

| % fantasma | Búsqueda media (min) | Búsqueda por día, Zorro (min) | UbicaJC (min) | Peor 5%, Zorro (min) | UbicaJC (min) | Ciclo medio, Zorro | UbicaJC |
|---|---|---|---|---|---|---|---|
| 5 | 5 | 9.2 | 0.6 | 2.4 | 2.3 | 1.23 | 1.49 |
| 5 | 10 | 18.8 | 1.1 | 5.2 | 2.3 | 1.68 | 1.52 |
| 5 | 20 | 40.2 | 2.3 | 14.7 | 2.3 | 2.99 | 1.59 |
| 10 | 5 | 19.2 | 1.8 | 5.7 | 2.3 | 1.59 | 1.53 |
| 10 | 10 | 35.2 | 3.7 | 10.6 | 2.4 | 2.30 | 1.61 |
| 10 | 20 | 74.6 | 6.7 | 27.5 | 2.5 | 4.90 | 1.78 |
| 20 | 5 | 36.8 | 3.5 | 9.2 | 2.6 | 2.24 | 1.61 |
| 20 | 10 | 71.9 | 7.5 | 19.1 | 2.7 | 3.90 | 1.76 |
| 20 | 20 | 148.9 | 15.3 | 47.0 | 3.4 | 9.18 | 2.24 |
| 30 | 5 | 54.2 | 5.3 | 11.4 | 2.7 | 2.85 | 1.66 |
| 30 | 10 | 110.7 | 10.8 | 24.4 | 3.1 | 5.49 | 1.91 |
| 30 | 20 | 225.6 | 19.4 | 61.2 | 4.5 | 14.16 | 2.45 |

## Sensibilidad: carga de la cámara

| Tarimas/día | Pasillo ocupado Zorro (%) | UbicaJC (%) | Espera Zorro (min) | UbicaJC (min) | Peor 5% Zorro | UbicaJC |
|---|---|---|---|---|---|---|
| 36 | 8.5 | 10.6 | 0.17 | 0.09 | 5.2 | 2.3 |
| 72 | 17.0 | 20.6 | 0.28 | 0.19 | 7.9 | 2.8 |
| 108 | 25.0 | 31.0 | 0.34 | 0.29 | 10.7 | 3.3 |
| 144 | 33.5 | 40.5 | 0.43 | 0.40 | 14.6 | 4.0 |
| 180 | 41.3 | 50.8 | 0.48 | 0.52 | 16.5 | 5.3 |

![Figura 1](figuras/fig1_fantasmas.png)

![Figura 2](figuras/fig2_carga_pasillo.png)

## Limitaciones

- Una sola cámara de 16 racks; no incluye recepción, corte ni embalaje.
- No modela caducidad real ni mermas en pesos; no hay datos para calibrarlas.
- Los parámetros de velocidad, tiempos de maniobra y tamaño de módulo son supuestos de ingeniería sin medir.
- Se supone que el doble escaneo evita 90% de los errores; ese cumplimiento solo se conoce con un piloto.
- Los resultados no deben citarse como mediciones. Sirven para decidir qué medir y qué tan grande tendría que ser el problema para justificar el sistema.
