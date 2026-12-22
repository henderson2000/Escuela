// Simulación de un torno paralelo para manejarlo: husillo con caja de velocidades, carro longitudinal y
// transversal con volantes, avance automático, corte de material, desgaste por calor y seguridad.
//
// Medidas en milímetros. La pieza está tomada en el plato: x = 0 es la cara de las garras y la pieza
// sobresale hacia +x. El radio de la punta de la herramienta se mide desde el eje.

export const STOCK_R = 20 // barra de Ø40
export const STOCK_L = 90 // largo que sobresale del plato
export const STEP = 0.25 // resolución del perfil (mm)
export const N = Math.round(STOCK_L / STEP) + 1
const EPS = 1e-3 // menos que esto no es material: es redondeo del perfil (mm)
export const TOOL_W = 1.0 // ancho de la punta que corta (mm)
export const CHUCK_R = 62 // radio hasta donde llegan plato y garras

export const SPEEDS = [45, 70, 110, 180, 280, 450, 710, 1120, 1800]
export const FEEDS = [0.05, 0.1, 0.15, 0.2, 0.3]

/** volantes: cuánto avanza cada uno por vuelta y en cuántas divisiones está grabado su nonio */
export type Axis = 'x' | 'r' | 'c'
export const WHEELS: Record<Axis, { perTurn: number; divs: number; diameter: boolean; max: number }> = {
  // longitudinal: 20 mm por vuelta, 200 divisiones de 0,1 mm
  x: { perTurn: 20, divs: 200, diameter: false, max: 60 },
  // transversal: 2 mm de avance (4 mm en diámetro) por vuelta, 200 divisiones de 0,02 mm en diámetro
  r: { perTurn: 2, divs: 200, diameter: true, max: 16 },
  // charriot: 2 mm por vuelta, 100 divisiones de 0,02 mm
  c: { perTurn: 2, divs: 100, diameter: false, max: 12 },
}
export const COMP_MAX = 60 // recorrido del charriot (mm)
const COMP_START = 20

export type MaterialId = 'acero' | 'aluminio' | 'bronce'
export const MATERIALS: Record<MaterialId, { name: string; vc: number; maxDepth: number; color: string; scale: string }> = {
  acero: { name: 'Acero SAE 1010', vc: 25, maxDepth: 2, color: '#c7ced6', scale: '#5d6670' },
  aluminio: { name: 'Aluminio', vc: 90, maxDepth: 3, color: '#dfe4ea', scale: '#a9b1ba' },
  bronce: { name: 'Bronce', vc: 40, maxDepth: 2.5, color: '#d9a35b', scale: '#8a6534' },
}

export type Dir = 1 | 0 | -1

export interface Incident {
  at: number
  kind: 'peligro' | 'rotura' | 'aviso'
  text: string
}

export interface SafetyState {
  anteojos: boolean
  llave: boolean // la llave del plato está puesta
  ajustada: boolean // la pieza está bien ajustada en el plato
  proteccion: boolean // protección del plato bajada
}

export class LatheSim {
  material: MaterialId = 'acero'
  /** radio de la pieza en cada punto del eje (0 = ya no hay material) */
  r = new Float32Array(N).fill(STOCK_R)
  /** terminación de cada punto: 0 sin mecanizar, 1..3 buena, regular, mala */
  finish = new Uint8Array(N)
  /** terminación de la cara de la punta (refrentado) */
  faceFinish = 0
  /** cuánto se avanzó hacia el centro en este refrentado, y cuánto de eso fue demasiado rápido */
  private faceRun = { total: 0, bad: 0 }
  /** cambia cada vez que se modifica la pieza (para rehacer el 3D) */
  version = 0

  // máquina
  power = false
  dir: Dir = 0
  speedIdx = 3
  /** giro actual (rpm), sube y baja con inercia */
  rpm = 0
  angle = 0
  emergency = false

  // carros
  x = 110 // punta de la herramienta sobre el eje (mm desde el plato)
  rad = 30 // radio de la punta de la herramienta
  jogX = 0 // velocidad pedida con el volante (mm/s)
  jogR = 0
  jogC = 0
  /** charriot: cuánto está corrido hacia el plato y cuántos grados está girado */
  comp = COMP_START
  compAngle = 0
  /** lo que se giró en cada volante y todavía no se movió (mm) */
  private pending: Record<Axis, number> = { x: 0, r: 0, c: 0 }
  feedIdx = 1
  autoX: Dir = 0 // avance automático longitudinal (-1 hacia el plato)
  autoR: Dir = 0 // avance automático transversal (-1 hacia el centro)

  // herramienta
  heat = 0 // 0..100
  wear = 0 // 0..100: con 100 la cuchilla queda desafilada
  broken = false
  /** profundidad de corte (radial) de la última pasada y avance por vuelta */
  depth = 0
  feedRev = 0
  cutting = false
  /** cuánto falta (s) para dar por terminado el corte: el perfil se corta de a una celda por vez */
  private cutHold = 0
  touched = false

  // nonios: lo que se resta para mostrar (poner a cero)
  zeroX = COMP_START
  zeroD = 0
  zeroC = COMP_START

  safety: SafetyState = { anteojos: false, llave: true, ajustada: false, proteccion: false }
  incidents: Incident[] = []
  time = 0
  /** acelera el tiempo (para no esperar tanto las pasadas largas con avance automático) */
  timeScale = 1
  /** la pieza salió despedida */
  thrown = false
  /** virutas nuevas en este paso (para la animación) */
  chips = 0
  private lastWarn: Record<string, number> = {}

  get targetRpm() {
    return this.power && this.dir !== 0 && !this.emergency ? SPEEDS[this.speedIdx] : 0
  }
  get running() {
    return this.rpm > 1
  }
  /** posición de cada carro (la punta depende de los dos carros y del charriot) */
  get carX() {
    return this.x + this.comp * Math.cos((this.compAngle * Math.PI) / 180)
  }
  get crossR() {
    return this.rad - this.comp * Math.sin((this.compAngle * Math.PI) / 180)
  }
  /** vueltas que lleva dadas cada volante (sirve para dibujarlo) */
  turns(axis: Axis) {
    const pos = axis === 'x' ? this.carX : axis === 'r' ? this.crossR : this.comp
    return pos / WHEELS[axis].perTurn
  }
  get mat() {
    return MATERIALS[this.material]
  }

  /** rpm recomendadas para el diámetro que se está cortando */
  recommendedRpm(d = 2 * Math.max(this.rad, 2)) {
    return (1000 * this.mat.vc) / (Math.PI * Math.min(d, 2 * STOCK_R))
  }

  /** largo actual de la pieza (desde el plato) */
  length() {
    for (let i = N - 1; i >= 0; i--) if (this.r[i] > 0.01) return i * STEP
    return 0
  }

  /** Ø de la pieza a una distancia x del plato */
  diameterAt(x: number) {
    const i = Math.round(x / STEP)
    if (i < 0 || i >= N) return 0
    return 2 * this.r[i]
  }

  resetPiece(mat?: MaterialId) {
    if (mat) this.material = mat
    this.r.fill(STOCK_R)
    this.finish.fill(0)
    this.faceFinish = 0
    this.faceRun = { total: 0, bad: 0 }
    this.version++
    this.thrown = false
    this.broken = false
    this.heat = 0
    this.wear = 0
    this.incidents = []
    this.time = 0
    this.x = 110
    this.rad = 30
    this.comp = COMP_START
    this.compAngle = 0
    this.zeroX = COMP_START
    this.zeroD = 0
    this.zeroC = COMP_START
    this.dropPending()
    this.cutHold = 0
    this.cutting = false
    this.autoX = 0
    this.autoR = 0
    this.power = false
    this.dir = 0
    this.rpm = 0
    this.emergency = false
    this.touched = false
    this.safety = { anteojos: false, llave: true, ajustada: false, proteccion: false }
    this.lastWarn = {}
    this.timeScale = 1
  }

  changeTool() {
    if (this.running) return this.log('peligro', 'Nunca cambies la herramienta con el torno girando. Pará el husillo primero.')
    this.broken = false
    this.wear = 0
    this.heat = 0
    this.log('aviso', 'Cuchilla nueva, bien afilada y a la altura del eje.')
  }

  log(kind: Incident['kind'], text: string, key?: string, every = 4000) {
    const k = key ?? text
    if (this.lastWarn[k] !== undefined && this.time - this.lastWarn[k] < every) return
    this.lastWarn[k] = this.time
    this.incidents.push({ at: this.time, kind, text })
    if (this.incidents.length > 40) this.incidents.shift()
  }

  /* ---- mandos */

  setPower(on: boolean) {
    this.power = on
    if (!on) this.dir = 0
  }

  setDir(d: Dir) {
    if (d !== 0) {
      if (!this.power) return this.log('aviso', 'Primero encendé la llave general del torno.')
      if (this.emergency) return this.log('aviso', 'Está apretada la parada de emergencia: soltala para volver a arrancar.')
      if (this.thrown) return this.log('aviso', 'Reiniciá la pieza antes de seguir.')
      if (this.safety.llave) {
        this.log('peligro', '¡La llave del plato salió despedida! Siempre sacá la llave del plato antes de arrancar.', 'llave', 0)
        this.safety.llave = false
        this.dir = 0
        return
      }
      if (!this.safety.anteojos) this.log('peligro', 'Estás trabajando sin anteojos de seguridad: las virutas salen calientes y con filo.', 'anteojos')
      if (!this.safety.proteccion) this.log('aviso', 'Bajá la protección del plato antes de arrancar.', 'proteccion')
    }
    this.dir = d
  }

  setSpeed(i: number) {
    if (this.running) {
      this.log('peligro', '¡Crack! Nunca cambies la velocidad con el husillo girando: se rompen los engranajes. Pará y esperá a que se detenga.', 'caja', 2000)
      return
    }
    this.speedIdx = Math.max(0, Math.min(SPEEDS.length - 1, i))
  }

  setEmergency(v: boolean) {
    this.emergency = v
    if (v) {
      this.dir = 0
      this.autoX = 0
      this.autoR = 0
      this.dropPending()
    }
  }

  setAuto(axis: 'x' | 'r', d: Dir) {
    if (d !== 0 && !this.running) return this.log('aviso', 'El avance automático se embraga con el husillo girando.')
    if (axis === 'x') {
      this.autoX = d
      if (d) this.autoR = 0
    } else {
      this.autoR = d
      if (d) this.autoX = 0
    }
  }

  setSafety(k: keyof SafetyState, v: boolean) {
    if (this.running && (k === 'ajustada' || k === 'llave' || k === 'proteccion')) {
      this.log('peligro', 'Con el plato girando no se toca: pará el torno primero.')
      return
    }
    this.safety[k] = v
  }

  /** gira un volante: mm de avance de ese carro (se mueve de a poco en step, como en la máquina) */
  turn(axis: Axis, mm: number) {
    this.pending[axis] += mm
  }
  private dropPending() {
    this.pending.x = 0
    this.pending.r = 0
    this.pending.c = 0
  }
  /** velocidad (mm/s reales) con la que se consume lo girado en un volante */
  private handSpeed(axis: Axis, realDt: number) {
    const p = this.pending[axis]
    if (p === 0) return 0
    const max = WHEELS[axis].max
    const v = Math.abs(p) < 0.004 ? p / realDt : p / Math.max(0.05, realDt)
    const lim = Math.max(-max, Math.min(max, v))
    this.pending[axis] = Math.abs(p - lim * realDt) < 1e-9 ? 0 : p - lim * realDt
    return lim
  }

  /* ---- paso de simulación */

  step(dt: number) {
    this.time += dt * 1000
    this.chips = 0
    // inercia del husillo
    const target = this.targetRpm
    const acc = this.emergency ? 4000 : 900 // rpm/s
    if (this.rpm < target) this.rpm = Math.min(target, this.rpm + acc * dt)
    else this.rpm = Math.max(target, this.rpm - acc * 1.4 * dt)
    this.angle = (this.angle + (this.dir >= 0 ? 1 : -1) * (this.rpm / 60) * 2 * Math.PI * dt) % (2 * Math.PI)
    if (!this.running) {
      this.autoX = 0
      this.autoR = 0
    }

    // velocidad de los carros
    const feed = FEEDS[this.feedIdx]
    const autoSpeed = (feed * this.rpm) / 60 // mm/s
    // los volantes se mueven en tiempo real aunque se acelere la simulación
    const realDt = dt / this.timeScale
    let vc = (this.jogC + this.handSpeed('c', realDt)) / this.timeScale
    const newComp = Math.max(0, Math.min(COMP_MAX, this.comp + vc * dt))
    vc = (newComp - this.comp) / dt
    const ang = (this.compAngle * Math.PI) / 180
    const vx = (this.jogX + this.handSpeed('x', realDt)) / this.timeScale + this.autoX * autoSpeed - vc * Math.cos(ang)
    const vr = (this.jogR + this.handSpeed('r', realDt)) / this.timeScale + this.autoR * autoSpeed * 0.5 + vc * Math.sin(ang)
    this.feedRev = this.rpm > 1 ? (Math.abs(vx) + Math.abs(vr)) / (this.rpm / 60) : 0

    // se mueve en pasos chicos para que el corte no "salte" material
    const dx = vx * dt
    const dr = vr * dt
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dr)) / 0.1))
    let cut = false
    for (let k = 0; k < n; k++) {
      if (!this.moveTo(this.x + dx / n, this.rad + dr / n)) {
        this.dropPending()
        break
      }
      this.comp += (vc * dt) / n
      cut ||= this.chips > 0
    }
    const speed = Math.hypot(vx, vr)
    if (cut) this.cutHold = speed > 0 ? (1.5 * STEP) / speed : 0
    else this.cutHold = speed > 0 ? this.cutHold - dt : 0
    this.cutting = cut || this.cutHold > 0

    // calor de la cuchilla
    if (this.cutting) {
      const rec = this.recommendedRpm(2 * this.rad + 2 * this.depth)
      const ratio = this.rpm / rec
      const heatIn = Math.max(0, ratio - 1.3) * 14 + Math.max(0, this.depth - this.mat.maxDepth * 0.8) * 5
      this.heat = Math.max(0, Math.min(100, this.heat + (heatIn - 2) * dt))
      const before = this.wear
      if (before < 100) this.wear = Math.min(99, before + (0.04 + Math.max(0, ratio - 1.3)) * dt)
      if (before <= 70 && this.wear > 70) this.log('aviso', 'La cuchilla está perdiendo el filo: el corte va a salir rayado. Pará el torno y cambiala.', 'gastada', 0)
      if (ratio > 1.6) this.log('aviso', `Muchas vueltas para este diámetro: la cuchilla se recalienta. Para Ø${(2 * this.rad).toFixed(0)} conviene ≈ ${Math.round(rec)} rpm.`, 'rpm-alta', 6000)
      // cerca del centro ninguna máquina llega a las rpm ideales: ahí no se reta al alumno
      if (this.rpm / Math.min(rec, SPEEDS[SPEEDS.length - 1]) < 0.35 && 2 * this.rad > 16) this.log('aviso', 'Muy pocas vueltas: el corte sale feo. Subí la velocidad.', 'rpm-baja', 6000)
      if (this.heat > 60 && this.timeScale > 1) {
        this.timeScale = 1
        this.log('aviso', '¡La cuchilla está muy caliente! Volví el tiempo a ×1 para que puedas reaccionar: bajá las rpm o desembragá.', 'caliente', 0)
      }
      if (this.heat >= 100 && this.wear < 100) {
        this.wear = 100
        this.log('rotura', 'La cuchilla se quemó (perdió el filo por el calor). Bajá las rpm y cambiá la herramienta.', 'quemada', 0)
      }
    } else {
      this.heat = Math.max(0, this.heat - 12 * dt)
    }
  }

  /**
   * Lleva la punta a (nx, nr). Si encuentra material, lo corta (o choca).
   * Devuelve false si el movimiento se frenó.
   */
  private moveTo(nx: number, nr: number): boolean {
    nx = Math.max(-25, Math.min(260, nx))
    nr = Math.max(-2, Math.min(90, nr))

    // choque con el plato y las garras
    if (nx < 1.5 && nr < CHUCK_R) {
      if (this.running) {
        this.log('peligro', '¡Choque contra las garras del plato! Fijate siempre el recorrido del carro antes de usar el avance automático.', 'plato', 1000)
        this.broken = true
        this.setEmergency(true)
        this.emergency = false
      } else this.log('aviso', 'La herramienta toca el plato: no se puede avanzar más hacia ese lado.', 'plato-parado', 2000)
      this.autoX = 0
      this.autoR = 0
      this.jogX = 0
      return false
    }

    // ¿qué material hay bajo la punta?
    const i0 = Math.max(0, Math.ceil(nx / STEP))
    const i1 = Math.min(N - 1, Math.floor((nx + TOOL_W) / STEP))
    let maxDepth = 0
    for (let i = i0; i <= i1; i++) if (this.r[i] > 0) maxDepth = Math.max(maxDepth, this.r[i] - Math.max(nr, 0))
    if (maxDepth <= EPS || this.thrown) {
      this.x = nx
      this.rad = nr
      return true
    }

    if (!this.running || this.broken || this.wear >= 100) {
      if (maxDepth > 0.02) {
        if (!this.running) this.log('aviso', 'La herramienta toca la pieza con el husillo parado. Primero arrancá el torno, después acercá la cuchilla.', 'parado', 3000)
        else this.log('aviso', this.broken ? 'La cuchilla está rota: no corta. Cambiala.' : 'La cuchilla está desafilada: no corta. Cambiala.', 'sin-filo', 3000)
        this.autoX = 0
        this.autoR = 0
        return false
      }
    }

    if (!this.safety.ajustada) {
      this.thrown = true
      this.log('peligro', '¡La pieza salió despedida del plato! No estaba bien ajustada. Siempre ajustá las garras con la llave (y después sacala).', 'despedida', 0)
      this.setEmergency(true)
      this.emergency = false
      return false
    }

    if (!this.touched) {
      this.touched = true
      this.log('aviso', '¡Tocó la pieza! Buen momento para poner el nonio en cero.', 'toco', 60000)
    }

    // profundidad de la pasada: lo que se saca en el punto más cargado
    const depthCut = maxDepth
    if (depthCut > this.mat.maxDepth * 2.2) {
      this.broken = true
      this.log('rotura', `¡Se rompió la cuchilla! Pasada de ${depthCut.toFixed(1).replace('.', ',')} mm: en ${this.mat.name} no pases de ${this.mat.maxDepth.toString().replace('.', ',')} mm por pasada.`, 'rotura', 0)
      this.autoX = 0
      this.autoR = 0
      this.jogX = 0
      this.jogR = 0
      return false
    }
    if (depthCut > this.mat.maxDepth) this.log('aviso', `Pasada muy profunda (${depthCut.toFixed(1).replace('.', ',')} mm): el torno se esfuerza y vibra.`, 'profunda', 5000)
    if (this.feedRev > 0.45) this.log('aviso', `Avance muy rápido (${this.feedRev.toFixed(2).replace('.', ',')} mm/vuelta): la superficie queda rayada. Girá el volante más despacio.`, 'avance', 5000)

    // terminación según avance por vuelta
    const fin = this.feedRev <= 0.12 ? 1 : this.feedRev <= 0.3 ? 2 : 3
    for (let i = i0; i <= i1; i++) {
      if (this.r[i] > 0 && this.r[i] - nr > EPS) {
        this.r[i] = Math.max(0, nr)
        this.finish[i] = this.wear > 70 ? 3 : fin
        this.chips++
      }
    }
    if (nr < this.rad) {
      this.faceRun.total += this.rad - nr
      if (fin === 3) this.faceRun.bad += this.rad - nr
    }
    // la cuchilla llegó al centro: la parte de la derecha se corta (refrentado completo o tronzado)
    if (nr <= 0.15) {
      for (let i = i0; i < N; i++) {
        if (this.r[i] > 0) this.chips++
        this.r[i] = 0
      }
      const { total, bad } = this.faceRun
      if (total > 1) this.faceFinish = this.wear > 70 || bad / total > 0.15 ? 3 : 1
      this.faceRun = { total: 0, bad: 0 }
    }
    this.depth = depthCut
    this.version++
    this.x = nx
    this.rad = nr
    return true
  }
}

/* ------------------------------------------------------------------ planos (misiones) */

export interface Mission {
  id: string
  name: string
  desc: string
  material: MaterialId
  /** largo total pedido (desde el plato) */
  length: number
  /** tramos de diámetro, medidos desde la punta de la pieza hacia el plato */
  steps: { len: number; d: number }[]
  tolD: number
  tolL: number
  tips: string[]
}

export const MISSIONS: Mission[] = [
  {
    id: 'refrentado',
    name: '1 · Refrentado',
    desc: 'Dejá la pieza con un largo de 87 mm refrentando la cara de la punta.',
    material: 'aluminio',
    length: 87,
    steps: [],
    tolD: 0.1,
    tolL: 0.2,
    tips: [
      'Poné la cuchilla a la derecha de la pieza y acercala con el volante longitudinal hasta rozar la cara.',
      'Retirá la herramienta hacia afuera, poné el nonio longitudinal en cero y avanzá 1 mm.',
      'Con el husillo girando, llevá la cuchilla al centro con el carro transversal (o con el avance automático transversal).',
      'Repetí hasta sacar los 3 mm. Medí el largo con el torno parado.',
    ],
  },
  {
    id: 'cilindrado',
    name: '2 · Cilindrado',
    desc: 'Tornear un Ø34 en los primeros 45 mm desde la punta. Lo demás queda en Ø40.',
    material: 'acero',
    length: 90,
    steps: [{ len: 45, d: 34 }],
    tolD: 0.1,
    tolL: 0.5,
    tips: [
      'Hay que sacar 3 mm por lado: hacelo en dos pasadas de desbaste y una de terminación.',
      'Rozá el diámetro, poné el nonio transversal en cero y entrá la profundidad.',
      'Con el avance automático hacia el plato, desembragá a 45 mm de la punta (mirá el nonio longitudinal).',
      'Para la última pasada usá un avance fino (0,05 o 0,1 mm/vuelta) y no te pases de las rpm recomendadas: el acero quema la cuchilla.',
    ],
  },
  {
    id: 'escalonado',
    name: '3 · Eje escalonado',
    desc: 'Refrentá a 85 mm de largo y tornear dos escalones: Ø30 × 25 mm y Ø36 × 30 mm.',
    material: 'acero',
    length: 85,
    steps: [
      { len: 25, d: 30 },
      { len: 30, d: 36 },
    ],
    tolD: 0.1,
    tolL: 0.5,
    tips: ['Primero refrentá, después cilindrá el escalón más grande en todo su largo (55 mm) y por último el más chico (25 mm).', 'Recordá recalcular las rpm: a menor diámetro, más vueltas.'],
  },
]

/** diámetro pedido por el plano a una distancia x del plato (0 si ahí no tiene que haber material) */
export function targetDiameter(m: Mission, x: number) {
  if (x > m.length) return 0
  let fromTip = m.length - x
  for (const s of m.steps) {
    if (fromTip <= s.len) return s.d
    fromTip -= s.len
  }
  return 2 * STOCK_R
}

export interface Check {
  label: string
  want: string
  got: string
  ok: boolean
}

export function checkMission(sim: LatheSim, m: Mission): { checks: Check[]; score: number } {
  const fmt = (v: number, dec = 2) => v.toFixed(dec).replace('.', ',')
  const checks: Check[] = []
  const L = sim.length()
  checks.push({ label: 'Largo total', want: `${fmt(m.length, 1)} ± ${fmt(m.tolL, 1)} mm`, got: `${fmt(L, 2)} mm`, ok: Math.abs(L - m.length) <= m.tolL + 1e-6 })

  // cada tramo: se mide en el medio (como con el calibre) y se revisa todo su largo
  let start = m.length
  const sections = [...m.steps, { len: m.length - m.steps.reduce((a, s) => a + s.len, 0), d: 2 * STOCK_R }]
  for (const s of sections) {
    const x0 = Math.max(0, start - s.len)
    const x1 = start
    start = x0
    if (s.len <= 0.5) continue
    const margin = 0.8
    let min = Infinity
    let max = -Infinity
    for (let x = x0 + margin; x <= x1 - margin; x += STEP) {
      const d = sim.diameterAt(x)
      min = Math.min(min, d)
      max = Math.max(max, d)
    }
    if (!Number.isFinite(min)) continue
    const isStock = s.d === 2 * STOCK_R
    const okD = isStock ? min >= s.d - 0.05 : min >= s.d - m.tolD && max <= s.d + m.tolD
    const got = Math.abs(max - min) < 0.02 ? `Ø${fmt(min)}` : `entre Ø${fmt(min)} y Ø${fmt(max)}`
    checks.push({
      label: isStock ? `Sin tocar (Ø40 junto al plato, ${fmt(s.len, 0)} mm)` : `Ø${s.d} × ${fmt(s.len, 0)} mm`,
      want: isStock ? 'Ø40' : `Ø${fmt(s.d)} ± ${fmt(m.tolD)}`,
      got,
      ok: okD,
    })
    // largo del escalón: dónde empieza realmente el diámetro pedido
    if (!isStock && x0 > 0) {
      let edge = x0
      for (let x = x1; x >= 0; x -= STEP) {
        if (sim.diameterAt(x) > s.d + 0.5) {
          edge = x
          break
        }
      }
      const realLen = Math.min(L, x1) - edge
      checks.push({ label: `Largo del escalón Ø${s.d}`, want: `${fmt(s.len, 1)} ± ${fmt(m.tolL, 1)} mm`, got: `${fmt(realLen, 1)} mm`, ok: Math.abs(realLen - s.len) <= m.tolL + STEP })
    }
  }

  // terminación
  let bad = 0
  let total = 0
  for (let i = 0; i < N; i++)
    if (sim.finish[i] && sim.r[i] > 0) {
      total++
      if (sim.finish[i] === 3) bad++
    }
  const finishOk = (total === 0 || bad / total < 0.15) && sim.faceFinish !== 3
  checks.push({ label: 'Terminación superficial', want: 'lisa', got: total === 0 && !sim.faceFinish ? '—' : finishOk ? 'lisa' : 'rayada (avance muy rápido o cuchilla gastada)', ok: finishOk })

  const dangers = sim.incidents.filter((i) => i.kind === 'peligro').length
  const breaks = sim.incidents.filter((i) => i.kind === 'rotura').length
  checks.push({ label: 'Seguridad', want: 'sin incidentes', got: dangers + breaks === 0 ? 'sin incidentes' : `${dangers} peligro(s), ${breaks} herramienta(s) rota(s)`, ok: dangers + breaks === 0 })

  const okCount = checks.filter((c) => c.ok).length
  const score = Math.max(0, Math.round((okCount / checks.length) * 100 - dangers * 5 - breaks * 5))
  return { checks, score }
}
