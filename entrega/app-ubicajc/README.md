# UbicaJC

Prototipo académico de un sistema de ubicación y trazabilidad de tarimas para las cámaras frigoríficas de Carnes JC. Propuesta del equipo del Instituto Tecnológico de Hermosillo (TecNM) para el reto "Gestión y Administración de Inventarios" del programa Jóvenes Impulsando la Industria 2026.

> **Alcance del prototipo:** los registros de inventario, cámaras, temperaturas, movimientos y conexión con Odoo que ya contiene la aplicación son datos de demostración. No es un sistema oficial de Carnes JC ni está conectado a su ERP.

## Módulos

- **Mapa:** plano 2D y vista 3D de seis cámaras, posiciones, ocupación y semáforo de caducidad.
- **Acomodo:** asignación sugerida con compatibilidad de cámara, espacio y FEFO.
- **Buscar:** búsqueda de producto, lote, etiqueta master y ubicación.
- **Surtido:** preparación de órdenes FEFO con validación de ubicación y tarima.
- **Reubicar:** confirmación de origen y destino mediante escaneo.
- **Conteos:** conteos cíclicos y tratamiento de ubicaciones no encontradas.
- **Bitácora e Indicadores:** movimientos y métricas de demostración.
- **RFID / IoT:** conexión WebSocket con un gateway, asociación EPC–master, lecturas recientes, discrepancias de ubicación, temperatura, humedad relativa y estado de puertas por cámara. Incluye eventos de prueba claramente separados de las lecturas físicas.

## RFID / IoT: alcance actual

El módulo RFID es una **integración de software preparada para un gateway**, no un driver de un lector RFID específico. El modelo del lector y su protocolo deben conocerse para implementar el adaptador de hardware.

1. El gateway envía eventos JSON al navegador por WebSocket.
2. El operador vincula el EPC leído con una etiqueta master que exista en el inventario local de UbicaJC.
3. Al volver a detectarse el EPC, el sistema compara la cámara que reporta el lector con la cámara de la ubicación registrada.
4. Si hay discrepancia, UbicaJC ofrece iniciar el flujo existente de reubicación. El operador confirma el rack y nivel exactos.

**Una lectura asociada a una cámara no determina por sí sola el rack ni el nivel.** Por seguridad, la detección RFID no cambia automáticamente la ubicación del inventario. La temperatura se muestra como telemetría recibida, pero no genera alarmas hasta validar límites operativos. Las asociaciones EPC–master, el historial de lecturas y las temperaturas recibidas se guardan en el almacenamiento local del navegador; todavía no se sincronizan entre equipos ni con Odoo.

La pestaña incluye acciones de **lectura RFID de prueba** y **temperatura de prueba**, claramente identificadas. No se cuentan como lecturas físicas ni modifican el inventario; los valores térmicos de prueba tampoco reemplazan la telemetría física. También permite **exportar e importar las asociaciones EPC–master** mediante un archivo JSON de respaldo; al importar, solo acepta masters que existan en el inventario local y omite conflictos.

Consulta [RFID-GATEWAY.md](./RFID-GATEWAY.md) para el contrato de mensajes y las consideraciones de despliegue.

## Cómo abrir la aplicación

La aplicación utiliza dos archivos: `index.html` y `rfid-iot.js`. Para probarla localmente, abre una terminal en `entrega/app-ubicajc` y ejecuta:

```bash
python -m http.server 8000
```

Después abre `http://localhost:8000` en el navegador. También puedes abrir `index.html` directamente, aunque un servidor local facilita las pruebas de red.

La dirección del gateway que aparece inicialmente (`ws://192.168.1.50:8765`) es un ejemplo: cámbiala por la IP y el puerto reales del gateway.

## Publicar con GitHub Pages

La publicación debe habilitarla alguien con permisos de administración del repositorio:

1. Abre **Settings → Pages**.
2. En **Build and deployment**, selecciona **Deploy from a branch**.
3. Selecciona la rama `francisco-desarrollo` y la carpeta `/ (root)`.
4. Guarda y espera a que GitHub termine el despliegue.

La página raíz del proyecto redirige automáticamente a `/entrega/app-ubicajc/`. Cuando Pages esté habilitado, la dirección principal será `https://mauspaces.github.io/Carnes-JC-J-venes-Impulsando-la-industia/`. Habilitar Pages no conecta el lector físico: en un sitio HTTPS, el gateway debe ofrecer **WSS** con un certificado válido; un navegador bloqueará una conexión insegura `ws://`.

## Equipo

- Héctor Rafael Esquer Camacho, Ing. en Sistemas Computacionales
- Mauro Acuña Olivarria, Ing. Mecatrónica
- Francisco Efraín Pazos Quintero, Ing. Mecatrónica
- Asesor: Jesús Renato Montoya Morales
