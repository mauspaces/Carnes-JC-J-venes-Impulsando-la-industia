"""Arma la presentación (borrador) en PowerPoint con la identidad de Carnes JC.
Uso: python3 herramientas/armar-presentacion.py  ->  entrega/Presentacion_UbicaJC_borrador.pptx"""
import os
import struct
from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.util import Inches, Pt

raiz = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
R = lambda *p: os.path.join(raiz, *p)
ROJO, OSC, TINTA, GRIS, CLARO, BLANCO = RGBColor(0xAB, 0x1A, 0x2D), RGBColor(0x7A, 0x11, 0x21), RGBColor(0x25, 0x15, 0x1A), RGBColor(0x6B, 0x5B, 0x5F), RGBColor(0xF4, 0xEE, 0xEF), RGBColor(255, 255, 255)

prs = Presentation()
prs.slide_width, prs.slide_height = Inches(13.333), Inches(7.5)
vacio = prs.slide_layouts[6]

def png_dim(path):
    with open(path, "rb") as f:
        f.read(16)
        return struct.unpack(">II", f.read(8))

def caja(s, x, y, w, h, fill=None, line=None):
    sh = s.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(x), Inches(y), Inches(w), Inches(h))
    if fill is None:
        sh.fill.background()
    else:
        sh.fill.solid(); sh.fill.fore_color.rgb = fill
    if line is None:
        sh.line.fill.background()
    else:
        sh.line.color.rgb = line; sh.line.width = Pt(1)
    sh.shadow.inherit = False
    return sh

def txt(s, x, y, w, h, texto, size=18, bold=False, color=TINTA, align=PP_ALIGN.LEFT, anchor=MSO_ANCHOR.TOP, font="Arial"):
    tb = s.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    tf = tb.text_frame; tf.word_wrap = True; tf.vertical_anchor = anchor
    tf.margin_left = tf.margin_right = Inches(0.05)
    lineas = texto if isinstance(texto, list) else [texto]
    for i, l in enumerate(lineas):
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        p.alignment = align
        r = p.add_run(); r.text = l
        r.font.size = Pt(size); r.font.bold = bold; r.font.color.rgb = color; r.font.name = font
        p.space_after = Pt(size * 0.35)
    return tb

def imagen(s, ruta, x, y, w, h):
    iw, ih = png_dim(ruta)
    esc = min(w / iw, h / ih)
    ww, hh = iw * esc, ih * esc
    s.shapes.add_picture(ruta, Inches(x + (w - ww) / 2), Inches(y + (h - hh) / 2), Inches(ww), Inches(hh))

def lamina(titulo, notas, simulado=False):
    s = prs.slides.add_slide(vacio)
    caja(s, 0, 0, 13.333, 0.12, ROJO)
    txt(s, 0.6, 0.35, 12.1, 0.9, titulo, 30, True, OSC, anchor=MSO_ANCHOR.MIDDLE)
    txt(s, 0.6, 7.05, 9, 0.3, "UbicaJC · Reto Carnes JC · Jóvenes Impulsando la Industria 2026", 10, color=GRIS)
    if simulado:
        txt(s, 8.4, 7.05, 4.4, 0.3, "SIMULADO con supuestos declarados. No son mediciones.", 10, True, ROJO, PP_ALIGN.RIGHT)
    s.notes_slide.notes_text_frame.text = notas
    return s

def tarjeta(s, x, y, w, h, titulo, cuerpo, fill=CLARO, size=14):
    caja(s, x, y, w, h, fill)
    caja(s, x, y, 0.08, h, ROJO)
    txt(s, x + 0.2, y + 0.1, w - 0.3, 0.5, titulo, size + 2, True, OSC)
    txt(s, x + 0.2, y + 0.62, w - 0.3, h - 0.7, cuerpo, size, color=TINTA)

# 1 Portada
s = prs.slides.add_slide(vacio)
caja(s, 0, 0, 13.333, 7.5, OSC); caja(s, 0, 5.2, 13.333, 0.1, ROJO)
txt(s, 0.8, 1.5, 11.5, 1.4, "UbicaJC", 72, True, BLANCO, font="Arial")
txt(s, 0.8, 3.0, 11.5, 0.9, "Tradición trazable: cada tarima en su lugar", 30, False, RGBColor(0xF4, 0xB6, 0xC4))
txt(s, 0.8, 4.1, 11.5, 0.9, "Ubicación y trazabilidad de tarimas en las cámaras de Carnes JC", 20, False, BLANCO)
txt(s, 0.8, 5.5, 11.5, 1.3, ["Reto: Gestión y Administración de Inventarios · Jóvenes Impulsando la Industria 2026",
    "Instituto Tecnológico de Hermosillo (TecNM)", "Héctor Esquer · Mauro Acuña · Francisco Pazos   |   Asesor: Jesús Renato Montoya"], 14, False, BLANCO)
s.notes_slide.notes_text_frame.text = "Presentarnos y decir en una frase: ayudamos a que cada tarima esté donde el sistema dice que está, aun en el frío y sin internet."

# 2 El reto
s = lamina("El reto: saber dónde está cada tarima", "Retomar la pregunta que planteó la empresa. Mencionar que esto es lo que cuidan: calidad, inocuidad y exportación.")
caja(s, 0.6, 1.5, 12.1, 1.5, CLARO); caja(s, 0.6, 1.5, 0.1, 1.5, ROJO)
txt(s, 0.9, 1.6, 11.6, 1.3, "“¿Cómo podemos mejorar la identificación, ubicación y gestión de nuestro inventario para hacer más eficiente la operación de los almacenes?”", 22, False, TINTA, anchor=MSO_ANCHOR.MIDDLE)
for i, (n, t) in enumerate((("~40 años", "de tradición sonorense"), ("~450", "colaboradores"), ("120", "canales al día, en 2 camiones"), ("6", "cámaras: 4 de congelado y 2 de fresco"))):
    x = 0.6 + i * 3.1
    txt(s, x, 3.5, 2.9, 1.0, n, 40, True, ROJO, PP_ALIGN.CENTER); txt(s, x, 4.5, 2.9, 0.8, t, 15, False, GRIS, PP_ALIGN.CENTER)
txt(s, 0.6, 5.8, 12.1, 0.8, "Exportan a Japón, Estados Unidos, Canadá, Rusia y Vietnam: la trazabilidad por lote no es opcional.", 18, True, OSC, PP_ALIGN.CENTER)

# 3 Lo que vimos
s = lamina("Lo que vimos en su planta", "Recorrer el layout: de la recepción al andén. Señalar el punto donde se pierde el vínculo: la cámara.")
imagen(s, R("proyecto-final", "layout", "layout_planta.png"), 0.6, 1.3, 12.1, 5.6)

# 4 Problema
s = lamina("El problema: la ubicación fantasma", "Contar el caso: alguien saca una tarima sin registrar; quien llega después la busca donde el sistema dice y no está. Mencionar que el personal confirmó que ocurre.")
for i, (t, c) in enumerate((("1. Se mueve sin registro", "Una tarima sale o cambia de lugar y nadie lo captura."), ("2. El sistema dice que está", "Sigue indicando el rack de antes."), ("3. No está", "Búsqueda por pasillos a -18 °C y retrabajo."))):
    tarjeta(s, 0.6 + i * 4.1, 1.6, 3.9, 1.9, t, c, size=15)
txt(s, 0.6, 3.9, 12.1, 0.5, "Y alrededor de eso:", 18, True, OSC)
for i, t in enumerate(("Captura triple de cada canal: Odoo, hoja y Excel", "Software de cámaras sin conexión con Odoo", "Sin internet, sin sistema", "Rotación por caducidad que depende de la memoria")):
    txt(s, 0.8, 4.5 + i * 0.55, 11.8, 0.5, "•  " + t, 18)

# 5 Propuesta
s = lamina("UbicaJC: seis piezas", "No sustituye a Odoo ni a la plataforma de sistemas: es la capa de ubicación y trazabilidad por tarima.")
piezas = (("Código por posición", "C3A-R07-N3: cámara, rack y nivel. 240 posiciones en una cámara de 16 racks."), ("Doble confirmación", "Se lee la posición y la etiqueta master. Sin las dos, no se registra."),
          ("Acomodo y salida FEFO", "Lo que caduca antes sale primero; el sistema sugiere el lugar."), ("Portal RFID", "Detecta cruces; dirección ambigua exige revisión física."),
          ("Conteo cíclico dirigido", "Cada tarima que «no está» dispara un conteo; se revisa primero lo más riesgoso."), ("Sin internet y con Odoo", "Servidor local en la planta; sincroniza cuando hay red."))
for i, (t, c) in enumerate(piezas):
    tarjeta(s, 0.6 + (i % 3) * 4.1, 1.5 + (i // 3) * 2.7, 3.9, 2.5, t, c, size=14)

# 6 RFID
s = lamina("RFID en el frío: el reto y cómo lo atacamos", "Etiqueta exterior, dos zonas de lectura, respaldo con código de barras y piloto. RC522 demostrativo; UHF industrial pendiente de validación.")
txt(s, 0.6, 1.5, 5.8, 1.0, "97.6%  vs  61.9%", 44, True, ROJO)
txt(s, 0.6, 2.6, 5.8, 1.4, "Lectura de etiquetas RFID a 915 MHz con vegetales enlatados frente a carne fresca, en un contenedor refrigerado (Laniel y Émond, 2010).", 15, False, GRIS)
for i, t in enumerate(("Etiqueta pegada por fuera del emplaye", "Portal en la cortina de cada cámara", "Código de barras como respaldo", "El piloto mide la tasa de lectura real", "Módulo UHF a cotizar; el de prueba es de 13.56 MHz")):
    txt(s, 6.9, 1.6 + i * 0.85, 5.9, 0.8, "✔  " + t, 18)
caja(s, 0.6, 4.6, 5.8, 1.9, CLARO)
txt(s, 0.8, 4.7, 5.4, 1.7, "Hoy ya existe un contrato de eventos, un puente local y un simulador del portal, con pruebas automáticas.", 16, True, OSC, anchor=MSO_ANCHOR.MIDDLE)

# 7 Animación
s = lamina("Un día en la planta: hoy contra UbicaJC", "Mostrar la animación en vivo si se puede. Explicar los paneles: izquierda hoy, derecha con UbicaJC y portal. Cambiar de lente según quién pregunte.", simulado=True)
imagen(s, R("proyecto-final", "animacion", "capturas", "escritorio-1366x800-claro-busqueda.png"), 0.6, 1.3, 12.1, 5.6)

# 8 Resultados
s = lamina("Qué dice la simulación", "Con 15% de fantasmas: referencia 28.2 min/camión; RFID sin FEFO 18.9 y con FEFO 24.8. Los montacargas ocupan 227, 181 y 234 min/día respectivamente. No recomendar saltar FEFO; validar la política actual con Calidad.", simulado=True)
imagen(s, R("proyecto-final", "simulacion", "figuras", "fig3_planta_escenarios.png"), 0.6, 1.3, 7.6, 3.5)
for i, t in enumerate(("Búsqueda en cámaras: de ~40 a ~5 min por día con UbicaJC", "Captura en recepción: de 3 a 1 por canal", "El beneficio crece con las ubicaciones fantasma", "FEFO puede alargar la carga; Calidad debe valorar el costo")):
    txt(s, 8.5, 1.35 + i * 0.9, 4.4, 0.85, "•  " + t, 14)
tarjeta(s, 0.6, 5.2, 12.1, 1.65, "Por eso proponemos medir antes de invertir", "Dos cifras deciden si el sistema se justifica: qué porcentaje de las salidas tiene ubicación errónea y cuánto cuesta cada búsqueda.", size=16)

# 9 Por área
s = lamina("Un beneficio para cada área", "Pasar por las áreas: que cada quien vea su problema resuelto. En Personas, aclarar que no se vigila a nadie.")
filas = (("Logística", "Ubica rápido, menos búsquedas, acomodo sugerido"), ("Sistemas", "Eventos abiertos; conexión con Odoo y con su plataforma"), ("Calidad e inocuidad", "Trazabilidad por lote y salida por caducidad"),
         ("Recursos Humanos", "Menos tiempo buscando en el frío; capacitación más sencilla"), ("Mantenimiento", "Estado del portal y de las puertas"), ("Dirección", "Indicadores comparables y decisiones con datos"))
for i, (a, b) in enumerate(filas):
    y = 1.5 + i * 0.9
    caja(s, 0.6, y, 3.3, 0.78, ROJO); txt(s, 0.7, y, 3.1, 0.78, a, 17, True, BLANCO, anchor=MSO_ANCHOR.MIDDLE)
    caja(s, 3.9, y, 8.8, 0.78, CLARO); txt(s, 4.1, y, 8.5, 0.78, b, 16, anchor=MSO_ANCHOR.MIDDLE)

# 10 Construido
s = lamina("Lo que ya construimos", "Mostrar el prototipo y decir con claridad que son datos simulados.")
imagen(s, R("prototipo", "capturas", "mapa-escritorio.png"), 0.6, 1.4, 7.4, 4.9)
for i, t in enumerate(("Prototipo web con las 6 cámaras y vista 3D", "Contrato de eventos, puente local y simulador del portal RFID", "Simulación de la planta con 4 escenarios", "Animación con vistas por área", "Reporte con fuentes y plan de piloto")):
    txt(s, 8.3, 1.6 + i * 0.95, 4.5, 0.9, "✔  " + t, 16)
txt(s, 0.6, 6.4, 7.4, 0.5, "Datos simulados · no es un sistema oficial de Carnes JC", 12, False, GRIS)

# 10b Conceptos
s = lamina("Así se vería UbicaJC en uso (concepto)", "Aclarar que son maquetas con datos de ejemplo. Recorrer: montacarguista, calidad, cadena de frío por tarima y dirección.")
for k, (f, x, y, w, h) in enumerate((("concepto-montacargas.png", 0.5, 1.3, 2.9, 5.6), ("concepto-lotes-en-riesgo.png", 3.5, 1.3, 2.9, 5.6), ("concepto-cadena-de-frio.png", 6.5, 1.3, 6.3, 2.7), ("concepto-tablero-direccion.png", 6.5, 4.1, 6.3, 2.8))):
    imagen(s, R("proyecto-final", "conceptos", f), x, y, w, h)

# 11 Hoja de ruta
s = lamina("Hacia dónde puede crecer", "Estas son propuestas: no están construidas. Se indican por horizontes.")
for i, (t, c) in enumerate((("Ahora", "Posiciones etiquetadas, doble confirmación y conteo cíclico. Sin hardware nuevo."), ("Siguiente", "Portal RFID con sensores de puerta y temperatura; eventos compatibles con EPCIS de GS1; OCR del canal en recepción."),
                           ("Visión", "Alertas de caducidad, acomodo dinámico, simulación «qué pasaría si», capacitación en realidad virtual y extensión a Nogales y Obregón."))):
    tarjeta(s, 0.6 + i * 4.1, 1.6, 3.9, 3.9, t, c, size=17)

# Finanzas
s = lamina("La inversión se decide con ahorro neto", "No confundir valor de venta con pérdida económica evitada. Casos hipotéticos, no pronósticos.", simulado=True)
txt(s, 0.6, 1.35, 12.1, 0.65, "Equipo básico: $6,600–$15,700 MXN · UHF e integración por cotizar", 20, True, OSC)
for i, (t, cuerpo) in enumerate((("Sin beneficio", "Bruto: $0/mes\nNeto: −$1,000/mes\nNo se recupera"), ("Caso A", "Bruto: $2,000/mes\nNeto: $1,000/mes\n15.7 meses"), ("Caso B", "Bruto: $5,000/mes\nNeto: $4,000/mes\n3.9 meses"))):
    tarjeta(s, 0.6 + i * 4.1, 2.3, 3.9, 2.6, t, cuerpo, size=18)
txt(s, 0.6, 5.25, 12.1, 0.9, "Supuestos: inversión $15,700; costo recurrente $1,000/mes. Validar con Finanzas.", 17, False, GRIS)

# IA
s = lamina("Analítica: contamos donde hay más riesgo", "La regla + portal supera al modelo + portal en el escenario sintético: 18.5 vs 20.5 fantasmas/día. Iniciar con la regla; evaluar IA con datos reales.", simulado=True)
for i, (t, cuerpo) in enumerate((("47.1 → 18.5", "Ubicaciones fantasma promedio diario"), ("2,320 → 271", "Búsquedas fallidas en 60 días"), ("8.6% → 18.8%", "Conteos que detectan errores"))):
    tarjeta(s, 0.6 + i * 4.1, 1.6, 3.9, 2.5, t, cuerpo, size=18)
txt(s, 0.6, 4.5, 12.1, 1.3, "90 días sintéticos · 30 semillas · 10 conteos diarios. Azar vs. regla + RFID. IA + RFID: 20.5 fantasmas/día. Validar en planta.", 20, False, OSC)

# Criterios de aceptación
s = lamina("El comité decide si escalar, ajustar o detener", "El piloto no sustituye el ERP ni el proceso oficial. Acordar metas antes de comenzar.")
for i, (a, b) in enumerate((("Logística", "Exactitud física, tiempo total por movimiento y P90 de búsqueda"), ("Finanzas", "Costo total, beneficio neto y recuperación con datos reales"), ("RH", "Capacitación, uso con guantes y adopción sin vigilancia punitiva"), ("Sistemas", "Reinicios, duplicados, permisos y conciliación con el ERP"), ("Dirección", "Escalar solo si cumple metas sin afectar la operación"))):
    y = 1.5 + i * 1.0
    caja(s, 0.6, y, 3.0, 0.85, ROJO); txt(s, 0.75, y, 2.7, 0.85, a, 17, True, BLANCO, anchor=MSO_ANCHOR.MIDDLE)
    caja(s, 3.6, y, 9.1, 0.85, CLARO); txt(s, 3.8, y, 8.7, 0.85, b, 16, anchor=MSO_ANCHOR.MIDDLE)

# 12 Petición
s = lamina("Nuestra petición: 4 semanas, una cámara", "Cerrar con esto. Es concreto y fácil de aceptar. Costos estimados, a cotizar.")
txt(s, 0.6, 1.5, 12.1, 1.2, "Un piloto de 4 semanas en una cámara de congelado por acordar", 30, True, ROJO)
for i, (t, c) in enumerate((("Semana 1", "Línea base: 20 búsquedas, 30 ubicaciones auditadas"), ("Semanas 2 y 3", "Operación en paralelo con el sistema actual"), ("Semana 4", "Medición y decisión: escalar, ajustar o detener"))):
    tarjeta(s, 0.6 + i * 4.1, 3.0, 3.9, 1.9, t, c, size=14)
txt(s, 0.6, 5.3, 12.1, 0.6, "Se mide: tiempo de localización · exactitud de ubicación · tasa de lectura del portal", 18, True, OSC)
txt(s, 0.6, 6.0, 12.1, 0.9, ["Equipo de prueba estimado entre $6,600 y $15,700 MXN con las pistolas actuales (a cotizar).", "La recuperación depende del ahorro neto comprobado; no del valor comercial de una tarima."], 15, False, GRIS)

# 13 Cierre
s = prs.slides.add_slide(vacio)
caja(s, 0, 0, 13.333, 7.5, OSC); caja(s, 0, 4.3, 13.333, 0.1, ROJO)
txt(s, 0.8, 1.6, 11.5, 1.2, "Gracias", 64, True, BLANCO)
txt(s, 0.8, 3.0, 11.5, 1.0, "Cada tarima en su lugar. Cada movimiento, verificable.", 26, False, RGBColor(0xF4, 0xB6, 0xC4))
txt(s, 0.8, 4.7, 11.5, 1.5, ["Héctor Rafael Esquer Camacho · Mauro Acuña Olivarria · Francisco Efraín Pazos Quintero", "Asesor: Jesús Renato Montoya Morales", "Instituto Tecnológico de Hermosillo (TecNM)"], 16, False, BLANCO)
s.notes_slide.notes_text_frame.text = "Abrir a preguntas. Respuestas clave: los resultados son simulados; el piloto mide dos cifras que hoy no existen; complementamos la plataforma de sistemas."

os.makedirs(R("entrega"), exist_ok=True)
prs.save(R("entrega", "Presentacion_UbicaJC_borrador.pptx"))
print("listo", len(prs.slides.__iter__.__self__._sldIdLst), "láminas")
