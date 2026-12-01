// Pruebas de interfaz contra el puente local, con datos sintéticos.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdir, readFile } from 'node:fs/promises';
const { chromium } = createRequire(import.meta.url)('playwright');
const base = process.env.UBICA_URL || 'http://127.0.0.1:8080';
let browser;
before(async () => { browser = await chromium.launch(); await mkdir('capturas-qa', { recursive: true }); });
after(async () => { await browser?.close(); });
async function open(path, width=1440, height=900) {
  const context = await browser.newContext({ viewport: {width,height}, acceptDownloads:true });
  await context.route('**/*', r => r.request().url().startsWith(base+'/') ? r.continue() : r.abort());
  const page = await context.newPage(), errors=[];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(base+'/prototipo/'+path);
  if(path==='demo.html') await login(page);
  return {context,page,errors};
}
async function login(page){await page.fill('#login-user','ADMIN');await page.fill('#login-pass','ITH');await page.locator('#login-form button[type=submit]').click();await page.locator('#protected-app').waitFor({state:'visible'});}
const state = page => page.evaluate(() => JSON.parse(localStorage.getItem('ubicajc-demo')));
test('inventario: mapa, 720 niveles, navegación y ausencia de errores', async () => {
  const {context,page,errors}=await open('demo.html');
  try {
    await page.waitForFunction(() => JSON.parse(localStorage.getItem('ubicajc-demo')||'null')?.v===7);
    const s=await state(page);
    assert.equal(Object.keys(s.pos).length,720);
    for(let i=1;i<=4;i++) assert.match(s.pallets['MST-26-90000'+i].loc,/^C3A-/);
    for(const id of ['put','find','out','move','count','log','kpi','map']){
      await page.locator('#tb-'+id).click();
      assert.equal(await page.locator('#tab-'+id).isVisible(),true);
    }
    assert.equal(await page.locator('body').innerText().then(x=>x.includes('function drawSearchChart')),false);
    await page.screenshot({path:'capturas-qa/mapa-escritorio.png',fullPage:true});
    assert.deepEqual(errors,[]);
  } finally { await context.close(); }
});
test('RFID: dirección ambigua no altera inventario; salida confirmada crea verificación', async () => {
  const {context,page,errors}=await open('demo.html');
  try {
    await page.waitForFunction(() => !document.getElementById('portal').hidden);
    await page.waitForFunction(() => !!localStorage.getItem('ubicajc-demo'));
    const a=await state(page), m='MST-26-900001', loc=a.pallets[m].loc;
    const common={v:1,tipo:'paso',dispositivo:'qa-rfid',camara:'C3A',arranque:20261130,tag:'04A1B2C3'};
    const send=async e=>{ const r=await page.request.post(base+'/api/eventos',{data:{...common,...e}}); assert.ok(r.ok(),await r.text()); };
    await send({seq:1,dir:'desconocida',antenas:2});
    await page.waitForFunction(() => document.getElementById('portal').innerText.includes('Dirección sin confirmar'));
    await page.waitForFunction(n => JSON.parse(localStorage.getItem('ubicajc-demo')).moves.length>n,a.moves.length);
    const b=await state(page); assert.deepEqual(b.pallets[m],a.pallets[m]); assert.equal(b.tasks.length,a.tasks.length);
    await send({seq:2,dir:'salida',antenas:2});
    await page.waitForFunction(() => document.getElementById('portal').innerText.includes('salida SIN SURTIDO'));
    await page.waitForFunction(k => !!JSON.parse(localStorage.getItem('ubicajc-demo')).pos[k].chk,loc);
    const c=await state(page); assert.equal(c.pallets[m].loc,loc); assert.ok(c.tasks.some(t=>t.m===m&&t.st==='open'));
    await page.locator('#tb-count').click();
    await page.screenshot({path:'capturas-qa/verificacion-rfid.png',fullPage:true});
    assert.deepEqual(errors,[]);
  } finally { await context.close(); }
});
test('decisiones: 7 escenarios, retorno económico, exportación y vista móvil', async () => {
  const {context,page,errors}=await open('decisiones.html',390,844);
  try {
    assert.equal(await page.locator('#ghost option').count(),7);
    await page.selectOption('#ghost','5');
    assert.match(await page.locator('#opstatus').innerText(),/aumenta el tiempo de carga/);
    await page.selectOption('#ghost','15');
    await page.fill('#loss','-100');
    assert.equal(await page.locator('#export').isDisabled(),true);
    assert.equal(await page.locator('#loss').getAttribute('aria-invalid'),'true');
    await page.fill('#loss','5000');
    assert.equal(await page.locator('#export').isEnabled(),true);
    assert.match(await page.locator('#finmetrics').innerText(),/3\.9 meses/);
    const [download]=await Promise.all([page.waitForEvent('download'),page.locator('#export').click()]);
    const csv=await readFile(await download.path(),'utf8');
    assert.match(csv,/SIMULADO/); assert.match(csv,/"beneficio_neto_mes_mxn","4000"/);
    await page.locator('#reset').click();
    assert.match(await page.locator('#finstatus').innerText(),/No hay recuperación/);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'desbordamiento horizontal');
    await page.screenshot({path:'capturas-qa/decisiones-movil.png',fullPage:true});
    await page.setViewportSize({width:1440,height:900});
    await page.screenshot({path:'capturas-qa/decisiones-escritorio.png',fullPage:true});
    assert.deepEqual(errors,[]);
  } finally { await context.close(); }
});

test('centro ejecutivo: offline, casos RFID, sensibilidad, tema y recorrido', async () => {
  const context=await browser.newContext({viewport:{width:1440,height:1000},reducedMotion:'reduce'});
  const page=await context.newPage(),errors=[],external=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{if(!/^(file|data|blob):/.test(r.url()))external.push(r.url())});
  try{
    const {pathToFileURL}=await import('node:url');
    const {resolve}=await import('node:path');
    await page.goto(pathToFileURL(resolve('entrega/inicio.html')).href);
    await login(page);
    await page.locator('#ghost').selectOption('5');
    assert.match(await page.locator('#decision').innerText(),/aumentar el tiempo de carga/);
    await page.locator('#ghost').selectOption('30');
    assert.match(await page.locator('#decision').innerText(),/Menor tiempo de carga/);
    await page.locator('[data-case=ambigua]').click();
    await page.waitForFunction(()=>document.getElementById('event').textContent.includes('Dirección desconocida'));
    assert.match(await page.locator('#event').innerText(),/No se autoriza/);
    await page.locator('#theme').click();
    assert.equal(await page.locator('html').getAttribute('data-theme'),'dark');
    await page.locator('#theme').click();
    await page.locator('#tour-start').click();
    assert.match(await page.locator('#tour-step').innerText(),/1 \/ 5/);
    await page.locator('#tour-next').click();
    assert.match(await page.locator('#tour-step').innerText(),/2 \/ 5/);
    await page.locator('#tour-stop').click();
    assert.equal(await page.locator('#tour').isVisible(),false);
    await page.locator('#ghost').selectOption('15');
    await page.evaluate(()=>window.scrollTo(0,0));
    await page.screenshot({path:'capturas-qa/centro-ejecutivo.png',fullPage:true});
    assert.ok(await page.locator('#planta img').evaluate(img=>img.complete&&img.naturalWidth>0),'render 3D no cargó');
    await page.setViewportSize({width:390,height:844});
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'desbordamiento móvil');
    await page.screenshot({path:'capturas-qa/centro-movil.png',fullPage:true});
    assert.deepEqual(external,[]);assert.deepEqual(errors,[]);
  }finally{await context.close()}
});

test('operador: inicio por tareas, búsqueda directa y práctica separada', async () => {
  const {context,page,errors}=await open('demo.html',390,844);
  try {
    await page.waitForFunction(()=>!!localStorage.getItem('ubicajc-demo'));
    assert.ok(await page.locator('#tab-home').isVisible());
    assert.equal(await page.locator('.operation-card').count(),6);
    await page.fill('#home-q','MST-26-900001');
    await page.locator('#home-q').press('Enter');
    assert.ok(await page.locator('#tab-find').isVisible());
    assert.equal(await page.locator('#q').inputValue(),'MST-26-900001');
    await page.locator('#tb-put').click();
    assert.equal(await page.locator('[data-act=put-sim-master]').isVisible(),false);
    await page.locator('.operator-settings summary').click();
    await page.locator('#training-btn').click();
    assert.ok(await page.locator('[data-act=put-sim-master]').isVisible());
    await page.locator('#training-btn').click();
    assert.equal(await page.locator('[data-act=put-sim-master]').isVisible(),false);
    await page.locator('.operator-settings summary').click();
    await page.locator('#tb-home').click();
    assert.ok(await page.locator('#tab-home').isVisible());
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'desbordamiento móvil');
    await page.screenshot({path:'capturas-qa/operador-movil.png',fullPage:true});
    await page.setViewportSize({width:1440,height:900});
    await page.screenshot({path:'capturas-qa/operador-escritorio.png',fullPage:true});
    assert.deepEqual(errors,[]);
  } finally {await context.close()}
});
test('operador: una baja exige confirmación y conserva inventario al cancelar', async () => {
  const {context,page,errors}=await open('demo.html');
  try {
    await page.waitForFunction(()=>!!localStorage.getItem('ubicajc-demo'));
    await page.selectOption('#user-sel','Supervisor');
    await page.locator('#tb-count').click();
    const action=page.locator('[data-act=task-missing]').first();
    assert.ok(await action.isVisible());
    const id=await action.getAttribute('data-id');
    const before=(await state(page)).tasks.find(t=>t.id===id);
    await action.click();
    await page.getByRole('button',{name:'Cancelar',exact:true}).last().click();
    const after=await state(page);
    assert.equal(after.tasks.find(t=>t.id===id).st,'open');
    assert.equal(after.pos[before.key].m,before.m);
    assert.deepEqual(errors,[]);
  }finally{await context.close()}
});

test('operador: escaneo real por teclado, bloqueo de ubicación ocupada y acomodo confirmado', async()=>{
  const {context,page,errors}=await open('demo.html');
  try{
    await page.waitForFunction(()=>!!localStorage.getItem('ubicajc-demo'));
    const initial=await state(page), master=initial.pending[0];
    assert.ok(master,'se requiere tarima pendiente de la semilla');
    await page.locator('#tb-put').click();
    await page.fill('#put-master',master);
    await page.locator('#put-master').press('Enter');
    await page.waitForFunction(()=>!!document.getElementById('put-loc'));
    const suggested=await page.locator('#put-loc').getAttribute('placeholder');
    const occupied=Object.keys(initial.pos).find(k=>k.split('-')[0]===suggested.split('-')[0]&&initial.pos[k].m&&!initial.pos[k].chk);
    assert.ok(occupied);
    await page.fill('#put-loc',occupied);
    await page.locator('#put-loc').press('Enter');
    assert.match(await page.locator('#put-msg-loc').innerText(),/Posición ocupada/);
    await page.waitForFunction(k=>JSON.parse(localStorage.getItem('ubicajc-demo')).pos[k].m!==null,occupied);
    const blocked=await state(page);
    assert.equal(blocked.pos[occupied].m,initial.pos[occupied].m);
    assert.ok(blocked.pending.includes(master));
    await page.fill('#put-loc',suggested);
    await page.locator('#put-loc').press('Enter');
    await page.waitForFunction(({m,k})=>JSON.parse(localStorage.getItem('ubicajc-demo')).pos[k].m===m,{m:master,k:suggested});
    const done=await state(page);
    assert.equal(done.pallets[master].loc,suggested);
    assert.ok(!done.pending.includes(master));
    assert.ok(done.moves.some(m=>m.m===master&&m.type==='ACOMODO'));
    assert.deepEqual(errors,[]);
  }finally{await context.close()}
});

test('aprendizaje interactivo: retroalimentación y ayuda contextual sin alterar inventario',async()=>{
 const {context,page,errors}=await open('demo.html');
 try{
  await page.waitForFunction(()=>!!localStorage.getItem('ubicajc-demo'));
  const initial=await state(page);
  await page.locator('#lesson summary').click();
  await page.locator('[data-act=lesson-answer][data-i="1"]').click();
  assert.match(await page.locator('.lesson-feedback').innerText(),/Revisa/);
  await page.locator('[data-act=lesson-next]').click();
  for(const i of [1,0,1]){
   await page.locator('[data-act=lesson-answer][data-i="'+i+'"]').click();
   assert.match(await page.locator('.lesson-feedback').innerText(),/Correcto/);
   await page.locator('[data-act=lesson-next]').click();
  }
  assert.match(await page.locator('#lesson-body').innerText(),/3 de 4/);
  const end=await state(page);assert.deepEqual(end.pos,initial.pos);assert.deepEqual(end.pallets,initial.pallets);assert.deepEqual(end.moves,initial.moves);
  await page.locator('#tb-put').click();await page.locator('#task-help summary').click();
  assert.match(await page.locator('#task-help-body').innerText(),/etiqueta master/);
  await page.screenshot({path:'capturas-qa/operador-ayuda.png',fullPage:true});
  assert.deepEqual(errors,[]);
 }finally{await context.close()}
});

test('operación: orden activa no se sustituye, ausencia reportable sin práctica',async()=>{
 const {context,page,errors}=await open('demo.html');
 try{
  await page.waitForFunction(()=>!!localStorage.getItem('ubicajc-demo'));
  await page.locator('#tb-out').click();
  await page.locator('form[data-form=out-new] button[type=submit]').click();
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('ubicajc-demo')).ui.out?.lines.length>0);
  const first=(await state(page)).ui.out;
  await page.locator('form[data-form=out-new] button[type=submit]').click();
  assert.equal((await state(page)).ui.out.id,first.id);
  await page.locator('[data-act=out-missing-ask]').click();
  await page.getByRole('button',{name:'Reportar No encontrado',exact:true}).last().click();
  await page.waitForFunction(m=>JSON.parse(localStorage.getItem('ubicajc-demo')).tasks.some(t=>t.m===m&&t.st==='open'),first.lines[0].m);
  assert.equal((await state(page)).ui.out.id,first.id);
  assert.deepEqual(errors,[]);
 }finally{await context.close()}
});
test('rendimiento local: búsqueda exacta y tiempos de consulta con inventario sintético',async()=>{
 const {context,page,errors}=await open('demo.html');
 try {
  await page.waitForFunction(()=>!!localStorage.getItem('ubicajc-demo'));
  const times=[];
  for(let i=0;i<20;i++){
   const t=await page.evaluate(()=>{
    const el=document.getElementById('home-q'),start=performance.now();el.value='MST-26-900001';el.form.requestSubmit();
    return performance.now()-start;
   });times.push(t);
   assert.equal(await page.locator('.res-list .res').count(),1);
   await page.locator('#tb-home').click();
  }
  times.sort((a,b)=>a-b);
  console.log('BENCHMARK sintético consulta exacta 20 muestras (ms): mediana='+((times[9]+times[10])/2).toFixed(2)+' p90='+times[17].toFixed(2));
  assert.ok(times[17]<1000,'regresión grave de interfaz en CI; no es SLA industrial');
  await page.screenshot({path:'capturas-qa/operador-inicio-integral.png',fullPage:true});
  assert.deepEqual(errors,[]);
 }finally{await context.close()}
});

test('acceso demo: credenciales, error, sesión por pestaña, recarga y cierre',async()=>{
 const context=await browser.newContext({viewport:{width:1440,height:900}});const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 try{
  await page.goto(base+'/prototipo/demo.html');
  assert.ok(await page.locator('#demo-login').isVisible());assert.equal(await page.locator('#protected-app').isVisible(),false);
  await page.screenshot({path:'capturas-qa/login-escritorio.png',fullPage:true});
  await page.fill('#login-user','ADMIN');await page.fill('#login-pass','incorrecta');await page.locator('#login-form button[type=submit]').click();
  assert.ok(await page.locator('#login-error').isVisible());assert.equal(await page.locator('#protected-app').isVisible(),false);
  await page.setViewportSize({width:390,height:844});
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await page.screenshot({path:'capturas-qa/login-movil.png',fullPage:true});
  await login(page);assert.ok(await page.locator('#tab-home').isVisible());
  await page.reload();assert.ok(await page.locator('#tab-home').isVisible());
  await page.locator('#login-logout').click();await page.locator('#demo-login').waitFor({state:'visible'});assert.equal(await page.locator('#protected-app').isVisible(),false);
  assert.deepEqual(errors,[]);
 }finally{await context.close()}
});

test('supervisión: filtrado de discrepancias sin modificación del inventario',async()=>{
 const {context,page,errors}=await open('demo.html');
 try{
  await page.waitForFunction(()=>!!localStorage.getItem('ubicajc-demo'));
  const initial=await state(page), t=initial.tasks.find(x=>x.st==='open');
  assert.ok(t);
  await page.locator('#tb-count').click();
  await page.selectOption('#count-camera',t.key.split('-')[0]);
  await page.fill('#count-query',t.m);
  await page.locator('#count-query').press('Enter');
  assert.equal(await page.locator('.task').count(),1);
  assert.match(await page.locator('.task').innerText(),new RegExp(t.m));
  const end=await state(page);assert.deepEqual(end.pos,initial.pos);assert.deepEqual(end.pallets,initial.pallets);
  await page.screenshot({path:'capturas-qa/supervision-filtrada.png',fullPage:true});
  assert.deepEqual(errors,[]);
 }finally{await context.close()}
});

test('maquetación: avisos de indicadores legibles en escritorio, tableta y móvil, ambos temas',async()=>{
 const {context,page,errors}=await open('demo.html');
 try{
  await page.locator('#tb-kpi').click();
  for(const theme of ['light','dark']){
   await page.evaluate(t=>document.documentElement.setAttribute('data-theme',t),theme);
   for(const width of [1440,768,390]){
    await page.setViewportSize({width,height:900});
    const notice=await page.locator('#kpi-demo-notice').evaluate(n=>{
     const box=n.getBoundingClientRect(),body=n.querySelector('.msg-x').getBoundingClientRect();
     return {w:box.width,h:box.height,text:body.width};
    });
    assert.ok(notice.text>=notice.w-80,'Aviso comprimido: '+JSON.stringify({theme,width,...notice}));
    assert.ok(notice.h<300,'Aviso excesivamente alto: '+JSON.stringify({theme,width,...notice}));
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Desbordamiento: '+theme+' '+width);
    await page.screenshot({path:'capturas-qa/indicadores-'+theme+'-'+width+'.png',fullPage:true});
   }
  }
  assert.deepEqual(errors,[]);
 }finally{await context.close()}
});
