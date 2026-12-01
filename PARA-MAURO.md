# Para Mauro: lo que hizo Héctor hoy y lo que falta revisar

30 de noviembre. Todo ya está en la rama principal (`ccr-bc79c691-0nmbnx`). Haz `git pull` antes de tocar nada.

## Qué cambió

| Qué | Dónde | Estado |
|---|---|---|
| El prototipo recibe en vivo los eventos del portal RFID: entradas, salidas, puerta y temperatura | `prototipo/demo.html`, instrucciones en `portal/README.md` | Probado con el puente real y el simulador |
| Modelo de IA: Isolation Forest para decidir qué posiciones contar y alerta de lotes por caducar, con datos sintéticos | `proyecto-final/ia/` | Probado; sus resultados ya están en el reporte |
| Panel "Alertas IA" en la pestaña **Indicadores** del prototipo | `prototipo/demo.html` | Probado con capturas |
| Diseño de la conexión con Odoo | `proyecto-final/odoo/`, Anexo J | Solo diseño |
| Citas verificadas contra sus fuentes y referencias renumeradas en orden IEEE | `proyecto-final/reporte-final.md` | Ver abajo |

En el reporte, el hueco `[DATO: resultado del modelo de Héctor]` ya está lleno, y hay dos anexos nuevos: **I** (Modelo de IA) y **J** (Odoo).

## Lo que tienes que hacer tú

### 1. Volver a generar el Word, el PDF y la presentación (obligatorio)

Los archivos de `entrega/` **no** traen el modelo de IA, el Anexo J ni las citas corregidas.

```
bash herramientas/armar-pdf.sh               # reporte IEEE en docx y pdf (llama a armar-reporte.py)
python herramientas/armar-presentacion.py    # presentación (se corrigió el texto de la lámina de Laniel)
```

Después, abre el PDF y revisa:
- [ ] Que aparezcan los anexos **I** (Modelo de análisis) y **J** (Conexión con Odoo), y que sus tablas no se salgan de la página.
- [ ] Que las referencias vayan del [1] al [7] y cada número apunte a la fuente correcta:
  - [3] FEFO de Odoo
  - [4] reglas de acomodo de Odoo
  - [5] Laniel y Émond
  - [6] Isolation Forest
  - [7] API JSON-2 de Odoo

### 2. Cambios en el reporte que debes conocer

- **Eskimo [2]:** **se quitó** el "3% de tarimas mal manejadas", porque no aparece en el artículo. Ahora dice que el sistema costó unos 100,000 USD y que en unos cuatro meses ya había ahorrado esa cantidad, según la empresa. Si el 3% está en la presentación o en tu guion, quítalo también.
- **Laniel y Émond [5]:** el estudio habla de "vegetales enlatados", no de "producto enlatado", y se hizo en un **contenedor marítimo** refrigerado. Se agregó el dato del pan congelado (57.1%).
- **Lista de anexos de `reporte-final.md`:** no coincidía con el PDF y la ajusté. H = Fuentes, I = Modelo de IA, J = Odoo. El plano queda sin letra mientras Carnes JC no lo autorice.
- **`PENDIENTES.md`, fila 8** (resultado del modelo): ya está resuelta. Esa lista no se actualiza sola.

### 3. Lo que sigue pendiente en el reporte

- [ ] **Dos marcas `[V]` que hay que revisar en el navegador** (unos 2 minutos). Si coinciden, borra el `[V]`:
  - Precio del portal Zebra de 4,050 USD (sección Costos). La tienda bloquea la lectura automática: https://www.cdw.com/product/zebra-rfid-portal-with-fx9600-4-port-fixed-reader-for-d820-dock-door/7286237
  - [7] Retiro de XML-RPC y JSON-RPC en Odoo 22 (Anexo J): https://www.odoo.com/documentation/19.0/developer/reference/external_api.html
- [ ] Quitar la nota **"BORRADOR"** del inicio de `reporte-final.md`.
- [ ] Anexos D, E y F: fechas de las visitas, quién fue y el seguimiento semanal (todos los `**[fecha]**` y `**[ ]**`).
- [ ] Costo del portal de prueba (ESP32 y RC522), que sigue como `[DATO]` en Costos. Pedírselo a Pazos.
- [ ] Confirmar con sistemas cuántas posiciones hay. El Anexo J dice "unas 800 posiciones" (rack × nivel). Si cada nivel tiene 3 tarimas con posición propia, son 2,400.

### 4. Si vas a hacer la demo en vivo del portal

1. `python portal/puente/puente.py` y abrir **http://localhost:8080/prototipo/demo.html**. Abierto como archivo o desde githack **no** se conecta al puente.
2. Sin el ESP32: `python portal/simulador/simulador.py` en otra terminal. Con el ESP32: arranca el puente con `--host 0.0.0.0 --clave <clave>` y pon esa misma clave en `CLAVE` del sketch (ver `portal/README.md`).
3. La escena más fuerte es una **salida sin orden de surtido**: sale una alerta roja; al tocar **Confirmar salida** la posición pasa a verificación, o sea, la ubicación fantasma que se evitó. Para verla, en `portal/puente/tags.json` pon un tag que apunte a una master **almacenada** en el prototipo (búscala en la pestaña Buscar), reinicia el puente y pasa ese tag. Las masters cambian con la fecha, así que elígela el mismo día.
4. En **Indicadores → Alertas IA**, la posición **C4-R01-N1** (una de las ubicaciones fantasma de la demo) aparece entre las primeras para contar. La otra (C1-R02-N3) no aparece, y no forcé el modelo para que saliera. Usa C4-R01-N1 para mostrarlo.

### 5. Opcional

- `entrega/app-ubicajc/index.html` es una copia vieja del prototipo, sin el panel de Alertas IA. Si quieres que el paquete lo tenga: `cp prototipo/demo.html entrega/app-ubicajc/index.html`. La franja del portal no aparece ahí, porque necesita el puente.

## Para hablar del modelo de IA ante el jurado

- Todo es **simulado**: 90 días de datos sintéticos con errores puestos a propósito. No son mediciones de Carnes JC, y el reporte lo dice en todos lados.
- Con los mismos 10 conteos por día, comparado con contar al azar:
  - las ubicaciones fantasma bajan de 43 a 28, y a 21 con el portal;
  - las búsquedas fallidas bajan entre 68% y 79%;
  - la alerta de caducidad anticipa con al menos 7 días cerca del 70% de la merma.
- **Por qué Isolation Forest:** no necesita ejemplos etiquetados, y en la planta no se sabe de antemano qué registros están mal.
- **La regla del portal no es IA.** Si preguntan, se dice así: "si el portal vio salir una tarima sin orden de surtido, esa posición se cuenta primero".
- Se vuelve a entrenar con los datos del piloto.
