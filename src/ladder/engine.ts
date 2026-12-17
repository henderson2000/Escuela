// Motor del simulador de programación por contactos (KOP / Ladder), con direcciones como el LOGO!:
// entradas I1..I8, salidas Q1..Q8, marcas M1..M16, temporizadores T1..T8 y contadores C1..C8.
//
// Cada segmento (red) es una grilla de filas × columnas. Las primeras columnas llevan contactos y
// líneas; la última, bobinas y cajas (temporizador, contador). Entre columnas puede haber un
// "puente" vertical que une dos filas: así se arman los paralelos (por ejemplo, el enclavamiento).
//
// La simulación funciona como un PLC: en cada ciclo lee las entradas, resuelve los segmentos de
// arriba hacia abajo (cada bobina queda escrita para los segmentos que siguen) y escribe las salidas.

export const COLS = 7 // columnas de contactos
export const MAX_ROWS = 5

export type ContactKind = 'NA' | 'NC' | 'P' | 'N' // normal abierto, normal cerrado, flanco positivo / negativo
export type CoilKind = 'COIL' | 'NCOIL' | 'SET' | 'RST' | 'TON' | 'TOF' | 'TP' | 'CTU' | 'CTD'

export type Area = 'I' | 'Q' | 'M' | 'T' | 'C'

export interface Addr {
  area: Area
  n: number
}

export type Cell =
  | { t: 'empty' }
  | { t: 'wire' }
  | { t: 'contact'; kind: ContactKind; addr: Addr }

export interface Coil {
  kind: CoilKind
  addr: Addr
  /** tiempo en ms (temporizadores) o valor de preselección (contadores) */
  preset?: number
}

export interface Rung {
  id: string
  comment?: string
  rows: number
  /** cells[fila][columna] */
  cells: Cell[][]
  /** links[fila][borde]: puente vertical entre la fila y la de abajo, en el borde derecho de la columna `borde` (0..COLS-1) */
  links: boolean[][]
  /** bobina de cada fila (null si no tiene) */
  coils: (Coil | null)[]
}

export type InputDevice = 'NA' | 'NC' | 'INT' | 'INT_NC'
export type OutputKind = 'lampara' | 'motor' | 'contactor' | 'sirena' | 'valvula'

export interface LadderProgram {
  rungs: Rung[]
  io: {
    I: Record<number, { dev: InputDevice; label: string }>
    Q: Record<number, { kind: OutputKind; label: string; color?: string }>
  }
}

export const AREA_MAX: Record<Area, number> = { I: 8, Q: 8, M: 16, T: 8, C: 8 }
export const AREA_NAME: Record<Area, string> = { I: 'Entrada', Q: 'Salida', M: 'Marca', T: 'Temporizador', C: 'Contador' }

export const CONTACT_NAMES: Record<ContactKind, string> = {
  NA: 'Contacto normal abierto',
  NC: 'Contacto normal cerrado',
  P: 'Flanco positivo (al activarse)',
  N: 'Flanco negativo (al desactivarse)',
}

export const COIL_NAMES: Record<CoilKind, string> = {
  COIL: 'Bobina',
  NCOIL: 'Bobina negada',
  SET: 'Activar (Set)',
  RST: 'Desactivar (Reset)',
  TON: 'Temporizador a la conexión',
  TOF: 'Temporizador a la desconexión',
  TP: 'Temporizador de impulso',
  CTU: 'Contador ascendente',
  CTD: 'Contador descendente',
}

export const COIL_DESC: Record<CoilKind, string> = {
  COIL: 'Se activa mientras le llega corriente. Es la bobina de un relé o contactor.',
  NCOIL: 'Al revés que la bobina: se activa cuando NO le llega corriente.',
  SET: 'Con corriente, activa la dirección y la deja activada (enclavada) aunque después se corte.',
  RST: 'Con corriente, desactiva la dirección. Se usa junto con Set (y también pone en cero un temporizador o contador).',
  TON: 'Cuando le llega corriente durante el tiempo T, se activa su contacto T. Si se corta antes, vuelve a empezar.',
  TOF: 'Con corriente, el contacto T se activa enseguida. Al cortarse, sigue activo durante el tiempo T.',
  TP: 'Al recibir corriente, el contacto T se activa durante el tiempo T, aunque la entrada se corte antes.',
  CTU: 'Suma 1 cada vez que le llega un impulso. El contacto C se activa al llegar a la preselección. Se pone en cero con Reset.',
  CTD: 'Resta 1 en cada impulso (arranca en la preselección). El contacto C se activa al llegar a 0. Con Reset vuelve a la preselección.',
}

/** Qué áreas acepta cada tipo de bobina. */
export const COIL_AREAS: Record<CoilKind, Area[]> = {
  COIL: ['Q', 'M'],
  NCOIL: ['Q', 'M'],
  SET: ['Q', 'M'],
  RST: ['Q', 'M', 'T', 'C'],
  TON: ['T'],
  TOF: ['T'],
  TP: ['T'],
  CTU: ['C'],
  CTD: ['C'],
}

export const isBox = (k: CoilKind) => k === 'TON' || k === 'TOF' || k === 'TP' || k === 'CTU' || k === 'CTD'

export const addrText = (a: Addr) => `${a.area}${a.n}`

export const DEVICE_NAMES: Record<InputDevice, string> = {
  NA: 'Pulsador NA',
  NC: 'Pulsador NC',
  INT: 'Interruptor',
  INT_NC: 'Contacto NC con retención (relé térmico, hongo)',
}
export const OUTPUT_NAMES: Record<OutputKind, string> = {
  lampara: 'Lámpara',
  motor: 'Motor',
  contactor: 'Contactor',
  sirena: 'Sirena',
  valvula: 'Electroválvula',
}
export const isMomentary = (d: InputDevice) => d === 'NA' || d === 'NC'
export const signalOf = (d: InputDevice, actuated: boolean) => (d === 'NC' || d === 'INT_NC' ? !actuated : actuated)

let seq = 0
export const newId = () => `r${Date.now().toString(36)}${(seq++).toString(36)}`

export function emptyRung(rows = 2): Rung {
  return {
    id: newId(),
    rows,
    cells: Array.from({ length: MAX_ROWS }, () => Array.from({ length: COLS }, () => ({ t: 'empty' }) as Cell)),
    links: Array.from({ length: MAX_ROWS }, () => Array.from({ length: COLS }, () => false)),
    coils: Array.from({ length: MAX_ROWS }, () => null),
  }
}

export function emptyProgram(): LadderProgram {
  return { rungs: [emptyRung()], io: { I: {}, Q: {} } }
}

/** Asegura que un programa guardado tenga la forma esperada. */
export function sanitizeProgram(p: unknown): LadderProgram | null {
  if (!p || typeof p !== 'object') return null
  const prog = p as LadderProgram
  if (!Array.isArray(prog.rungs) || !prog.io) return null
  for (const r of prog.rungs) {
    if (!Array.isArray(r.cells) || !Array.isArray(r.links) || !Array.isArray(r.coils)) return null
    while (r.cells.length < MAX_ROWS) r.cells.push(Array.from({ length: COLS }, () => ({ t: 'empty' }) as Cell))
    while (r.links.length < MAX_ROWS) r.links.push(Array.from({ length: COLS }, () => false))
    while (r.coils.length < MAX_ROWS) r.coils.push(null)
  }
  return prog
}

/* ------------------------------------------------------------------ simulación */

interface TimerState {
  acc: number
  q: boolean
  prevIn: boolean
}
interface CounterState {
  cv: number
  q: boolean
  prevIn: boolean
  /** valor al que vuelve con Reset (la preselección en el contador descendente) */
  preset?: number
}

/** Resultado de resolver un segmento, para pintar por dónde pasa la corriente. */
export interface RungFlow {
  /** power[fila][borde] — borde 0 = barra izquierda, borde COLS = entrada de la bobina */
  power: boolean[][]
  /** el contacto de la celda deja pasar (está "cerrado") */
  closed: boolean[][]
}

export const SCAN_MS = 10

export class LadderSim {
  actuated: Record<number, boolean> = {}
  bits: Record<string, boolean> = {}
  timers: Record<number, TimerState> = {}
  counters: Record<number, CounterState> = {}
  flows: Record<string, RungFlow> = {}
  time = 0
  /** valores del ciclo anterior para detectar flancos en contactos P / N (por segmento, fila y columna) */
  private edgeMem: Record<string, boolean> = {}
  private prog: LadderProgram

  constructor(prog: LadderProgram) {
    this.prog = prog
  }

  setProgram(p: LadderProgram) {
    this.prog = p
  }

  reset() {
    this.actuated = {}
    this.bits = {}
    this.timers = {}
    this.counters = {}
    this.flows = {}
    this.edgeMem = {}
    this.time = 0
  }

  inputSignal(n: number): boolean {
    const dev = this.prog.io.I[n]?.dev ?? 'NA'
    return signalOf(dev, !!this.actuated[n])
  }

  read(a: Addr): boolean {
    switch (a.area) {
      case 'I':
        return this.inputSignal(a.n)
      case 'T':
        return !!this.timers[a.n]?.q
      case 'C':
        return !!this.counters[a.n]?.q
      default:
        return !!this.bits[addrText(a)]
    }
  }

  output(n: number): boolean {
    return !!this.bits[`Q${n}`]
  }

  timerValue(n: number) {
    return this.timers[n]?.acc ?? 0
  }
  counterValue(n: number) {
    return this.counters[n]?.cv ?? 0
  }

  scan(dt = SCAN_MS) {
    this.time += dt
    const touchedTimers = new Set<number>()
    for (const r of this.prog.rungs) this.solveRung(r, dt, touchedTimers)
  }

  run(ms: number, each?: () => void) {
    const n = Math.max(1, Math.round(ms / SCAN_MS))
    for (let i = 0; i < n; i++) {
      this.scan()
      each?.()
    }
  }

  private solveRung(r: Rung, dt: number, touchedTimers: Set<number>) {
    const rows = r.rows
    const power: boolean[][] = Array.from({ length: rows }, () => Array(COLS + 1).fill(false))
    const closed: boolean[][] = Array.from({ length: rows }, () => Array(COLS).fill(false))
    for (let y = 0; y < rows; y++) power[y][0] = true // barra izquierda

    for (let c = 0; c < COLS; c++) {
      const out: boolean[] = []
      for (let y = 0; y < rows; y++) {
        const cell = r.cells[y][c]
        let pass = false
        if (cell.t === 'wire') pass = true
        else if (cell.t === 'contact') {
          const v = this.read(cell.addr)
          const key = `${r.id}:${y}:${c}`
          const prev = this.edgeMem[key] ?? v
          this.edgeMem[key] = v
          if (cell.kind === 'NA') pass = v
          else if (cell.kind === 'NC') pass = !v
          else if (cell.kind === 'P') pass = v && !prev
          else pass = !v && prev
        }
        closed[y][c] = pass
        // una fila vacía en la columna 0 no toma corriente de la barra: la celda tiene que existir
        out[y] = power[y][c] && pass
      }
      // puentes verticales en el borde derecho de esta columna: las filas unidas comparten el valor
      let y = 0
      while (y < rows) {
        let end = y
        while (end < rows - 1 && r.links[end][c]) end++
        let any = false
        for (let k = y; k <= end; k++) any ||= out[k]
        for (let k = y; k <= end; k++) power[k][c + 1] = end > y ? any : out[k]
        y = end + 1
      }
    }
    this.flows[r.id] = { power, closed }

    for (let y = 0; y < rows; y++) {
      const coil = r.coils[y]
      if (!coil) continue
      const en = power[y][COLS]
      this.applyCoil(coil, en, dt, touchedTimers)
    }
  }

  private applyCoil(coil: Coil, en: boolean, dt: number, touchedTimers: Set<number>) {
    const a = coil.addr
    const key = addrText(a)
    switch (coil.kind) {
      case 'COIL':
        this.bits[key] = en
        break
      case 'NCOIL':
        this.bits[key] = !en
        break
      case 'SET':
        if (en) this.bits[key] = true
        break
      case 'RST':
        if (!en) break
        if (a.area === 'T') this.timers[a.n] = { acc: 0, q: false, prevIn: false }
        else if (a.area === 'C') {
          const st = (this.counters[a.n] ??= { cv: 0, q: false, prevIn: false })
          st.cv = st.preset ?? 0
          st.q = false
        } else this.bits[key] = false
        break
      case 'TON':
      case 'TOF':
      case 'TP': {
        if (touchedTimers.has(a.n)) break // un temporizador se actualiza una sola vez por ciclo
        touchedTimers.add(a.n)
        const T = Math.max(SCAN_MS, coil.preset ?? 1000)
        const st = (this.timers[a.n] ??= { acc: 0, q: false, prevIn: false })
        if (coil.kind === 'TON') {
          if (en) {
            st.acc = Math.min(T, st.acc + dt)
            st.q = st.acc >= T
          } else {
            st.acc = 0
            st.q = false
          }
        } else if (coil.kind === 'TOF') {
          if (en) {
            st.acc = 0
            st.q = true
          } else if (st.q) {
            st.acc = Math.min(T, st.acc + dt)
            if (st.acc >= T) st.q = false
          }
        } else {
          // TP: impulso de duración fija al subir la entrada
          if (en && !st.prevIn && !st.q) {
            st.q = true
            st.acc = 0
          }
          if (st.q) {
            st.acc = Math.min(T, st.acc + dt)
            if (st.acc >= T) st.q = false
          } else if (!en) st.acc = 0
        }
        st.prevIn = en
        break
      }
      case 'CTU':
      case 'CTD': {
        const pv = Math.max(0, coil.preset ?? 5)
        const st = (this.counters[a.n] ??= { cv: coil.kind === 'CTD' ? pv : 0, q: false, prevIn: false })
        st.preset = coil.kind === 'CTD' ? pv : 0
        if (en && !st.prevIn) st.cv = coil.kind === 'CTU' ? Math.min(9999, st.cv + 1) : Math.max(0, st.cv - 1)
        st.prevIn = en
        st.q = coil.kind === 'CTU' ? st.cv >= pv : st.cv <= 0
        break
      }
    }
  }
}

/** Direcciones que se usan como bobina en más de un lugar (un error común). */
export function duplicateCoils(p: LadderProgram): string[] {
  const seen = new Map<string, number>()
  for (const r of p.rungs)
    for (let y = 0; y < r.rows; y++) {
      const c = r.coils[y]
      if (c && (c.kind === 'COIL' || c.kind === 'NCOIL')) seen.set(addrText(c.addr), (seen.get(addrText(c.addr)) ?? 0) + 1)
    }
  return [...seen].filter(([, n]) => n > 1).map(([k]) => k)
}

export function fmtMs(ms: number) {
  const s = ms / 1000
  return `${s.toFixed(s < 10 ? 1 : 0).replace('.', ',')} s`
}
