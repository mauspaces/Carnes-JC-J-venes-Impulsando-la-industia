# Evidencia para UbicaJC: RFID en almacenes frigoríficos y trazabilidad de carne

Fecha de la investigación: 30-nov-2026.

## Nota metodológica (leer primero)
- Las URL provienen de resultados de WebSearch. **No se pudo abrir el texto completo** de las páginas con WebFetch porque el entorno bloquea esos dominios (rfidjournal.com, impinj.com, mdpi.com, agris.fao.org). Los datos son los que reportan los resúmenes del buscador. **Antes de citar en el reporte, abran cada URL y confirmen la cifra.**
- Confianza: **alta** = fuente primaria o institucional y cifra consistente; **media** = fuente secundaria o vendedor con cifra concreta; **baja** = blog, cifra inconsistente o no verificada.
- No se encontró (y no se inventa): una lectura real en portal de muelle con tarimas de carne congelada; costos en MXN de un portal; texto específico de NOM-251 sobre trazabilidad; requisitos de Canadá/Japón sobre trazabilidad por tarima.

## 1. Casos y estudios en cadena de frío / carne

| Afirmación | Dato | Fuente (URL) | Confianza |
|---|---|---|---|
| Laniel y Émond (2010): lectura RFID a 915 MHz en contenedor refrigerado de 12 m con distintos alimentos | Vegetales enlatados 97.6 % de tags leídos; carne fresca 61.9 %; pan congelado 57.1 %. Agua y hielo absorben 915 MHz; dejar separación entre tag y metal permite buena lectura. Publicado en Innovative Food Science & Emerging Technologies 11, 703-706 | https://agris.fao.org/search/en/records/65dec9ac0f3e94b9e5d15f3b (registro; el paper original no se abrió) | Media-alta (cifras del resumen; verificar en el paper) |
| Esto es evidencia en contra de tags pegados dentro/entre carga densa y sustento de poner el tag afuera | La caída a ~57-62 % ocurre con carga densa de producto con agua/hielo en contenedor, no con tag en el exterior de la tarima en un portal. Es argumento por inferencia, no medición | Mismo registro | Media (inferencia nuestra) |
| Tesis Michigan State (Onderko, 2004): RFID sobre paquetes de lomo de res refrigerado y congelado | Compara dos sistemas, paquetes sueltos y apilados; el extracto sugiere que 915 MHz debería comunicar a través de paquetes congelados. Resultado completo no confirmado | https://d.lib.msu.edu/etd/32398 | Media-baja (extracto cortado) |
| Eskimo Cold Storage (Georgia, EUA; pollo congelado), RFID de Jamison RFID, 2013-2014 | Lectores en la entrada de 20 pasillos, etiqueta UHF por tarima. Inversión 100,000 USD; ahorro proyectado 233,000 USD/año; retorno 4-6 meses según la fuente (inconsistente: 4.3 vs 6). Ya habían ahorrado ~100,000 USD a los 4 meses. Antes, el código de barras fallaba 2-3 % y había búsqueda entre 32,000 tarimas; ~3 % de ~139,200 tarimas/año mal manejadas; 25,000 USD/año en contracargos | https://www.rfidjournal.com/?p=74168 ; https://www.supplychainbrain.com/technology/all-technology/article/15857687/georgia-company-uses-rfid-to-locate-pallets-of-frozen-foods ; https://datexcorp.com/eskimo-cold-storage-rfid-inventory-management-case-study | Media (prensa especializada y datos de vendedor; sin auditoría independiente). Es el caso MÁS parecido a UbicaJC |
| Mismo caso: "más de 50 % de productividad" y menos tiempo de búsqueda | Presentación del vendedor | https://www.slideshare.net/slideshow/2014-jamison-rfid-eskimo-improving-visibility-in-the-cold-storage-warehouse-with-rfid-td/37433371 | Baja (diapositivas de vendedor) |
| Luik Natie (Bélgica), almacén de alimentos congelados, RAIN RFID | Rastrea ubicación de tarimas en racks de 16 m y 15 muelles. **Sin cifras de lectura publicadas** | https://www.Impinj.Com/library/customer-stories/luik-natie-keeps-frozen-foods-ice-cold-with-rain-rfid | Media como caso cualitativo; sin cifras |
| Reducción de merma por caducidad con RFID (simulación, lácteos irlandeses, no carne) | Fill rate de ~95 % a 99.9 %; desperdicio por caducidad -50 %; inventarios hasta -30 %. Es simulación calibrada, no medición | https://core.ac.uk/download/148655645.pdf (confirmar que este es el documento; el buscador no lo identificó con certeza) | Baja (no confirmado cuál de los resultados es) |
| METRO Future Store: tags en paquetes de carne para evitar venta de producto caducado | Reporta ahorro de mano de obra; **no da % de merma** | https://www.rfidjournal.com/?p=83101 | Media (cualitativo) |
| Revisión de RFID en cadena de suministro de carne | Artículo de revisión (Sensors 2020) | https://mdpi.com/1424-8220/20/17/4957 | Media (no se leyó su contenido; solo se identifica como lectura recomendada) |
| Estudio medido de reducción de merma en bodega de carne con RFID, con universidad nombrada | **No se encontró** | n/a | n/a |

## 2. Problema técnico: agua, hielo, metal, ubicación

| Afirmación | Dato | Fuente | Confianza |
|---|---|---|---|
| El hielo desafina menos que el agua líquida | Permitividad mucho menor del hielo; el desafinamiento depende del contenido de agua líquida más que de la temperatura (nieve seca -20 MHz vs húmeda -35 MHz) | https://eprints.soton.ac.uk/449714/1/MWagih_IEEEJSens_IceRFID.pdf | Media-alta (paper IEEE Sensors, Univ. Southampton) |
| La cartón corrugado húmedo degrada tags UHF pasivos | Tesis sobre RFID en cadena de frío: el cartón es higroscópico y cambia su dieléctrico | https://www.ittc.ku.edu/research/thesis/documents/Mutharasu_Sivakumar_Thesis.pdf (el buscador la describió como tesis de Kansas; verificar autor/institución) | Media |
| Chips UHF funcionan hasta -40 °C | "Tag chips typically work at as low as -40 °C" | https://www.rfidjournal.com/question/what-types-of-tags-and-readers-can-be-used-in-cold-storage | Media |
| Condensación en el desescarche es un reto en congelados | Afirmación de vendedor | https://www.cykeorfid.com/can-rfid-tags-withstand-extreme-temperatures-in-cold-chain-logistics | Baja |
| Metal, líquidos y personas interfieren; meta de lectura 98 % por estación; 99.9 % en una estación con inventario en movimiento (piloto DHL/Intel, ambiente seco, NO frío) | | https://www.intel.com/content/dam/www/public/us/en/documents/white-papers/dhl-delivering-accurate-automated-whitepaper.pdf | Media (válido como referencia de portal de muelle, no de congelados) |
| Lectura real de portal con tarimas de carne congelada | **No hay dato público encontrado.** Hay que probarla (piloto propio) | n/a | n/a |

Mejores prácticas (consistentes en las fuentes): tag en el exterior, separado del metal con espaciador o tag "on-metal", etiqueta rated -40 °C, probar con carga real. Son prácticas derivadas del conjunto de fuentes, no de una sola guía citable.

## 3. Código de barras vs RFID

| Afirmación | Dato | Fuente | Confianza |
|---|---|---|---|
| RAIN RFID no requiere línea de vista; códigos se escanean uno a uno | Declaración de GS1 | https://support.gs1.org/support/solutions/articles/43000734148-what-are-the-benefits-of-rain-rfid-technology- ; https://support.gs1.org/support/solutions/articles/43000734236-what-are-the-advantages-of-rain-rfid-for-inventory- | Alta (cualitativa) |
| RAIN RFID reduce el tiempo de inventario ~95 % | Atribuido a GS1 por un resumen; no se vio el estudio base | mismas páginas de GS1 | Baja-media |
| Costo por tag: código de barras 0.02-0.05 USD; RFID pasivo 0.05-1.00+ USD (hasta 50 USD tags rugosos) | Blogs de vendedores | https://redbeam.com/blog/rfid-vs-barcode | Baja |
| Comparativo serio (paper/consultora) con cifras de velocidad | **No se encontró** uno concluyente | n/a | n/a |

## 4. Exactitud de inventario con/sin RFID

| Afirmación | Dato | Fuente | Confianza |
|---|---|---|---|
| Project Zipper (GS1 US + Auburn RFID Lab): vs código de barras UPC, RFID sube exactitud de inventario de 63 % a 95 % (y 99.9 % exactitud de pedidos, otra métrica) | Retail de ropa, no frigorífico | https://www.rfidjournal.com/?p=72019 ; https://www.just-style.com/news/rfid-can-help-brands-achieve-near-100-order-accuracy/ | Media-alta (cifra repetida; texto primario no abierto) |
| Hardgrave (Auburn): exactitud promedio ~65 % a más de 95 % con RFID | Columna de opinión de RFID Journal; ojo: otra fuente dice que el 65 % es el nivel de inexactitud típico, no resultado de ensayo | https://www.rfidjournal.com/?p=72019 | Media-baja |
| Univ. de Arkansas (2008, comisionado por Wal-Mart): RFID reduce 13 % el inventario subestimado; 16 tiendas (8 prueba, 8 control) | Solo inexactitud subestimada; detalles confidenciales | https://news.uark.edu/articles/11238/rfid-improves-inventory-accuracy-university-of-arkansas-study-finds | Alta |
| Arkansas: otro estudio, mejora de exactitud en tienda departamental (>27 % en 13 semanas, Bloomingdale's) | | https://news.uark.edu/articles/14256/new-study-shows-rfid-significantly-improves-item-level-inventory-accuracy (confirmar que esta página sea ese estudio) | Media-baja |
| Paper Hardgrave & Aloysius (2010) "RFID-Enabled Visibility and Retail Inventory Record Inaccuracy" | Working paper de Auburn | https://rfid.auburn.edu/files/2021/02/ITRI-WP154-0910.pdf | Alta (existencia); cifras sin leer |
| Impacto en ventas | La búsqueda **no confirmó** cifra de aumento de ventas (no usar el 5.5 %) | n/a | n/a |

Aviso: toda esta evidencia es de retail, no de frigoríficos. Sirve para el argumento "inventario sin RFID es impreciso", no para predecir resultados de Carnes JC.

## 5. Costos aproximados (precios de lista en USD, nov-2026 según el buscador; no hay MXN publicado, convertir al tipo de cambio del día)

| Concepto | Precio | Fuente | Confianza |
|---|---|---|---|
| Lector Impinj R700 (solo lector, 4 puertos) | 1,531.99 USD (CDW US); 1,629.99 CAD (CDW Canadá) | https://www.cdw.com/product/impinj-r700-rain-rfid-reader-4-port/7757680 ; https://www.cdw.ca/product/impinj-r700-rain-rfid-reader-4/6619947 | Media (precio publicado de revendedor) |
| Impinj xSpan R660 (gateway) | 3,310 USD | https://www.barcodefactory.com/impinj/rfid-portals/xspan/ipj-rev-r660-usa1m1 | Media |
| Portal industrial Zebra con FX9600 para muelle D820 | 4,050 USD, 4-6 semanas | https://cdw.com/product/zebra-rfid-portal-with-fx9600-4-port-fixed-reader-for-d820-dock-door/7286237 | Media |
| Impinj xPortal (2010) | 2,495 USD de lanzamiento; descontinuado | https://www.impinj.com/about-us/news-room/2010/impinj-unveils-high-performance-speedway-xpor | Baja para precio actual |
| Surgere/RF Controls: 30-50 % más barato que portales promedio | Afirmación de fabricante, sin precio | https://www.rfidjournal.com/?p=202493 | Baja-media |
| Tags para congelación -40 a +85 °C | HID IQ Pro 800P HT M730 a 1.44 USD (venta al detalle, no volumen); tag con sensor de temperatura 1.25 USD muestra | https://www.atlasrfidstore.com/hid-iq-pro-800p-ht-m730-uhf-label | Media |
| Portal "económico" ESP32 + lector UHF chino (propuesta del proyecto) | **No se cotizó.** El ESP32 no lee UHF por sí mismo; necesita un módulo lector UHF. Estimar con cotización real | n/a | n/a |

## 6. Regulación y estándares

| Afirmación | Dato | Fuente | Confianza |
|---|---|---|---|
| GS1 publica la Guía Global de Trazabilidad de Carne y Aves (5 partes, Release 1.0, nov-2015), con parte de res y la identificación de tarimas con SSCC; regulaciones nacionales prevalecen sobre la guía | | https://ref.gs1.org/guidelines/meat-poultry-traceability/ ; https://www.gs1.org/docs/traceability/GS1_Global_Meat_and_Poultry_Guideline_Part2_Beef_Supply_Chain.pdf | Alta |
| Guía de implementación GS1 US para carne y aves (R2.0, 2014) | | https://www.gs1ca.org/gs1ca-components/documents/GS1US-Meat-and-Poultry-Traceability-Imp-guide-2014.pdf | Alta (existencia) |
| Caso de frigorífico que usa SSCC para identificar tarimas (Rasting Westfleisch) | | https://www.gs1.org/docs/casestudies/traceability_case_study_rastingwestfleisch.pdf | Alta |
| México: solo establecimientos TIF (inspección veterinaria oficial) pueden exportar carne; SENASICA inspecciona antes de certificar | | https://www.gob.mx/cms/uploads/attachment/file/634212/GUIA_DE_REQUISITOS_Y_PROCEDIMIENTOS_PARA_LOS_TR_MITES_DE_AUTORIZACI_N_DE...__30042021.pdf (verificar enlace completo) | Media |
| SINIIGA (identificación individual de ganado, V6 en operación 20-abr) | Trazabilidad animal, no de tarimas en bodega | https://www.gob.mx/cms/uploads/attachment/file/753493/Estrategias_para_la_implementaci_n_del_nuevo_SINIIGA.pdf | Media |
| Estudio académico: en México aún no hay sistema de trazabilidad que siga toda la cadena | | https://repositorio.xoc.uam.mx/jspui/retrieve/e146e024-948e-41a5-954d-8b0e17d40797/252566.pdf (no se confirmó cuál PDF) | Baja-media |
| NOM-251-SSA1-2009 | **No se encontró texto verificado**; es de prácticas de higiene en alimentos, no de trazabilidad (conocimiento general, verificar en el DOF) | n/a | Baja |
| Exportación a Japón (EUA): programa EV de USDA; carne identificada de forma única y controlada hasta el embarque | | https://www.ams.usda.gov/sites/default/files/media/QAD1030JProcEVProgramforBeefJapan.pdf | Alta (para EUA-Japón; no es requisito mexicano) |
| Requisitos para Canadá/Japón/EUA específicos para carne mexicana | **No se encontraron** | n/a | n/a |

## Qué citaríamos en el reporte y qué NO

**Citar (con la cifra confirmada abriendo la URL):**
1. Eskimo Cold Storage: caso más cercano (congelados, tarimas, lectores en pasillos, 100,000 USD de inversión, 233,000 USD/año proyectados). Decir "reportado por la prensa especializada y el integrador".
2. Laniel y Émond 2010: 97.6 % enlatados vs 61.9 % carne fresca vs 57.1 % pan congelado. Úsenlo para justificar que el agua/hielo es un reto real y que por eso hacemos una prueba piloto, no para decir que RFID falla.
3. Arkansas 2008: -13 % de inventario subestimado con RFID (16 tiendas, 8 y 8). Declarar que es retail.
4. Project Zipper: 63 % a 95 % de exactitud (retail). Declarar el contexto.
5. GS1 meat and poultry guideline y SSCC: respaldo normativo para etiquetar tarimas.
6. Hielo vs agua (Southampton, IEEE Sensors): sustenta que el hielo desafina menos que el líquido.
7. Rangos de precio de lista de lectores y tag -40 °C como cotización de referencia, con fecha.

**NO citar:**
- "RAIN RFID reduce 95 % el tiempo de inventario" (sin estudio base) y las cifras de costo por tag de blogs.
- Cifras de ventas (5.5 %), porque la búsqueda no las confirmó.
- "Merma -50 %" de la simulación de lácteos como si fuera de carne.
- Cualquier tasa de lectura de portal con tarimas congeladas: no existe dato público; la propuesta debe decir que se medirá en piloto (meta, por ejemplo, 98 %, tomada del criterio de DHL, no como resultado esperado).
- NOM-251 como norma de trazabilidad, hasta verificarla en el DOF.
- Afirmaciones de que RFID "sustituye" Zorro: no hay fuente.
