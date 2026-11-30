# Antecedentes reales para UbicaJC (Carnes JC)

Fecha de la investigación: 30-nov-2026.
Complementa a `evidencia-rfid.md` (RFID, hielo/agua, costos de lectores). Aquí se cubren los otros 6 ejes.

## Nota metodológica (leer primero)
- Todas las URL vienen de resultados de WebSearch. **WebFetch está bloqueado en este entorno** (arxiv.org, gob.mx, pubmed, cardiff.ac.uk, uark.edu, thelogisticsworld.com y otros no resuelven). Por eso **ninguna cifra se verificó contra el texto completo**: son las que reporta el resumen del buscador. Antes de citarlas, abran la URL y confirmen la cifra y el año.
- Confianza: **alta** = fuente académica o institucional con cifra consistente en varios resultados; **media** = prensa especializada, vendedor con cliente nombrado, o paper cuyo número no se leyó en texto completo; **baja** = blog, cifra sin metodología o no confirmada.
- Distinción: **[FRIG]** = frigorífico/almacén frío/alimentos; **[RETAIL]** = tienda; **[GEN]** = almacén seco o manufactura (evidencia general, no de frío).
- No se encontró (y no se inventa): resultados medidos y publicados de JBS, Tyson, Cargill, Sigma o Bachoco con WMS/RFID/escaneo en cámaras; un antes/después medido de Americold o Lineage con cifras de exactitud; un caso de Simul8 o Arena en un almacén frío; la tabla oficial de tiempos de exposición al frío de la NOM-015 (el texto no se pudo abrir).

## 1. Almacenes frigoríficos y cadena de frío (WMS, RFID, escaneo)

| Empresa o caso | Año | Qué cambiaron | Resultado medido | URL | Confianza |
|---|---|---|---|---|---|
| **Eskimo Cold Storage** (Georgia, EUA; pollo y congelados) [FRIG] | 2013-2014 (RFID Journal, jun-2014) | Lectores UHF fijos en la entrada de 20 pasillos (4 antenas por lector), etiqueta UHF EPC Gen2 por tarima, integrado al WMS Datex existente | Inversión 100,000 USD; ahorro reportado 100,000 USD a los ~4 meses; proyección 233,000 USD/año; payback 4.3 meses según su presentación. Línea base: ~3 % de ~139,200 tarimas/año mal manejadas (4,176); contracargos 25,000 USD/año. El sistema previo "funcionaba 97-98 % de las veces" | https://www.rfidjournal.com/?p=74168 ; https://datexcorp.com/eskimo-cold-storage-rfid-inventory-management-case-study ; https://www.supplychainbrain.com/technology/all-technology/article/15857687/georgia-company-uses-rfid-to-locate-pallets-of-frozen-foods | Media (autoreportado por cliente e integrador; la proyección 233k y el payback varían entre fuentes). **Caso más parecido a UbicaJC** |
| **Megafrio** (operador logístico de alimentos, Chile; Infor CloudSuite WMS) [FRIG/LATAM] | jun-2022 | WMS en la nube en el CD de Pudahuel; integrador Cerca Technology | +30 % visibilidad de inventario, +5 % precisión de inventario, +40 % procesos administrativos (sin metodología publicada) | https://www.infor.com/latam/news/megafrio-food-distributor-infor-cloud-wms | Media-baja (comunicado del proveedor; "visibilidad" no está definida) |
| **Americold** (EUA/Australia) con Blue Yonder WMS + Labor Management [FRIG] | caso sin fecha clara en el resultado (post-2015 aprox.) | Reemplazo de WMS/LMS heredados | "5-10 % reducción de costo laboral"; el 10 % del titular es en parte potencial ("hasta 10 % en ciertos sitios"). **Sin cifra de exactitud de inventario** | https://blueyonder.com/knowledge-center/collateral/americold-case-study ; https://blueyonder.com/customers/americold | Baja-media (vendedor, parcialmente proyección) |
| **Americold Australia** con Dematic y dispositivos RF [FRIG] | sin año confirmado | Nuevos dispositivos RF/automatización | "Inventario más exacto y despachos más rápidos", **sin números** | https://www.dematic.com/en-us/insights/case-studies/americold-australia | Baja (cualitativo) |
| **Lineage Logistics** [FRIG] | 2020-2026 | Colocación asistida por IA ("smart placement"), visión por computadora en recepción (Lineage Eye), WMS propio LinOS | "+20 % eficiencia" repetido en un agregador, **sin fuente primaria**. Recepción automatizada con cámaras (Kargo, Decatur AL): >500 tarimas/día, >64,000 recepciones automáticas en 6 meses (dato del vendedor). Swisslog: camión a carril listo en 9 min vs. meta de 12 | https://bestpractice.ai/ai-use-cases/case-studies/consumer-retail/lineage-is-boosting-warehouse-efficiency-by-20-with-ai-powered-smart-placement ; https://www.fleetowner.com/refrigerated-transporter/cold-storage-facilities/news/55401070/kargo-automates-lineage-warehouse-receiving-with-ai-powered-inventory-capture ; https://swisslog.com/en-us/case-studies-and-resources/case-studies/2020/09/lineage-logistics_usa | Baja (el 20 %) / Media (Kargo y Swisslog, vendedores) |
| **Kunzler & Co.** (procesador de carne, EUA) con WMS [FRIG] | sin año confirmado | WMS con "test-and-hold" hasta liberación de calidad; producto con vida útil 20-120 días | +15 % utilización de espacio; reducción de producto "out of code" **sin cifra** | https://www.inboundlogistics.com/articles/raising-the-steaks/ | Media-baja (revista de industria, un solo dato) |
| **Luik Natie** (Bélgica, congelados) RAIN RFID | sin año en el resultado | RFID para ubicar tarimas en racks de 16 m | Sin cifras publicadas | https://www.Impinj.Com/library/customer-stories/luik-natie-keeps-frozen-foods-ice-cold-with-rain-rfid | Media (cualitativo) |
| **Bajo Cero Frigoríficos** (Bajío, México) con WMS &logistics [FRIG/MX] | implementación c. 2011 (la página del buscador muestra 2026 como fecha, no confiable) | WMS de &logistics tras ampliación a 15,000 posiciones de tarima | Solo capacidad (6,700 posiciones adicionales); **sin exactitud ni productividad** | https://thelogisticsworld.com/historico/implementa-bajo-cero-frigorificos-wms-logistics | Baja-media (nota de prensa, sin resultados) |
| **Sigma Alimentos** con Westfalia (AS/RS + WMS Savanna.NET) [FRIG/MX] | sin año confirmado | Almacén automatizado | +40 % densidad de almacenamiento, -30 % energía (vendedor). No es trazabilidad ni exactitud | https://www.casestudies.com/company/westfalia-tech-inc/case-study/sigma-alimentos-customer-case-study | Baja-media (vendedor) |
| JBS, Tyson, Cargill, Bachoco: WMS/RFID/escaneo en cámara con resultados medidos | n/a | **No se encontró.** Para Bachoco solo aparecen SAP en la nube y racks dinámicos Interflo (nada de trazabilidad en cámara) | n/a | https://thelogisticsworld.com/historico/implementa-bachoco-sistemas-de-racks-de-interflo-mexico | n/a |

Lectura honesta: en frío, las cifras públicas son casi todas de vendedores. El caso con números de línea base y de retorno es Eskimo. El resto sirve para decir "se ha hecho" y no para predecir un porcentaje.

## 2. Slotting, ABC y FEFO/FIFO

| Empresa o caso | Año | Qué cambiaron | Resultado medido | URL | Confianza |
|---|---|---|---|---|---|
| Fumi, Scarabotti y Schiraldi, "The Effect of Slot-Code Optimization in Warehouse Order Picking", Int. J. Eng. Business Management 5 [GEN, simulación] | 2013 | Asignación óptima vs. uniforme de producto a ubicaciones, con y sin heurística de picking | Reducción de distancia caminada de **9 % a 40 %** según el tamaño de la lista de picking (simulación, no medición en campo) | https://journals.sagepub.com/doi/10.5772/56803 ; https://hrcak.srce.hr/en/160903 | Media-alta (paper revisado; rango del resumen) |
| Le-Duc y de Koster, almacén de dos bloques con almacenamiento por clases [GEN, modelo] | 2005 | Modelo probabilístico de distancia por recorrido y optimización de zonas por clase | Modelo analítico; el abstract confirma que la política por clases reduce la distancia promedio. Sin porcentaje en lo que se vio | https://repub.eur.nl/pub/11874 | Media (el enlace es del repositorio de Erasmus; confirmar que sea este paper) |
| Duque-Jaramillo et al., JIEM [GEN, simulación] | 2024 | Método de slotting por ordenamiento, simulado con datos históricos | El mejor tiempo total de operación de slotting se logra con ABC | https://jiem.org/index.php/jiem/article/download/5661/1075 | Media (cifra no leída) |
| MIT CTL con Newell Brands [GEN, estimación] | sin año confirmado | Slotting orientado a pedidos (peso, frecuencia, co-ocurrencia) | Reducción **estimada** de 24 % en distancia de picker (no medida en campo) | https://ctl.mit.edu/publications/minimizing-picker-travel-distance-through-inventory-slotting-optimization | Media |
| Tesis U. de Porto [GEN, modelo] | sin año confirmado | Asignación para producto entrante + sugerencias de reacomodo | -24.86 % tiempo promedio de picking vs. práctica actual (modelo, sin despliegue) | https://repositorio-aberto.up.pt/bitstream/10216/170107/2/746254.pdf | Media-baja (tesis) |
| Tesis Concordia (Asmodee Canada) [GEN, simulación] | sin año confirmado | Re-slotting simulado | Distancia hasta -9.4 % en algunos pedidos agregados; espera hasta -29.1 % | https://core.ac.uk/download/483413409.pdf | Media-baja (tesis) |
| Kenco, case study de slotting [GEN, vendedor] | sin año confirmado | Slotting dinámico en un CD | -27 % de distancia por pick de caja, -15 % por pick de tarima, ahorro 247k USD/año | https://view.ceros.com/kenco-group/case-study-slot-dc/p/1 | Baja-media (promocional) |
| Tesis Wageningen, banco de alimentos de Róterdam [alimentos, DES] | sin año confirmado | Compara asignación aleatoria, por clases y correlacionada | Resultados no visibles en el extracto | https://wur.nl/nl/show/msc-thesis-maaike-kool-the-food-bank-distribution-centre-in-rotterdam-redesigned-a-redesign-of-the-storage-assignment-policy.htm | Baja (sin cifra) |
| FEFO vs. FIFO con merma medida en simulación | n/a | La búsqueda **no encontró** un estudio que compare FEFO vs. FIFO con merma como resultado. Hay un paper M&SOM 2023 con FEFO como métrica de desperdicio por caducidad y una revisión PRISMA (Lund, 2025) con 13 barreras de adopción de FEFO | n/a | https://pubsonline.informs.org/doi/suppl/10.1287/msom.2023.0607/suppl_file/msom.2023.0607.sm1.pdf ; https://lup.lub.lu.se/search/files/212272423/1-s2.0-S2666154325002194-main.pdf | Baja (no se vio la cifra) |

Lectura honesta: las mejoras "10-40 %" de distancia son de **simulación y modelos**, y dependen de que la demanda esté sesgada (pocos SKU concentran las salidas). En un frigorífico con ~120 canales/día y producto por tarima, la distancia dentro de cámara depende del layout real; hay que medirla con una línea base propia.

## 3. Conteo cíclico vs. inventario físico general

| Fuente | Año | Qué se midió | Resultado | URL | Confianza |
|---|---|---|---|---|---|
| DeHoratius y Raman, "Inventory Record Inaccuracy: An Empirical Analysis", Management Science 54(4), 627-641 [RETAIL] | 2008 | ~370,000 registros de 37 tiendas de un minorista | **65 % de los registros inexactos**; auditorías frecuentes reducen la inexactitud; complejidad del entorno la aumenta. Un solo minorista, no es tasa de industria | https://econpapers.repec.org/RePEc:inm:ormnsc:v:54:y:2008:i:4:p:627-641 | Alta (existencia y cifra repetida) |
| Paper U. de Arkansas (Rossetti), citando a Meyer (1990) y una encuesta [GEN] | 2016 (archivo) | Caso de manufactura y encuesta | Exactitud de registros de 65 % a 95 % tras introducir conteo cíclico (un caso de 1990). Encuesta: 36 % usa solo conteo cíclico, 50 % ambos; empresas con conteo cíclico reportan ≥98 % por SKU (definición de exactitud no aclarada) | https://rossetti.uark.edu/files/2016/08/An-Analysis-of-the-Effect-of-Inventory-Record-Inaccuracy-in-a-Two-Echelon-Supply-Chain.pdf | Media (cifras de segunda mano en un paper; no se leyó el original de Meyer) |
| ECR Retail Loss / Cardiff, "Smart Inventory Record Inaccuracy (IRI) Prediction and Management" (Syntetos, Rekik, Glock) [RETAIL, ML] | 2025-2026 | >1.3 millones de observaciones de auditoría en 6 minoristas (según una reseña) | Modelo de ML identifica ~19 % más errores que métodos convencionales y marca >80 % de casos de inventario fantasma antes de pérdidas significativas de venta. Conclusión útil: contar **dónde hay riesgo** en vez de contar más | https://www.cardiff.ac.uk/news/view/3073980-cardiff-university-research-shows-retailers-can-dramatically-improve-stock-accuracy-and-sales-by-counting-smarter | Media (comunicado de prensa; falta leer el reporte) |
| ECR Retail Loss, estudio previo (2019) | 2019 | ~60 % de SKU analizados con inexactitud | https://orca.cardiff.ac.uk/142664/1/84486%20ECR%20Inventory%20Inaccuracy%20Report.pdf | Media |
| Estudio comparativo controlado cycle count vs. inventario general **en frigoríficos** | n/a | **No se encontró.** Las guías de NetSuite, Oracle y Scandit describen el método sin estudio propio; el "40 % de exactitud sin conteo cíclico" y "4-8 % más ventas" son de vendedores sin fuente | n/a | n/a | n/a |

Lectura honesta: hay evidencia de que sin auditorías el registro se degrada (65 % inexacto en un minorista) y de que conteo cíclico + auditoría dirigida mejora, pero **no existe un estudio publicado que compare cycle count vs. físico general en carne congelada**. Wikipedia advierte (sin fuente primaria que vimos) que solo contar cíclicamente puede ocultar faltantes netos; por eso conviene un conteo general anual de reconciliación.

## 4. Simulación de eventos discretos (Simul8, FlexSim, Arena, ProModel, SimPy)

| Caso | Año | Qué cambiaron | Resultado medido | URL | Confianza |
|---|---|---|---|---|---|
| **Norvik Foods** (Simul8, línea de alimentos) [alimentos] | 2022 (Smart Industry) | Simulación para probar el plan de crecimiento antes de implementarlo | Titular: "aumenta la salida de la línea 55 %". El detalle no se vio | https://smartindustry.com/articles/2022/case-study-norvik-foods-uses-smart-simulation-to-increase-line-output-by-55 ; https://www.simul8.com/case-studies/production56-norvik.html | Media-baja (vendedor + prensa; planta de producción, no almacén frío) |
| **Burns & McDonnell** (Arena, línea de empaque de alimentos) | sin año confirmado | Probar cambios en línea de empaque | +10 % de capacidad de producción; 80 % menos tiempo muerto que lo proyectado por competidores (inversión de 18 M USD) | https://www.rockwellautomation.com/en-au/company/news/case-studies/simulation-software-optimizes-food-manufacturing.html | Baja-media (Rockwell, fabricante de Arena) |
| Zhu et al., "A FlexSim-based Optimization for the Operation Process of Cold-Chain Logistics Distribution Centre", J. Applied Research and Technology [FRIG, DES] | 2014 | Modelo FlexSim de un CD de frutas y verduras en cadena de frío; se detectan cuellos de botella y recursos ociosos y se ajusta el sistema | Mejora reportada, **porcentaje no visible en el resumen** | https://jart.icat.unam.mx/index.php/jart/article/view/233 | Media (paper revisado, de revista de la UNAM; sin cifra) |
| Sun y Cui, FlexSim, almacén de cadena de frío (~9,000 m²), ICMSEM 2024 [FRIG, DES] | 2024 | Optimización del sistema de almacén | "Espera de almacenamiento disminuyó significativamente; carga de operadores más balanceada". Sin cifra | https://atlantis-press.com/article/126005175.pdf | Media-baja |
| Estudio FlexSim, centro de distribución de lichi, Tailandia | sin año confirmado | Proceso mejorado | -63.94 % de tiempo total de operación (5,926 s); es tiempo de ciclo, no capacidad | https://so04.tci-thaijo.org/index.php/yru_human/article/download/272354/186213/1157232 | Media-baja |
| Estudio FlexSim, lácteos en Tailandia | sin año confirmado | Reubicar productos del grupo A cerca de la zona de despacho | Reduce el tiempo promedio de manejo (cifra cortada) | https://so02.tci-thaijo.org/index.php/ibas/article/download/285359/188270/1296049 | Baja (sin cifra) |
| MIT CTL, "Fresher Food Supply: pick-to-zero" (SimPy) [alimentos] | sin año confirmado | Simulación de eventos discretos para frescura vs. costo | Resultados no visibles en el extracto. **Útil como precedente de SimPy** | https://ctl.mit.edu/sites/ctl.mit.edu/files/theses/Fresher%20Food%20Supply%20-%20Evaluating%20the%20impact%20of%20pick-to-zero%20strategy.pdf | Media (existencia y herramienta; sin cifra) |
| Scientific Reports, identificación y corrección de cuellos de botella en una línea de alimentos con simulación | 2023 | Línea de manufactura de alimentos | Resultados no visibles; no se identificó el software | https://pubmed.ncbi.nlm.nih.gov/37479800/ | Baja (sin cifra) |
| Simul8 o Arena en un **almacén frío** con antes/después | n/a | **No se encontró** | n/a | n/a | n/a |

Lectura honesta: hay precedente de que se simula un CD en frío (FlexSim) y de que se hace con SimPy (MIT), pero casi nunca se publica el porcentaje de mejora. Para el proyecto, el valor de simular no es "prometer un %" sino comparar escenarios (ABC vs. aleatorio, 2 vs. 3 montacargas, portal vs. doble escaneo) con datos reales de tiempos.

## 5. Detección de anomalías y analítica en inventario

| Caso | Año | Qué se hizo | Resultado medido | URL | Confianza |
|---|---|---|---|---|---|
| Farias, Li y Peng, "Fixing Inventory Inaccuracies at Scale" (antes "Solving the Phantom Inventory Problem"), Manufacturing & Service Operations Management 26(3), 1102-1118 [RETAIL] | 2024 (preprint 2020, ICML 2021) | Detección de anomalías en una matriz Poisson de baja dimensión tienda × SKU con datos de un minorista de bienes de consumo | Hasta **10x menor costo** que métodos incumbentes de detección de anomalías. El abstract cita que la inexactitud cuesta ~4 % de las ventas anuales "por algunas medidas" | https://ideas.repec.org/a/inm/ormsom/v26y2024i3p1102-1118.html ; https://arxiv.org/pdf/2006.13126 | Alta (paper revisado) para la existencia; Media para la cifra (se vio solo el abstract) |
| ECR/Cardiff (arriba, sección 3) [RETAIL] | 2025-2026 | ML para predecir dónde hay error de registro | >80 % de casos de inventario fantasma marcados a tiempo; +19 % de errores detectados | https://www.cardiff.ac.uk/news/view/3073980-cardiff-university-research-shows-retailers-can-dramatically-improve-stock-accuracy-and-sales-by-counting-smarter | Media |
| Paper arXiv 2506.05357 (citado por una reseña) [RETAIL] | 2025 | Efecto de corregir inexactitudes con auditorías | ~11 % de aumento de ventas en toda la tienda en los 2 primeros meses tras el conteo (según la reseña) | https://web3.arxiv.org/pdf/2506.05357 | Baja-media (no se abrió; de segunda mano) |
| Student paper MWDSI, Random Forest y LSTM para inventario fantasma [RETAIL] | 2025 | Detección con saldos diarios; una sequía larga de ventas con saldo positivo es señal fuerte | Sin cifra citada | https://matthewalanham.github.io/Students/2025/2025_MWDSI_Detecting_and_Predicting_Phanton_Inventory_Using_Random_Forests_and_LSTM.pdf | Baja (trabajo estudiantil) |
| Caso real de ML de anomalías **en frigorífico o almacén frío** | n/a | **No se encontró** | n/a | n/a | n/a |

Lectura honesta: la analítica de anomalías de inventario está bien respaldada **en retail**. Una "señal de fantasma" transferible a Carnes JC es la misma idea: ubicación con saldo positivo pero sin movimientos o sin lectura en el conteo. En el almacén de ustedes habrá pocos datos al inicio; el modelo debe ser reglas + estadística simple primero, y no prometer IA compleja sin historial.

## 6. Seguridad y salud en cámaras frías

| Fuente | Año | Qué se encontró | URL | Confianza |
|---|---|---|---|---|
| **NOM-015-STPS-2001**, "Condiciones térmicas elevadas o abatidas: condiciones de seguridad e higiene". DOF 14-jun-2002, vigente (hay una modificación de 2021 según un sitio secundario) | 2002 | Fija límites máximos permisibles de exposición y régimen de trabajo según temperatura y velocidad del aire (índice de viento frío); incluye método de evaluación para condiciones abatidas. **No se pudo leer la tabla**: el dato "0 a -18 °C: 8 h" viene de un sitio secundario y no debe citarse | https://www.gob.mx/cms/uploads/attachment/file/680156/NOM-015-STPS-2001.pdf ; https://platiica.economia.gob.mx/normalizacion/nom-015-stps-2001/ | Alta para existencia y vigencia; **sin valores verificados** |
| Golbabaei, Sajjadi, Nouri Jelyani y Akbar-Khanzadeh, "Assessment of Cold Stress and Its Effects on Workers in a Cold-Storage Warehouse", Int. J. Occupational Hygiene 1(1), 9-13 | 2009 (datos de 2004) | Almacén frigorífico de Tehrán; 29 expuestos vs. 33 controles. Temperatura de piel en extremidades más baja y más dolor (rodillas, musculoesquelético, pleurodinia) en expuestos | https://ijoh.tums.ac.ir/index.php/ijoh/article/view/2 | Media-alta (estudio pequeño; abstract) |
| Estudio transversal en Lahore, Pakistán: 100 trabajadores de cuartos fríos vs. 100 controles | 2020 (Medycyna Pracy) | Más síntomas relacionados con frío y trastornos musculoesqueléticos; los autores lo relacionan con menor eficiencia | https://www.pubmed.gov/31793557/ | Media (muestra pequeña, otro país) |
| Estudio de salud en cámaras muy frías (Finlandia, -43 a -62 °C) | 2008 | Síntomas en dedos 50 %, respiratorios 21 %, circulatorios 20 %, dolor musculoesquelético 12 %; menor concentración puede subir el riesgo de lesión. **Temperatura mucho más baja que -18 °C** | https://pubmed.ncbi.nlm.nih.gov/18767348/ | Media (no extrapolable a -18 °C) |
| Estudio NIOSH en cuartos fríos de catering aéreo (~4 °C) | sin año confirmado | La comodidad térmica puede ser un tema de salud y productividad aun a temperatura moderada | https://pmc.ncbi.nlm.nih.gov/articles/PMC4540649 | Media |
| Beneficio de **reducir minutos dentro** de la cámara con portal/escaneo | n/a | **No se encontró** un estudio que cuantifique salud ganada por menos tiempo de búsqueda. Es un argumento por inferencia: la exposición es la variable que regula la norma | n/a | n/a |

## 7. Contexto de digitalización y trazabilidad (México y LATAM)

| Fuente | Qué dice | URL | Confianza |
|---|---|---|---|
| SENASICA, certificación TIF | Reconocimiento voluntario de la autoridad federal a establecimientos de sacrificio, procesado, empaque y refrigeración de productos cárnicos sujetos a inspección sanitaria | https://www.gob.mx/cms/uploads/attachment/file/118372/Gu_aTIFBovino1.pdf | Media-alta (documento oficial según el buscador) |
| SENASICA, Sistema de Aviso de Movilización TIF (manual) | Módulo para registrar el traslado de producto cárnico entre establecimientos | https://www.gob.mx/cms/uploads/attachment/file/910954/Manual_del_Aviso_de_Movilizaci_n_de_Procedencia_TIF.pdf | Media-alta |
| SENASICA, DETIF "Inspección sanitaria de productos cárnicos en establecimientos TIF" | Inspección permanente por un MVRATIF apoyado en un Sistema Informático de Supervisión (SIS) | https://www.gob.mx/cms/uploads/attachment/file/889291/DETIF-_Inspecci_n_Sanitaria_de_Productos_C_rnicos_en_Establecimientos_Tipo_Inspecci_n_Federal.pdf | Media |
| GS1, Guía Global de Trazabilidad de Carne y Aves (SSCC para tarimas) | Estándar de identificación de tarima (ya en `evidencia-rfid.md`) | https://ref.gs1.org/guidelines/meat-poultry-traceability/ | Alta |
| Digitalización de la cadena de frío en LATAM (presentación Körber, GCCA) | Contexto de la industria; no se pudo ver contenido | https://www.gcca.org/sites/default/files/Digitalizaci%C3%B3n%20de%20la%20cadena%20de%20fr%C3%ADo%2C%20%20K%C3%B6rber%202022.pdf | Baja (no se leyó) |
| Productos Carey (México) con Easy WMS de Mecalux | Caso mexicano de trazabilidad de alimentos con WMS, cualitativo | https://www.mecalux.com/clients/productos-carey-mexico-easy-wms | Baja-media (vendedor) |

No se encontró: un reporte reciente (2025-2026) del estado de digitalización del TIF; casos de WMS en frigoríficos mexicanos con resultados medidos.

## Qué citaríamos y qué NO

### Citar (confirmando cifra y año en la URL antes de entregar)
1. **Eskimo Cold Storage (2014):** el mejor análogo. Decir "reportado por RFID Journal y el integrador; sin auditoría independiente". Línea base: 3 % de tarimas mal manejadas; inversión 100,000 USD; payback ~4 meses.
2. **DeHoratius y Raman (2008, Management Science):** 65 % de registros inexactos en un minorista; argumento de que sin auditoría el registro se degrada. Declarar que es retail y un solo minorista.
3. **Fumi, Scarabotti y Schiraldi (2013):** rango de 9 % a 40 % en distancia caminada con slotting óptimo, **simulado**. Citarlo como "potencial", no como meta.
4. **Farias, Li y Peng (2024, MSOM):** sustento académico de anomalías sobre inventario (retail).
5. **ECR/Cardiff (2025-2026):** idea de "contar lo que más riesgo tiene" (conteo cíclico dirigido), marcando que viene de comunicado de prensa y de retail.
6. **Golbabaei et al. (2009) y NOM-015-STPS-2001:** cita de la norma sin valores, más un estudio de salud en almacén frío. Para valores, que el equipo abra la NOM en gob.mx o el DOF.
7. **Zhu et al. (2014, JART/UNAM) y MIT CTL (SimPy):** precedentes de simulación DES de un CD frío y de uso de SimPy, sin prometer porcentaje.
8. **GS1 Meat & Poultry y TIF/SENASICA:** marco de trazabilidad y contexto regulatorio.

### NO citar
- "Lineage +20 % de eficiencia con IA": viene de un agregador sin fuente primaria.
- "Americold -10 % costo laboral" como resultado confirmado: el propio caso lo mezcla con proyección.
- Cifras de Megafrio (+30 % visibilidad) como si fueran exactitud: "visibilidad" no está definida y el único dato de precisión es +5 %.
- "40 % de exactitud sin conteo cíclico" y "4-8 % más ventas" (guías de vendedor): no tienen fuente.
- "Tiempo máximo de exposición 8 h entre 0 y -18 °C" de NOM-015: es de un sitio secundario; no lo pudimos contrastar con el texto oficial.
- Resultados de slotting de Kenco, Optricity o Infor como si fueran independientes: son promocionales. El "-24 %" de MIT/Newell y el "-24.86 %" de Porto son estimaciones o modelos, no mediciones en campo.
- Los "10 %" o "55 %" de Arena y Norvik como esperables en un almacén: son de líneas de producción.
- Cualquier cifra de "merma evitada por FEFO": la búsqueda no encontró un estudio medido.
- Afirmar que JBS, Tyson, Cargill, Sigma o Bachoco lograron X con RFID/WMS: no hay evidencia pública verificada en lo encontrado.

### Cómo cubrir los huecos (sin inventar)
- Medir la línea base propia: minutos dentro de cámara por turno, búsquedas por tarima, ubicaciones fantasma por conteo. Con eso, la propuesta puede decir "meta" y no "resultado esperado".
- Si el plan promete un % de mejora, que sea la meta del piloto y se muestre cómo se medirá, con fuentes de arriba solo como contexto.

## Pendientes de verificación por falta de acceso
- Abrir y leer: NOM-015 (tabla de frío), Fumi 2013, JART/Zhu 2014, ECR/Cardiff completo, Farias 2024, y las páginas de Eskimo.
- Dominios que habría que permitir en la red para verificar con WebFetch: arxiv.org, gob.mx, pubmed.ncbi.nlm.nih.gov, cardiff.ac.uk, rossetti.uark.edu, thelogisticsworld.com.
