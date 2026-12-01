<div align="center">

# UbicaJC

### Sistema inteligente de gestión, localización y trazabilidad de inventarios frigoríficos

**Tradición trazable: cada tarima en su lugar.**

Instituto Tecnológico de Hermosillo · Tecnológico Nacional de México

Jóvenes Impulsando la Industria 2026 | Reto Carnes JC

![Estado](https://img.shields.io/badge/Estado-Prototipo_académico-2563eb)
![Python](https://img.shields.io/badge/Python-3776AB?logo=python&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?logo=javascript&logoColor=black)
![ESP32](https://img.shields.io/badge/ESP32-IoT-E7352C)
![Three.js](https://img.shields.io/badge/Three.js-3D-black)

**[Abrir UbicaJC — Demo interactiva](https://raw.githack.com/mauspaces/Carnes-JC-J-venes-Impulsando-la-industia/mejoras/estabilidad-y-validacion/prototipo/demo.html)** · **[Explorar la planta en 3D](https://raw.githack.com/mauspaces/Carnes-JC-J-venes-Impulsando-la-industia/mejoras/estabilidad-y-validacion/proyecto-final/animacion3d/index.html)**

<img src="prototipo/capturas/mapa-escritorio.png" alt="Interfaz de gestión de inventarios UbicaJC" width="950">

</div>

## Acerca del proyecto

UbicaJC nace como una propuesta de ingeniería desarrollada por estudiantes del Instituto Tecnológico de Hermosillo para el reto **Gestión y Administración de Inventarios** de Carnes JC, dentro del programa Jóvenes Impulsando la Industria 2026, en Hermosillo, Sonora, México.

Nuestro objetivo es conectar el inventario digital con la operación física de los almacenes frigoríficos, facilitando la identificación, localización, rotación y seguimiento de tarimas de productos cárnicos. Combinamos ingeniería mecatrónica, sistemas computacionales, IoT, análisis de datos y simulación de procesos para diseñar una solución que pueda evaluarse mediante un piloto industrial.

## El problema

Durante el análisis del reto identificamos la necesidad de reducir los tiempos de búsqueda, los registros manuales y las discrepancias entre el inventario físico y digital. Una ubicación fantasma ocurre cuando el sistema indica que una tarima se encuentra en una posición, pero físicamente ya no está allí.

Estas inconsistencias pueden generar retrabajos, movimientos innecesarios y dificultades para mantener una rotación adecuada de los lotes. Nuestra propuesta busca abordar estos problemas sin sustituir el ERP existente.

## Nuestra solución

| Componente | Función |
| --- | --- |
| Mapa 2D y 3D | Consultar posiciones y disponibilidad de almacenamiento. |
| Acomodo inteligente | Sugerir ubicaciones según tipo de producto, espacio y reglas de operación. |
| Búsqueda y trazabilidad | Localizar tarimas por producto, lote o etiqueta master. |
| Surtido FEFO | Priorizar productos con fecha de caducidad más próxima. |
| Doble escaneo | Confirmar la identidad de la tarima y su ubicación. |
| Conteos cíclicos | Priorizar la revisión de posiciones con posibles inconsistencias. |
| Portal RFID | Detectar pasos de tarimas y generar alertas por movimientos no registrados. |
| Cadena de frío | Monitorear temperatura y apertura de puertas en el prototipo IoT. |
| Analítica | Identificar anomalías y anticipar lotes en riesgo de caducidad. |
| Integración ERP | Diseñar la interoperabilidad con Odoo y la continuidad operativa local. |

## Arquitectura

```mermaid
flowchart TD
    A[RFID RC522] --> D[ESP32]
    B[Temperatura DS18B20] --> D
    C[Sensor de puerta] --> D
    D -->|HTTP JSON| E[Puente local Python]
    F[Simulador de eventos] --> E
    E --> G[SQLite WAL y JSONL]
    E -->|SSE| H[Aplicación UbicaJC]
    H --> I[Inventario y FEFO]
    H --> J[Alertas heurísticas]
    H --> K[Mapa 2D y 3D]
    L[Modelo Isolation Forest] -. Integración futura .-> H
    M[Odoo ERP] <-. Diseño de integración .-> H
    N[Simulación SimPy] --> O[Visualización 3D de planta]
```

El puente local recibe, valida y distribuye eventos de los dispositivos. La aplicación web procesa los movimientos y mantiene el estado de demostración en el navegador. El modelo experimental de IA y la simulación logística se ejecutan por separado; la conexión real con Odoo y la persistencia centralizada del inventario forman parte de la evolución propuesta. El puente sí persiste los eventos RFID en SQLite.

## Demostraciones

| Recurso | Acceso |
| --- | --- |
| Aplicación principal | [Abrir demo](https://raw.githack.com/mauspaces/Carnes-JC-J-venes-Impulsando-la-industia/mejoras/estabilidad-y-validacion/prototipo/demo.html) |
| Visualización tridimensional | [Explorar planta 3D](https://raw.githack.com/mauspaces/Carnes-JC-J-venes-Impulsando-la-industia/mejoras/estabilidad-y-validacion/proyecto-final/animacion3d/index.html) |
| Laboratorio de decisiones | [Ver escenarios](prototipo/decisiones.html) |
| Código fuente | [Repositorio GitHub](https://github.com/mauspaces/Carnes-JC-J-venes-Impulsando-la-industia) |

Las demos web utilizan un visor externo de archivos HTML (RawGitHack). También pueden ejecutarse descargando los archivos y abriéndolos localmente. La comunicación RFID en vivo requiere el puente local.

<p align="center">
<img src="prototipo/capturas/vista-3d.png" alt="Vista tridimensional del inventario" width="48%">
<img src="prototipo/capturas/mapa-escritorio-oscuro.png" alt="Mapa de inventario en modo oscuro" width="48%">
</p>

## Inteligencia artificial y simulación

Investigamos el uso de Isolation Forest para detectar posiciones con comportamiento anómalo sin requerir etiquetas previas de error. Complementamos este análisis con un pronóstico de caducidad basado en el ritmo de salida de productos y las prioridades FEFO.

El experimento utiliza 90 días sintéticos (30 de entrenamiento y 60 de prueba), 30 semillas y diez conteos diarios por estrategia.

| Indicador simulado | Azar | Regla | Regla + RFID | IA | IA + RFID |
| --- | ---: | ---: | ---: | ---: | ---: |
| Ubicaciones fantasma promedio diario | 47.1 | 28.1 | 18.5 | 30.2 | 20.5 |
| Búsquedas fallidas en 60 días | 2,320 | 579 | 271 | 743 | 415 |
| Conteos que detectan un error | 8.6% | 16.8% | 18.8% | 16.2% | 18.3% |

La regla + RFID supera al modelo + RFID en esta evaluación circular con datos sintéticos. Se propone iniciar con la regla y validar el valor incremental de IA con datos del piloto. **No son resultados medidos ni beneficios garantizados.** El panel web utiliza una heurística, no ejecuta Isolation Forest. La simulación también distingue la reducción de búsquedas del costo de surtir por caducidad (FEFO); no se garantiza reducir horas de montacargas.

La simulación de eventos discretos permite comparar alternativas de mejora desde recepción hasta despacho. Consulta los [resultados de IA](proyecto-final/ia/resultados.md) y los [resultados de simulación de planta](proyecto-final/simulacion/resultados_planta.md).

## Tecnologías

- **Frontend:** HTML5, CSS3 y JavaScript.
- **Backend local:** Python 3.9+, HTTP, JSON y Server-Sent Events.
- **Hardware:** ESP32, MFRC522, DS18B20 y sensor magnético.
- **Análisis:** Python, Isolation Forest y simulación de eventos discretos con SimPy.
- **Visualización:** Three.js y esbuild.
- **ERP:** diseño de integración con Odoo.

## Ejecutar el proyecto

Clona el repositorio:

```bash
git clone https://github.com/mauspaces/Carnes-JC-J-venes-Impulsando-la-industia.git
cd Carnes-JC-J-venes-Impulsando-la-industia
```

### Aplicación sin hardware

Abre `prototipo/demo.html` en un navegador moderno. No requiere instalación para la demostración estática.

### Portal RFID en vivo

Con Python 3.9 o superior, ejecuta:

```bash
python portal/puente/puente.py --host 127.0.0.1
```

Abre [UbicaJC local](http://localhost:8080/prototipo/demo.html) o el [monitor de eventos](http://localhost:8080/monitor).

En otra terminal puedes simular el hardware:

```bash
python portal/simulador/simulador.py
```

Para ejecutar las pruebas del puente:

```bash
python -m unittest discover -s portal/pruebas -v
```

Consulta la [guía del portal](portal/README.md) y el [contrato de comunicación](portal/CONTRATO.md) para configurar el ESP32 en una red privada de pruebas.

## Organización del repositorio

```text
├── anteproyecto/      # Propuesta inicial
├── contexto/         # Contexto del reto
├── docs/             # Especificaciones y planes
├── entrega/          # Entregables y demos portátiles
├── herramientas/     # Generación de documentos
├── portal/           # Firmware, puente, simulador y pruebas
├── prototipo/        # Aplicación web principal
└── proyecto-final/   # Investigación, IA, simulación y reporte
```

Documentación técnica: [anteproyecto](anteproyecto/anteproyecto-final.md) · [reporte final](proyecto-final/reporte-final.md) · [diseño de conexión Odoo](proyecto-final/odoo/diseno-conexion-odoo.md).

## Nuestro equipo

Somos un equipo multidisciplinario del **Instituto Tecnológico de Hermosillo (TecNM)**, interesado en aplicar la ingeniería a problemas reales de la industria sonorense.

| Integrante | Formación | Área de participación |
| --- | --- | --- |
| Mauro Acuña Olivarria | Ingeniería Mecatrónica | Levantamiento físico, codificación de ubicaciones, mapas y medición. |
| Héctor Rafael Esquer Camacho | Ingeniería en Sistemas Computacionales | Software, asignación de ubicaciones, diseño de integración Odoo y coordinación. |
| Francisco Efraín Pazos Quintero | Ingeniería Mecatrónica | Hardware, infraestructura, red local, pruebas y capacitación. |
| Jesús Renato Montoya Morales | Asesor académico | Acompañamiento y orientación técnica del proyecto. |

## Estado y próximos pasos

- [x] Prototipo web de gestión de tarimas.
- [x] Puente local y simulador de eventos RFID.
- [x] Modelo experimental de detección de anomalías.
- [x] Simulación logística y visualización 3D.
- [x] Diseño de integración con Odoo.
- [ ] Validación física del firmware y del portal.
- [ ] Confirmación de capacidades y configuración de almacenamiento.
- [ ] Piloto con datos reales y medición de indicadores.
- [ ] Persistencia compartida, seguridad e integración efectiva con el ERP.

## Alcance y propiedad

UbicaJC es un **prototipo académico en desarrollo**, no un sistema oficial de Carnes JC. Los datos de las demostraciones son simulados o ilustrativos. El RC522 es un lector de corto alcance para pruebas; una implementación industrial requeriría evaluar RFID UHF y su desempeño en condiciones frigoríficas.

La marca JC pertenece a Carnes JC. La titularidad y las condiciones de uso del desarrollo deberán acordarse entre las partes correspondientes. La disponibilidad pública del repositorio no implica una licencia de uso comercial.

---

<div align="center">

**UbicaJC · Ingeniería aplicada a la trazabilidad industrial**

Hermosillo, Sonora, México | 2026

</div>
