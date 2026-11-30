/* UbicaJC RFID / IoT bridge
 * Integra lectores RFID UHF mediante un gateway local WebSocket.
 * El navegador no controla directamente el hardware: requiere gateway compatible.
 */
(() => {
  'use strict';
  const CAMERAS = ['C1','C2','C3A','C3B','C4','C5'];
  const state = { socket:null, endpoint:'ws://192.168.1.50:8765', connected:false, reads:[], seen:new Map(), error:'', reconnect:null, manualStop:false };
  const $ = (s, r=document) => r.querySelector(s);
  const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const stamp = v => { const d = new Date(v || Date.now()); return Number.isNaN(d.getTime()) ? new Date().toLocaleString('es-MX') : d.toLocaleString('es-MX'); };
  function render(root) {
    if (!root) return;
    const latest = state.reads[0];
    root.innerHTML = `
      <div class="panel" style="padding:18px">
        <div style="display:flex;justify-content:space-between;gap:12px;align-items:center;flex-wrap:wrap">
          <div><h2 style="margin:0">RFID · Cámaras inteligentes</h2><p class="muted" style="margin:6px 0 0">Lectura de etiquetas EPC y trazabilidad por cámara frigorífica.</p></div>
          <span class="pill ${state.connected?'ok':'warn'}">${state.connected?'● Gateway conectado':'● Gateway desconectado'}</span>
        </div>
        <div class="grid" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px;margin-top:18px">
          <label>Dirección WebSocket del gateway<input id="rfid-endpoint" class="field" style="display:block;width:100%;margin-top:6px" value="${esc(state.endpoint)}" placeholder="ws://IP:PUERTO"></label>
          <div style="display:flex;align-items:end;gap:8px;flex-wrap:wrap">
            <button class="btn btn-pri" data-act="rfid-connect" ${state.connected?'disabled':''}>Conectar lector</button>
            <button class="btn" data-act="rfid-disconnect" ${!state.connected?'disabled':''}>Desconectar</button>
            <button class="btn" data-act="rfid-clear">Limpiar lecturas</button>
          </div>
        </div>
        ${state.error?'<p class="n-warn" role="alert">'+esc(state.error)+'</p>':''}
        <div class="grid" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:10px;margin:18px 0">
          <div class="metric"><small>Lecturas recibidas</small><strong>${state.reads.length}</strong></div>
          <div class="metric"><small>Etiquetas únicas</small><strong>${new Set(state.reads.map(x=>x.epc)).size}</strong></div>
          <div class="metric"><small>Última cámara</small><strong>${latest?esc(latest.camera):'—'}</strong></div>
          <div class="metric"><small>Último evento</small><strong style="font-size:13px">${latest?stamp(latest.seenAt):'Sin datos'}</strong></div>
        </div>
        <div class="table-wrap"><table class="data-table" style="width:100%"><thead><tr><th>Hora</th><th>EPC / etiqueta</th><th>Cámara</th><th>Antena</th><th>RSSI</th></tr></thead><tbody>
        ${state.reads.length?state.reads.slice(0,50).map(x=>'<tr><td>'+esc(stamp(x.seenAt))+'</td><td><code>'+esc(x.epc)+'</code></td><td>'+esc(x.camera)+'</td><td>'+esc(x.antenna??'—')+'</td><td>'+esc(x.rssi??'—')+'</td></tr>').join(''):'<tr><td colspan="5" class="muted">Aún no hay lecturas. Conecta un gateway RFID para recibir eventos.</td></tr>'}
        </tbody></table></div>
        <details style="margin-top:18px"><summary>Formato esperado del gateway</summary><p class="muted">Envía un mensaje JSON por lectura, por ejemplo:</p><pre style="white-space:pre-wrap">{"type":"rfid.read","epc":"E2801191A5030061A1B2C3D4","camera":"C1","antenna":1,"rssi":-48,"seenAt":"2026-11-30T18:00:00Z"}</pre><p class="muted">Cámaras aceptadas: ${CAMERAS.join(', ')}. El EPC se valida y las lecturas repetidas de la misma antena se agrupan durante 2 segundos.</p></details>
        <p class="muted" style="margin-top:14px">Prototipo de integración: no simula lecturas físicas. Sustituye la IP de ejemplo por la dirección real del gateway RFID en la red local.</p>
      </div>`;
    const input = $('#rfid-endpoint', root);
    if (input) input.addEventListener('change', () => { state.endpoint = input.value.trim(); });
  }
  function accept(raw) {
    let x;
    try { x = typeof raw === 'string' ? JSON.parse(raw) : raw; } catch (_) { state.error='El gateway envió un JSON inválido.'; return; }
    if (!x || x.type !== 'rfid.read') return;
    const epc = String(x.epc || '').replace(/\s+/g,'').toUpperCase();
    const camera = String(x.camera || '').toUpperCase();
    if (!/^[A-F0-9]{8,64}$/.test(epc) || !CAMERAS.includes(camera)) return;
    const antenna = x.antenna == null ? null : String(x.antenna).slice(0,20);
    const key = epc + ':' + camera + ':' + antenna;
    const now = Date.now(), last = state.seen.get(key) || 0;
    if (now-last < 2000) return;
    state.seen.set(key, now);
    state.reads.unshift({epc,camera,antenna,rssi:Number.isFinite(Number(x.rssi))?Number(x.rssi):null,seenAt:x.seenAt||now});
    state.reads = state.reads.slice(0,100);
    state.error='';
    const panel = document.getElementById('tab-rfid');
    if (panel && !panel.hidden) render(panel);
  }
  function connect() {
    const input = document.getElementById('rfid-endpoint');
    if (input && input.value.trim()) state.endpoint=input.value.trim();
    if (!/^wss?:\/\//i.test(state.endpoint)) { state.error='Usa una dirección ws:// o wss:// válida.'; render(document.getElementById('tab-rfid')); return; }
    if (state.socket) state.socket.close();
    state.manualStop=false; state.error='';
    try {
      const ws = new WebSocket(state.endpoint); state.socket=ws;
      ws.onopen=()=>{state.connected=true;state.error='';render(document.getElementById('tab-rfid'));};
      ws.onmessage=e=>accept(e.data);
      ws.onerror=()=>{state.error='No fue posible comunicarse con el gateway. Verifica IP, puerto, red y servicio.';};
      ws.onclose=()=>{state.connected=false;state.socket=null;render(document.getElementById('tab-rfid'));if(!state.manualStop){state.reconnect=setTimeout(connect,5000);}};
    } catch(e) { state.error='No se pudo abrir WebSocket: '+e.message; render(document.getElementById('tab-rfid')); }
    render(document.getElementById('tab-rfid'));
  }
  function disconnect() { state.manualStop=true;clearTimeout(state.reconnect);if(state.socket)state.socket.close();state.socket=null;state.connected=false;render(document.getElementById('tab-rfid')); }
  function clear() { state.reads=[];state.seen.clear();render(document.getElementById('tab-rfid')); }
  window.UbicaJCRFID={render,connect,disconnect,clear,status:()=>({connected:state.connected,readCount:state.reads.length,endpoint:state.endpoint})};
})();