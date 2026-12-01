"""Genera edición editorial integral desde DOCX canónico. No modifica el contenido original.
Uso: python herramientas/armar-editorial.py entrada.docx directorio-salida
Dependencias: python-docx, pillow, matplotlib, pymupdf, LibreOffice.
"""
from pathlib import Path
import sys,re,subprocess,tempfile,collections,json
from docx import Document
from docx.shared import Inches,Pt,RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH,WD_TAB_ALIGNMENT,WD_TAB_LEADER
from docx.enum.section import WD_SECTION_START
from docx.enum.style import WD_STYLE_TYPE
from docx.enum.table import WD_TABLE_ALIGNMENT,WD_CELL_VERTICAL_ALIGNMENT
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.text.paragraph import Paragraph
from docx.table import Table
from PIL import Image
import fitz
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.patches import FancyBboxPatch,FancyArrowPatch,Polygon,Rectangle,Arc
SRC=Path(sys.argv[1]);OUT=Path(sys.argv[2]);OUT.mkdir(parents=True,exist_ok=True)
FIG=OUT/'figuras';FIG.mkdir(exist_ok=True)
RED='A51A2D';INK='302A27';MUTE='70645E';CREAM='F3EFE9';GRID='D8CFC7';FONT='Liberation Sans'
def rgb(s):return RGBColor.from_string(s)
def txt(p):return ''.join(p._p.xpath('.//w:t/text()'))
def element(tag,attrs={}):
 e=OxmlElement('w:'+tag)
 for k,v in attrs.items():e.set(qn('w:'+k),str(v))
 return e
def clear_tag(parent,tag):
 for e in parent.findall(qn('w:'+tag)):parent.remove(e)
def fmt(p,size=10.5,after=5,before=0,keep=False,line=1.12):
 f=p.paragraph_format;f.space_after=Pt(after);f.space_before=Pt(before);f.line_spacing=line;f.keep_with_next=keep;f.keep_together=False;f.widow_control=True;f.page_break_before=False
 f.left_indent=Pt(0);f.right_indent=Pt(0);f.first_line_indent=Pt(0);f.alignment=WD_ALIGN_PARAGRAPH.LEFT
 return p
def fonts(p,size=10.5,color=INK,bold=None,italic=None):
 for r in p._p.xpath('.//w:r'):
  if r.xpath('.//w:drawing'):continue
  pr=r.find(qn('w:rPr'))
  if pr is None:pr=element('rPr');r.insert(0,pr)
  for k in ('rFonts','sz','szCs','color','smallCaps'):clear_tag(pr,k)
  pr.append(element('rFonts',dict(ascii=FONT,hAnsi=FONT,eastAsia=FONT,cs=FONT)))
  for k,v in [('sz',round(size*2)),('szCs',round(size*2)),('color',color)]:pr.append(element(k,{'val':v}))
  for k,v in [('b',bold),('i',italic)]:
   if v is not None:
    clear_tag(pr,k)
    if v:pr.append(element(k))
def run(p,t,size=10.5,bold=False,color=INK):
 r=p.add_run(t);r.font.name=FONT;r.font.size=Pt(size);r.font.bold=bold;r.font.color.rgb=rgb(color);return r
def border(p,side='bottom'):
 pr=p._p.get_or_add_pPr();clear_tag(pr,'pBdr');b=element('pBdr');b.append(element(side,{'val':'single','sz':5,'space':5,'color':GRID}));pr.append(b)
d=Document(SRC);orig=list(d.paragraphs);old_tables=list(d.tables)
original_texts=collections.Counter(txt(p) for p in orig if txt(p))
original_cells=collections.Counter(c.text for t in old_tables for row in t.rows for c in row.cells)
anchors=[i for i,p in enumerate(orig) if p._p.xpath('.//wp:anchor')]
assert len(anchors)==2,anchors
first,last=anchors; keep_sections={first+1,last-1}
for i,p in enumerate(orig):
 if i not in keep_sections:
  for s in p._p.xpath('./w:pPr/w:sectPr'):s.getparent().remove(s)
  if not p._p.xpath('.//w:t|.//w:drawing'):p._p.getparent().remove(p._p)
assert len(d.sections)==3
s=d.sections[1];s.start_type=WD_SECTION_START.NEW_PAGE
s.top_margin=Inches(.95);s.bottom_margin=Inches(.8);s.left_margin=Inches(.82);s.right_margin=Inches(.82);s.header_distance=Inches(.36);s.footer_distance=Inches(0)
for k in ('cols','titlePg','pgNumType'):clear_tag(s._sectPr,k)
s._sectPr.append(element('cols',{'num':1}));s._sectPr.append(element('pgNumType',{'start':1}))
for name,size,color in [('Normal',10.5,INK),('Heading 1',18,RED),('Heading 2',12.5,RED),('Caption',9,MUTE)]:
 st=d.styles[name] if name in d.styles else d.styles.add_style(name,WD_STYLE_TYPE.PARAGRAPH);st.font.name=FONT;st.font.size=Pt(size);st.font.color.rgb=rgb(color);st.font.bold=name.startswith('Heading')
for h in (s.header,s.first_page_header):
 h.is_linked_to_previous=False
 for p in h.paragraphs[1:]:p._p.getparent().remove(p._p)
 p=h.paragraphs[0];p.clear();fmt(p,after=0,line=1);p.alignment=WD_ALIGN_PARAGRAPH.CENTER
 p.add_run().add_picture(str(Path(__file__).resolve().parents[1]/'proyecto-final'/'portadas'/'membrete-encabezado.jpg'),width=Inches(6.35))  # membrete oficial, igual que el anteproyecto

for f in (s.footer,s.first_page_footer):
 f.is_linked_to_previous=False
 for p in f.paragraphs[1:]:p._p.getparent().remove(p._p)
 p=f.paragraphs[0];p.clear();fmt(p,after=0,line=1);p.paragraph_format.tab_stops.add_tab_stop(Inches(6.86),WD_TAB_ALIGNMENT.RIGHT)
 run(p,'TecNM  ·  Instituto Tecnológico de Hermosillo',8,False,MUTE);run(p,'\tPÁGINA ',8,True,RED);fld=element('fldSimple',{'instr':'PAGE'});r=element('r');t=element('t');t.text='1';r.append(t);fld.append(r);p._p.append(fld)
 q=f.add_paragraph();fmt(q,after=0,before=4,line=1);q.paragraph_format.left_indent=Inches(-.82);q.paragraph_format.right_indent=Inches(-.82);q.add_run().add_picture(str(Path(__file__).resolve().parents[1]/'proyecto-final'/'portadas'/'membrete-pie.png'),width=Inches(8.5))  # franja de pie del membrete
def heading(p,level=1):
 p.style=d.styles['Heading '+str(level)];fmt(p,after=7 if level==1 else 4,before=13 if level==1 else 8,keep=True,line=1.06);fonts(p,18 if level==1 else 12.5,RED,True,False)
 if level==1:border(p)
def caption(p,table=False):
 p.style=d.styles['Caption'];fmt(p,after=4 if table else 8,before=7 if table else 0,keep=table,line=1.06);fonts(p,9.5 if table else 9,RED if table else MUTE,table,False)
 if not table:p.alignment=WD_ALIGN_PARAGRAPH.CENTER
def resize(p,maxw,maxh):
 for e in p._p.xpath('.//wp:extent'):
  w,h=int(e.get('cx')),int(e.get('cy'));scale=min(Inches(maxw)/w,Inches(maxh)/h,1.0);nw,nh=round(w*scale),round(h*scale);e.set('cx',str(nw));e.set('cy',str(nh))
  for x in p._p.xpath('.//a:xfrm/a:ext'):x.set('cx',str(nw));x.set('cy',str(nh))
for i,p in enumerate(orig):
 if p._p.getparent() is None or i in (first,last,*keep_sections):continue
 t=txt(p);r=p.runs[0] if p.runs else None
 is_h=bool(r and r.font.small_caps)
 is_sub=bool(r and r.font.italic and len(t)<135 and r.font.size and r.font.size.pt==10)
 if p._p.xpath('.//w:drawing'):
  fmt(p,after=3,before=6,keep=True,line=1);p.alignment=WD_ALIGN_PARAGRAPH.CENTER;resize(p,6.86,3.2)
 elif i==2:fmt(p,after=10,before=6,keep=True);fonts(p,23,RED,True)
 elif 3<=i<=6:fmt(p,after=4,keep=True);fonts(p,10,MUTE,i==3)
 elif i==7:fmt(p,after=9,before=5,keep=True);fonts(p,9,MUTE,False,True)
 elif is_h:heading(p)
 elif is_sub:heading(p,2)
 elif t.upper().startswith('TABLA '):caption(p,True)
 elif t.startswith(('Fig.','Figura ')) or (r and r.font.size and r.font.size.pt==8 and not re.match(r'^\[\d+\]',t)):caption(p)
 elif re.match(r'^\[\d+\]',t):fmt(p,after=5,line=1.07);fonts(p,9.3,INK);p.paragraph_format.left_indent=Pt(22);p.paragraph_format.first_line_indent=Pt(-22)
 else:
  fmt(p);fonts(p)
  if p._p.xpath('.//w:tab') and re.match(r'^(?:•|\d+[.)])',t):
   p.paragraph_format.left_indent=Pt(17);p.paragraph_format.first_line_indent=Pt(-17);p.paragraph_format.tab_stops.clear_all();p.paragraph_format.tab_stops.add_tab_stop(Pt(17))
# Place the two portrait mockups in one row; preserve both original captions.
g5=next((p for p in d.paragraphs if txt(p).startswith('Fig. G5.')),None)
g6=next((p for p in d.paragraphs if txt(p).startswith('Fig. G6.')),None)
if g5 is not None and g6 is not None:
 p5=Paragraph(g5._p.getprevious(),d._body);p6=Paragraph(g6._p.getprevious(),d._body)
 if p5._p.xpath('.//wp:inline') and p6._p.xpath('.//wp:inline'):
  for p in (p5,p6):
   for e in p._p.xpath('.//wp:extent'):
    w,h=int(e.get('cx')),int(e.get('cy'));scale=min(Inches(2.95)/w,Inches(4.45)/h);nw,nh=round(w*scale),round(h*scale);e.set('cx',str(nw));e.set('cy',str(nh))
    for x in p._p.xpath('.//a:xfrm/a:ext'):x.set('cx',str(nw));x.set('cy',str(nh))
  p5.add_run('    ')
  for r in list(p6._p.xpath('./w:r')):
   if r.xpath('.//w:drawing'):p5._p.append(r)
  p6._p.getparent().remove(p6._p)
  g5.paragraph_format.keep_with_next=True
  g6.paragraph_format.keep_with_next=False
  g5.paragraph_format.space_after=Pt(4)
# Describe the illustrations for accessible reading.
for p in d.paragraphs:
 nxt=p._p.getnext()
 if nxt is None:continue
 desc=''.join(nxt.xpath('.//w:t/text()')) if nxt.tag==qn('w:p') else ''
 for pr in p._p.xpath('.//wp:inline/wp:docPr'):
  if desc.startswith(('Fig.','Figura ')):pr.set('descr',desc)
def style_table(t,widths=None):
 n=len(t.columns);w=6.86
 if widths is None:
  weights=[]
  for j in range(n):
   vals=[len(r.cells[j].text) for r in t.rows];weights.append(max(10,min(70,sum(vals)/len(vals)*.65+max(vals)*.35)))
  if n>=5:weights=[max(22,v) for v in weights]
  widths=[w*v/sum(weights) for v in weights]
 t.autofit=False;t.alignment=WD_TABLE_ALIGNMENT.CENTER
 pr=t._tbl.tblPr
 for k in ('tblW','tblBorders','tblCellMar'):clear_tag(pr,k)
 pr.append(element('tblW',{'w':round(w*1440),'type':'dxa'}));b=element('tblBorders')
 for k in ('top','bottom','insideH','left','right','insideV'):b.append(element(k,{'val':'single' if k in ('top','bottom','insideH') else 'nil','sz':4,'color':GRID}))
 pr.append(b)
 for col,v in zip(t.columns,widths):col.width=Inches(v)
 for i,row in enumerate(t.rows):
  rp=row._tr.get_or_add_trPr()
  for k in ('cantSplit','tblHeader','trHeight'):clear_tag(rp,k)
  rp.append(element('cantSplit'))
  if i==0:rp.append(element('tblHeader'))
  for j,c in enumerate(row.cells):
   c.width=Inches(widths[j]);c.vertical_alignment=WD_CELL_VERTICAL_ALIGNMENT.CENTER;cp=c._tc.get_or_add_tcPr()
   for k in ('shd','tcMar','tcBorders'):clear_tag(cp,k)
   cp.append(element('shd',{'fill':RED if i==0 else CREAM if i%2==0 else 'FFFFFF'}))
   m=element('tcMar')
   for k in ('top','bottom','left','right'):m.append(element(k,{'w':60 if k in ('top','bottom') else 80,'type':'dxa'}))
   cp.append(m)
   for p in c.paragraphs:fmt(p,after=0,line=1.04);fonts(p,8.2 if n>=6 else 9.2,'FFFFFF' if i==0 else INK,i==0)
for t in old_tables:style_table(t)
# Ensure every original data table has a caption and a stable index entry.
names=[
('I','Correspondencia de objetivos y entregables'),('II','Escenarios acumulativos de simulación'),('III','Indicadores del piloto'),('IV','Presupuesto básico histórico'),('V','Líneas de innovación propuestas'),('VI','Impactos esperados'),('A1','Tipos de evento del portal RFID'),('B1','Supuestos de la simulación'),('C1','Escenarios de simulación de planta completa'),('C2','Sensibilidad a ubicaciones fantasma'),('C3','Efecto de FEFO en carga y montacargas'),('C4','Sensibilidad al peso de tarima'),('C5','Sensibilidad a bolsas por canal'),('C6','Sensibilidad a discrepancias en una cámara'),('C7','Sensibilidad a la carga de una cámara'),('D1','Registro de visitas a Carnes JC'),('E1','Registro de cambios del proyecto'),('F1','Cronograma original y ejecución histórica'),('F2','Replanificación de referencia'),('F3','Seguimiento PPC y PAER'),('H1','Investigación documental y decisiones de ingeniería'),('I1','Supuestos del modelo analítico'),('I2','Comparación de estrategias de conteo'),('I3','Pronóstico y alertas de caducidad'),('I4','Ejemplo de posiciones priorizadas'),('I5','Diferencias pareadas e intervalos de confianza'),('J1','Autoridad y fuentes de información'),('J2','Representación de entidades en Odoo'),('J3','Flujos de integración ERP'),('J4','Implantación por fases'),('K1','Criterios de aceptación RFID')]
assert len(old_tables)==len(names)
def para(at,text,size=10.5,bold=False,color=INK,after=5,before=0,keep=False):
 p=at.insert_paragraph_before();fmt(p,after=after,before=before,keep=keep);run(p,text,size,bold,color);return p
table_entries=[]
for t,(code,label) in zip(old_tables,names):
 prev=t._tbl.getprevious();p=Paragraph(prev,d._body) if prev is not None and prev.tag==qn('w:p') else None
 if p is None or not txt(p).upper().startswith('TABLA '):
  x=element('p');t._tbl.addprevious(x);p=Paragraph(x,d._body);run(p,'TABLA '+code+'. '+label+'.')
 caption(p,True);table_entries.append((p,'Tabla '+code+' · '+label))
# Keep figure captions attached to the correct original drawing.
figure_entries=[]
for p in list(d.paragraphs):
 t=txt(p)
 if t.startswith('Fig.'):
  m=re.match(r'Fig\. ([A-Z]?\d+)\.\s*(.*)',t)
  if m:figure_entries.append((p,'Figura '+m[1]+' · '+m[2].split('.')[0]))
 elif t.startswith('Figura') and p._p.getprevious() is not None and p._p.getprevious().xpath('.//w:drawing'):
  figure_entries.append((p,t))
# One duplicated plant figure from the annex may have a generic caption; add its label without removing text.
for p in list(d.paragraphs):
 if not p._p.xpath('.//w:drawing') or p._p.xpath('.//wp:anchor'):continue
 nxt=p._p.getnext()
 if nxt is not None and nxt.tag==qn('w:p'):
  q=Paragraph(nxt,d._body)
  if q not in [x[0] for x in figure_entries] and not txt(q).startswith(('Fig.','Figura')) and txt(q):
   if 'simulad' in txt(q).lower() or 'escenario' in txt(q).lower():
    # only add index entry for a short figure caption
    if len(txt(q))<200:figure_entries.append((q,'Figura C3 · Escenarios de planta completa'))
# Summary and glossary.
body=next(p for p in d.paragraphs if txt(p).startswith('UbicaJC: trazabilidad'))
refs=next(p for p in d.paragraphs if txt(p)=='Referencias')
def head(at,text,level=1,br=False):
 p=para(at,text);heading(p,level);p.paragraph_format.page_break_before=br;return p
def tag(at,text,br=False):
 p=para(at,text,9,True,RED,6,0,True);p.paragraph_format.page_break_before=br;return p
tag(body,'SÍNTESIS EJECUTIVA  /  01',True)
head(body,'Resumen ejecutivo visual')
para(body,'Cada tarima en su lugar.',25,True,RED,9)
para(body,'UbicaJC complementa la plataforma existente con evidencia física, conteos dirigidos y evaluación de decisiones. No sustituye Odoo ni acredita una implantación en Carnes JC.',12,False,INK,12)
kpi=d.add_table(rows=2,cols=2);body._p.addprevious(kpi._tbl);kpi.autofit=False
for c in kpi.columns:c.width=Inches(3.43)
for i,(v,l,z) in enumerate([('6','Cámaras consideradas','144 racks · 720 niveles interpretados del plano'),('39.9 → 1.5','Minutos de búsqueda al día (simulado)','Supone 90 % de cumplimiento del escaneo'),('60.7 %','Menos ubicaciones fantasma (sintético)','47.1 → 18.5/día · regla de supervisor con portal'),('4 semanas','Piloto propuesto','Medición, operación paralela y decisión')]):
 c=kpi.cell(i//2,i%2);c.width=Inches(3.43);c._tc.get_or_add_tcPr().append(element('shd',{'fill':CREAM}));p=c.paragraphs[0];fmt(p,after=3,before=8);run(p,v,27,True,RED);p=c.add_paragraph();fmt(p,after=3);run(p,l,11,True);p=c.add_paragraph();fmt(p,after=10);run(p,z,9,False,MUTE)
head(body,'La decisión propuesta',2);para(body,'Medir la incidencia de discrepancias y el tiempo de búsqueda. Probar doble confirmación y conteo dirigido. Introducir RFID UHF únicamente si supera el ensayo de aceptación; conservar el código de barras como respaldo.')
head(body,'Qué se entrega',2);para(body,'Prototipo web, puente persistente, firmware de referencia, simulaciones reproducibles, visualización 3D y evaluación financiera.')
head(body,'Qué falta demostrar',2);para(body,'Exactitud y ahorro reales, confiabilidad de lectura en frío, integración autorizada al ERP, seguridad industrial y costo total. Las cifras anteriores son simulaciones, no resultados de planta.',10.5,True,RED)
tag(body,'GUÍA DE LECTURA  /  04',True);head(body,'Glosario y abreviaturas')
for a,b in [('RFID','Identificación por radiofrecuencia.'),('HF / UHF','Alta / ultra alta frecuencia. HF demostrativo; UHF industrial propuesto.'),('Master / SSCC','Identificador de tarima / código seriado GS1; equivalencia no comprobada.'),('EPCIS','Estándar GS1 de eventos de visibilidad.'),('ERP / WMS','Planificación de recursos empresariales / gestión de almacenes.'),('FEFO','Primero en caducar, primero en salir.'),('KPI','Indicador clave de desempeño.'),('Ubicación fantasma','Discrepancia entre registro y existencia física.'),('Conteo cíclico','Verificación periódica de grupos de ubicaciones.'),('IA / Isolation Forest','Inteligencia artificial / detección de anomalías no supervisada.'),('SQLite / WAL','Base de datos local / registro de escritura anticipada.'),('SSE / API','Server-Sent Events / interfaz de programación.'),('PPC / PAER','Plan completado / acciones realizadas respecto a comprometidas.'),('PDCA / 8D','Planear, hacer, verificar, actuar / ocho disciplinas.'),('OT / TRL','Tecnología operacional / nivel de madurez tecnológica.')]:
 p=para(body,'',after=6);run(p,a+'  ·  ',10.5,True,RED);run(p,b,10.5)
body.paragraph_format.page_break_before=True
# Original technical diagrams. All values and claims derive from the validated repository model.
C=lambda x:'#'+x
plt.rcParams.update({'font.family':'DejaVu Sans','font.size':10,'text.color':C(INK)})
def canvas(h):
 f,a=plt.subplots(figsize=(10.5,h),dpi=200);a.set(xlim=(0,10.5),ylim=(0,h));a.axis('off');f.subplots_adjust(0,0,1,1);return f,a
def box(a,x,y,w,h,title,sub='',hot=False):
 a.add_patch(FancyBboxPatch((x,y),w,h,boxstyle='round,pad=.02,rounding_size=.06',fc=C(RED if hot else CREAM),ec=C(RED if hot else GRID),lw=1.2))
 a.text(x+w/2,y+h*(.66 if sub else .5),title,ha='center',va='center',weight='bold',fontsize=10,color='white' if hot else C(INK))
 if sub:a.text(x+w/2,y+h*.25,sub,ha='center',va='center',fontsize=8.5,color='white' if hot else C(MUTE))
def arrow(a,x,y,X,Y,dash=False):a.add_patch(FancyArrowPatch((x,y),(X,Y),arrowstyle='-|>',mutation_scale=11,lw=1.2,color=C(MUTE),linestyle='--' if dash else '-'))
def save(f,n):f.savefig(FIG/n,facecolor='white');plt.close(f)
f,a=canvas(3.25)
for x,t,z,hot in [(.1,'LECTURA RFID','Cruces, puerta,\ntemperatura',False),(2.75,'PUENTE LOCAL','Validación · SQLite\nAPI / SSE',True),(5.4,'UBICAJC','Inventario sintético\nConteos y alertas',False),(8.05,'SUPERVISOR','Revisión física\nAutorización',False)]:box(a,x,1.92,2.35,1.05,t,z,hot)
for x in (2.45,5.1,7.75):arrow(a,x,2.44,x+.3,2.44)
box(a,.4,.3,3.0,.9,'ANALÍTICA EXPERIMENTAL','Regla · IA · SimPy');box(a,3.75,.3,3.1,.9,'PLATAFORMA VIGENTE','Autoridad por acordar');box(a,7.2,.3,2.85,.9,'ODOO','Conexión no ejecutada')
arrow(a,6.5,1.92,5.4,1.2,True);arrow(a,6.85,.75,7.2,.75,True);arrow(a,3.75,.75,3.4,.75,True)
a.text(.1,.06,'Doble escaneo confirma identidad y posición en la aplicación. Discontinua: integración propuesta.',fontsize=8,color=C(MUTE));save(f,'arquitectura.png')
# Engineering concept: two sensing zones, not a claim of installed equipment.
f,a=canvas(4.15)
a.add_patch(Rectangle((.2,1.25),10.1,2.4,facecolor='#F8F5F1',edgecolor=C(GRID)))
a.add_patch(Rectangle((5.1,1.25),5.2,2.4,facecolor='#E9E3DB',edgecolor='none'))
a.text(.45,3.42,'EXTERIOR',weight='bold',color=C(MUTE),fontsize=10)
a.text(9.95,3.42,'CÁMARA FRIGORÍFICA',weight='bold',color=C(MUTE),fontsize=10,ha='right')
# doorway/cross-section and conceptual sensing fields
a.plot([5.1,5.1],[1.25,1.78],lw=7,color='#A39A90',solid_capstyle='butt');a.plot([5.1,5.1],[3.08,3.65],lw=7,color='#A39A90',solid_capstyle='butt')
for x,zone in [(3.55,'A'),(6.65,'B')]:
 a.add_patch(Rectangle((x-.63,1.47),1.26,1.92,facecolor=C(RED),alpha=.08,edgecolor=C(RED),linestyle='--',lw=1.2))
 a.add_patch(Rectangle((x-.23,3.04),.46,.27,facecolor=C(RED),edgecolor='none'))
 for r in [.45,.75,1.05]:a.add_patch(Arc((x,3.0),r,r,theta1=205,theta2=335,edgecolor=C(RED),lw=1.2,alpha=.8))
 a.text(x,1.61,'ZONA '+zone,ha='center',fontsize=10,weight='bold',color=C(RED))
# pallet visual, drawn in orthographic top view, plus barcode/tag on exterior
a.add_patch(Rectangle((.8,2.0),1.46,.88,facecolor='#B7A391',edgecolor='#786553',lw=1.1))
for x in [.88,1.34,1.8]:
 for y in [2.08,2.48]:a.add_patch(Rectangle((x,y),.37,.32,facecolor='#DCCBB5',edgecolor='#9B8771',lw=.7))
a.add_patch(Rectangle((2.02,2.48),.19,.15,facecolor='white',edgecolor=C(RED),lw=1.1))
a.text(1.52,1.83,'Tarima + etiqueta exterior',ha='center',fontsize=8.3,color=C(MUTE))
arrow(a,2.55,2.48,8.9,2.48)
a.text(8.9,2.65,'Entrada A → B',ha='right',fontsize=9.4,weight='bold',color=C(RED))
arrow(a,8.9,2.06,7.35,2.06);a.text(8.9,1.89,'Salida B → A',ha='right',fontsize=8.6,color=C(MUTE))
a.text(5.1,3.82,'CORTINA / UMBRAL DE PASO',ha='center',fontsize=9.5,weight='bold',color=C(RED))
box(a,.2,.22,4.9,.78,'Lecturas incompletas o ambiguas','Revisión física · sin ajuste automático')
box(a,5.4,.22,4.9,.78,'Orden de paso consistente','Evidencia de cruce · confirmar rack por escaneo',True)
a.text(.2,.035,'Esquema de principio; cobertura, separación, montaje y seguridad pendientes de ensayo.',fontsize=8.3,color=C(MUTE));save(f,'portal.png')
f,ax=plt.subplots(1,2,figsize=(10.5,3.3),dpi=200)
for a,l,v,title in [(ax[0],['Referencia','+ Escáner','+ UbicaJC','+ RFID'],[39.9,38.5,4.7,1.5],'Búsqueda · min/día'),(ax[1],['Azar','Regla','Regla + RFID','IA','IA + RFID'],[47.1,28.1,18.5,30.2,20.5],'Fantasmas · por día')]:
 a.barh(l,v,color=[C(RED) if x==min(v) else '#BDAAA3' for x in v],height=.55);a.invert_yaxis();a.set_xlim(0,max(v)*1.23);a.set_title(title,loc='left',weight='bold');a.spines[['top','right','left']].set_visible(False);a.grid(axis='x',alpha=.22);a.set_axisbelow(True)
 for i,x in enumerate(v):a.text(x+.5,i,str(x),va='center',weight='bold',fontsize=9)
f.subplots_adjust(left=.14,right=.98,bottom=.12,top=.84,wspace=.7);save(f,'resultados.png')
f,a=canvas(2.5)
for y,title,labels in [(1.4,'REFERENCIA\nMODELADA',['Registrar ubicación','Consultar registro','Buscar tarima','Verificar diferencia']),(.34,'PROPUESTA\nUBICAJC',['Escanear master\ny posición','Registrar cruce\nRFID','Priorizar conteo\npor riesgo','Conciliar con\nsupervisor'])]:
 a.text(.05,y+.36,title,weight='bold',fontsize=9,color=C(RED),va='center')
 for j,l in enumerate(labels):
  x=1.8+2.17*j;box(a,x,y,1.94,.72,l,hot=y<1 and j==3)
  if j<3:arrow(a,x+1.94,y+.36,x+2.17,y+.36)
a.text(.05,.07,'Flujo conceptual, no auditoría de la plataforma vigente.',fontsize=8.5,color=C(MUTE));save(f,'flujo.png')
f,a=canvas(2.65)
for j in range(4):a.text(4.1+(j+.5)*1.5,2.37,'SEM '+str(j+1),ha='center',weight='bold',fontsize=10,color=C(MUTE))
for i,l in enumerate(['Línea base y metas','Instalación y capacitación','Operación en paralelo','Análisis y decisión']):
 y=1.93-i*.48;a.text(.1,y,l,va='center',fontsize=10,weight='bold');a.add_patch(FancyBboxPatch((4.1+i*1.5,y-.15),1.35,.3,boxstyle='round,pad=.01',fc=C(RED),ec='none'))
a.text(.1,.08,'Hitos: autorización → ensayo técnico → indicadores → escalar, ajustar o detener.',fontsize=8.4,color=C(MUTE));save(f,'piloto.png')
# Extract the sensitivity grid directly from the versioned result, avoiding
# a second manually maintained numerical dataset.
source=Path('proyecto-final/simulacion/resultados_planta.md').read_text(encoding='utf-8')
block=source.split('## Sensibilidad: ubicaciones fantasma',1)[1].split('## ',1)[0]
rows=[]
for l in block.splitlines():
 if re.match(r'^\|\s*\d+\s*\|',l):
  rows.append([float(v.strip()) for v in l.strip().strip('|').split('|')])
assert len(rows)==7,rows
x=[r[0] for r in rows]
f,axs=plt.subplots(1,2,figsize=(10.5,3.65),dpi=220)
for a,cols,title,ylabel in [(axs[0],[1,2,3],'Tiempo de búsqueda','min / día'),(axs[1],[4,5,6],'Tiempo de carga con FEFO*','min / camión')]:
 for j,(col,label,color,marker) in enumerate(zip(cols,['Referencia','UbicaJC','UbicaJC + RFID'],['#70645E','#B58E79','#A51A2D'],['o','s','D'])):
  a.plot(x,[r[col] for r in rows],color=color,marker=marker,ms=4,lw=1.8,label=label)
 a.set_title(title,loc='left',weight='bold',fontsize=11);a.set_ylabel(ylabel,fontsize=8.5)
 a.set_xlabel('Discrepancias supuestas por salida (%)',fontsize=8.5);a.set_xticks(x);a.tick_params(labelsize=8)
 a.grid(axis='y',alpha=.23);a.spines[['top','right']].set_visible(False)
axs[1].axvspan(8,10,color='#A51A2D',alpha=.07);axs[1].axvspan(12,15,color='#B58E79',alpha=.09)
axs[0].legend(loc='upper left',frameon=False,fontsize=8)
f.subplots_adjust(left=.08,right=.975,bottom=.2,top=.84,wspace=.37)
f.text(.08,.035,'* FEFO en las alternativas UbicaJC; referencia modelada por cercanía. No son datos medidos.',fontsize=8,color=C(MUTE))
save(f,'sensibilidad.png')
def figure(at,name,code,title):
 p=at.insert_paragraph_before();fmt(p,after=3,before=5,keep=True,line=1);p.alignment=WD_ALIGN_PARAGRAPH.CENTER;p.add_run().add_picture(str(FIG/name),width=Inches(6.72))
 q=para(at,'Fig. '+code+'. '+title+' Fuente: elaboración propia.',9,False,MUTE,7);caption(q);figure_entries.append((q,'Figura '+code+' · '+title))
def newtable(at,code,title,rows,widths):
 p=para(at,'TABLA '+code+'. '+title+'.');caption(p,True);t=d.add_table(rows=len(rows),cols=len(rows[0]));at._p.addprevious(t._tbl)
 for i,row in enumerate(rows):
  for j,val in enumerate(row):t.cell(i,j).text=val
 style_table(t,widths);table_entries.append((p,'Tabla '+code+' · '+title));return t
head(refs,'VIII. Síntesis técnica y ruta de decisión',br=True)
head(refs,'Arquitectura y evidencia física',2);para(refs,'El diseño desacopla adquisición de eventos, validación, persistencia y revisión de discrepancias. La plataforma vigente y el ERP se integrarán mediante una autoridad de escritura acordada.')
figure(refs,'arquitectura.png','4','Arquitectura funcional del demostrador e interfaces propuestas.')
figure(refs,'portal.png','5','Secuencia conceptual de lectura y conciliación RFID.')
para(refs,'Control crítico: un cruce no confirma un rack. Si la dirección o el identificador son ambiguos, se genera revisión física.',10,True,RED)
head(refs,'Comparación experimental y alternativas',2);para(refs,'El modelo de planta estima tiempos; el modelo de conteos compara estrategias con igual presupuesto de verificaciones. Son experimentos sintéticos independientes.')
figure(refs,'resultados.png','6','Comparación de escenarios de planta y estrategias de conteo (simulados).')
figure(refs,'sensibilidad.png','7','Sensibilidad de la búsqueda y carga ante la incidencia supuesta de discrepancias; 7 puntos simulados.')
para(refs,'Las alternativas de trazabilidad reducen búsquedas en los siete puntos. La carga con FEFO cruza la referencia entre 8 y 10% con RFID y entre 12 y 15% sin portal. Estos cruces son operativos, no financieros ni umbrales medidos.',10,False,INK)
newtable(refs,'VII','Comparación de alternativas de implementación',[['Alternativa','Ventaja propuesta','Límite / condición'],['Código de barras + doble confirmación','Reutiliza lectores; confirma identidad y posición.','Medir disciplina de registro y ciclo.'],['Regla de supervisor + RFID','Mejor resultado de fantasmas en el experimento.','Lectura industrial y dirección por validar.'],['Isolation Forest + RFID','Segunda opinión para anomalías.','No supera a la regla en esta evaluación circular.'],['Integración a plataforma vigente','Evita duplicar registros.','Autoridad, seguridad, API y permisos por acordar.']],[1.8,2.35,2.71])
para(refs,'FEFO: con 15% de fantasmas, la carga simulada con RFID es 18.9 min sin FEFO y 24.8 con FEFO; referencia 28.2. No se recomienda omitir la política de Calidad; reducir búsqueda no equivale a ahorro neto de montacargas.')
figure(refs,'flujo.png','8','Flujo conceptual de localización y conteo dirigido.')
head(refs,'Piloto y control de riesgos',2)
figure(refs,'piloto.png','9','Programación propuesta del piloto posterior a autorización.')
newtable(refs,'VIII','Matriz de riesgos propuesta',[['Riesgo','Prioridad','Mitigación y evidencia de cierre'],['Dirección RFID incierta','Alta','Dos zonas; 200 pasadas por condición, revisión y respaldo de código de barras.'],['Sin línea base real','Alta','Auditoría y cronometraje estratificados; incertidumbre.'],['Duplicación ERP o pérdida de eventos','Alta','Autoridad única, idempotencia, reinicios y conciliación.'],['Sobrecarga o exposición al frío','Alta','Medir ciclo total y ergonomía; capacitación con Logística y RH.'],['Costo no recuperable','Alta','Cotización completa y beneficio monetizable validado.'],['Seguridad OT y difusión','Alta','Permisos, acceso mínimo, segmentación y respaldo.']],[2.05,.8,4.01])
para(refs,'Escalar solo con aceptación técnica, seguridad y beneficio comprobado; ajustar o detener si no se cumplen los umbrales. Prioridades propuestas, no aprobadas por la empresa.')
head(refs,'Ficha técnica y trazabilidad de entregables',2)
newtable(refs,'IX','Componentes y madurez',[['Componente','Función / evidencia disponible','Pendiente industrial'],['ESP32 + MFRC522 (HF)','Firmware de referencia; lectura, puerta y temperatura.','Alcance corto; no acredita lectura de tarimas.'],['Portal UHF de dos zonas','Gateway y dirección; eventos simulados.','Cotizar, instalar y medir frío, metal y condensación.'],['Puente Python + SQLite','Persistencia, deduplicación, API y SSE.','Autenticación, cifrado, recuperación y supervisión.'],['Prototipo web','Mapa, movimientos, alertas y conteos sintéticos.','Inventario multiusuario y ERP real.'],['SimPy + analítica','Experimentos y sensibilidad.','Calibración y evaluación de campo.']],[1.65,2.7,2.51])
newtable(refs,'X','Matriz de verificación y próximos hitos',[['Objetivo','Evidencia disponible','Verificación pendiente'],['Diagnóstico y alcance','Visitas y mapa de proceso','Línea base y aprobación'],['Codificación y trazabilidad','Demo y casos de discrepancia','Validar plazas y códigos'],['RFID y continuidad','Puente, firmware compilado y simulador','Ensayo físico y seguridad OT'],['Simulación y analítica','Resultados y comparación de referencia','Datos reales'],['Viabilidad y gestión','Costos, criterios y plan editable','Cotizaciones, PPC/PAER y aceptación']],[1.75,2.45,2.66])
para(refs,'La matriz resume evidencia y pendientes; no certifica cumplimiento histórico.')
# Retain the existing cover. Minimalist closing page, derived from approved palette.
back=orig[last];bg=FIG/'marfil.png';Image.new('RGB',(16,16),(243,239,233)).save(bg)
rid,_=d.part.get_or_add_image(str(bg));back._p.xpath('.//a:blip')[0].set(qn('r:embed'),rid)
bs=d.sections[-1];bs.top_margin=Inches(.65);bs.bottom_margin=Inches(.65);bs.left_margin=Inches(.85);bs.right_margin=Inches(.85)
for t,size,bold,color,before in [('UbicaJC',47,True,RED,283),('Tradición trazable: cada tarima en su lugar.',13,False,INK,0),('JÓVENES IMPULSANDO LA INDUSTRIA  /  2026',8,True,MUTE,16)]:
 p=d.add_paragraph();fmt(p,after=5,before=before,line=1);p.alignment=WD_ALIGN_PARAGRAPH.CENTER;run(p,t,size,bold,color)
# Fix verified source links and generate indexes with actual page destinations.
for old,new in [('https://www.odoo.com/documentation/19.0/developer/misc/api/odoo.html','https://www.odoo.com/documentation/19.0/developer/reference/external_api.html'),('https://www.gs1.org/docs/traceability/GS1_Global_Meat_and_Poultry_Guideline_Part1_The_GS1_System.pdf','https://ref.gs1.org/guidelines/meat-poultry-traceability/')]:
 for rel in d.part.rels.values():
  if rel.is_external and rel.target_ref==old:rel._target=new
 for e in d._element.xpath('.//w:t'):
  if e.text and old in e.text:e.text=e.text.replace(old,new)
index_at=next(p for p in d.paragraphs if txt(p)=='SÍNTESIS EJECUTIVA  /  01')
head_entries=[(p,txt(p)) for p in d.paragraphs if p.style and p.style.name=='Heading 1']
# Document order, not construction order.
order={p._p:i for i,p in enumerate(d.paragraphs)}
figure_entries=sorted({p._p:(p,l) for p,l in figure_entries}.values(),key=lambda v:order.get(v[0]._p,99999))
table_entries=sorted(table_entries,key=lambda v:order.get(v[0]._p,99999))
idx=[]
def index_group(title,entries,br=True,spacing=5):
 tag(index_at,'GUÍA DE LECTURA',br);p=para(index_at,title,25,True,RED,12,0,True)
 for target,label in entries:
  num=1000+len(idx);anchor='uj_index_'+str(num)
  target._p.insert(1 if target._p.pPr is not None else 0,element('bookmarkStart',{'id':num,'name':anchor}));target._p.append(element('bookmarkEnd',{'id':num}))
  p=index_at.insert_paragraph_before();fmt(p,after=spacing,line=1.04);p.paragraph_format.tab_stops.add_tab_stop(Inches(6.86),WD_TAB_ALIGNMENT.RIGHT,WD_TAB_LEADER.DOTS)
  h=element('hyperlink',{'anchor':anchor,'history':1});r=element('r');pr=element('rPr');pr.append(element('rFonts',{'ascii':FONT,'hAnsi':FONT}));pr.append(element('color',{'val':INK}));pr.append(element('sz',{'val':19}));r.append(pr);x=element('t');x.text=label if len(label)<82 else label[:79]+'…';r.append(x);h.append(r);p._p.append(h);run(p,'\t00',9.5,True,RED);idx.append(p)
index_group('Contenido',[(p,l) for p,l in head_entries if not l.startswith('Anexo')],True,7)
index_group('Índice de anexos',[(p,l) for p,l in head_entries if l.startswith('Anexo')],False,5)
index_group('Lista de figuras',figure_entries,True,6)
index_group('Lista de tablas',table_entries,True,3)
# Verify source preservation, with only the two explicitly corrected reference URLs allowed.
after=collections.Counter(txt(p) for p in d.paragraphs if txt(p))
missing=[t for t,n in original_texts.items() if after[t]<n and 'https://' not in t]
assert not missing, missing[:5]
after_cells=collections.Counter(c.text for t in d.tables for row in t.rows for c in row.cells)
assert all(after_cells[t]>=n for t,n in original_cells.items())
d.core_properties.title='UbicaJC — Reporte técnico integral'
doc=OUT/'UbicaJC_Reporte_Integral.docx';pdf=OUT/'UbicaJC_Reporte_Integral.pdf'
def convert():
 with tempfile.TemporaryDirectory() as p:
  subprocess.run(['soffice','-env:UserInstallation=file://'+p,'--headless','--convert-to','pdf','--outdir',str(OUT),str(doc)],check=True)
d.save(doc);convert()
with fitz.open(pdf) as f:
 # hyperlinks are emitted on the front pages, in reading order; ignore external links.
 links=[]
 for i in range(min(9,len(f))):
  if i>0:
   page=f[i]
   for l in sorted(page.get_links(),key=lambda l:(l['from'].y0,l['from'].x0)):
    if l.get('kind')==fitz.LINK_GOTO and l.get('page',-1)>i:links.append(l)
 assert len(links)==len(idx),(len(links),len(idx))
 for p,l in zip(idx,links):p.runs[-1].text='\t'+str(l['page'])
d.save(doc);convert()
with fitz.open(pdf) as f:
 text='\n'.join(p.get_text() for p in f)
 assert len(re.findall(r'(?m)^\s*\[\d+\]',text))>=29
 assert '18.5' in text and '60.7' in text and 'Anexo K' in text
 pages=len(f)
 print('Páginas:',pages,'tablas:',len(table_entries),'figuras:',len(figure_entries),'índice:',len(idx))
 (OUT/'CONTROL-EDITORIAL.json').write_text(json.dumps({'pages':pages,'original_data_tables':len(old_tables),'indexed_tables':len(table_entries),'indexed_figures':len(figure_entries),'navigation_entries':len(idx),'preserved_paragraphs':sum(original_texts.values()),'preserved_cells':sum(original_cells.values())},ensure_ascii=False,indent=2))
