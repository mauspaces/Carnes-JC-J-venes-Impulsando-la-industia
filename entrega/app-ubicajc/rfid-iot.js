/* UbicaJC RFID / IoT
 * Puente WebSocket para lectores RFID UHF y asociación local EPC -> etiqueta master.
 * La lectura de cámara identifica una zona, no un rack-nivel: nunca cambia inventario
 * automáticamente. Una discrepancia propone una reubicación que el operador confirma.
 */
(() => {
  'use strict';

  const STORAGE_KEY = 'ubicajc-rfid-v2';
  const CAMERAS = ['C1', 'C2', 'C3A', 'C3B', 'C4', 'C5'];
  const DEFAULT_ENDPOINT = 'ws://192.168.1.50:8765';
  const MAX_READS = 150;
  const DEDUPE_MS = 1800;

  const state = {
    endpoint: DEFAULT_ENDPOINT,
    connected: false,
    socket: null,
    generation: 0,
    manualStop: false,
    reconnectTimer: null,
    retry: 0,
    reads: [],
    links: {},
    temperatures: {},
    testTemperatures: {},
    environment: {},
    testEnvironment: {},
    seen: new Map(),
    error: ''
  };

  let app = {
    getPallet: () => null,
    startMove: () => false,
    openPallet: () => false,
    onStatusChange: () => {}
  };

  const $ = (selector, root = document) => root.querySelector(selector);
  const esc = value => String(value == null ? '' : value).replace(/[&<>"']/g, ch => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[ch]));
  const normalizeMaster = value => {
    const match = String(value || '').toUpperCase().replace(/\s+/g, '').match(/^MST-?(\d{2})-?(\d{6})$/);
    return match ? 'MST-' + match[1] + '-' + match[2] : null;
  };
  const normalizeEpc = value => String(value || '').replace(/[\s:-]+/g, '').toUpperCase();
  const validEpc = value => /^[A-F0-9]{8,64}$/.test(value);
  const cameraOf = location => String(location || '').split('-')[0].toUpperCase();
  const dateText = value => {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? '—' : date.toLocaleString('es-MX', { dateStyle: 'short', timeStyle: 'medium' });
  };
  const timeValue = value => {
    if (typeof value === 'number' && Number.isFinite(value)) return value < 1e12 ? value * 1000 : value;
    const parsed = Date.parse(value);
    return Number.isFinite(parsed) ? parsed : Date.now();
  };

  function persist() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        endpoint: state.endpoint,
        links: state.links,
        temperatures: state.temperatures,
        environment: state.environment,
        reads: state.reads.slice(0, MAX_READS)
      }));
    } catch (_) {
      // La conexión y la pantalla siguen funcionando aunque el navegador bloquee localStorage.
    }
  }

  function hydrate() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      if (!saved || typeof saved !== 'object') return;
      if (typeof saved.endpoint === 'string' && /^wss?:\/\//i.test(saved.endpoint)) state.endpoint = saved.endpoint;
      if (saved.links && typeof saved.links === 'object' && !Array.isArray(saved.links)) {
        Object.entries(saved.links).forEach(([epc, master]) => {
          const cleanEpc = normalizeEpc(epc), cleanMaster = normalizeMaster(master);
          if (validEpc(cleanEpc) && cleanMaster) state.links[cleanEpc] = cleanMaster;
        });
      }
      if (saved.temperatures && typeof saved.temperatures === 'object' && !Array.isArray(saved.temperatures)) {
        Object.entries(saved.temperatures).forEach(([camera, row]) => {
          const id = String(camera).toUpperCase(), celsius = row && Number(row.celsius);
          if (CAMERAS.includes(id) && Number.isFinite(celsius) && celsius >= -60 && celsius <= 60) {
            state.temperatures[id] = {camera: id, celsius, sensor: String(row.sensor || '').slice(0, 40), seenAt: timeValue(row.seenAt), source: row.source === 'test' ? 'test' : 'reader'};
          }
        });
      }
      if (saved.environment && typeof saved.environment === 'object' && !Array.isArray(saved.environment)) {
        Object.entries(saved.environment).forEach(([camera, row]) => {
          const id = String(camera).toUpperCase();
          const humidityPct = row && Number(row.humidityPct);
          const door = String(row && row.door || '').toLowerCase();
          if (CAMERAS.includes(id) && Number.isFinite(humidityPct) && humidityPct >= 0 && humidityPct <= 100 && ['open', 'closed'].includes(door)) {
            state.environment[id] = {camera: id, humidityPct, door, sensor: String(row.sensor || '').slice(0, 40), seenAt: timeValue(row.seenAt), source: 'reader'};
          }
        });
      }
      if (Array.isArray(saved.reads)) {
        state.reads = saved.reads.filter(row =>
          row && validEpc(normalizeEpc(row.epc)) && CAMERAS.includes(String(row.camera || '').toUpperCase())
        ).slice(0, MAX_READS).map(row => ({
          epc: normalizeEpc(row.epc),
          camera: String(row.camera).toUpperCase(),
          antenna: row.antenna == null ? '' : String(row.antenna).slice(0, 24),
          rssi: Number.isFinite(Number(row.rssi)) ? Number(row.rssi) : null,
          seenAt: timeValue(row.seenAt),
          source: row.source === 'test' ? 'test' : 'reader'
        }));
      }
      state.reads.forEach(row => {
        const key = row.epc + ':' + row.camera + ':' + row.antenna;
        state.seen.set(key, Math.max(state.seen.get(key) || 0, row.seenAt));
      });
    } catch (_) {
      // Ignora datos locales dañados sin romper UbicaJC.
    }
  }

  function getPallet(master) {
    try {
      return app.getPallet(master) || null;
    } catch (_) {
      return null;
    }
  }

  function analyzeRead(read) {
    const master = state.links[read.epc];
    if (!master) return { code: 'unlinked', label: 'Etiqueta sin vincular', tone: 'warn', master: '', pallet: null };
    const pallet = getPallet(master);
    if (!pallet) return { code: 'unknown', label: 'Master no encontrado', tone: 'bad', master, pallet: null };
    if (pallet.st !== 'almacenada' || !pallet.loc) {
      return { code: 'outside', label: 'Fuera de cámara', tone: 'warn', master, pallet };
    }
    const registeredCamera = cameraOf(pallet.loc);
    if (registeredCamera !== read.camera) {
      return { code: 'mismatch', label: 'Revisar ubicación', tone: 'bad', master, pallet, registeredCamera };
    }
    return { code: 'match', label: 'Cámara coincide', tone: 'ok', master, pallet, registeredCamera };
  }

  function realReads() {
    return state.reads.filter(row => row.source === 'reader');
  }

  function status() {
    const real = realReads();
    const latest = real[0] || null;
    return {
      connected: state.connected,
      endpoint: state.endpoint,
      readCount: real.length,
      linkedCount: Object.keys(state.links).length,
      alertCount: real.filter(row => ['mismatch', 'unknown'].includes(analyzeRead(row).code)).length,
      lastReadAt: latest ? latest.seenAt : null,
      temperatureCameras: Object.values(state.temperatures).filter(row => row.source === 'reader').length,
      environmentCameras: Object.keys(state.environment).length,
      openDoors: Object.values(state.environment).filter(row => row.door === 'open').length
    };
  }

  function notifyStatus() {
    try { app.onStatusChange(status()); } catch (_) { /* La UI principal no debe bloquear el lector. */ }
  }

  function chip(text, tone) {
    return '<span class="chip" style="' +
      (tone === 'ok' ? 'border-color:var(--ok);color:var(--ok)' :
       tone === 'bad' ? 'border-color:var(--bad);color:var(--bad)' :
       tone === 'warn' ? 'border-color:var(--warn);color:var(--warn)' : '') +
      '">' + esc(text) + '</span>';
  }

  function message(title, text, tone) {
    const symbol = tone === 'ok' ? '✓' : tone === 'bad' ? '!' : 'i';
    return '<div class="msg msg-' + (tone || 'info') + '" role="status"><b aria-hidden="true">' + symbol +
      '</b><div class="msg-x"><p class="msg-t">' + esc(title) + '</p><p>' + esc(text) + '</p></div></div>';
  }

  function readRow(row) {
    const info = analyzeRead(row);
    const pallet = info.pallet;
    const product = pallet ? (pallet.name || pallet.sku || '') : '';
    const location = pallet && pallet.loc ? pallet.loc : '—';
    let action = '';
    if (info.code === 'mismatch' && row.source === 'reader') {
      action = '<button type="button" class="btn btn-pri" data-rfid-action="start-move" data-master="' +
        esc(info.master) + '">Revisar reubicación</button>';
    } else if (info.master) {
      action = '<button type="button" class="lnk mono" data-rfid-action="open-master" data-master="' +
        esc(info.master) + '">Ver tarima</button>';
    }
    return '<tr>' +
      '<td class="mono">' + dateText(row.seenAt) + (row.source === 'test' ? '<br>' + chip('Prueba', 'warn') : '') + '</td>' +
      '<td class="mono">' + esc(row.epc) + '</td>' +
      '<td>' + esc(row.camera) + '</td>' +
      '<td class="mono">' + esc(row.antenna || '—') + '</td>' +
      '<td class="mono">' + (row.rssi == null ? '—' : esc(row.rssi) + ' dBm') + '</td>' +
      '<td>' + (info.master ? '<span class="mono">' + esc(info.master) + '</span><br><span class="small muted">' + esc(product) + '</span>' : '<span class="muted">Sin vínculo</span>') + '</td>' +
      '<td>' + esc(location) + '</td>' +
      '<td>' + chip(info.label, info.tone) + '</td>' +
      '<td>' + action + '</td>' +
      '</tr>';
  }

  function render(root) {
    if (!root) return;
    wire(root);
    const real = realReads();
    const latest = real[0] || null;
    const uniqueTags = new Set(real.map(row => row.epc)).size;
    const alerts = real.filter(row => ['mismatch', 'unknown'].includes(analyzeRead(row).code)).length;
    const temperatureCards = CAMERAS.map(camera => {
      const row = state.temperatures[camera] || state.testTemperatures[camera];
      const isTest = row && row.source === 'test';
      const temp = row ? (row.celsius < 0 ? '−' : '') + Math.abs(row.celsius).toFixed(1) + ' °C' : '—';
      const source = row ? (isTest ? 'Dato de prueba · no físico' : 'Sensor ' + (row.sensor || 'sin ID')) + ' · ' + dateText(row.seenAt) : 'Sin telemetría recibida';
      return '<div class="kpi"><span class="kpi-l">Cámara ' + camera + '</span><span class="kpi-v">' + temp + '</span><span class="kpi-s">' + esc(source) + '</span></div>';
    }).join('');
    const environmentCards = CAMERAS.map(camera => {
      const row = state.environment[camera] || state.testEnvironment[camera];
      const isTest = row && row.source === 'test';
      const humidity = row ? row.humidityPct.toFixed(1) + ' %' : '—';
      const door = row ? (row.door === 'open' ? 'ABIERTA' : 'CERRADA') : 'SIN DATO';
      const doorTone = row && row.door === 'open' ? 'var(--warn)' : 'var(--ok)';
      const source = row ? (isTest ? 'Dato de prueba · no físico' : 'Sensor ' + (row.sensor || 'sin ID')) + ' · ' + dateText(row.seenAt) : 'Sin telemetría recibida';
      return '<div class="kpi"><span class="kpi-l">Cámara ' + camera + '</span><span class="kpi-v">' + humidity + '</span><span class="kpi-s" style="font-weight:700;color:' + doorTone + '">Puerta: ' + door + '</span><span class="kpi-s">' + esc(source) + '</span></div>';
    }).join('');
    const readRows = state.reads.length ? state.reads.slice(0, 60).map(readRow).join('') :
      '<tr><td colspan="9" class="muted">Sin lecturas. Conecta un gateway o genera una lectura de prueba claramente identificada.</td></tr>';

    const links = Object.entries(state.links).sort((a, b) => a[0].localeCompare(b[0]));
    const linkRows = links.length ? links.map(([epc, master]) => {
      const pallet = getPallet(master);
      return '<tr><td class="mono">' + esc(epc) + '</td><td class="mono">' + esc(master) + '</td>' +
        '<td>' + esc(pallet ? (pallet.name || pallet.sku || 'Tarima') : 'No existe en el inventario') + '</td>' +
        '<td>' + esc(pallet && pallet.loc ? pallet.loc : (pallet ? pallet.st : '—')) + '</td>' +
        '<td><button type="button" class="btn btn-bad" data-rfid-action="unlink" data-epc="' + esc(epc) + '">Desvincular</button></td></tr>';
    }).join('') : '<tr><td colspan="5" class="muted">Aún no hay etiquetas EPC asociadas a tarimas.</td></tr>';

    root.innerHTML =
      '<div class="sec-h"><div><p class="eyebrow">Trazabilidad automática · módulo experimental</p><h2>RFID / Cámaras inteligentes</h2></div>' +
      '<p class="sec-sub muted">Detección de etiquetas EPC por cámara, asociación con tarimas y alertas de ubicación.</p></div>' +

      '<div class="kpis">' +
        '<div class="kpi"><span class="kpi-l">Lecturas físicas</span><span class="kpi-v">' + real.length + '</span><span class="kpi-s">Eventos recibidos desde el gateway</span></div>' +
        '<div class="kpi"><span class="kpi-l">Etiquetas detectadas</span><span class="kpi-v">' + uniqueTags + '</span><span class="kpi-s">EPC distintos en el historial local</span></div>' +
        '<div class="kpi"><span class="kpi-l">Etiquetas vinculadas</span><span class="kpi-v">' + links.length + '</span><span class="kpi-s">Relaciones EPC → master guardadas</span></div>' +
        '<div class="kpi"><span class="kpi-l">Alertas de ubicación</span><span class="kpi-v">' + alerts + '</span><span class="kpi-s">Lecturas que no coinciden con inventario</span></div>' +
      '</div>' +

      '<section class="panel">' +
        '<div class="panel-h"><h3>Conexión del lector</h3>' + chip(state.connected ? 'Gateway conectado' : 'Gateway desconectado', state.connected ? 'ok' : 'warn') + '</div>' +
        '<div class="cols">' +
          '<div class="fld"><label class="fld-lab" for="rfid-endpoint">Dirección WebSocket del gateway</label>' +
            '<input id="rfid-endpoint" class="inp mono" spellcheck="false" value="' + esc(state.endpoint) + '" placeholder="ws://IP:PUERTO" autocomplete="off">' +
            '<span class="small muted">Ejemplo local: ws://192.168.1.50:8765. En una página HTTPS se requiere wss://.</span></div>' +
          '<div class="fld"><span class="fld-lab">Control de conexión</span><div class="btn-row">' +
            '<button type="button" class="btn btn-pri" data-rfid-action="connect"' + (state.connected ? ' disabled' : '') + '>Conectar lector</button>' +
            '<button type="button" class="btn" data-rfid-action="disconnect"' + (!state.connected ? ' disabled' : '') + '>Desconectar</button>' +
            '<button type="button" class="btn" data-rfid-action="clear">Limpiar historial</button>' +
          '</div></div>' +
        '</div>' +
        (state.error ? message('Estado de conexión', state.error, 'warn') : '') +
        '<div id="rfid-feedback"></div><p class="small muted">El navegador se comunica con un gateway de red; el driver del lector depende del modelo físico instalado.</p>' +
      '</section>' +

      '<section class="panel">' +
        '<div class="panel-h"><h3>Temperatura por cámara</h3>' + chip(status().temperatureCameras + ' cámaras con sensor físico', status().temperatureCameras ? 'ok' : 'warn') + '</div>' +
        '<p class="small muted">Última telemetría recibida por el gateway. Una lectura ausente no significa que la cámara esté fuera de rango.</p>' +
        '<div class="kpis">' + temperatureCards + '</div>' +
        '<p class="small muted">No se generan alarmas térmicas: los límites deben configurarse y validarse con la operación real antes de usarlos.</p>' +
      '</section>' +

      '<section class="panel">' +
        '<div class="panel-h"><h3>Humedad y puertas</h3>' + chip(status().environmentCameras + ' cámaras con sensor ambiental', status().environmentCameras ? 'ok' : 'warn') + '</div>' +
        '<p class="small muted">Última humedad relativa y estado de puerta reportados por cámara. La indicación ABIERTA es informativa; no se activa una alarma por tiempo sin configurar el umbral operativo.</p>' +
        '<div class="kpis">' + environmentCards + '</div>' +
      '</section>' +

      '<section class="panel">' +
        '<div class="panel-h"><h3>Vincular etiqueta con tarima</h3>' + chip('Guardado en este navegador', 'info') + '</div>' +
        '<p class="small muted">Lee el EPC de la etiqueta RFID y escribe la etiqueta master que ya existe en el inventario de UbicaJC.</p>' +
        '<form data-rfid-form="link" autocomplete="off">' +
          '<div class="cols">' +
            '<div class="fld"><label class="fld-lab" for="rfid-epc">Código EPC (hexadecimal)</label><input id="rfid-epc" class="inp mono" required maxlength="64" placeholder="E2801191A5030061A1B2C3D4" value=""></div>' +
            '<div class="fld"><label class="fld-lab" for="rfid-master">Etiqueta master</label><input id="rfid-master" class="inp mono" required maxlength="16" placeholder="MST-26-000123"></div>' +
          '</div>' +
          '<div class="btn-row"><button type="submit" class="btn btn-pri">Guardar asociación</button>' +
          '<button type="button" class="btn" data-rfid-action="export-links">Exportar vínculos</button>' +
          '<label class="btn">Importar vínculos<input id="rfid-import" type="file" accept="application/json,.json" hidden></label></div>' +
        '</form>' +
        '<div class="tbl-wrap"><table><thead><tr><th>EPC</th><th>Etiqueta master</th><th>Producto</th><th>Ubicación registrada</th><th>Acción</th></tr></thead><tbody>' + linkRows + '</tbody></table></div>' +
      '</section>' +

      '<section class="panel">' +
        '<div class="panel-h"><h3>Lecturas recientes</h3><span class="small muted">' + (latest ? 'Última lectura física: ' + dateText(latest.seenAt) : 'Sin lecturas físicas') + '</span></div>' +
        '<div class="tbl-wrap"><table><thead><tr><th>Fecha y hora</th><th>EPC</th><th>Cámara</th><th>Antena</th><th>Señal</th><th>Tarima vinculada</th><th>Ubicación inventario</th><th>Resultado</th><th>Acción</th></tr></thead><tbody>' + readRows + '</tbody></table></div>' +
        '<p class="small muted">La lectura de una antena asignada a C1–C5 indica presencia en esa cámara. No identifica por sí sola el rack ni el nivel.</p>' +
      '</section>' +

      '<section class="panel">' +
        '<div class="panel-h"><h3>Prueba controlada</h3>' + chip('No es lectura física', 'warn') + '</div>' +
        '<p class="small muted">Permite probar la interfaz y las asociaciones sin un lector conectado. Los eventos de prueba se marcan y no cuentan como lecturas físicas ni modifican inventario.</p>' +
        '<div class="cols">' +
          '<div class="fld"><label class="fld-lab" for="rfid-test-camera">Cámara simulada</label><select id="rfid-test-camera" class="inp">' +
            CAMERAS.map(camera => '<option value="' + camera + '">' + camera + '</option>').join('') +
          '</select></div>' +
          '<div class="fld"><span class="fld-lab">Acción</span><div class="btn-row"><button type="button" class="btn btn-sim" data-rfid-action="test-read">Generar lectura RFID de prueba</button><button type="button" class="btn btn-sim" data-rfid-action="test-temperature">Generar temperatura de prueba</button><button type="button" class="btn btn-sim" data-rfid-action="test-environment">Generar humedad / puerta de prueba</button></div></div>' +
        '</div>' +
      '</section>' +

      '<section class="panel">' +
        '<div class="panel-h"><h3>Contrato de mensajes del gateway</h3><span class="small muted">JSON · un evento por lectura</span></div>' +
        '<pre class="mono small" style="white-space:pre-wrap;overflow-wrap:anywhere;background:var(--sunken);border:1px solid var(--line);border-radius:var(--r);padding:12px;margin:0">' +
          esc('{"type":"rfid.read","epc":"E2801191A5030061A1B2C3D4","camera":"C1","antenna":1,"rssi":-48,"seenAt":"2026-11-30T18:00:00Z"}') +
        '</pre>' +
        '<p class="small muted">Cámaras aceptadas: ' + CAMERAS.join(', ') + '. EPC de 8 a 64 caracteres hexadecimales. Las lecturas repetidas de una misma etiqueta, cámara y antena se agrupan durante ' + (DEDUPE_MS / 1000).toFixed(1) + ' s.</p>' +
      '</section>';
  }

  function wire(root) {
    if (root.dataset.rfidWired === '1') return;
    root.dataset.rfidWired = '1';

    root.addEventListener('click', event => {
      const button = event.target.closest('[data-rfid-action]');
      if (!button || !root.contains(button) || button.disabled) return;
      event.preventDefault();
      const action = button.dataset.rfidAction;
      if (action === 'connect') connect();
      else if (action === 'disconnect') disconnect();
      else if (action === 'clear') clearReads();
      else if (action === 'unlink') unlink(button.dataset.epc);
      else if (action === 'export-links') exportLinks();
      else if (action === 'test-read') testRead();
      else if (action === 'test-temperature') testTemperature();
      else if (action === 'test-environment') testEnvironment();
      else if (action === 'start-move') {
        const started = app.startMove(button.dataset.master);
        if (!started) setError('No se pudo iniciar la reubicación. Verifica que la tarima siga almacenada.');
      } else if (action === 'open-master') {
        app.openPallet(button.dataset.master);
      }
    });

    root.addEventListener('submit', event => {
      const form = event.target.closest('form[data-rfid-form="link"]');
      if (!form || !root.contains(form)) return;
      event.preventDefault();
      const epcInput = $('#rfid-epc', form);
      const masterInput = $('#rfid-master', form);
      const result = linkTag(epcInput ? epcInput.value : '', masterInput ? masterInput.value : '');
      if (result.ok) {
        form.reset();
        render(root);
      }
    });

    root.addEventListener('change', event => {
      if (event.target && event.target.id === 'rfid-endpoint') {
        state.endpoint = String(event.target.value || '').trim();
        persist();
      } else if (event.target && event.target.id === 'rfid-import') {
        const file = event.target.files && event.target.files[0];
        if (file) importLinks(file);
        event.target.value = '';
      }
    });
  }

  function linkTag(rawEpc, rawMaster) {
    const epc = normalizeEpc(rawEpc);
    const master = normalizeMaster(rawMaster);
    if (!validEpc(epc)) {
      setError('EPC no válido. Usa entre 8 y 64 caracteres hexadecimales.');
      return { ok: false };
    }
    if (!master) {
      setError('Etiqueta master no válida. Formato esperado: MST-26-000123.');
      return { ok: false };
    }
    const pallet = getPallet(master);
    if (!pallet) {
      setError(master + ' no existe en el inventario local de UbicaJC.');
      return { ok: false };
    }
    if (state.links[epc] && state.links[epc] !== master) {
      setError('Este EPC ya está vinculado a ' + state.links[epc] + '. Desvincúlalo antes de asignarlo a otra tarima.');
      return { ok: false };
    }
    const duplicateTag = Object.keys(state.links).find(key => key !== epc && state.links[key] === master);
    if (duplicateTag) {
      setError(master + ' ya tiene asociada la etiqueta ' + duplicateTag + '. Desvincúlala primero si se trata de una sustitución.');
      return { ok: false };
    }
    state.links[epc] = master;
    state.error = '';
    persist();
    notifyStatus();
    const root = document.getElementById('tab-rfid');
    if (root && !root.hidden) render(root);
    return { ok: true };
  }

  function exportLinks() {
    const backup = {schema: 1, app: 'UbicaJC', exportedAt: new Date().toISOString(), links: state.links};
    const blob = new Blob([JSON.stringify(backup, null, 2)], {type: 'application/json'});
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'ubicajc-rfid-vinculos.json';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function importLinks(file) {
    file.text().then(raw => {
      const data = JSON.parse(raw);
      if (!data || data.schema !== 1 || !data.links || typeof data.links !== 'object' || Array.isArray(data.links)) {
        throw new Error('El archivo no tiene el formato de respaldo RFID de UbicaJC.');
      }
      let added = 0, skipped = 0;
      Object.entries(data.links).forEach(([rawEpc, rawMaster]) => {
        const epc = normalizeEpc(rawEpc), master = normalizeMaster(rawMaster);
        if (!validEpc(epc) || !master || !getPallet(master) || (state.links[epc] && state.links[epc] !== master)) { skipped++; return; }
        const duplicate = Object.keys(state.links).find(key => key !== epc && state.links[key] === master);
        if (duplicate) { skipped++; return; }
        if (!state.links[epc]) added++;
        state.links[epc] = master;
      });
      state.error = '';
      persist();
      notifyStatus();
      render(document.getElementById('tab-rfid'));
      const root = document.getElementById('tab-rfid');
      const feedback = root && $('#rfid-feedback', root);
      if (feedback) feedback.innerHTML = message('Respaldo importado', added + ' asociación(es) agregada(s); ' + skipped + ' omitida(s) por conflicto o porque la tarima no existe en este inventario.', skipped ? 'warn' : 'ok');
    }).catch(error => setError(error && error.message ? error.message : 'No se pudo leer el archivo de respaldo.'));
  }

  function unlink(rawEpc) {
    const epc = normalizeEpc(rawEpc);
    if (!state.links[epc]) return;
    delete state.links[epc];
    persist();
    notifyStatus();
    render(document.getElementById('tab-rfid'));
  }

  function setError(text) {
    state.error = text;
    const root = document.getElementById('tab-rfid');
    const feedback = root && $('#rfid-feedback', root);
    if (feedback) feedback.innerHTML = message('Revisa la operación', text, 'warn');
    notifyStatus();
  }

  function acceptTemperature(event, source) {
    const camera = String(event.camera || '').toUpperCase();
    const celsius = event.celsius == null ? NaN : Number(event.celsius);
    if (!CAMERAS.includes(camera) || !Number.isFinite(celsius) || celsius < -60 || celsius > 60) {
      setError('Telemetría ignorada: revisa la cámara y el campo celsius (-60 a 60 °C).');
      return false;
    }
    const row = {
      camera,
      celsius,
      sensor: String(event.sensor || '').slice(0, 40),
      seenAt: timeValue(event.seenAt),
      source: source === 'test' ? 'test' : 'reader'
    };
    if (source === 'test') state.testTemperatures[camera] = row;
    else { state.temperatures[camera] = row; persist(); }
    state.error = '';
    notifyStatus();
    const root = document.getElementById('tab-rfid');
    if (root && !root.hidden) render(root);
    return true;
  }

  function acceptEnvironment(event, source) {
    const camera = String(event.camera || '').toUpperCase();
    const humidityPct = Number(event.humidityPct);
    const door = String(event.door || '').toLowerCase();
    if (!CAMERAS.includes(camera) || !Number.isFinite(humidityPct) || humidityPct < 0 || humidityPct > 100 || !['open', 'closed'].includes(door)) {
      setError('Telemetría ambiental ignorada: camera válida, humidityPct entre 0 y 100 y door igual a open o closed.');
      return false;
    }
    const row = {
      camera,
      humidityPct,
      door,
      sensor: String(event.sensor || '').slice(0, 40),
      seenAt: timeValue(event.seenAt),
      source: source === 'test' ? 'test' : 'reader'
    };
    if (source === 'test') state.testEnvironment[camera] = row;
    else { state.environment[camera] = row; persist(); }
    state.error = '';
    notifyStatus();
    const root = document.getElementById('tab-rfid');
    if (root && !root.hidden) render(root);
    return true;
  }

  function testEnvironment() {
    const cameraInput = $('#rfid-test-camera');
    const camera = cameraInput ? cameraInput.value : 'C1';
    const previous = state.testEnvironment[camera];
    acceptEvent({
      type: 'sensor.environment',
      camera,
      sensor: 'ENV-PRUEBA',
      humidityPct: 76.5,
      door: previous && previous.door === 'open' ? 'closed' : 'open',
      seenAt: Date.now()
    }, 'test');
  }

  function acceptEvent(raw, source) {
    let event;
    try { event = typeof raw === 'string' ? JSON.parse(raw) : raw; }
    catch (_) { setError('El gateway envió un JSON inválido.'); return false; }

    if (event && event.type === 'sensor.temperature') return acceptTemperature(event, source);
    if (event && event.type === 'sensor.environment') return acceptEnvironment(event, source);
    if (!event || event.type !== 'rfid.read') return false;
    const epc = normalizeEpc(event.epc);
    const camera = String(event.camera || '').toUpperCase();
    if (!validEpc(epc) || !CAMERAS.includes(camera)) {
      setError('Lectura ignorada: revisa el EPC hexadecimal y la cámara configurada en el gateway.');
      return false;
    }

    const antenna = event.antenna == null ? '' : String(event.antenna).slice(0, 24);
    const seenAt = timeValue(event.seenAt);
    const key = epc + ':' + camera + ':' + antenna;
    const previous = state.seen.get(key) || 0;
    if (source !== 'test' && Date.now() - previous < DEDUPE_MS) return false;
    state.seen.set(key, Date.now());

    state.reads.unshift({
      epc,
      camera,
      antenna,
      rssi: event.rssi != null && Number.isFinite(Number(event.rssi)) ? Number(event.rssi) : null,
      seenAt,
      source: source === 'test' ? 'test' : 'reader'
    });
    state.reads = state.reads.slice(0, MAX_READS);
    state.error = '';
    persist();
    notifyStatus();

    const root = document.getElementById('tab-rfid');
    if (root && !root.hidden) render(root);
    return true;
  }

  function testTemperature() {
    const cameraInput = $('#rfid-test-camera');
    const camera = cameraInput ? cameraInput.value : 'C1';
    const values = {C1: -18.1, C2: 2.1, C3A: -18.4, C3B: -18.2, C4: -18.0, C5: 2.3};
    acceptEvent({type: 'sensor.temperature', camera, sensor: 'TEMP-PRUEBA', celsius: values[camera], seenAt: Date.now()}, 'test');
  }

  function testRead() {
    const epcs = Object.keys(state.links);
    const epc = epcs.length ? epcs[0] : 'E2801191A5030061A1B2C3D4';
    const camera = $('#rfid-test-camera');
    acceptEvent({
      type: 'rfid.read',
      epc,
      camera: camera ? camera.value : 'C1',
      antenna: 'PRUEBA-1',
      rssi: -48,
      seenAt: Date.now()
    }, 'test');
  }

  function scheduleReconnect(generation) {
    if (state.manualStop || generation !== state.generation || state.reconnectTimer) return;
    const delay = Math.min(30000, 2500 * Math.pow(2, state.retry));
    state.retry = Math.min(state.retry + 1, 4);
    state.reconnectTimer = setTimeout(() => {
      state.reconnectTimer = null;
      connect();
    }, delay);
  }

  function connect() {
    const endpointInput = document.getElementById('rfid-endpoint');
    if (endpointInput && endpointInput.value.trim()) state.endpoint = endpointInput.value.trim();

    if (!/^wss?:\/\//i.test(state.endpoint)) {
      setError('La dirección debe comenzar con ws:// o wss://.');
      return;
    }
    if (window.location.protocol === 'https:' && /^ws:\/\//i.test(state.endpoint)) {
      setError('Esta página usa HTTPS y el navegador bloquea ws://. Configura el gateway con WSS y un certificado válido.');
      return;
    }
    if (!('WebSocket' in window)) {
      setError('Este navegador no ofrece soporte para WebSocket.');
      return;
    }

    state.manualStop = true;
    clearTimeout(state.reconnectTimer);
    state.reconnectTimer = null;
    if (state.socket) {
      const previous = state.socket;
      state.socket = null;
      previous.onclose = null;
      try { previous.close(); } catch (_) { /* ignorar */ }
    }

    state.manualStop = false;
    state.error = '';
    state.generation += 1;
    const generation = state.generation;
    let socket;
    try {
      socket = new WebSocket(state.endpoint);
      state.socket = socket;
    } catch (error) {
      state.connected = false;
      setError('No se pudo abrir WebSocket: ' + error.message);
      scheduleReconnect(generation);
      return;
    }

    socket.onopen = () => {
      if (generation !== state.generation) return;
      state.connected = true;
      state.retry = 0;
      state.error = '';
      notifyStatus();
      const root = document.getElementById('tab-rfid');
      if (root && !root.hidden) render(root);
    };
    socket.onmessage = messageEvent => {
      if (generation === state.generation) acceptEvent(messageEvent.data, 'reader');
    };
    socket.onerror = () => {
      if (generation === state.generation) {
        state.error = 'No fue posible comunicarse con el gateway. Verifica IP, puerto, red y servicio.';
        const root = document.getElementById('tab-rfid');
        const feedback = root && $('#rfid-feedback', root);
        if (feedback) feedback.innerHTML = message('Error de conexión', state.error, 'warn');
        notifyStatus();
      }
    };
    socket.onclose = () => {
      if (generation !== state.generation) return;
      state.connected = false;
      state.socket = null;
      notifyStatus();
      const root = document.getElementById('tab-rfid');
      if (root && !root.hidden) render(root);
      scheduleReconnect(generation);
    };

    persist();
    notifyStatus();
    const root = document.getElementById('tab-rfid');
    if (root && !root.hidden) render(root);
  }

  function disconnect() {
    state.manualStop = true;
    state.generation += 1;
    clearTimeout(state.reconnectTimer);
    state.reconnectTimer = null;
    const socket = state.socket;
    state.socket = null;
    state.connected = false;
    if (socket) {
      socket.onclose = null;
      try { socket.close(); } catch (_) { /* ignorar */ }
    }
    state.error = '';
    persist();
    notifyStatus();
    render(document.getElementById('tab-rfid'));
  }

  function clearReads() {
    state.reads = [];
    state.seen.clear();
    persist();
    notifyStatus();
    render(document.getElementById('tab-rfid'));
  }

  function configure(options) {
    app = Object.assign(app, options || {});
    notifyStatus();
  }

  hydrate();
  window.UbicaJCRFID = {
    configure,
    render,
    connect,
    disconnect,
    clear: clearReads,
    link: linkTag,
    status
  };
})();