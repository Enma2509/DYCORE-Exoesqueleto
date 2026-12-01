'use strict'
// Los 5 movimientos de terapia (mismas curvas que el firmware del ESP32 y que el proyecto original).
// Cada curva es una lista de fotogramas [fase 0–1, posición 0–1]: 0 = mano abierta, 1 = cierre máximo.

window.MOVS = [
  {
    id: 1, code: 'MOV-01', name: 'Apertura y cierre global',
    desc: 'Ciclo completo: abrir, cerrar con mantenimiento y volver a abrir.',
    kf: [[0, 0], [0.15, 0], [0.45, 1], [0.7, 1], [1, 0]],
    def: { range: 0.9, durationS: 6, reps: 5, sets: 2, restS: 10 },
  },
  {
    id: 2, code: 'MOV-02', name: 'Flexión parcial y retorno',
    desc: 'Cierre hasta la mitad del recorrido, breve mantenimiento y retorno.',
    kf: [[0, 0], [0.4, 0.5], [0.6, 0.5], [1, 0]],
    def: { range: 1, durationS: 4, reps: 8, sets: 2, restS: 10 },
  },
  {
    id: 3, code: 'MOV-03', name: 'Flexión progresiva por etapas',
    desc: 'Cierre en tres escalones con pausas y retorno continuo.',
    kf: [[0, 0], [0.18, 0.33], [0.3, 0.33], [0.46, 0.66], [0.58, 0.66], [0.74, 1], [0.84, 1], [1, 0]],
    def: { range: 0.9, durationS: 9, reps: 4, sets: 2, restS: 15 },
  },
  {
    id: 4, code: 'MOV-04', name: 'Extensión progresiva por etapas',
    desc: 'Desde cierre, apertura en tres escalones con pausas y retorno.',
    kf: [[0, 1], [0.18, 0.66], [0.3, 0.66], [0.46, 0.33], [0.58, 0.33], [0.74, 0], [0.84, 0], [1, 1]],
    def: { range: 0.9, durationS: 9, reps: 4, sets: 2, restS: 15 },
  },
  {
    id: 5, code: 'MOV-05', name: 'Alternancia de recorrido corto',
    desc: 'Oscilaciones rápidas de poca amplitud alrededor de la zona media.',
    kf: [[0, 0.4], [0.17, 0.6], [0.33, 0.4], [0.5, 0.6], [0.67, 0.4], [0.83, 0.6], [1, 0.4]],
    def: { range: 1, durationS: 5, reps: 6, sets: 2, restS: 8 },
  },
]

// Límites de los parámetros [mínimo, máximo, paso] (los mismos que valida el ESP32).
window.LIMITS = {
  range: [0.1, 1, 0.05],
  durationS: [2, 20, 1],
  reps: [1, 30, 1],
  sets: [1, 10, 1],
  restS: [0, 120, 5],
}

/** Interpolación suave (smoothstep) entre fotogramas. */
window.shapeAt = function (kf, phase) {
  const f = Math.min(1, Math.max(0, phase))
  for (let i = 1; i < kf.length; i++) {
    if (f <= kf[i][0]) {
      const [x0, y0] = kf[i - 1]
      const [x1, y1] = kf[i]
      let r = x1 === x0 ? 1 : (f - x0) / (x1 - x0)
      r = r * r * (3 - 2 * r)
      return y0 + (y1 - y0) * r
    }
  }
  return kf[kf.length - 1][1]
}

window.totalS = (p) => p.sets * p.reps * p.durationS + (p.sets - 1) * p.restS
