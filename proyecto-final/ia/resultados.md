# Resultados del modelo de IA (SIMULADO)

Datos sintéticos, 30 semillas, 60 días de prueba después de 30 de entrenamiento. 10 posiciones contadas por día en todos los casos. Media (mínimo a máximo entre semillas).

| Estrategia | Fantasmas en el sistema (promedio diario) | % de conteos que encuentran un error | % de fantasmas del día encontrados | Búsquedas fallidas en 60 d | Merma (kg en 60 d) |
|---|---|---|---|---|---|
| Conteo al azar (hoy) | 47.1 (37.7 a 55.0) | 8.6 (6.2 a 11.8) | 1.8 (1.4 a 2.4) | 2320 (1756 a 3133) | 11493 (3200 a 30400) |
| Regla de supervisor (sin IA) | 28.1 (20.8 a 39.5) | 16.8 (13.7 a 19.0) | 5.9 (4.0 a 7.4) | 579 (270 a 986) | 4240 (0 a 18400) |
| Regla de supervisor + regla del portal RFID | 18.5 (14.3 a 23.1) | 18.8 (14.8 a 21.7) | 9.7 (7.7 a 11.8) | 271 (150 a 468) | 3547 (0 a 20000) |
| Modelo IA | 30.2 (22.9 a 40.2) | 16.2 (13.2 a 20.2) | 5.4 (3.9 a 7.4) | 743 (425 a 1115) | 4933 (0 a 18400) |
| Modelo IA + regla del portal RFID | 20.5 (15.6 a 24.6) | 18.3 (14.5 a 22.5) | 8.6 (6.3 a 10.8) | 415 (262 a 624) | 4427 (0 a 17600) |

## Lotes en riesgo de caducar (Modelo B)

Alerta cuando, al ritmo pronosticado de salidas, una tarima no alcanza a salir en los próximos 10 días. 'Anticipada' = la alerta llegó al menos 7 días antes de caducar.

| Estrategia de conteo | Merma total | Merma anticipada por la alerta | En pesos (a $120 /kg, supuesto) | Alertas en 60 d | % de alertas que terminaron en merma |
|---|---|---|---|---|---|
| Conteo al azar (hoy) | 11493 (3200 a 30400) kg | 4827 (0 a 25600) kg | $579,200 de $1,379,200 | 63 | 23 % |
| Regla de supervisor (sin IA) | 4240 (0 a 18400) kg | 3093 (0 a 18400) kg | $371,200 de $508,800 | 51 | 10 % |
| Regla de supervisor + regla del portal RFID | 3547 (0 a 20000) kg | 2427 (0 a 14400) kg | $291,200 de $425,600 | 43 | 10 % |
| Modelo IA | 4933 (0 a 18400) kg | 3680 (0 a 17600) kg | $441,600 de $592,000 | 50 | 12 % |
| Modelo IA + regla del portal RFID | 4427 (0 a 17600) kg | 3120 (0 a 13600) kg | $374,400 de $531,200 | 47 | 11 % |

**Falsas alarmas:** la mayoría de las alertas no termina en merma: la tarima alcanza a salir. En el modelo nadie actúa sobre la alerta; en la realidad, adelantar la salida de esas tarimas es justamente su uso, y cambiaría estas cifras. Aun así, son cerca de una alerta diaria para revisar: el piloto debe medir cuántas son útiles antes de automatizar cualquier acción.

## Ejemplo: las 10 posiciones que el modelo manda contar un día

| Posición | Puntaje | ¿Era fantasma? | Por qué |
|---|---|---|---|
| C4-R25-N3 | 0.688 | no | su último movimiento se tecleó, no se escaneó; se acomodó de noche; esperó mucho para acomodarse |
| C2-R16-N4 | 0.681 | no | mucho tiempo sin moverse para su producto; ya salieron tarimas más nuevas de su producto (FEFO saltado); esperó mucho para acomodarse; reportes de 'no encontrado' en su rack esta semana; reportada como 'no encontrada' |
| C3A-R26-N1 | 0.677 | no | su último movimiento se tecleó, no se escaneó; se acomodó de noche; esperó mucho para acomodarse |
| C3B-R05-N5 | 0.651 | no | mucho tiempo sin moverse para su producto; ya salieron tarimas más nuevas de su producto (FEFO saltado); reportes de 'no encontrado' en su rack esta semana; reportada como 'no encontrada' |
| C1-R14-N3 | 0.648 | no | su último movimiento se tecleó, no se escaneó; esperó mucho para acomodarse; reportes de 'no encontrado' en su rack esta semana |
| C4-R15-N5 | 0.629 | no | su último movimiento se tecleó, no se escaneó; esperó mucho para acomodarse; reportes de 'no encontrado' en su rack esta semana |
| C5-R06-N4 | 0.628 | no | mucho tiempo sin moverse para su producto; ya salieron tarimas más nuevas de su producto (FEFO saltado); se acomodó de noche; esperó mucho para acomodarse |
| C3A-R30-N5 | 0.627 | no | su último movimiento se tecleó, no se escaneó; reportes de 'no encontrado' en su rack esta semana; reportada como 'no encontrada' |
| C3B-R08-N2 | 0.624 | no | se acomodó de noche; esperó mucho para acomodarse; reportada como 'no encontrada' |
| C3B-R24-N4 | 0.617 | no | su último movimiento se tecleó, no se escaneó; esperó mucho para acomodarse |

Ese día, 0 de las 10 posiciones elegidas tenía un error. En promedio el modelo encuentra un error en 16% de sus conteos (18% con el portal), contra 9% al azar. Los errores encontrados se corrigen, por eso al día siguiente quedan menos fantasmas por encontrar.

## Comparación pareada (misma semilla, distinta estrategia)

Diferencia media por semilla e intervalo de confianza del 95 %. Si el intervalo cruza el cero, no hay diferencia demostrable.

| Comparación | Δ fantasmas por día | Δ % de conteos con error |
|---|---|---|
| Modelo IA − Regla de supervisor (sin IA) | +2.1 (+0.0 a +4.2) | -0.6 (-1.2 a +0.1) |
| Modelo IA + regla del portal RFID − Regla de supervisor + regla del portal RFID | +2.0 (+1.0 a +2.9) | -0.5 (-1.2 a +0.1) |
| Regla de supervisor + regla del portal RFID − Conteo al azar (hoy) | -28.7 (-30.5 a -26.9) | +10.2 (+9.6 a +10.9) |

## Cómo leer esta comparación

- **Es circular a propósito y hay que decirlo.** El mundo sintético genera los errores con las mismas señales que usa el modelo (movimiento tecleado, acomodo nocturno, espera larga). El experimento muestra que, *si* esas señales anticipan los errores, elegir qué contar con ellas encuentra más errores que contar al azar. Si anticipan o no los errores reales, solo lo dice el piloto.
- **La regla de supervisor (sin IA) es la línea base honesta.** Usa las mismas señales en un orden fijo decidido antes de comparar. En esta corrida, la de mayor % de conteos con error es: **Regla de supervisor (sin IA)** (y con portal: **Regla de supervisor + regla del portal RFID**). Si en el piloto la regla iguala al modelo, conviene empezar con la regla (más barata y explicable) y dejar el modelo como mejora.
- **La regla del portal es la que más aporta**: una salida leída sin orden de surtido es evidencia directa, no una sospecha.
- La merma baja en promedio cuando se cuenta mejor (un sistema corregido surte por FEFO la tarima correcta), pero los rangos entre las 30 semillas se traslapan mucho: es un mecanismo plausible, no una cifra para prometer.

Supuestos: ver `supuestos` en `resultados.json`. Todo se debe reentrenar y medir con los datos del piloto.
