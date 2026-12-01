'use strict'
// ESP32 SIMULADO. Solo se usa cuando la app se abre en un navegador (sin Bluetooth nativo), para
// probar la interfaz sin hardware. Reproduce el mismo protocolo de texto y la misma lógica que
// firmware/src/main.cpp.

window.DycoreSim = {
  create(emit) {
    const fw = {
      state: 0, pos: 0, target: 0, pwm: false,
      cal: { open: 1000, closed: 2000, speed: 1000 },
      prog: { mov: 0, range: 0, durMs: 0, reps: 0, sets: 0, restMs: 0 },
      set: 0, rep: 0, elapsed: 0, t0: 0, raw: 1500, rawT: 1500,
    }
    let connected = false
    let scanTimer = null
    let lastCtl = performance.now()
    const name = 'Dycore-DEMO'

    const line = (t) => { if (connected) emit({ type: 'data', text: t }) }
    const ev = (code, d) => line(d ? `E,${code},${d}` : `E,${code}`)
    const info = () => line(`I,dycore-sim,${fw.cal.open},${fw.cal.closed},${fw.cal.speed},18`)
    const running = () => fw.state >= 2 && fw.state <= 5
    const total = () => fw.prog.mov ? fw.prog.sets * fw.prog.reps * fw.prog.durMs + (fw.prog.sets - 1) * fw.prog.restMs : 0
    const shape = (phase) => window.shapeAt(window.MOVS[fw.prog.mov - 1].kf, phase) * 1000

    function release(reason) {
      const was = fw.state !== 0
      fw.state = 0; fw.pwm = false; fw.target = fw.pos; fw.elapsed = 0
      if (was || reason === 'STOP') ev(reason)
    }

    function handle(cmd) {
      const parts = cmd.trim().split(/\s+/)
      const c = (parts[0] || '').toUpperCase()
      const n = parts.slice(1).map(Number)
      const reject = (why) => ev('RECHAZADO', why)
      switch (c) {
        case 'P': return
        case 'S': return release('STOP')
        case 'I': return info()
        case 'M':
          if (running()) return reject('movimiento_en_curso')
          if (fw.state === 6) fw.pos = Math.min(1000, Math.max(0, (fw.raw - fw.cal.open) * 1000 / (fw.cal.closed - fw.cal.open)))
          fw.target = Math.min(1000, Math.max(0, n[0] | 0)); fw.pwm = true; fw.state = 1
          return
        case 'R': {
          if (running()) return reject('movimiento_en_curso')
          if (fw.state === 6) return reject('termina_la_calibracion')
          const [mov, range, durMs, reps, sets, restMs] = n
          if (!(mov >= 1 && mov <= 5)) return reject('movimiento_desconocido')
          if (!(range >= 100 && range <= 1000 && durMs >= 2000 && durMs <= 20000 && reps >= 1 && reps <= 30 && sets >= 1 && sets <= 10 && restMs >= 0 && restMs <= 120000)) return reject('parametros_invalidos')
          fw.prog = { mov, range, durMs, reps, sets, restMs }
          fw.set = 1; fw.rep = 1; fw.elapsed = 0; fw.pwm = true; fw.state = 2
          return ev('INICIO')
        }
        case 'U':
          if (running()) return reject('movimiento_en_curso')
          if (!(n[0] >= 500 && n[0] <= 2500)) return reject('pulso_fuera_de_rango')
          if (fw.state !== 6) fw.raw = fw.cal.open + (fw.cal.closed - fw.cal.open) * fw.pos / 1000
          fw.rawT = n[0]; fw.pwm = true; fw.state = 6
          return
        case 'C': {
          if (running()) return reject('movimiento_en_curso')
          const [o, cl, sp] = n
          if (!(o >= 500 && o <= 2500 && cl >= 500 && cl <= 2500 && Math.abs(cl - o) >= 100 && sp >= 100 && sp <= 1500)) return reject('calibracion_invalida')
          fw.cal = { open: o, closed: cl, speed: sp }
          fw.state = 0; fw.pwm = false; fw.pos = 0; fw.target = 0
          ev('CAL_OK'); return info()
        }
        default: return reject('orden_desconocida')
      }
    }

    function ramp(target, dt) {
      const step = fw.cal.speed * dt
      fw.pos = Math.min(1000, Math.max(0, fw.pos + Math.min(step, Math.max(-step, target - fw.pos))))
    }

    function control(now, dt) {
      if (fw.state === 0) return
      if (fw.state === 6) {
        const step = 600 * dt
        fw.raw += Math.min(step, Math.max(-step, fw.rawT - fw.raw))
        fw.pos = Math.min(1000, Math.max(0, (fw.raw - fw.cal.open) * 1000 / (fw.cal.closed - fw.cal.open)))
        return
      }
      const p = fw.prog
      if (fw.state === 2) {
        fw.target = shape(0) * p.range / 1000
        if (Math.abs(fw.pos - fw.target) <= 5) { fw.state = 3; fw.t0 = now }
      }
      if (fw.state === 3 || fw.state === 4) {
        fw.elapsed = Math.round(now - fw.t0)
        let t = fw.elapsed
        const block = p.reps * p.durMs
        let done = true
        for (let s = 1; s <= p.sets; s++) {
          if (t < block) {
            const r = Math.floor(t / p.durMs)
            fw.state = 3; fw.set = s; fw.rep = r + 1
            fw.target = shape((t - r * p.durMs) / p.durMs) * p.range / 1000
            done = false; break
          }
          t -= block
          if (s < p.sets) {
            if (t < p.restMs) {
              fw.state = 4; fw.set = s; fw.rep = p.reps
              fw.target = (p.restMs - t < 1500) ? shape(0) * p.range / 1000 : 0
              done = false; break
            }
            t -= p.restMs
          }
        }
        if (done) { fw.state = 5; fw.set = p.sets; fw.rep = p.reps; fw.target = 0 }
      }
      if (fw.state === 5) {
        fw.target = 0
        if (fw.pos <= 2) { ramp(0, dt); return release('FIN') }
      }
      ramp(fw.target, dt)
    }

    setInterval(() => {
      const now = performance.now()
      const dt = Math.min(0.1, (now - lastCtl) / 1000)
      lastCtl = now
      control(now, dt)
    }, 20)

    setInterval(() => {
      const p = fw.prog
      line(`S,${fw.state},${Math.round(fw.pos)},${Math.round(fw.target)},${p.mov},${fw.set},${p.sets},${fw.rep},${p.reps},${fw.elapsed},${total()}`)
    }, 100)

    return {
      simulated: true,
      scan() {
        clearTimeout(scanTimer)
        emit({ type: 'scanStart' })
        setTimeout(() => emit({ type: 'scan', id: 'DEMO', name, rssi: -48 }), 500)
        scanTimer = setTimeout(() => emit({ type: 'scanEnd' }), 2500)
      },
      stopScan() { clearTimeout(scanTimer); emit({ type: 'scanEnd' }) },
      connect() {
        clearTimeout(scanTimer)
        emit({ type: 'scanEnd' })
        emit({ type: 'state', state: 'conectando', message: '', name })
        setTimeout(() => {
          connected = true
          emit({ type: 'state', state: 'conectado', message: '', name })
          info()
        }, 600)
      },
      disconnect() {
        handle('S')
        setTimeout(() => {
          connected = false
          emit({ type: 'state', state: 'desconectado', message: 'Desconectado', name: '' })
        }, 150)
      },
      send(t) { if (connected) handle(t) },
    }
  },
}
