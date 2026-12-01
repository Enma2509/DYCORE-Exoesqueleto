'use strict'
// =====================================================================================================
//  Dycore — app de control del exoesqueleto (interfaz). Pantallas:
//    Dispositivo · Terapia · Manual · Pacientes · Historial
//  En el teléfono habla con el ESP32 por Bluetooth (window.DycoreNative, MainActivity.java).
//  En un navegador usa un ESP32 simulado (sim.js) para poder probarla sin hardware.
// =====================================================================================================

const STATE_NAMES = ['Libre', 'Control manual', 'Preparando', 'En movimiento', 'Descanso', 'Finalizando', 'Prueba de calibración']
const REASONS = {
  movimiento_en_curso: 'hay un movimiento en curso; pulsa DETENER primero',
  termina_la_calibracion: 'termina la calibración (pulsa DETENER) antes de iniciar',
  movimiento_desconocido: 'movimiento desconocido',
  parametros_invalidos: 'parámetros fuera de rango',
  pulso_fuera_de_rango: 'el pulso debe estar entre 500 y 2500 µs',
  calibracion_invalida: 'calibración no válida (abierto y cerrado deben diferir al menos 100 µs; velocidad 100–1500)',
  orden_desconocida: 'orden desconocida (¿versión distinta del firmware?)',
  formato: 'orden mal formada',
}
const RESULT_LABEL = { completada: 'Completada', detenida: 'Detenida', interrumpida: 'Interrumpida' }

// ---------------------------------- Utilidades ----------------------------------
const $ = (sel) => document.querySelector(sel)
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))
const pct = (v) => `${Math.round(v)} %`
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7)
function mmss(totalSeconds) {
  const s = Math.max(0, Math.round(totalSeconds))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}
function fmtDate(ts) {
  const d = new Date(ts)
  return d.toLocaleDateString('es', { day: '2-digit', month: 'short', year: 'numeric' }) + ' · ' +
    d.toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' })
}
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v) } catch { return d } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)) } catch { /* sin almacenamiento */ } },
}

// ---------------------------------- Estado de la app ----------------------------------
const S = {
  tab: 'dispositivo',
  conn: 'desconectado',     // desconectado | conectando | conectado
  connMsg: '',
  scanning: false,
  scanDone: false,
  devices: [],
  name: '',
  dev: null,                // último estado recibido del ESP32
  lastData: 0,
  info: null,               // firmware y calibración
  cal: null,                // valores del formulario de calibración
  patients: store.get('dy.patients', []),
  activeId: store.get('dy.active', null),
  history: store.get('dy.history', []),
  params: store.get('dy.params', {}),
  sel: store.get('dy.sel', 1),
  run: null,                // sesión en curso
  manual: 0,                // posición pedida en control manual (0–100)
  histFilter: 'todos',
  modal: null,
}

const paramsFor = (id) => ({ ...MOVS[id - 1].def, ...(S.params[id] || {}) })
const activePatient = () => S.patients.find((p) => p.id === S.activeId) || null
const connected = () => S.conn === 'conectado'
const devState = () => (S.dev ? S.dev.state : 0)
const busy = () => devState() >= 2 && devState() <= 5

// ---------------------------------- Dispositivo (Bluetooth o simulado) ----------------------------------
const native = window.DycoreNative
const device = native
  ? {
      simulated: false,
      scan: () => native.scan(),
      stopScan: () => native.stopScan(),
      connect: (id) => native.connect(id),
      disconnect: () => native.disconnect(),
      send: (t) => native.send(t),
    }
  : window.DycoreSim.create((ev) => onEvent(ev))

window.onNative = (json) => {
  let ev
  try { ev = JSON.parse(json) } catch { return }
  onEvent(ev)
}

function onEvent(ev) {
  switch (ev.type) {
    case 'scanStart':
      S.scanning = true; S.scanDone = false; S.devices = []
      return render()
    case 'scan': {
      const d = S.devices.find((x) => x.id === ev.id)
      if (d) { d.rssi = Number(ev.rssi); d.name = ev.name } else S.devices.push({ id: ev.id, name: ev.name, rssi: Number(ev.rssi) })
      S.devices.sort((a, b) => b.rssi - a.rssi)
      return renderDeviceList()
    }
    case 'scanEnd':
      if (S.scanning) S.scanDone = true
      S.scanning = false
      return render()
    case 'state':
      S.conn = ev.state
      S.connMsg = ev.message || ''
      if (ev.state === 'conectado') { S.name = ev.name || 'Dycore'; S.devices = []; S.scanDone = false; toast('Conectado ✔') }
      if (ev.state === 'desconectado') {
        if (S.run) finishRun('interrumpida')
        S.dev = null
        S.info = null
      }
      return render()
    case 'error':
      S.scanning = false
      toast(ev.message, 6000)
      return render()
    case 'data':
      return onLine(String(ev.text || ''))
  }
}

function onLine(text) {
  const p = text.trim().split(',')
  if (p[0] === 'S' && p.length >= 11) {
    const n = p.slice(1).map(Number)
    const prev = devState()
    S.dev = { state: n[0], pos: n[1], target: n[2], mov: n[3], set: n[4], sets: n[5], rep: n[6], reps: n[7], elapsed: n[8], total: n[9] }
    S.lastData = Date.now()
    if (S.run && S.run.started) trackRun()
    // Re-dibujar solo si empieza o termina un movimiento; lo demás se actualiza sin tocar la pantalla
    if ((prev >= 2 && prev <= 5) !== busy()) render()
    else updateLive()
  } else if (p[0] === 'I') {
    S.info = { fw: p[1], open: Number(p[2]), closed: Number(p[3]), speed: Number(p[4]), pin: Number(p[5]) }
    S.cal = { open: S.info.open, closed: S.info.closed, speed: S.info.speed }
    render()
  } else if (p[0] === 'E') {
    onDeviceEvent(p[1], p[2])
  }
}

function onDeviceEvent(code, detail) {
  switch (code) {
    case 'INICIO':
      if (S.run) { S.run.started = true; render() }
      break
    case 'FIN':
      if (S.run) finishRun('completada')
      toast('Movimiento terminado ✔')
      break
    case 'STOP':
      if (S.run) finishRun('detenida')
      toast('Servo detenido')
      break
    case 'LATIDO':
    case 'DESCONEXION':
      if (S.run) finishRun('interrumpida')
      toast('El ESP32 dejó de recibir la app y detuvo el servo por seguridad.', 5000)
      break
    case 'RECHAZADO':
      if (S.run && !S.run.started) { S.run = null; render() }
      toast('El ESP32 rechazó la orden: ' + (REASONS[detail] || detail || ''), 5000)
      break
    case 'CAL_OK':
      toast('Calibración guardada en el ESP32 ✔')
      break
  }
}

function send(cmd) {
  if (!connected()) return toast('Primero conecta el exoesqueleto (pestaña Dispositivo).')
  device.send(cmd)
}

// ---------------------------------- Sesiones de terapia ----------------------------------
function startRun() {
  if (!connected()) return toast('Primero conecta el exoesqueleto.')
  if (busy()) return toast('Ya hay un movimiento en curso.')
  const m = MOVS[S.sel - 1]
  const p = paramsFor(S.sel)
  const pat = activePatient()
  S.run = {
    id: uid(), mov: m.id, movName: m.name, params: p,
    patientId: pat ? pat.id : null, patientName: pat ? pat.name : 'Sin paciente',
    startedAt: Date.now(), started: false, repsDone: 0,
  }
  device.send(`R ${m.id} ${Math.round(p.range * 1000)} ${Math.round(p.durationS * 1000)} ${p.reps} ${p.sets} ${Math.round(p.restS * 1000)}`)
  render()
}

function trackRun() {
  const d = S.dev
  if (!d) return
  if (d.state === 3) S.run.repsDone = Math.max(S.run.repsDone, (d.set - 1) * d.reps + (d.rep - 1))
  if (d.state === 4) S.run.repsDone = Math.max(S.run.repsDone, d.set * d.reps)
}

function finishRun(result) {
  const r = S.run
  S.run = null
  if (!r || !r.started) { render(); return }
  const total = r.params.reps * r.params.sets
  S.history.unshift({
    id: r.id, date: r.startedAt, patientId: r.patientId, patientName: r.patientName,
    mov: r.mov, movName: r.movName, params: r.params, result,
    repsDone: result === 'completada' ? total : r.repsDone, repsTotal: total,
    durationS: Math.round((Date.now() - r.startedAt) / 1000),
  })
  store.set('dy.history', S.history)
  render()
}

// Línea de tiempo (la misma cuenta que hace el ESP32) para dibujar el punto sobre la curva.
function timelineAt(p, elapsedS) {
  const block = p.reps * p.durationS
  let t = Math.max(0, elapsedS)
  for (let s = 1; s <= p.sets; s++) {
    if (t < block) {
      const r = Math.floor(t / p.durationS)
      return { phase: 'movimiento', cyclePhase: (t - r * p.durationS) / p.durationS }
    }
    t -= block
    if (s < p.sets) {
      if (t < p.restS) return { phase: 'descanso', cyclePhase: null }
      t -= p.restS
    }
  }
  return { phase: 'fin', cyclePhase: null }
}

// ---------------------------------- Dibujo de la curva ----------------------------------
function curveSvg(kf, range, w, h, dotPhase) {
  const pts = []
  for (let i = 0; i <= 60; i++) {
    const f = i / 60
    pts.push(`${(f * w).toFixed(1)},${(h - 4 - shapeAt(kf, f) * range * (h - 8)).toFixed(1)}`)
  }
  let dot = ''
  if (dotPhase != null) {
    const x = dotPhase * w
    const y = h - 4 - shapeAt(kf, dotPhase) * range * (h - 8)
    dot = `<circle id="curveDot" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="5" class="dot"/>`
  }
  return `<svg class="curve" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true">
    <line x1="0" y1="${h - 4}" x2="${w}" y2="${h - 4}" class="axis"/>
    <polyline points="${pts.join(' ')}" class="line"/>${dot}</svg>`
}

function handSvg(closed) {
  // Mano esquemática: los dedos se doblan según el cierre (0–1).
  const c = clamp(closed, 0, 1)
  const fingers = [[-27, 46], [-9, 54], [9, 52], [27, 44]]
  const f = fingers.map(([x, len]) => {
    const l = len * (1 - 0.7 * c)  // vista de frente: al cerrar, los dedos se acortan hacia la palma
    return `<line x1="${60 + x}" y1="74" x2="${60 + x}" y2="${74 - l}" />`
  }).join('')
  const thumb = `<line x1="34" y1="96" x2="${12 + 22 * c}" y2="${72 + 12 * c}" />`
  return `<svg class="hand" viewBox="0 0 120 140" aria-hidden="true"><g>${f}${thumb}</g>
    <rect x="28" y="66" width="64" height="58" rx="18" class="palm"/></svg>`
}

// ---------------------------------- Pantallas ----------------------------------
function render() {
  document.querySelectorAll('.tabs button').forEach((b) => b.classList.toggle('on', b.dataset.tab === S.tab))
  const view = $('#view')
  view.innerHTML = ({ dispositivo: viewDevice, terapia: viewTherapy, manual: viewManual, pacientes: viewPatients, historial: viewHistory })[S.tab]()
  renderModal()
  updateLive()
}

function connBadge() {
  if (S.conn === 'conectado') {
    const stale = Date.now() - S.lastData > 2000
    return stale ? ['amber', 'Sin datos'] : ['green', 'Conectado']
  }
  if (S.conn === 'conectando') return ['blue', 'Conectando…']
  if (S.scanning) return ['blue', 'Buscando…']
  return ['gray', 'Desconectado']
}

function livePanel() {
  return `<div class="live">
    <div class="live-hand" id="liveHand">${handSvg(0)}</div>
    <div class="live-data">
      <div class="live-label">Posición del servo</div>
      <div class="live-pos" id="livePos">—</div>
      <div class="bar"><div class="bar-fill" id="liveBar"></div></div>
      <div class="bar-ends"><span>Abierto</span><span>Cerrado</span></div>
      <div class="live-state" id="liveState">—</div>
    </div>
  </div>`
}

function viewDevice() {
  let html = ''
  if (device.simulated) {
    html += `<div class="note info">Modo demostración: este navegador no tiene el Bluetooth de la app, así que se usa un ESP32 simulado.</div>`
  }
  html += `<section class="card"><h2>Exoesqueleto</h2>`
  if (S.conn === 'conectado') {
    html += `<p class="muted">Conectado a <b>${esc(S.name)}</b>${S.info ? ` · firmware ${esc(S.info.fw)} · servo en GPIO${S.info.pin}` : ''}</p>
      ${livePanel()}
      <div class="row"><button class="btn ghost" data-act="disconnect">Desconectar</button>
      <button class="btn ghost" data-act="release">Soltar servo</button></div>`
  } else if (S.conn === 'conectando') {
    html += `<div class="center"><div class="spinner"></div><p>Conectando con el ESP32…</p></div>`
  } else {
    if (S.connMsg) html += `<div class="note">${esc(S.connMsg)}</div>`
    html += S.scanning
      ? `<div class="center"><div class="spinner"></div><p>Buscando dispositivos Dycore…</p>
         <button class="btn ghost" data-act="stopScan">Detener búsqueda</button></div>`
      : `<button class="btn primary big" data-act="scan">Buscar exoesqueleto</button>`
    html += `<div id="devlist">${deviceListHtml()}</div>`
  }
  html += `</section>`

  if (S.conn === 'conectado' && S.cal) html += calibrationCard()

  html += `<section class="card tips"><h3>Antes de usar</h3><ul>
    <li>Prueba primero <b>sin la mano</b> puesta y calibra el recorrido.</li>
    <li>Alimenta el servo con una <b>fuente aparte de 5–6 V</b> (no desde el pin 5V del ESP32) y une las tierras (GND).</li>
    <li>El botón <b>DETENER</b> para y suelta el servo al instante. Si la app se cierra o se corta el Bluetooth, el ESP32 también lo detiene solo.</li>
  </ul></section>`
  return html
}

function deviceListHtml() {
  if (S.devices.length) {
    return `<div class="list">${S.devices.map((d) => `
      <button class="dev" data-act="connect" data-id="${esc(d.id)}">
        <span class="dev-name">${esc(d.name)}</span>
        <span class="dev-sig">${signal(d.rssi)}</span>
        <span class="dev-go">Conectar ›</span>
      </button>`).join('')}</div>`
  }
  if (S.scanDone) {
    return `<div class="note">No se encontró ningún Dycore. Comprueba que el ESP32 esté encendido, con el firmware Dycore cargado y cerca del teléfono.</div>`
  }
  return ''
}

function renderDeviceList() {
  const el = $('#devlist')
  if (el) el.innerHTML = deviceListHtml()
}

function signal(rssi) {
  if (!Number.isFinite(rssi)) return ''
  return rssi > -60 ? 'Señal fuerte' : rssi > -80 ? 'Señal media' : 'Señal débil'
}

function calibrationCard() {
  const c = S.cal
  const field = (key, label) => `
    <div class="cal-row">
      <label>${label}</label>
      <div class="cal-ctl">
        <button class="btn small" data-act="calStep" data-key="${key}" data-d="-10">−10</button>
        <input type="number" inputmode="numeric" id="cal_${key}" value="${c[key]}" min="500" max="2500" step="10">
        <button class="btn small" data-act="calStep" data-key="${key}" data-d="10">+10</button>
        <button class="btn small primary" data-act="calTest" data-key="${key}">Probar</button>
      </div>
    </div>`
  return `<section class="card"><details ${S.calOpen ? 'open' : ''} id="calDetails">
    <summary><h2>Calibración del recorrido</h2></summary>
    <ol class="steps">
      <li>Quita la mano del exoesqueleto.</li>
      <li>Ajusta <b>Abierto</b> y pulsa <b>Probar</b> hasta que el mecanismo quede abierto sin forzar.</li>
      <li>Haz lo mismo con <b>Cerrado</b>. Deja un pequeño margen antes de los topes.</li>
      <li>Pulsa <b>Guardar calibración</b>.</li>
    </ol>
    ${field('open', 'Abierto (µs)')}
    ${field('closed', 'Cerrado (µs)')}
    <div class="cal-row"><label>Velocidad máxima (% del recorrido por segundo)</label>
      <div class="cal-ctl"><input type="number" inputmode="numeric" id="cal_speed" value="${Math.round(c.speed / 10)}" min="10" max="150" step="5"></div></div>
    <div class="row"><button class="btn ghost" data-act="release">Soltar servo</button>
      <button class="btn primary" data-act="calSave">Guardar calibración</button></div>
  </details></section>`
}

function patientSelect() {
  return `<label class="field"><span>Paciente</span><select id="patSel">
    <option value="">Sin paciente</option>
    ${S.patients.map((p) => `<option value="${esc(p.id)}" ${p.id === S.activeId ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}
  </select></label>`
}

function viewTherapy() {
  if (S.run) return runPanel()
  let html = `<section class="card">${patientSelect()}</section>`
  if (!connected()) html += `<div class="note">Conecta el exoesqueleto en <a data-act="tab" data-tab="dispositivo">Dispositivo</a> para poder iniciar.</div>`
  else if (busy() || devState() === 6) html += `<div class="note">El ESP32 está ocupado (${STATE_NAMES[devState()]}). Pulsa DETENER para terminar.</div>`

  html += MOVS.map((m) => {
    const p = paramsFor(m.id)
    const open = m.id === S.sel
    return `<section class="card mov ${open ? 'sel' : ''}">
      <button class="mov-head" data-act="selMov" data-id="${m.id}">
        <div><div class="code">${m.code}</div><div class="mov-name">${esc(m.name)}</div></div>
        <div class="mov-thumb">${curveSvg(m.kf, p.range, 120, 44, null)}</div>
      </button>
      ${open ? movEditor(m, p) : ''}
    </section>`
  }).join('')
  return html
}

function movEditor(m, p) {
  const slider = (key, label, val, fmt, mult = 1) => {
    const [lo, hi, st] = LIMITS[key]
    return `<label class="slider"><span>${label}<b id="v_${key}">${fmt(val)}</b></span>
      <input type="range" data-param="${key}" min="${lo * mult}" max="${hi * mult}" step="${st * mult}" value="${Math.round(val * mult)}"></label>`
  }
  const canStart = connected() && !busy() && devState() !== 6
  return `<div class="mov-body">
    <p class="muted">${esc(m.desc)}</p>
    <div class="mov-curve">${curveSvg(m.kf, p.range, 300, 90, null)}</div>
    ${slider('range', 'Recorrido', p.range, (v) => pct(v * 100), 100)}
    ${slider('durationS', 'Duración de cada repetición', p.durationS, (v) => `${v} s`)}
    ${slider('reps', 'Repeticiones por serie', p.reps, (v) => `${v}`)}
    ${slider('sets', 'Series', p.sets, (v) => `${v}`)}
    ${slider('restS', 'Descanso entre series', p.restS, (v) => `${v} s`)}
    <div class="row between"><span class="muted">Tiempo total: <b id="v_total">${mmss(totalS(p))}</b></span>
      <button class="link" data-act="resetParams">Valores por defecto</button></div>
    <button class="btn primary big" data-act="start" ${canStart ? '' : 'disabled'}>▶ Iniciar movimiento</button>
  </div>`
}

function runPanel() {
  const r = S.run
  const m = MOVS[r.mov - 1]
  return `<section class="card run">
    <div class="code">${m.code} · ${esc(r.patientName)}</div>
    <h2>${esc(m.name)}</h2>
    <div class="run-state" id="runState">${r.started ? '' : 'Enviando al ESP32…'}</div>
    <div class="run-grid">
      <div><span>Serie</span><b id="runSet">—</b></div>
      <div><span>Repetición</span><b id="runRep">—</b></div>
      <div><span>Restante</span><b id="runLeft">—</b></div>
    </div>
    <div class="bar thin"><div class="bar-fill" id="runBar"></div></div>
    <div class="mov-curve" id="runCurve">${curveSvg(m.kf, r.params.range, 300, 90, 0)}</div>
    ${livePanel()}
    <p class="muted center">Pulsa <b>DETENER</b> en cualquier momento para parar y soltar el servo.</p>
  </section>`
}

function viewManual() {
  if (!connected()) {
    return `<section class="card center"><h2>Control manual</h2>
      <p class="muted">Conecta el exoesqueleto para moverlo a mano.</p>
      <button class="btn primary" data-act="tab" data-tab="dispositivo">Ir a Dispositivo</button></section>`
  }
  const locked = busy()
  return `<section class="card">
    <h2>Control manual</h2>
    ${locked ? `<div class="note">Hay un movimiento de terapia en curso. Pulsa DETENER para usar el control manual.</div>` : ''}
    ${livePanel()}
    <label class="slider big"><span>Posición pedida <b id="v_manual">${S.manual} %</b></span>
      <input type="range" id="manual" min="0" max="100" step="1" value="${S.manual}" ${locked ? 'disabled' : ''}></label>
    <div class="bar-ends"><span>Abierto</span><span>Cerrado</span></div>
    <div class="quick">
      ${[0, 25, 50, 75, 100].map((v) => `<button class="btn" data-act="goto" data-v="${v}" ${locked ? 'disabled' : ''}>${v === 0 ? 'Abrir' : v === 100 ? 'Cerrar' : v + ' %'}</button>`).join('')}
    </div>
    <button class="btn ghost wide" data-act="release">Soltar servo</button>
    <p class="muted">El servo se mueve con la velocidad máxima de la calibración, nunca de golpe.</p>
  </section>`
}

function viewPatients() {
  const list = S.patients.length
    ? S.patients.map((p) => `<section class="card patient ${p.id === S.activeId ? 'active' : ''}">
        <div class="row between"><div>
          <div class="p-name">${esc(p.name)} ${p.id === S.activeId ? '<span class="tag">Activo</span>' : ''}</div>
          <div class="muted">${[p.age ? `${esc(p.age)} años` : '', p.hand ? `Mano ${esc(p.hand)}` : ''].filter(Boolean).join(' · ')}</div>
        </div></div>
        ${p.notes ? `<p class="p-notes">${esc(p.notes)}</p>` : ''}
        <div class="muted small">${S.history.filter((h) => h.patientId === p.id).length} sesiones</div>
        <div class="row">
          ${p.id === S.activeId ? '' : `<button class="btn small primary" data-act="activate" data-id="${esc(p.id)}">Seleccionar</button>`}
          <button class="btn small" data-act="editPatient" data-id="${esc(p.id)}">Editar</button>
          <button class="btn small danger-ghost" data-act="delPatient" data-id="${esc(p.id)}">Eliminar</button>
        </div></section>`).join('')
    : `<section class="card center muted">Todavía no hay pacientes.</section>`
  return `<div class="row between head"><h2>Pacientes</h2>
      <button class="btn primary" data-act="newPatient">+ Nuevo</button></div>
    ${list}
    <p class="muted small center">Los datos se guardan solo en este teléfono.</p>`
}

function viewHistory() {
  const items = S.histFilter === 'todos' ? S.history : S.history.filter((h) => (h.patientId || '') === S.histFilter)
  const reps = items.reduce((a, h) => a + (h.repsDone || 0), 0)
  const opts = `<option value="todos">Todos</option><option value="" ${S.histFilter === '' ? 'selected' : ''}>Sin paciente</option>` +
    S.patients.map((p) => `<option value="${esc(p.id)}" ${S.histFilter === p.id ? 'selected' : ''}>${esc(p.name)}</option>`).join('')
  return `<div class="row between head"><h2>Historial</h2></div>
    <section class="card">
      <label class="field"><span>Paciente</span><select id="histSel">${opts}</select></label>
      <div class="stats"><div><b>${items.length}</b><span>sesiones</span></div>
        <div><b>${reps}</b><span>repeticiones</span></div>
        <div><b>${items.filter((h) => h.result === 'completada').length}</b><span>completadas</span></div></div>
    </section>
    ${items.length ? items.map((h) => `<section class="card hist">
        <div class="row between"><span class="code">${esc(MOVS[h.mov - 1]?.code || '')}</span>
          <span class="badge ${h.result}">${RESULT_LABEL[h.result] || h.result}</span></div>
        <div class="mov-name">${esc(h.movName)}</div>
        <div class="muted">${esc(h.patientName)} · ${fmtDate(h.date)}</div>
        <div class="muted small">${h.repsDone}/${h.repsTotal} repeticiones · ${mmss(h.durationS)} ·
          recorrido ${pct(h.params.range * 100)} · ${h.params.durationS} s/rep · ${h.params.sets} series</div>
      </section>`).join('') : `<section class="card center muted">Sin sesiones registradas.</section>`}
    ${S.history.length ? `<button class="btn danger-ghost wide" data-act="clearHistory">Borrar todo el historial</button>` : ''}`
}

// ---------------------------------- Actualización en vivo (10 veces por segundo) ----------------------------------
function updateLive() {
  const [color, label] = connBadge()
  const pill = $('#pill')
  pill.className = `pill ${color}`
  pill.textContent = label
  $('#stopbar').hidden = !connected()

  const d = S.dev
  const posEl = $('#livePos')
  if (posEl) {
    const pos = d ? d.pos / 10 : 0
    posEl.textContent = d ? pct(pos) : '—'
    $('#liveBar').style.width = `${d ? pos : 0}%`
    $('#liveState').textContent = d ? STATE_NAMES[d.state] || '—' : 'Esperando datos…'
    $('#liveHand').innerHTML = handSvg(d ? d.pos / 1000 : 0)
  }

  if (S.run && $('#runSet')) {
    const r = S.run
    const p = r.params
    if (d && r.started) {
      $('#runState').textContent = STATE_NAMES[d.state] || ''
      $('#runSet').textContent = `${d.set || 1}/${p.sets}`
      $('#runRep').textContent = `${d.rep || 1}/${p.reps}`
      const totalMs = d.total || totalS(p) * 1000
      $('#runLeft').textContent = mmss((totalMs - d.elapsed) / 1000)
      $('#runBar').style.width = `${clamp((d.elapsed / totalMs) * 100, 0, 100)}%`
      const tl = timelineAt(p, d.elapsed / 1000)
      const dot = $('#curveDot')
      if (dot) {
        const m = MOVS[r.mov - 1]
        const ph = d.state === 3 && tl.cyclePhase != null ? tl.cyclePhase : 0
        dot.setAttribute('cx', (ph * 300).toFixed(1))
        dot.setAttribute('cy', (90 - 4 - shapeAt(m.kf, ph) * p.range * 82).toFixed(1))
        dot.style.opacity = d.state === 3 ? 1 : 0.3
      }
    }
  }
}

// ---------------------------------- Ventanas (modales) ----------------------------------
function renderModal() {
  const el = $('#modal')
  const key = S.modal ? S.modal.type + ':' + (S.modal.patient?.id || '') : ''
  if (key && el.dataset.key === key) return  // ya está abierta: no borrar lo que se está escribiendo
  el.dataset.key = key
  if (!S.modal) { el.hidden = true; el.innerHTML = ''; return }
  el.hidden = false
  if (S.modal.type === 'patient') {
    const p = S.modal.patient
    el.innerHTML = `<div class="sheet"><h2>${p.id ? 'Editar paciente' : 'Nuevo paciente'}</h2>
      <form id="patientForm">
        <label class="field"><span>Nombre *</span><input name="name" required maxlength="60" value="${esc(p.name || '')}"></label>
        <div class="row">
          <label class="field"><span>Edad</span><input name="age" type="number" min="0" max="120" inputmode="numeric" value="${esc(p.age || '')}"></label>
          <label class="field"><span>Mano tratada</span><select name="hand">
            ${['', 'derecha', 'izquierda'].map((h) => `<option value="${h}" ${p.hand === h ? 'selected' : ''}>${h || '—'}</option>`).join('')}
          </select></label>
        </div>
        <label class="field"><span>Notas (diagnóstico, observaciones)</span><textarea name="notes" rows="3" maxlength="500">${esc(p.notes || '')}</textarea></label>
        <div class="row"><button type="button" class="btn ghost" data-act="closeModal">Cancelar</button>
          <button type="submit" class="btn primary">Guardar</button></div>
      </form></div>`
  } else if (S.modal.type === 'safety') {
    el.innerHTML = `<div class="sheet"><h2>Antes de empezar</h2>
      <ul class="tips-list">
        <li>Haz las primeras pruebas <b>sin la mano</b> en el exoesqueleto.</li>
        <li>Calibra el recorrido (Dispositivo → Calibración) para que el servo nunca empuje contra los topes.</li>
        <li>Usa una fuente de 5–6 V solo para el servo, con la tierra (GND) unida al ESP32.</li>
        <li>El botón rojo <b>DETENER</b> siempre está abajo mientras hay conexión.</li>
      </ul>
      <button class="btn primary big" data-act="ackSafety">Entendido</button></div>`
  }
}

function closeModal() { S.modal = null; renderModal() }

// ---------------------------------- Interacción ----------------------------------
let manualTimer = null
let manualPending = null
function sendManual(v) {
  manualPending = v
  if (manualTimer) return
  send(`M ${Math.round(v * 10)}`)
  manualPending = null
  manualTimer = setTimeout(() => {
    manualTimer = null
    if (manualPending != null) sendManual(manualPending)
  }, 80)
}

function setTab(tab) {
  S.tab = tab
  render()
  window.scrollTo(0, 0)
}

document.addEventListener('click', (e) => {
  const t = e.target.closest('[data-act]')
  if (t) onAction(t.dataset.act, t, e)
})

function onAction(act, t, e) {
  switch (act) {
    case 'tab': return setTab(t.dataset.tab)
    case 'scan': S.connMsg = ''; return device.scan()
    case 'stopScan': return device.stopScan()
    case 'connect': return device.connect(t.dataset.id)
    case 'disconnect': return device.disconnect()
    case 'release': return send('S')
    case 'stop': return send('S')
    case 'selMov': {
      const id = Number(t.dataset.id)
      S.sel = S.sel === id ? 0 : id
      store.set('dy.sel', S.sel)
      return render()
    }
    case 'resetParams':
      delete S.params[S.sel]
      store.set('dy.params', S.params)
      return render()
    case 'start': return startRun()
    case 'goto': {
      const v = Number(t.dataset.v)
      S.manual = v
      const inp = $('#manual')
      if (inp) inp.value = v
      $('#v_manual').textContent = `${v} %`
      return send(`M ${v * 10}`)
    }
    case 'calStep': {
      readCal()
      const k = t.dataset.key
      S.cal[k] = clamp(S.cal[k] + Number(t.dataset.d), 500, 2500)
      $(`#cal_${k}`).value = S.cal[k]
      return send(`U ${S.cal[k]}`)
    }
    case 'calTest': {
      readCal()
      return send(`U ${S.cal[t.dataset.key]}`)
    }
    case 'calSave': {
      readCal()
      const { open, closed, speed } = S.cal
      if (Math.abs(closed - open) < 100) return toast('Abierto y cerrado deben diferir al menos 100 µs.')
      return send(`C ${open} ${closed} ${speed}`)
    }
    case 'newPatient': S.modal = { type: 'patient', patient: {} }; return renderModal()
    case 'editPatient': S.modal = { type: 'patient', patient: { ...S.patients.find((p) => p.id === t.dataset.id) } }; return renderModal()
    case 'delPatient': {
      const p = S.patients.find((x) => x.id === t.dataset.id)
      if (!p || !confirm(`¿Eliminar a ${p.name}? Su historial se conserva como “Sin paciente”.`)) return
      S.patients = S.patients.filter((x) => x.id !== p.id)
      S.history.forEach((h) => { if (h.patientId === p.id) { h.patientId = null; h.patientName = `${p.name} (eliminado)` } })
      if (S.activeId === p.id) S.activeId = null
      store.set('dy.patients', S.patients); store.set('dy.history', S.history); store.set('dy.active', S.activeId)
      return render()
    }
    case 'activate':
      S.activeId = t.dataset.id
      store.set('dy.active', S.activeId)
      toast('Paciente seleccionado')
      return render()
    case 'clearHistory':
      if (!confirm('¿Borrar todo el historial de sesiones? No se puede deshacer.')) return
      S.history = []
      store.set('dy.history', S.history)
      return render()
    case 'closeModal': return closeModal()
    case 'ackSafety': store.set('dy.safety', true); return closeModal()
  }
}

function readCal() {
  const num = (id, d) => { const v = Number($(id)?.value); return Number.isFinite(v) && v > 0 ? v : d }
  S.cal = {
    open: clamp(Math.round(num('#cal_open', S.cal.open)), 500, 2500),
    closed: clamp(Math.round(num('#cal_closed', S.cal.closed)), 500, 2500),
    speed: clamp(Math.round(num('#cal_speed', S.cal.speed / 10) * 10), 100, 1500),
  }
}

document.addEventListener('input', (e) => {
  const t = e.target
  if (t.dataset.param) {
    const key = t.dataset.param
    const p = paramsFor(S.sel)
    let v = Number(t.value)
    if (key === 'range') v = v / 100
    p[key] = v
    S.params[S.sel] = p
    store.set('dy.params', S.params)
    const label = { range: pct(v * 100), durationS: `${v} s`, reps: `${v}`, sets: `${v}`, restS: `${v} s` }[key]
    $(`#v_${key}`).textContent = label
    $('#v_total').textContent = mmss(totalS(p))
    if (key === 'range') {
      const m = MOVS[S.sel - 1]
      const sel = document.querySelector('.mov.sel')
      sel.querySelector('.mov-curve').innerHTML = curveSvg(m.kf, v, 300, 90, null)
      sel.querySelector('.mov-thumb').innerHTML = curveSvg(m.kf, v, 120, 44, null)
    }
  } else if (t.id === 'manual') {
    S.manual = Number(t.value)
    $('#v_manual').textContent = `${S.manual} %`
    sendManual(S.manual)
  }
})

document.addEventListener('change', (e) => {
  const t = e.target
  if (t.id === 'patSel') {
    S.activeId = t.value || null
    store.set('dy.active', S.activeId)
  } else if (t.id === 'histSel') {
    S.histFilter = t.value
    render()
  }
})

document.addEventListener('toggle', (e) => {
  if (e.target.id === 'calDetails') S.calOpen = e.target.open
}, true)

document.addEventListener('submit', (e) => {
  if (e.target.id !== 'patientForm') return
  e.preventDefault()
  const f = new FormData(e.target)
  const name = String(f.get('name') || '').trim()
  if (!name) return toast('Escribe el nombre.')
  const data = { name, age: String(f.get('age') || ''), hand: String(f.get('hand') || ''), notes: String(f.get('notes') || '').trim() }
  const editing = S.modal.patient
  if (editing.id) {
    Object.assign(S.patients.find((p) => p.id === editing.id), data)
    S.history.forEach((h) => { if (h.patientId === editing.id) h.patientName = name })
    store.set('dy.history', S.history)
  } else {
    const p = { id: uid(), createdAt: Date.now(), ...data }
    S.patients.push(p)
    if (!S.activeId) { S.activeId = p.id; store.set('dy.active', p.id) }
  }
  store.set('dy.patients', S.patients)
  S.modal = null
  render()
})

document.querySelectorAll('.tabs button').forEach((b) => b.addEventListener('click', () => setTab(b.dataset.tab)))
$('#btnStop').addEventListener('click', () => send('S'))

// Botón «atrás» de Android: cierra la ventana abierta o vuelve a Dispositivo; si no, sale de la app.
window.dycoreBack = () => {
  if (S.modal) { closeModal(); return true }
  if (S.tab !== 'dispositivo') { setTab('dispositivo'); return true }
  return false
}

let toastTimer = null
function toast(msg, ms = 3000) {
  const el = $('#toast')
  el.textContent = msg
  el.hidden = false
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => { el.hidden = true }, ms)
}

// Refresca el indicador «Sin datos» si el ESP32 deja de enviar
setInterval(() => { if (connected()) updateLive() }, 1000)

if (!store.get('dy.safety', false)) S.modal = { type: 'safety' }
render()
