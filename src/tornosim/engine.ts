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
export type Axis = 'x' | 'r' | 'c' | 'q'
export const WHEELS: Record<Axis, { perTurn: number; divs: number; diameter: boolean; max: number }> = {
  // longitudinal: 20 mm por vuelta, 200 divisiones de 0,1 mm
  x: { perTurn: 20, divs: 200, diameter: false, max: 60 },
  // transversal: 2 mm de avance (4 mm en diámetro) por vuelta, 200 divisiones de 0,02 mm en diámetro
  r: { perTurn: 2, divs: 200, diameter: true, max: 16 },
  // charriot: 2 mm por vuelta, 100 divisiones de 0,02 mm
  c: { perTurn: 2, divs: 100, diameter: false, max: 12 },
  // contrapunta: 5 mm por vuelta, 100 divisiones de 0,05 mm
  q: { perTurn: 5, divs: 100, diameter: false, max: 25 },
}
export const QUILL_MAX = 115 // recorrido de la caña de la contrapunta (mm)
export const DRILL_L = 62 // lo que sobresale la broca del portabrocas (mm)

/* ---- torreta de cuatro posiciones */
export type ToolId = 'cilindrar' | 'tronzar' | 'roscar' | 'chaflan'
/**
 * Forma de cada cuchilla: de o0 a o1 (mm, desde la punta) es el ancho que corta y h dice cuánto se aleja el filo
 * del eje en cada punto. Así una sola cuenta sirve para todas.
 */
export const TOOLS: Record<ToolId, { name: string; short: string; use: string; o0: number; o1: number; h: (o: number) => number }> = {
  cilindrar: { name: 'Cilindrar y refrentar', short: 'Cilindrar', use: 'Desbasta y termina diámetros, frentes y conos.', o0: 0, o1: TOOL_W, h: () => 0 },
  tronzar: { name: 'Ranurar y tronzar (3 mm)', short: 'Ranurar', use: 'Entra derecho hacia el centro. No la muevas de costado mientras corta.', o0: 0, o1: 3, h: () => 0 },
  roscar: { name: 'Roscar (60°)', short: 'Roscar', use: 'Trabaja con la media tuerca cerrada y pocas vueltas.', o0: 0, o1: 0, h: () => 0 },
  chaflan: { name: 'Chaflán (45°)', short: 'Chaflán', use: 'Mata los filos de las puntas a 45°.', o0: -6, o1: 6, h: (o) => Math.abs(o) },
}
export const TOOL_ORDER: ToolId[] = ['cilindrar', 'tronzar', 'roscar', 'chaflan']

/* ---- roscado */
export const PITCHES = [1, 1.5, 2, 2.5, 3]
export const LEAD = 6 // paso del tornillo patrón (mm)
/** profundidad del filete métrico exterior para un paso */
export const threadDepth = (p: number) => 0.613 * p

/* ---- contrapunta */
export type TailTool = 'centro' | 'broca8' | 'broca10' | 'broca12'
export const TAIL_TOOLS: Record<TailTool, { name: string; r: number }> = {
  centro: { name: 'Broca de centrar', r: 5 },
  broca8: { name: 'Broca Ø8', r: 4 },
  broca10: { name: 'Broca Ø10', r: 5 },
  broca12: { name: 'Broca Ø12', r: 6 },
}
/** radio que hace la herramienta de la contrapunta a una distancia d de su punta */
export function drillRadius(t: TailTool, d: number) {
  if (d <= 0) return 0
  if (t === 'centro') return d < 1 ? 1.6 * d : d < 3.5 ? 1.6 : Math.min(5, 1.6 + (d - 3.5) * 0.577)
  return Math.min(TAIL_TOOLS[t].r, d * 1.664)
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

const nuevas = () => Object.fromEntries(TOOL_ORDER.map((t) => [t, { wear: 0, broken: false }])) as Record<ToolId, { wear: number; broken: boolean }>
const coma = (v: number, d = 1) => v.toFixed(d).replace('.', ',')

export class LatheSim {
  material: MaterialId = 'acero'
  /** barra con la que se empieza: radio y largo que sobresale del plato */
  stockR = STOCK_R
  stockL = STOCK_L
  /** radio del agujero en cada punto */
  b = new Float32Array(N)
  /** rosca: profundidad del filete, fase (dónde cae el surco) y paso con el que se cortó cada punto */
  th = new Float32Array(N)
  thPhase = new Float32Array(N)
  thPitch = new Float32Array(N)
  /** puntos donde el filete se cortó dos veces en lugares distintos */
  thBad = new Uint8Array(N)
  /** el agujero arrancó sin centrar: quedó descentrado */
  offCenter = false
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
  /** vueltas acumuladas del husillo (con signo) y sentido en el que está girando de verdad */
  rev = 0
  spin: 1 | -1 = 1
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
  private pending: Record<Axis, number> = { x: 0, r: 0, c: 0, q: 0 }
  feedIdx = 1
  autoX: Dir = 0 // avance automático longitudinal (-1 hacia el plato)
  autoR: Dir = 0 // avance automático transversal (-1 hacia el centro)

  // roscado: caja Norton y media tuerca
  pitchIdx = 3
  nut: 'abierta' | 'esperando' | 'cerrada' = 'abierta'

  // contrapunta: dónde está la punta de su herramienta con la caña adentro, y cuánto salió la caña
  tailNear = false
  tailX = 230
  quill = 0
  jogQ = 0
  zeroQ = 0
  tailTool: TailTool = 'centro'
  drillBroken = false
  /** viruta acumulada en el agujero: hay que sacar la broca para que salga (mm) */
  packed = 0
  drilling = false

  // herramienta
  tool: ToolId = 'cilindrar'
  private toolState: Record<ToolId, { wear: number; broken: boolean }> = nuevas()
  coolant = false
  /** esfuerzo del corte (0..1) y vibración (0..1): los usan el sonido, la cámara y las virutas */
  load = 0
  vib = 0
  heat = 0 // 0..100
  // 0..100: con 100 la cuchilla queda desafilada (cada una tiene su propio desgaste)
  get wear() {
    return this.toolState[this.tool].wear
  }
  set wear(v: number) {
    this.toolState[this.tool].wear = v
  }
  get broken() {
    return this.toolState[this.tool].broken
  }
  set broken(v: boolean) {
    this.toolState[this.tool].broken = v
  }
  toolOk(t: ToolId) {
    return !this.toolState[t].broken && this.toolState[t].wear < 100
  }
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
    const pos = axis === 'x' ? this.carX : axis === 'r' ? this.crossR : axis === 'q' ? this.quill : this.comp
    return pos / WHEELS[axis].perTurn
  }
  /** rpm elegidas en la caja */
  get speed() {
    return SPEEDS[this.speedIdx]
  }
  get pitch() {
    return PITCHES[this.pitchIdx]
  }
  /** punta de la herramienta de la contrapunta */
  get drillX() {
    return this.tailX - this.quill
  }
  get mat() {
    return MATERIALS[this.material]
  }

  /** rpm recomendadas para el diámetro que se está cortando */
  recommendedRpm(d = 2 * Math.max(this.rad, 2)) {
    return (1000 * this.mat.vc) / (Math.PI * Math.min(d, 2 * this.stockR))
  }

  /** largo actual de la pieza (desde el plato) */
  length() {
    for (let i = N - 1; i >= 0; i--) if (this.r[i] > 0.01) return i * STEP
    return 0
  }

  /** dónde quedó de verdad la cara del último corte: el perfil se guarda cada 0,25 mm y eso no alcanza para medir */
  private faceX = STOCK_L
  /** largo como lo mide el calibre */
  largo() {
    const L = this.length()
    return Math.abs(this.faceX - L) <= STEP + EPS ? this.faceX : L
  }

  /** Ø de la pieza a una distancia x del plato */
  diameterAt(x: number) {
    const i = Math.round(x / STEP)
    if (i < 0 || i >= N) return 0
    return 2 * this.r[i]
  }

  /** Ø del agujero a una distancia x del plato */
  boreAt(x: number) {
    const i = Math.round(x / STEP)
    return i < 0 || i >= N ? 0 : 2 * this.b[i]
  }

  resetPiece(mat?: MaterialId, stockD = 2 * STOCK_R, stockL = STOCK_L) {
    if (mat) this.material = mat
    this.stockR = stockD / 2
    this.stockL = stockL
    this.faceX = stockL
    for (let i = 0; i < N; i++) this.r[i] = i * STEP <= stockL + EPS ? this.stockR : 0
    this.b.fill(0)
    this.th.fill(0)
    this.thBad.fill(0)
    this.offCenter = false
    this.toolState = nuevas()
    this.tool = 'cilindrar'
    this.nut = 'abierta'
    this.pitchIdx = 3
    this.tailNear = false
    this.tailX = 230
    this.quill = 0
    this.zeroQ = 0
    this.tailTool = 'centro'
    this.drillBroken = false
    this.packed = 0
    this.drilling = false
    this.coolant = false
    this.load = 0
    this.vib = 0
    this.spin = 1
    this.finish.fill(0)
    this.faceFinish = 0
    this.faceRun = { total: 0, bad: 0 }
    this.version++
    this.thrown = false
    this.heat = 0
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

  /** ¿la torre está lejos de la pieza como para girarla? */
  private get clear() {
    return this.rad > this.stockR + 4 || this.x > this.length() + 8
  }

  /** gira la torreta hasta la cuchilla pedida */
  setTool(t: ToolId) {
    if (t === this.tool) return
    if (!this.clear) return this.log('aviso', 'Retirá la torreta de la pieza antes de girarla: si no, la cuchilla la golpea.', 'torreta', 1500)
    if (this.nut !== 'abierta') return this.log('aviso', 'Abrí la media tuerca antes de cambiar de cuchilla.', 'torreta-tuerca', 1500)
    this.autoX = 0
    this.autoR = 0
    this.tool = t
    this.heat = 0
  }

  /** inclina el charriot (grados). Los carros no se mueven: se mueve la punta. */
  setAngle(deg: number) {
    deg = Math.max(-45, Math.min(45, deg))
    if (deg === this.compAngle) return
    if (this.running) return this.log('peligro', 'Pará el torno antes de aflojar e inclinar el charriot.', 'charriot', 2000)
    const { carX, crossR } = this
    const a = (deg * Math.PI) / 180
    const x = carX - this.comp * Math.cos(a)
    const rad = crossR + this.comp * Math.sin(a)
    if (rad < this.stockR + 1 && x < this.length() + 1) return this.log('aviso', 'Retirá la cuchilla antes de inclinar el charriot: tocaría la pieza.', 'charriot-toca', 1500)
    this.compAngle = deg
    this.x = x
    this.rad = rad
  }

  setPitch(i: number) {
    if (this.running) return this.log('peligro', 'La caja Norton se cambia con el torno parado: si no, se rompen los engranajes.', 'norton', 2000)
    this.pitchIdx = Math.max(0, Math.min(PITCHES.length - 1, i))
  }

  /** cierra o abre la media tuerca. Al cerrarla, entra recién cuando coincide con el filete del tornillo patrón. */
  setNut(close: boolean) {
    if (!close) {
      this.nut = 'abierta'
      return
    }
    if (this.nut !== 'abierta') return
    if (this.tailNear) return this.log('aviso', 'Retirá la contrapunta antes de roscar.')
    this.autoX = 0
    this.autoR = 0
    this.pending.x = 0
    this.nut = 'esperando'
  }

  setTail(near: boolean) {
    if (near === this.tailNear) return
    if (!near) {
      if (this.quill > 5 && this.drillX < this.length()) return this.log('aviso', 'Primero sacá la broca del agujero girando el volante de la contrapunta.', 'cola', 1500)
      this.tailNear = false
      this.tailX = 230
      this.quill = 0
      this.pending.q = 0
      return
    }
    if (this.rad < this.stockR + 2) return this.log('aviso', 'Retirá la cuchilla hacia afuera antes de acercar la contrapunta.', 'cola', 1500)
    if (this.nut !== 'abierta') return this.log('aviso', 'Abrí la media tuerca antes de acercar la contrapunta.', 'cola', 1500)
    this.autoX = 0
    this.autoR = 0
    this.tailNear = true
    this.quill = 0
    this.zeroQ = 0
    this.tailX = Math.max(45, this.length()) + 10
    // el carro se corre hacia el plato, bien afuera, para dejar lugar
    this.turn('r', Math.max(0, 76 - this.rad))
    this.turn('x', -5 - this.x)
  }

  setTailTool(t: TailTool) {
    if (this.running) return this.log('peligro', 'Pará el torno antes de cambiar la broca.', 'mandril', 2000)
    if (this.drillX < this.length() + 1) return this.log('aviso', 'Sacá la broca del agujero antes de cambiarla.', 'mandril-adentro', 1500)
    this.tailTool = t
    this.drillBroken = false
    this.packed = 0
    this.heat = 0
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
    if (d !== 0 && this.nut !== 'abierta') return this.log('aviso', 'No se puede embragar el avance con la media tuerca cerrada: abrila primero.')
    if (d !== 0 && this.tailNear) return this.log('aviso', 'Retirá la contrapunta antes de usar el avance automático.')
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
    if (axis === 'x' && this.nut === 'cerrada') return this.log('aviso', 'La media tuerca está cerrada: al carro lo mueve el tornillo patrón. Abrila para usar el volante.', 'tuerca-volante', 3000)
    this.pending[axis] += mm
  }
  private dropPending() {
    this.pending.x = 0
    this.pending.r = 0
    this.pending.c = 0
    this.pending.q = 0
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
    // para invertir la marcha, primero se detiene
    if (this.rpm <= 1 && this.dir !== 0) this.spin = this.dir
    const target = this.dir !== 0 && this.dir !== this.spin ? 0 : this.targetRpm
    const acc = this.emergency ? 4000 : 900 // rpm/s
    if (this.rpm < target) this.rpm = Math.min(target, this.rpm + acc * dt)
    else this.rpm = Math.max(target, this.rpm - acc * 1.4 * dt)
    const dRev = (this.spin * this.rpm * dt) / 60
    this.rev += dRev
    this.angle = (this.angle + dRev * 2 * Math.PI) % (2 * Math.PI)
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
    let carro = (this.jogX + this.handSpeed('x', realDt)) / this.timeScale + this.autoX * autoSpeed
    if (this.nut === 'esperando' && this.running) {
      // la media tuerca sólo entra cuando sus filetes coinciden con los del tornillo patrón
      const off = (this.carX + this.pitch * this.rev) / LEAD
      if (Math.abs(off - Math.round(off)) * LEAD < Math.max(0.02, Math.abs(this.pitch * dRev))) this.nut = 'cerrada'
    }
    if (this.nut === 'cerrada') {
      if (this.jogX !== 0) this.log('aviso', 'La media tuerca está cerrada: al carro lo mueve el tornillo patrón. Abrila para usar el volante.', 'tuerca-volante', 3000)
      carro = (-this.pitch * dRev) / dt
    }
    const vx = carro - vc * Math.cos(ang)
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
    const drilled = this.stepDrill(dt, realDt)
    if (cut) this.cutHold = speed > 0 ? (1.5 * STEP) / speed : 0
    else this.cutHold = speed > 0 ? this.cutHold - dt : 0
    this.cutting = cut || this.cutHold > 0
    this.drilling = drilled

    // esfuerzo y vibración
    let load = 0
    let vib = 0
    if (this.cutting) {
      load = Math.min(1, 0.2 + (this.depth / this.mat.maxDepth) * 0.5 + this.feedRev * 0.6)
      vib = Math.max(0, this.depth / this.mat.maxDepth - 1) * 0.9 + (this.nut === 'cerrada' ? 0 : Math.max(0, this.feedRev / 0.45 - 1) * 0.5) + (this.wear > 70 ? 0.3 : 0)
    } else if (drilled) {
      load = 0.6
      vib = Math.max(0, this.packed / (6 * TAIL_TOOLS[this.tailTool].r) - 1) * 0.8
    }
    const k = Math.min(1, dt * 8)
    this.load += (load - this.load) * k
    this.vib += (Math.min(1, vib) - this.vib) * k

    // calor de la cuchilla
    if (this.cutting) {
      const rec = this.recommendedRpm(2 * this.rad + 2 * this.depth)
      const ratio = (this.rpm / rec) * (this.tool === 'tronzar' ? 1.15 : 1)
      const heatIn = Math.max(0, ratio - 1.3) * 14 + Math.max(0, this.depth - this.mat.maxDepth * 0.8) * 5
      // el refrigerante se lleva buena parte del calor
      this.heat = Math.max(0, Math.min(100, this.heat + (this.coolant ? heatIn * 0.35 - 6 : heatIn - 2) * dt))
      const before = this.wear
      if (before < 100) this.wear = Math.min(99, before + (0.04 + Math.max(0, ratio - 1.3)) * dt)
      if (before <= 70 && this.wear > 70) this.log('aviso', 'La cuchilla está perdiendo el filo: el corte va a salir rayado. Pará el torno y cambiala.', 'gastada', 0)
      if (ratio > 1.6) this.log('aviso', `Muchas vueltas para este diámetro: la cuchilla se recalienta. Para Ø${(2 * this.rad).toFixed(0)} conviene ≈ ${Math.round(rec)} rpm.`, 'rpm-alta', 6000)
      // cerca del centro ninguna máquina llega a las rpm ideales: ahí no se reta al alumno
      if (this.tool !== 'roscar' && this.rpm / Math.min(rec, SPEEDS[SPEEDS.length - 1]) < 0.35 && 2 * this.rad > 16) this.log('aviso', 'Muy pocas vueltas: el corte sale feo. Subí la velocidad.', 'rpm-baja', 6000)
      if (this.heat > 60 && this.timeScale > 1) {
        this.timeScale = 1
        this.log('aviso', '¡La cuchilla está muy caliente! Volví el tiempo a ×1 para que puedas reaccionar: bajá las rpm o desembragá.', 'caliente', 0)
      }
      if (this.heat >= 100 && this.wear < 100) {
        this.wear = 100
        this.log('rotura', 'La cuchilla se quemó (perdió el filo por el calor). Bajá las rpm y cambiá la herramienta.', 'quemada', 0)
      }
    } else if (drilled) {
      const ratio = this.rpm / this.recommendedRpm(2 * TAIL_TOOLS[this.tailTool].r)
      const heatIn = Math.max(0, ratio - 1.4) * 16 + Math.max(0, this.packed / (6 * TAIL_TOOLS[this.tailTool].r) - 1) * 8
      this.heat = Math.max(0, Math.min(100, this.heat + (this.coolant ? heatIn * 0.35 - 6 : heatIn - 2) * dt))
      if (this.heat >= 100) this.breakDrill('Se quemó la broca: muchas vueltas o viruta trabada. Bajá las rpm y usá refrigerante.')
    } else {
      this.heat = Math.max(0, this.heat - (this.coolant ? 30 : 12) * dt)
    }
  }

  private breakDrill(text: string) {
    this.drillBroken = true
    this.jogQ = 0
    this.pending.q = 0
    this.log('rotura', text, 'broca-rota', 0)
  }

  /** mueve la caña de la contrapunta y agujerea. Devuelve true si está cortando. */
  private stepDrill(dt: number, realDt: number) {
    const want = (this.jogQ + this.handSpeed('q', realDt)) / this.timeScale
    if (!this.tailNear || want === 0) return false
    const goal = Math.max(0, Math.min(QUILL_MAX, this.quill + want * dt))
    const n = Math.max(1, Math.ceil(Math.abs(goal - this.quill) / 0.1))
    const paso = (goal - this.quill) / n
    let cut = false
    for (let k = 0; k < n; k++) {
      const x = this.tailX - (this.quill + paso)
      if (paso > 0 && x < this.length()) {
        if (x < -12) {
          this.pending.q = 0
          this.log('aviso', 'La broca ya pasó de lado a lado: sacala girando el volante para afuera.', 'pasante', 6000)
          return cut
        }
        if (this.length() - x > DRILL_L) {
          this.log('aviso', 'La broca no es más larga: el portabrocas ya está por tocar la pieza.', 'broca-corta', 4000)
          this.pending.q = 0
          return cut
        }
        // ¿encuentra material?
        const from = Math.max(0, Math.ceil(x / STEP))
        let touch = false
        for (let i = from; i < N && this.r[i] > 0; i++) if (drillRadius(this.tailTool, i * STEP - x) > this.b[i] + EPS) touch = true
        if (touch) {
          if (this.drillBroken) {
            this.log('aviso', 'La broca está rota: cambiala.', 'broca-sin', 3000)
            return cut
          }
          if (!this.running) {
            this.log('aviso', 'La broca toca la pieza con el husillo parado. Primero arrancá el torno.', 'broca-parado', 3000)
            this.pending.q = 0
            return cut
          }
          if (this.spin < 0) {
            this.log('aviso', 'En marcha atrás la broca no corta.', 'broca-atras', 3000)
            return cut
          }
          if (!this.safety.ajustada) {
            this.throwPiece()
            return cut
          }
          const tipCell = Math.min(N - 1, Math.max(0, Math.floor(this.length() / STEP)))
          if (this.tailTool !== 'centro' && this.b[tipCell] < 1) {
            this.offCenter = true
            this.log('aviso', 'La broca resbaló y entró corrida: antes hay que marcar el centro con la broca de centrar.', 'sin-centro', 60000)
          }
          const perRev = want / Math.max(0.1, this.rpm / 60)
          if (perRev > 1.4) {
            this.breakDrill('¡Se rompió la broca! La empujaste demasiado rápido: girá el volante más despacio.')
            return cut
          }
          if (perRev > 0.5) this.log('aviso', 'Estás empujando muy rápido la broca. Girá el volante más despacio.', 'broca-rapida', 5000)
          if (this.tailTool === 'centro' && this.length() - x > 10) {
            this.breakDrill('¡Se rompió la broca de centrar! Sólo marca el centro: no entres más de 8 mm.')
            return cut
          }
          const R = TAIL_TOOLS[this.tailTool].r
          this.packed += paso
          if (this.packed > 12 * R) {
            this.breakDrill('¡Se trabó y se rompió la broca! Cada tanto hay que sacarla entera para que salga la viruta.')
            return cut
          }
          if (this.packed > 6 * R) this.log('aviso', 'El agujero está lleno de viruta: sacá la broca entera y volvé a entrar.', 'viruta', 5000)
          for (let i = from; i < N && this.r[i] > 0; i++) {
            const w = drillRadius(this.tailTool, i * STEP - x)
            if (w > this.b[i]) this.b[i] = w
            if (this.b[i] >= this.r[i] - 0.1) this.r[i] = 0
          }
          this.chips++
          this.version++
          cut = true
        }
      }
      this.quill += paso
      if (this.drillX >= this.length()) this.packed = 0
    }
    return cut
  }

  private throwPiece() {
    this.thrown = true
    this.log('peligro', '¡La pieza salió despedida del plato! No estaba bien ajustada. Siempre ajustá las garras con la llave (y después sacala).', 'despedida', 0)
    this.nut = 'abierta'
    this.setEmergency(true)
    this.emergency = false
  }

  /**
   * Lleva la punta a (nx, nr). Si encuentra material, lo corta (o choca).
   * Devuelve false si el movimiento se frenó.
   */
  private moveTo(nx: number, nr: number): boolean {
    nx = Math.max(-25, Math.min(260, nx))
    nr = Math.max(-2, Math.min(90, nr))
    if (this.tailNear && nx > 10 && nx > this.x) {
      this.log('aviso', 'La contrapunta está ahí: retirala para volver a usar el carro.', 'cola-choque', 3000)
      return false
    }

    // choque con el plato y las garras
    if (nx < 1.5 && nr < CHUCK_R) {
      if (this.running) {
        this.log('peligro', '¡Choque contra las garras del plato! Fijate siempre el recorrido del carro antes de usar el avance automático.', 'plato', 1000)
        this.broken = true
        this.nut = 'abierta'
        this.setEmergency(true)
        this.emergency = false
      } else this.log('aviso', 'La herramienta toca el plato: no se puede avanzar más hacia ese lado.', 'plato-parado', 2000)
      this.autoX = 0
      this.autoR = 0
      this.jogX = 0
      return false
    }

    // ¿qué material hay bajo el filo?
    if (this.tool === 'roscar') return this.threadTo(nx, nr)
    const T = TOOLS[this.tool]
    // medio abierto: el punto justo en el filo queda del lado de la pieza
    const i0 = Math.max(0, Math.ceil((nx + T.o0) / STEP + 1e-6))
    const i1 = Math.min(N - 1, Math.floor((nx + T.o1) / STEP + 1e-9))
    const edge = (i: number) => Math.max(0, nr + T.h(i * STEP - nx))
    let maxDepth = 0
    for (let i = i0; i <= i1; i++) if (this.r[i] > 0) maxDepth = Math.max(maxDepth, this.r[i] - edge(i))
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

    if (this.spin < 0 && maxDepth > 0.02) {
      this.log('aviso', 'En marcha atrás la cuchilla no corta: el filo queda de espaldas.', 'atras', 3000)
      this.autoX = 0
      this.autoR = 0
      return false
    }
    if (!this.safety.ajustada) {
      this.throwPiece()
      return false
    }
    if (this.tool === 'tronzar' && maxDepth > 0.25 && Math.abs(nx - this.x) > Math.abs(nr - this.rad)) {
      this.broken = true
      this.autoX = 0
      this.jogX = 0
      this.log('rotura', '¡Se rompió la cuchilla de ranurar! Es finita: sólo entra derecho hacia el centro. Para ensanchar, salí, correte y volvé a entrar.', 'ranurar', 0)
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
    const fin = this.feedRev <= 0.12 ? 1 : this.feedRev <= 0.3 && depthCut <= this.mat.maxDepth * 1.35 ? 2 : 3
    for (let i = i0; i <= i1; i++) {
      if (this.r[i] > 0 && this.r[i] - edge(i) > EPS) {
        const nuevo = edge(i)
        if (this.th[i] > 0) this.th[i] = Math.max(0, this.th[i] - (this.r[i] - nuevo))
        // si llega al agujero, ahí ya no queda pared
        this.r[i] = this.b[i] > 0 && nuevo <= this.b[i] ? 0 : nuevo
        this.finish[i] = this.wear > 70 ? 3 : fin
        this.chips++
      }
    }
    if (nr < this.rad) {
      this.faceRun.total += this.rad - nr
      if (fin === 3) this.faceRun.bad += this.rad - nr
    }
    // la cuchilla llegó al centro: la parte de la derecha se corta (refrentado completo o tronzado)
    const it = Math.max(0, Math.ceil(nx / STEP + 1e-6))
    if (nr <= 0.15 || (it < N && this.b[it] > 0 && nr <= this.b[it])) {
      for (let i = it; i < N; i++) {
        if (this.r[i] > 0) this.chips++
        this.r[i] = 0
      }
      this.faceX = nx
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

  /** la cuchilla de roscar: el surco cae donde lo marcan el giro del husillo y el tornillo patrón */
  private threadTo(nx: number, nr: number): boolean {
    const i = Math.round(nx / STEP)
    const want = i >= 0 && i < N && this.r[i] > 0 && !this.thrown ? this.r[i] - Math.max(0, nr) : 0
    const go = () => {
      this.x = nx
      this.rad = nr
      return true
    }
    if (want <= EPS) return go()
    const phase = this.rev + nx / this.pitch
    const ph = phase - Math.floor(phase)
    let off = this.th[i] > 0.1 ? Math.abs(ph - this.thPhase[i]) : 0
    off = Math.min(off, 1 - off) * this.pitch
    const fresh = want - (off > 0.25 ? 0 : this.th[i])
    if (fresh <= EPS || nr > this.rad) return go() // vuelve por el mismo surco, o se está retirando
    const freno = () => {
      this.pending.r = 0
      return false
    }
    if (!this.running) {
      if (fresh > 0.02) this.log('aviso', 'La cuchilla toca la pieza con el husillo parado. Entrá la profundidad afuera de la pieza.', 'parado', 3000)
      return freno()
    }
    if (this.nut !== 'cerrada') {
      this.log('aviso', 'Para roscar, cerrá la media tuerca: es la que hace avanzar el carro un paso por vuelta.', 'sin-tuerca', 3000)
      return freno()
    }
    if (this.broken || this.wear >= 100) {
      this.log('aviso', 'La cuchilla de roscar no corta: cambiala.', 'sin-filo', 3000)
      return go()
    }
    if (this.spin < 0) return go()
    if (!this.safety.ajustada) {
      this.throwPiece()
      return false
    }
    if (fresh > 0.75) {
      this.broken = true
      this.nut = 'abierta'
      this.log('rotura', `¡Se rompió la cuchilla de roscar! Entró ${coma(fresh)} mm de una vez. La rosca se hace en varias pasadas de 0,2 a 0,3 mm.`, 'rotura', 0)
      return false
    }
    if (this.rpm > 200) this.log('aviso', 'Muchas vueltas para roscar: no vas a llegar a frenar. Usá entre 45 y 110 rpm.', 'rosca-rpm', 6000)
    if (fresh > 0.4) this.log('aviso', 'Pasada muy profunda para roscar: el filete se arranca. Probá con 0,2 o 0,3 mm.', 'rosca-prof', 5000)
    if (off > 0.25) {
      this.thBad[i] = 1
      this.log('aviso', '¡Rosca cruzada! La cuchilla no cayó en el mismo surco. Con este paso no abras la media tuerca: volvé con marcha atrás.', 'cruzada', 60000)
    } else if (this.th[i] <= 0.1) {
      this.thPhase[i] = ph
      this.thPitch[i] = this.pitch
    }
    if (off <= 0.25) this.th[i] = want
    this.finish[i] = fresh > 0.4 ? 3 : 1
    this.depth = fresh
    this.chips++
    this.version++
    return go()
  }
}

/* ------------------------------------------------------------------ planos (misiones) */

export interface Tramo {
  len: number
  /** diámetro pedido; en un cono, el de la punta más cercana al extremo */
  d: number
  /** cono: diámetro del lado del plato */
  d2?: number
  /** ranura: se controlan el ancho y el fondo */
  ranura?: boolean
  /** rosca métrica exterior: el paso */
  paso?: number
}
export interface Mission {
  id: string
  name: string
  desc: string
  material: MaterialId
  /** barra: Ø y largo que sobresale (si no se dice, Ø40 × 90) */
  stockD?: number
  stockL?: number
  /** largo total pedido (desde el plato) */
  length: number
  /** tramos de diámetro, medidos desde la punta de la pieza hacia el plato */
  steps: Tramo[]
  /** chaflán a 45° en la punta (mm) */
  chaflan?: number
  /** agujero pasante (Ø) */
  hole?: number
  tolD: number
  tolL: number
  tips: string[]
}
/** ángulo al que se inclina el charriot para un cono */
export const coneAngle = (t: Tramo) => (Math.atan(((t.d2 ?? t.d) - t.d) / 2 / t.len) * 180) / Math.PI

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
  {
    id: 'cono',
    name: '4 · Cono',
    desc: 'Tornear un cono de 34 mm de largo: de Ø28 en la punta a Ø40 del lado del plato.',
    material: 'bronce',
    length: 90,
    steps: [{ len: 34, d: 28, d2: 40 }],
    tolD: 0.2,
    tolL: 0.6,
    tips: [
      'Con el torno parado, inclina el charriot a 10°: sale de (40 − 28) ÷ 2 ÷ 34 = 0,176, que es la tangente de 10°.',
      'Con el volante del charriot retralo hasta el tope (recorrido 0) y acercá la cuchilla a la punta con el carro longitudinal. Desde ahí, el cono se corta sólo con el charriot.',
      'Cada pasada: entrá con el transversal, siempre afuera de la pieza, y avanzá con el charriot hasta que la cuchilla deje de cortar.',
      'Usá 280 rpm. Con el tiempo a ×5 la mano sale más pareja y la superficie queda mejor.',
      'Pará y medí el Ø de la punta. El cono está listo cuando mide Ø28.',
    ],
  },
  {
    id: 'ranura',
    name: '5 · Ranura',
    desc: 'Hacer una ranura de 6 mm de ancho y Ø28 en el fondo, a 20 mm de la punta.',
    material: 'aluminio',
    length: 90,
    steps: [
      { len: 20, d: 40 },
      { len: 6, d: 28, ranura: true },
    ],
    tolD: 0.15,
    tolL: 0.4,
    tips: [
      'Girá la torreta hasta la cuchilla de ranurar. Mide 3 mm de ancho, así que la ranura sale en dos entradas.',
      'La medida se toma con el filo izquierdo. Primera entrada: filo a 64 mm del plato. Segunda: a 67 mm.',
      'Entrá siempre derecho con el transversal, despacio. Nunca la muevas de costado adentro de la ranura: se rompe.',
    ],
  },
  {
    id: 'rosca',
    name: '6 · Rosca M20 × 2,5',
    desc: 'De una barra de Ø25: cilindrar a Ø20, hacer la salida de rosca, el chaflán y roscar M20 × 2,5 en 30 mm.',
    material: 'acero',
    stockD: 25,
    length: 90,
    steps: [
      { len: 30, d: 20, paso: 2.5 },
      { len: 6, d: 16, ranura: true },
    ],
    chaflan: 2,
    tolD: 0.15,
    tolL: 0.5,
    tips: [
      'Cilindrá a Ø20 los primeros 36 mm (hasta 54 mm del plato).',
      'Con la cuchilla de ranurar hacé la salida: Ø16, de 54 a 60 mm del plato. Ahí termina la rosca.',
      'Con la de chaflán matá el filo de la punta, 2 mm a 45°.',
      'Torno parado: poné el paso 2,5 en la caja Norton y 70 rpm. Girá la torreta a la cuchilla de roscar.',
      'Con la cuchilla a la derecha de la pieza, entrá 0,5 en el nonio (son 0,25 de profundidad, porque el nonio lee diámetro), cerrá la media tuerca y dejá que corte. Al llegar a la salida, retirá el transversal y poné marcha atrás.',
      'No abras la media tuerca entre pasadas: 2,5 no entra justo en los 6 mm del tornillo patrón y la rosca se cruza.',
      'Son unas seis pasadas, hasta 1,53 mm de profundidad (Ø16,93 en el fondo).',
    ],
  },
  {
    id: 'buje',
    name: '7 · Buje con agujero',
    desc: 'Refrentar a 48 mm, cilindrar Ø34 en 30 mm y hacer un agujero pasante de Ø12.',
    material: 'bronce',
    stockL: 50,
    length: 48,
    steps: [{ len: 30, d: 34 }],
    hole: 12,
    tolD: 0.1,
    tolL: 0.4,
    tips: [
      'Primero refrentá y cilindrá, como en los trabajos anteriores.',
      'Acercá la contrapunta con la broca de centrar y marcá el centro, 5 o 6 mm.',
      'Pará, cambiá a la broca de Ø12 y agujereá girando el volante de la contrapunta.',
      'Cada 30 mm sacá la broca entera para que salga la viruta, y volvé a entrar.',
      'Seguí hasta pasar del otro lado: 3 o 4 mm más que el largo de la pieza.',
    ],
  },
]

export const stockDOf = (m: Mission) => m.stockD ?? 2 * STOCK_R

/** diámetro pedido por el plano a una distancia x del plato (0 si ahí no tiene que haber material) */
export function targetDiameter(m: Mission, x: number) {
  if (x > m.length) return 0
  const punta = m.chaflan ? Math.max(0, m.chaflan - (m.length - x)) * 2 : 0
  let fromTip = m.length - x
  for (const s of m.steps) {
    if (fromTip <= s.len) return s.d + (((s.d2 ?? s.d) - s.d) * fromTip) / s.len - punta
    fromTip -= s.len
  }
  return stockDOf(m)
}

export interface Check {
  label: string
  want: string
  got: string
  ok: boolean
  /** qué significa la diferencia y si tiene arreglo */
  hint?: string
  /** medida que había que trabajar (vale para la nota) */
  dim?: boolean
}

/** Mide la pieza terminada cota por cota, como con el calibre, y pone la nota. */
export function checkMission(sim: LatheSim, m: Mission): { checks: Check[]; score: number } {
  const checks: Check[] = []
  const L = sim.length()
  const stock = stockDOf(m)
  const falta = (v: number, want: number, u = 'mm') => (v > want ? `Sobran ${coma(v - want, 2)} ${u}: todavía se puede corregir.` : `Te pasaste ${coma(want - v, 2)} ${u}: ya no se puede agregar material.`)
  const medida = (label: string, want: number, tol: number, got: number, pre: string, extra: Partial<Check> = {}) => {
    const ok = Math.abs(got - want) <= tol + 1e-6
    checks.push({ label, want: `${pre}${coma(want, 2)} ± ${coma(tol, 2)}`, got: `${pre}${coma(got, 2)}`, ok, hint: ok ? undefined : falta(got, want), dim: true, ...extra })
  }
  medida('Largo total', m.length, m.tolL, sim.largo(), '', { dim: m.length !== (m.stockL ?? STOCK_L) })

  /** diámetro menor y mayor entre dos distancias al plato */
  const rango = (x0: number, x1: number) => {
    let min = Infinity
    let max = -Infinity
    for (let x = x0; x <= x1 + 1e-6; x += STEP) {
      const d = sim.diameterAt(x)
      min = Math.min(min, d)
      max = Math.max(max, d)
    }
    return { min, max }
  }
  /** Ø parejo en un tramo */
  const cilindro = (label: string, d: number, tol: number, x0: number, x1: number) => {
    const { min, max } = rango(x0, x1)
    if (!Number.isFinite(min)) return
    const ok = min >= d - tol - 1e-4 && max <= d + tol + 1e-4
    checks.push({
      label,
      want: `Ø${coma(d, 2)} ± ${coma(tol, 2)}`,
      got: max - min < 0.02 ? `Ø${coma(min, 2)}` : `entre Ø${coma(min, 2)} y Ø${coma(max, 2)}`,
      ok,
      hint: ok ? undefined : min < d - tol - 1e-4 ? falta(min, d) : falta(max, d),
      dim: true,
    })
  }

  let x1 = m.length
  m.steps.forEach((s, k) => {
    const x0 = x1 - s.len
    const punta = k === 0 && m.chaflan ? m.chaflan : 0
    if (s.d === stock && s.d2 === undefined) {
      const { min } = rango(x0 + 0.8, x1 - 0.8)
      checks.push({ label: `Sin tocar (Ø${s.d}, junto a la punta)`, want: `Ø${s.d}`, got: `Ø${coma(min, 2)}`, ok: min >= s.d - 0.05 })
    } else if (s.d2 !== undefined) {
      // el cono se mide cerca de los dos extremos
      const a = targetDiameter(m, x1 - 1)
      const b = targetDiameter(m, x0 + 1)
      const ga = sim.diameterAt(x1 - 1)
      const gb = sim.diameterAt(x0 + 1)
      medida(`Cono: lado chico (a 1 mm de la punta)`, a, m.tolD, ga, 'Ø')
      medida(`Cono: lado grande (a ${s.len - 1} mm)`, b, m.tolD, gb, 'Ø')
      // la inclinación se saca de dos puntos que estén en la parte cortada
      const xm = x0 + s.len * 0.45
      const ang = (Math.atan((sim.diameterAt(xm) - ga) / 2 / (x1 - 1 - xm)) * 180) / Math.PI
      const quiere = coneAngle(s)
      const ok = Math.abs(ang - quiere) <= 0.4
      checks.push({ label: 'Inclinación del cono', want: `${coma(quiere)}° ± 0,4°`, got: `${coma(ang)}°`, ok, hint: ok ? undefined : 'Revisá los grados del charriot.', dim: true })
    } else if (s.ranura) {
      // ancho real: todo lo que quedó más abajo que la mitad de la profundidad, alrededor del medio
      const vecino = Math.min(k > 0 ? m.steps[k - 1].d : stock, stock)
      const corte = (s.d + vecino) / 2
      const mid = (x0 + x1) / 2
      let a = mid
      let b = mid
      if (sim.diameterAt(mid) <= corte) {
        while (a > 0 && sim.diameterAt(a - STEP) <= corte) a -= STEP
        while (b < L && sim.diameterAt(b + STEP) <= corte) b += STEP
      }
      const ancho = b > a ? b - a + STEP : 0
      cilindro(`Fondo de la ranura Ø${s.d}`, s.d, m.tolD, x0 + 0.8, x1 - 0.8)
      const okA = Math.abs(ancho - s.len) <= m.tolL + 1e-6
      checks.push({ label: 'Ancho de la ranura', want: `${coma(s.len)} ± ${coma(m.tolL)}`, got: ancho ? coma(ancho, 2) : 'no hay ranura', ok: okA, hint: okA ? undefined : ancho < s.len ? 'Falta ensancharla: correte y volvé a entrar.' : 'Quedó más ancha de lo pedido.', dim: true })
      const pos = L - b
      const okP = ancho > 0 && Math.abs(pos - (m.length - x1)) <= m.tolL + STEP
      checks.push({ label: 'Distancia de la ranura a la punta', want: `${coma(m.length - x1)} ± ${coma(m.tolL)}`, got: ancho ? coma(pos, 2) : '—', ok: okP, dim: true })
    } else {
      cilindro(s.paso ? `Ø exterior de la rosca` : `Ø${s.d} × ${s.len} mm`, s.d, m.tolD, x0 + 0.8, x1 - 0.8 - punta)
      if (!s.paso && x0 > 0) {
        // largo del escalón: dónde empieza realmente el diámetro pedido
        let edge = x0
        for (let x = x1; x >= 0; x -= STEP)
          if (sim.diameterAt(x) > s.d + 0.5) {
            edge = x
            break
          }
        const real = Math.min(L, x1) - edge
        const ok = Math.abs(real - s.len) <= m.tolL + STEP
        checks.push({ label: `Largo del escalón Ø${s.d}`, want: `${coma(s.len)} ± ${coma(m.tolL)}`, got: coma(Math.max(0, real)), ok, hint: ok ? undefined : real < s.len ? 'Faltó avanzar hacia el plato.' : 'Avanzaste de más hacia el plato.', dim: true })
      }
      if (s.paso) {
        let n = 0
        let hechos = 0
        let cruz = 0
        let prof = 0
        let paso = 0
        for (let i = Math.ceil((x0 + 1.5) / STEP); i * STEP <= x1 - punta - 0.5; i++) {
          n++
          if (sim.th[i] > 0.1) {
            hechos++
            prof += sim.th[i]
            paso = sim.thPitch[i]
          }
          if (sim.thBad[i]) cruz++
        }
        const entera = hechos / Math.max(1, n) > 0.95
        checks.push({ label: 'Paso de la rosca', want: `${coma(s.paso)} mm`, got: hechos ? `${coma(paso)} mm` : 'no hay rosca', ok: entera && Math.abs(paso - s.paso) < 0.01, hint: hechos && !entera ? 'La rosca no cubre todo el largo.' : undefined, dim: true })
        medida('Profundidad del filete', threadDepth(s.paso), 0.12, hechos ? prof / hechos : 0, '', { hint: undefined })
        const lim = entera && cruz === 0
        checks.push({ label: 'Filete limpio', want: 'un solo surco', got: !hechos ? '—' : cruz ? 'rosca cruzada' : 'un solo surco', ok: lim, dim: true })
      }
    }
    x1 = x0
  })
  if (x1 > 0.5) {
    const { min } = rango(0.8, x1 - 0.8)
    checks.push({ label: `Sin tocar (Ø${stock} junto al plato, ${coma(x1, 0)} mm)`, want: `Ø${stock}`, got: `Ø${coma(min, 2)}`, ok: min >= stock - 0.05 })
  }
  if (m.chaflan) medida('Chaflán de la punta a 45°', m.chaflan, 0.4, chamferAt(sim), '', { hint: undefined })
  if (m.hole) {
    let min = Infinity
    for (let x = 0; x <= L; x += STEP) min = Math.min(min, sim.boreAt(x))
    const d = sim.boreAt(L / 2)
    medida('Ø del agujero', m.hole, 0.1, d, 'Ø', { hint: Math.abs(d - m.hole) < 0.1 ? undefined : d ? 'No es la broca que pide el plano.' : 'Falta agujerear.' })
    const ok = min >= m.hole - 0.1
    checks.push({ label: 'Agujero pasante', want: 'de lado a lado', got: ok ? 'de lado a lado' : d ? 'no llega al fondo' : 'sin agujero', ok, dim: true })
    checks.push({ label: 'Agujero centrado', want: 'con centro previo', got: !d ? '—' : sim.offCenter ? 'corrido' : 'centrado', ok: d > 0 && !sim.offCenter, dim: true })
  }

  // terminación
  let bad = 0
  let total = 0
  for (let i = 0; i < N; i++)
    if (sim.finish[i] && sim.r[i] > 0) {
      total++
      if (sim.finish[i] === 3) bad++
    }
  const worked = total > 0 || sim.faceFinish > 0
  const finishOk = worked && (total === 0 || bad / total < 0.15) && sim.faceFinish !== 3
  checks.push({ label: 'Terminación superficial', want: 'lisa', got: !worked ? 'sin mecanizar' : finishOk ? 'lisa' : 'rayada (avance muy rápido o cuchilla gastada)', ok: finishOk })

  const dangers = sim.incidents.filter((i) => i.kind === 'peligro').length
  const breaks = sim.incidents.filter((i) => i.kind === 'rotura').length
  const safe = dangers + breaks === 0
  checks.push({ label: 'Seguridad', want: 'sin incidentes', got: safe ? 'sin incidentes' : `${dangers} peligro(s), ${breaks} herramienta(s) rota(s)`, ok: safe })

  // la nota la hacen las cotas trabajadas (80); terminación y seguridad suman 10 cada una si hubo trabajo bien hecho
  const dims = checks.filter((c) => c.dim)
  const good = dims.filter((c) => c.ok).length / dims.length
  const intacto = checks.filter((c) => !c.dim && c.label.startsWith('Sin tocar')).every((c) => c.ok)
  const score = good * 80 * (intacto ? 1 : 0.8) + (good > 0 ? (finishOk ? 10 : 0) + (safe ? 10 : 0) : 0) - (dangers + breaks) * 5
  return { checks, score: Math.max(0, Math.round(score)) }
}

/** cateto del chaflán de la punta: cuánto baja el radio respecto de la zona pareja */
function chamferAt(sim: LatheSim) {
  const L = sim.length()
  const ref = sim.diameterAt(L - 7) / 2
  let c = 0
  for (let x = L; x > L - 7; x -= STEP) if (sim.diameterAt(x) / 2 < ref - 0.05) c = Math.max(c, ref - sim.diameterAt(x) / 2 - (x - L))
  return c
}
