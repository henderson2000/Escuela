// Ejemplos del simulador de contactos. Se escriben con una notación corta:
//   celdas: ''  vacía · '-' línea · 'I1' contacto NA · '/I1' contacto NC · 'P I1' flanco positivo · 'N I1' flanco negativo
//   bobinas: 'Q1' bobina · '/Q1' bobina negada · 'S Q1' set · 'R Q1' reset · 'TON T1 5000' · 'CTU C1 5' …
//   puentes: [fila, borde] une la fila con la de abajo en el borde derecho de esa columna

import { COLS, emptyRung, type Addr, type Area, type Cell, type Coil, type CoilKind, type LadderProgram, type Rung } from './engine'

const addr = (s: string): Addr => ({ area: s[0] as Area, n: Number(s.slice(1)) })

function cell(tok: string): Cell {
  if (!tok) return { t: 'empty' }
  if (tok === '-') return { t: 'wire' }
  if (tok.startsWith('/')) return { t: 'contact', kind: 'NC', addr: addr(tok.slice(1)) }
  if (tok.startsWith('P ')) return { t: 'contact', kind: 'P', addr: addr(tok.slice(2)) }
  if (tok.startsWith('N ')) return { t: 'contact', kind: 'N', addr: addr(tok.slice(2)) }
  return { t: 'contact', kind: 'NA', addr: addr(tok) }
}

function coil(tok: string | null): Coil | null {
  if (!tok) return null
  const parts = tok.split(' ')
  if (parts.length === 1) return tok.startsWith('/') ? { kind: 'NCOIL', addr: addr(tok.slice(1)) } : { kind: 'COIL', addr: addr(tok) }
  const map: Record<string, CoilKind> = { S: 'SET', R: 'RST' }
  const kind = (map[parts[0]] ?? parts[0]) as CoilKind
  return { kind, addr: addr(parts[1]), preset: parts[2] ? Number(parts[2]) : undefined }
}

export function R(rows: string[][], coils: (string | null)[], links: [number, number][] = [], comment?: string): Rung {
  const r = emptyRung(rows.length)
  r.comment = comment
  rows.forEach((row, y) => {
    const hasCoil = !!coils[y]
    for (let c = 0; c < COLS; c++) {
      const tok = row[c] ?? (hasCoil ? '-' : '')
      r.cells[y][c] = cell(tok)
    }
    r.coils[y] = coil(coils[y] ?? null)
  })
  for (const [y, c] of links) r.links[y][c] = true
  return r
}

export interface LadderExample {
  id: string
  name: string
  desc: string
  build: () => LadderProgram
}

export const LADDER_EXAMPLES: LadderExample[] = [
  {
    id: 'marcha-parada',
    name: 'Marcha y parada de un motor (enclavamiento)',
    desc: 'El circuito de contactores más clásico. El contacto Q1 en paralelo con el pulsador de marcha mantiene el motor andando al soltarlo. El pulsador de parada y el relé térmico son NC: por eso en el programa se usan con contacto NA (mientras nadie los toca, llega señal).',
    build: () => ({
      rungs: [R([['I1', 'I3', 'I2'], ['', '', 'Q1']], ['Q1', null], [[0, 1], [0, 2]], 'Marcha con enclavamiento')],
      io: {
        I: { 1: { dev: 'NC', label: 'Parada' }, 2: { dev: 'NA', label: 'Marcha' }, 3: { dev: 'INT_NC', label: 'Relé térmico' } },
        Q: { 1: { kind: 'motor', label: 'Motor' } },
      },
    }),
  },
  {
    id: 'inversion',
    name: 'Inversión de giro con enclavamiento',
    desc: 'Dos contactores que nunca pueden estar activados a la vez: cada uno tiene un contacto NC del otro (enclavamiento eléctrico) y un NC del pulsador contrario (enclavamiento por pulsadores).',
    build: () => ({
      rungs: [
        R([['I1', 'I4', 'I2', '/I3', '/Q2'], ['', '', 'Q1']], ['Q1', null], [[0, 1], [0, 2]], 'Giro a la derecha'),
        R([['I1', 'I4', 'I3', '/I2', '/Q1'], ['', '', 'Q2']], ['Q2', null], [[0, 1], [0, 2]], 'Giro a la izquierda'),
      ],
      io: {
        I: {
          1: { dev: 'NC', label: 'Parada' },
          2: { dev: 'NA', label: 'Marcha derecha' },
          3: { dev: 'NA', label: 'Marcha izquierda' },
          4: { dev: 'INT_NC', label: 'Relé térmico' },
        },
        Q: { 1: { kind: 'contactor', label: 'KM1 Derecha' }, 2: { kind: 'contactor', label: 'KM2 Izquierda' } },
      },
    }),
  },
  {
    id: 'estrella-triangulo',
    name: 'Arranque estrella-triángulo',
    desc: 'Q1 es el contactor de línea. Arranca en estrella (Q2); a los 5 segundos el temporizador T1 pasa a triángulo (Q3). Q2 y Q3 se enclavan entre sí.',
    build: () => ({
      rungs: [
        R([['I1', 'I4', 'I2'], ['', '', 'Q1']], ['Q1', null], [[0, 1], [0, 2]], 'Contactor de línea'),
        R([['Q1']], ['TON T1 5000'], [], 'Tiempo de arranque'),
        R([['Q1', '/T1', '/Q3']], ['Q2'], [], 'Estrella'),
        R([['Q1', 'T1', '/Q2']], ['Q3'], [], 'Triángulo'),
      ],
      io: {
        I: { 1: { dev: 'NC', label: 'Parada' }, 2: { dev: 'NA', label: 'Marcha' }, 4: { dev: 'INT_NC', label: 'Relé térmico' } },
        Q: { 1: { kind: 'contactor', label: 'KM1 Línea' }, 2: { kind: 'contactor', label: 'KM2 Estrella' }, 3: { kind: 'contactor', label: 'KM3 Triángulo' } },
      },
    }),
  },
  {
    id: 'set-reset',
    name: 'Marcha y parada con Set y Reset',
    desc: 'Lo mismo que el enclavamiento, pero con bobinas Set (activar) y Reset (desactivar). El Reset va abajo: si se aprietan los dos, gana la parada.',
    build: () => ({
      rungs: [R([['I2']], ['S Q1'], [], 'Marcha'), R([['/I1'], ['/I3']], ['R Q1', null], [[0, 0]], 'Parada o térmico')],
      io: {
        I: { 1: { dev: 'NC', label: 'Parada' }, 2: { dev: 'NA', label: 'Marcha' }, 3: { dev: 'INT_NC', label: 'Relé térmico' } },
        Q: { 1: { kind: 'motor', label: 'Motor' } },
      },
    }),
  },
  {
    id: 'escalera',
    name: 'Luz de escalera (temporizador de impulso)',
    desc: 'Cada vez que se toca un pulsador, la luz queda prendida 10 segundos y se apaga sola.',
    build: () => ({
      rungs: [R([['I1'], ['I2']], ['TP T1 10000', null], [[0, 0]], 'Pulsadores de planta baja y primer piso'), R([['T1']], ['Q1'], [], 'Luz')],
      io: {
        I: { 1: { dev: 'NA', label: 'Pulsador PB' }, 2: { dev: 'NA', label: 'Pulsador 1er piso' } },
        Q: { 1: { kind: 'lampara', label: 'Luz escalera', color: '#ffd84d' } },
      },
    }),
  },
  {
    id: 'contador',
    name: 'Contador de piezas',
    desc: 'Un sensor cuenta las piezas que pasan por la cinta. Al llegar a 5 se prende la lámpara de "caja llena" y la cinta se detiene. El pulsador de reinicio vuelve la cuenta a 0.',
    build: () => ({
      rungs: [
        R([['I1']], ['CTU C1 5'], [], 'Cuenta piezas'),
        R([['I2']], ['R C1'], [], 'Reinicio'),
        R([['C1']], ['Q1'], [], 'Caja llena'),
        R([['I3', '/C1']], ['Q2'], [], 'Cinta'),
      ],
      io: {
        I: { 1: { dev: 'NA', label: 'Sensor pieza' }, 2: { dev: 'NA', label: 'Reinicio' }, 3: { dev: 'INT', label: 'Marcha cinta' } },
        Q: { 1: { kind: 'lampara', label: 'Caja llena', color: '#2fd27a' }, 2: { kind: 'motor', label: 'Cinta' } },
      },
    }),
  },
  {
    id: 'intermitente',
    name: 'Baliza intermitente con dos temporizadores',
    desc: 'Dos temporizadores que se reinician entre sí arman una intermitencia de medio segundo prendida y medio apagada.',
    build: () => ({
      rungs: [R([['I1', '/T2']], ['TON T1 500']), R([['T1']], ['TON T2 500']), R([['T1']], ['Q1'], [], 'Baliza')],
      io: { I: { 1: { dev: 'INT', label: 'Llave' } }, Q: { 1: { kind: 'lampara', label: 'Baliza', color: '#ff9b3d' } } },
    }),
  },
]
