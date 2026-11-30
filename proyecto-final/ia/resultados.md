# Resultados del modelo de IA (SIMULADO)

Datos sintéticos, 5 semillas, 60 días de prueba después de 30 de entrenamiento. 10 posiciones contadas por día en todos los casos. Media (mínimo a máximo entre semillas).

| Estrategia | Fantasmas en el sistema (promedio diario) | % de conteos que encuentran un error | % de fantasmas del día encontrados | Búsquedas fallidas en 60 d | Merma (kg en 60 d) |
|---|---|---|---|---|---|
| Conteo al azar (hoy) | 43.3 (32.5 a 55.0) | 8.8 (6.2 a 10.3) | 2.1 (1.2 a 2.8) | 2070 (1407 a 3054) | 30400 (16000 a 45600) |
| Modelo IA | 28.5 (21.6 a 32.8) | 14.4 (13.2 a 17.0) | 5.1 (4.4 a 6.0) | 670 (349 a 958) | 15840 (3200 a 23200) |
| Modelo IA + regla del portal RFID | 21.2 (15.4 a 28.5) | 18.4 (15.7 a 21.5) | 8.7 (7.0 a 10.7) | 441 (248 a 642) | 19840 (1600 a 27200) |

## Lotes en riesgo de caducar (Modelo B)

Alerta cuando, al ritmo pronosticado de salidas, una tarima no alcanza a salir en los próximos 10 días. 'Anticipada' = la alerta llegó al menos 7 días antes de caducar.

| Estrategia de conteo | Merma total | Merma anticipada por la alerta | En pesos (a $120 /kg, supuesto) |
|---|---|---|---|
| Conteo al azar (hoy) | 30400 (16000 a 45600) kg | 21280 (7200 a 35200) kg | $2,553,600 de $3,648,000 |
| Modelo IA | 15840 (3200 a 23200) kg | 11200 (1600 a 20800) kg | $1,344,000 de $1,900,800 |
| Modelo IA + regla del portal RFID | 19840 (1600 a 27200) kg | 14080 (800 a 23200) kg | $1,689,600 de $2,380,800 |

## Ejemplo: las 10 posiciones que el modelo manda contar un día

| Posición | Puntaje | ¿Era fantasma? | Por qué |
|---|---|---|---|
| C4-R21-N3 | 0.704 | no | su último movimiento se tecleó, no se escaneó; se acomodó de noche; esperó mucho para acomodarse |
| C3A-R15-N1 | 0.701 | no | su último movimiento se tecleó, no se escaneó; se acomodó de noche |
| C5-R27-N2 | 0.684 | no | mucho tiempo sin moverse para su producto; se acomodó de noche; esperó mucho para acomodarse; reportes de 'no encontrado' en su rack esta semana |
| C2-R24-N2 | 0.678 | no | su último movimiento se tecleó, no se escaneó; se acomodó de noche; esperó mucho para acomodarse |
| C1-R24-N2 | 0.663 | no | se acomodó de noche; esperó mucho para acomodarse |
| C3A-R16-N1 | 0.654 | no | se acomodó de noche; esperó mucho para acomodarse |
| C1-R18-N5 | 0.651 | no | se acomodó de noche; esperó mucho para acomodarse; reportada como 'no encontrada' |
| C4-R29-N1 | 0.649 | no | mucho tiempo sin moverse para su producto; ya salieron tarimas más nuevas de su producto (FEFO saltado); su último movimiento se tecleó, no se escaneó; reportada como 'no encontrada' |
| C4-R20-N4 | 0.646 | sí | su último movimiento se tecleó, no se escaneó; esperó mucho para acomodarse; reportada como 'no encontrada' |
| C1-R27-N3 | 0.646 | no | se acomodó de noche; esperó mucho para acomodarse |

Ese día, 1 de las 10 posiciones elegidas tenía un error. En promedio el modelo encuentra un error en 14% de sus conteos (18% con el portal), contra 9% al azar. Los errores encontrados se corrigen, por eso al día siguiente quedan menos fantasmas por encontrar.

Supuestos: ver `supuestos` en `resultados.json`. Todo se debe reentrenar y medir con los datos del piloto.
