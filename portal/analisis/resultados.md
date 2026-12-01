# Dirección del portal RFID: un lector contra dos antenas (SIMULADO)

2000 tarimas × 10 cruces alternados; cada antena lee un cruce con probabilidad p. % de todos los cruces reales.

| p (lectura por antena) | Un lector: dirección correcta | Un lector: **dirección invertida** | Un lector: no leído | Dos antenas: correcta | Dos antenas: invertida | Dos antenas: a revisión | Dos antenas: no leído |
|---|---|---|---|---|---|---|---|
| 0.62 | 34.9 | 27.0 | 38.1 | 38.8 | 0.0 | 47.2 | 13.9 |
| 0.80 | 49.8 | 30.1 | 20.1 | 64.5 | 0.0 | 31.7 | 3.8 |
| 0.90 | 65.2 | 24.9 | 9.9 | 81.1 | 0.0 | 18.0 | 1.0 |
| 0.97 | 86.6 | 10.5 | 2.9 | 94.2 | 0.0 | 5.8 | 0.1 |
| 0.99 | 95.0 | 4.0 | 0.9 | 98.2 | 0.0 | 1.8 | 0.0 |

Lectura: con un lector, cada cruce perdido invierte la dirección de los siguientes de esa tarima, sin aviso. Con dos antenas nunca se registra una dirección al revés: lo dudoso va a revisión. Por eso la dirección inferida es una hipótesis y el inventario solo cambia con el escaneo de posición.

Valores de p de referencia: 0.62 y 0.97, tasas de lectura reportadas para carne fresca y enlatado en carga refrigerada (Laniel y Émond, 2010). La tasa real en Carnes JC se mide en el piloto.
