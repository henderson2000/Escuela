// Láminas 1 a 6 de Dibujo Técnico (1er año), dibujadas en una hoja A4 a escala real (unidades: mm), paso a paso.
import { useState } from 'react'
import { Segmented, Toggle } from '../../components/ui'
import './d1.css'

/* ------------------------------------------------------------------ geometría de la hoja */

type Cls = 'cons' | 'fino' | 'grueso'
export type El =
  | { k: 'line'; x1: number; y1: number; x2: number; y2: number; c: Cls }
  | { k: 'rect'; x: number; y: number; w: number; h: number; c: Cls }
  | { k: 'circle'; cx: number; cy: number; r: number; c: Cls }
  | { k: 'path'; d: string; c: Cls }
  | { k: 'dim'; x1: number; y1: number; x2: number; y2: number; t: string }
  | { k: 'text'; x: number; y: number; t: string; size?: number }

interface Step {
  title: string
  text: string
  els: El[]
}

export interface Lamina {
  n: number
  title: string
  tools: string[]
  goal: string
  steps: Step[]
}

const W = 210
const H = 297
// recuadro: 25 mm a la izquierda, 10 mm arriba, a la derecha y abajo; el rótulo ocupa de 10 a 22 mm desde abajo
const FX = 25
const FY = 10
const FW = W - 25 - 10 // 175
const RY = H - 22 // 275: borde superior del rótulo
const FH = RY - FY // 265: alto del área de dibujo

const frame = (c: Cls): El[] => [
  { k: 'rect', x: FX, y: FY, w: FW, h: H - 10 - FY, c },
  { k: 'line', x1: FX, y1: RY, x2: FX + FW, y2: RY, c },
]

// los 6 cuadrados de 70 mm: 2 columnas y 3 filas, repartidos en el área de dibujo
const S = 70
const colX = (i: number) => FX + ((FW - 2 * S) / 3) * (i + 1) + S * i
const rowY = (j: number) => FY + ((FH - 3 * S) / 4) * (j + 1) + S * j
const SQUARES = [0, 1, 2].flatMap((j) => [0, 1].map((i) => ({ x: colX(i), y: rowY(j) })))

/** recorta la recta que pasa por (px,py) con dirección (dx,dy) al cuadrado [x0,x1]×[y0,y1] */
function clip(px: number, py: number, dx: number, dy: number, x0: number, y0: number, x1: number, y1: number) {
  let t0 = -1e4
  let t1 = 1e4
  const edges: [number, number][] = [
    [-dx, px - x0],
    [dx, x1 - px],
    [-dy, py - y0],
    [dy, y1 - py],
  ]
  for (const [p, q] of edges) {
    if (Math.abs(p) < 1e-9) {
      if (q < -1e-9) return null
    } else {
      const t = q / p
      if (p < 0) t0 = Math.max(t0, t)
      else t1 = Math.min(t1, t)
    }
  }
  if (t1 - t0 < 0.5) return null
  return { x1: px + dx * t0, y1: py + dy * t0, x2: px + dx * t1, y2: py + dy * t1 }
}

/**
 * Rayado de un cuadrado: una línea de construcción a `deg` grados desde una esquina de abajo
 * (izquierda, o derecha si `mirror`), puntos cada 5 mm sobre ella y, por cada punto, una
 * perpendicular a la línea de construcción.
 */
function hatch(sq: { x: number; y: number }, deg: number, mirror = false): El[] {
  const a = (deg * Math.PI) / 180
  const sx = mirror ? -1 : 1
  // en la hoja el eje y va hacia abajo
  const cdx = sx * Math.cos(a)
  const cdy = -Math.sin(a)
  const ox = mirror ? sq.x + S : sq.x
  const oy = sq.y + S
  const out: El[] = []
  const cons = clip(ox, oy, cdx, cdy, sq.x, sq.y, sq.x + S, sq.y + S)
  // las rectas horizontales y verticales salen del borde mismo: no hace falta línea de construcción
  if (cons && deg % 90 !== 0) out.push({ k: 'line', x1: ox, y1: oy, x2: cons.x2, y2: cons.y2, c: 'cons' })
  for (let k = 1; k < 30; k++) {
    const px = ox + cdx * 5 * k
    const py = oy + cdy * 5 * k
    const seg = clip(px, py, -cdy, cdx, sq.x, sq.y, sq.x + S, sq.y + S)
    if (!seg) {
      if (k > 2) break
      continue
    }
    out.push({ k: 'line', ...seg, c: 'fino' })
  }
  return out
}

const squaresOutline = (c: Cls): El[] => SQUARES.map((q) => ({ k: 'rect', x: q.x, y: q.y, w: S, h: S, c }))

const repasar = (extra: El[] = []): Step => ({
  title: 'Repasar con trazo grueso',
  text: 'Se repasan con trazo grueso el recuadro, el contorno del rótulo y las figuras. Las líneas de construcción quedan finas (o se borran con cuidado).',
  els: [...frame('grueso'), ...extra],
})

const hatchLamina = (n: number, angles: [number, number], tools: string[]): Lamina => {
  const [a1, a2] = angles
  const label = (d: number) => (d === 0 ? 'horizontal' : d === 90 ? 'vertical' : `${d}°`)
  const sqStep = (i: number, deg: number, mirror: boolean, text: string): Step => ({
    title: `Cuadrado N°${i + 1}`,
    text,
    els: hatch(SQUARES[i], deg, mirror),
  })
  const rayado = (d: number) =>
    d === 0
      ? 'Marcar en el lado inferior puntos cada 5 mm y trazar por cada uno una línea fina vertical.'
      : d === 90
        ? 'Marcar en el lado izquierdo puntos cada 5 mm y trazar por cada uno una línea fina horizontal.'
        : `Trazar una línea fina de construcción a ${d}° desde una esquina, marcar sobre ella puntos cada 5 mm y trazar por cada punto una perpendicular.`
  return {
    n,
    title: n === 2 ? 'Rayados con la escuadra de 45°' : n === 3 ? 'Rayados con la escuadra de 30° × 60°' : 'Rayados a 75° y 15° (escuadras combinadas)',
    tools,
    goal: 'Dibujar el recuadro, el rótulo y seis cuadrados de 70 mm, y rellenarlos con líneas finas paralelas cada 5 mm.',
    steps: [
      { title: 'Recuadro y rótulo', text: 'Con línea fina, igual que en la lámina N°1.', els: frame('fino') },
      { title: 'Seis cuadrados de 70 mm', text: 'Con línea fina, en dos columnas y tres filas.', els: squaresOutline('fino') },
      sqStep(0, a1 === 45 ? 0 : a1, false, rayado(a1 === 45 ? 0 : a1)),
      sqStep(1, a1 === 45 ? 90 : a1, a1 !== 45, a1 === 45 ? rayado(90) : `Igual que el N°1, pero simétrico: la línea de construcción a ${label(a1)} sale de la otra esquina.`),
      {
        title: 'Cuadrado N°3',
        text: 'Repetir las operaciones de los cuadrados N°1 y N°2 en el mismo cuadrado.',
        els: a1 === 45 ? [...hatch(SQUARES[2], 0), ...hatch(SQUARES[2], 90)] : [...hatch(SQUARES[2], a1), ...hatch(SQUARES[2], a1, true)],
      },
      sqStep(3, a2, false, rayado(a2)),
      sqStep(4, a2, true, `Igual que el N°4, pero simétrico: la línea de construcción a ${label(a2)} sale de la otra esquina.`),
      { title: 'Cuadrado N°6', text: 'Repetir las operaciones de los cuadrados N°4 y N°5.', els: [...hatch(SQUARES[5], a2), ...hatch(SQUARES[5], a2, true)] },
      repasar(squaresOutline('grueso')),
    ],
  }
}

/* ------------------------------------------------------------------ lámina 5: círculos con plantilla */

const ctr = (i: number) => ({ cx: SQUARES[i].x + S / 2, cy: SQUARES[i].y + S / 2 })
const H5 = S / 4 // 17,5 mm: donde se cruzan el rombo y las diagonales

function diagonals(i: number): El[] {
  const q = SQUARES[i]
  return [
    { k: 'line', x1: q.x, y1: q.y, x2: q.x + S, y2: q.y + S, c: 'cons' },
    { k: 'line', x1: q.x + S, y1: q.y, x2: q.x, y2: q.y + S, c: 'cons' },
  ]
}
function axes(i: number): El[] {
  const { cx, cy } = ctr(i)
  return [
    { k: 'line', x1: cx - S / 2, y1: cy, x2: cx + S / 2, y2: cy, c: 'cons' },
    { k: 'line', x1: cx, y1: cy - S / 2, x2: cx, y2: cy + S / 2, c: 'cons' },
  ]
}
function rombo(i: number, only?: 'una'): El[] {
  const { cx, cy } = ctr(i)
  const h = S / 2
  const all: El[] = [
    { k: 'line', x1: cx - h, y1: cy, x2: cx, y2: cy - h, c: 'cons' },
    { k: 'line', x1: cx, y1: cy + h, x2: cx + h, y2: cy, c: 'cons' },
    { k: 'line', x1: cx, y1: cy - h, x2: cx + h, y2: cy, c: 'cons' },
    { k: 'line', x1: cx - h, y1: cy, x2: cx, y2: cy + h, c: 'cons' },
  ]
  return only ? all.slice(0, 2) : all
}
const hLines = (i: number): El[] => {
  const { cx, cy } = ctr(i)
  return [-H5, H5].map((d) => ({ k: 'line' as const, x1: cx - S / 2, y1: cy + d, x2: cx + S / 2, y2: cy + d, c: 'cons' as const }))
}
const vLines = (i: number): El[] => {
  const { cx, cy } = ctr(i)
  return [-H5, H5].map((d) => ({ k: 'line' as const, x1: cx + d, y1: cy - S / 2, x2: cx + d, y2: cy + S / 2, c: 'cons' as const }))
}
const circles = (i: number, pts: [number, number][], r: number, c: Cls = 'fino'): El[] => {
  const { cx, cy } = ctr(i)
  return pts.map(([dx, dy]) => ({ k: 'circle' as const, cx: cx + dx, cy: cy + dy, r, c }))
}
const L5_CIRCLES: [number, [number, number][], number][] = [
  [0, [[0, 0]], 20],
  [1, [[0, -H5], [0, H5]], 10],
  [2, [[0, 0], [-H5, -H5], [H5, H5]], 10],
  [3, [[-H5, -H5], [H5, -H5], [-H5, H5], [H5, H5], [-H5, 0], [H5, 0]], 7],
  [4, [[0, 0], [-H5, -H5], [H5, -H5], [-H5, H5], [H5, H5]], 10],
  [5, [[0, -H5], [0, H5], [-H5, 0], [H5, 0]], 10],
]

const lamina5: Lamina = {
  n: 5,
  title: 'Círculos con la plantilla',
  tools: ['Lápiz de trazo grueso y portaminas de trazo fino', 'Goma blanca', 'Hoja lisa A4', 'Regla de 300 mm', 'Escuadra de 45° × 45°', 'Plantilla de círculos'],
  goal: 'Ubicar centros con líneas de construcción y dibujar círculos con la plantilla, haciendo coincidir sus rayitas con los ejes.',
  steps: [
    { title: 'Recuadro y rótulo', text: 'Con línea fina, igual que en la lámina N°1.', els: frame('fino') },
    { title: 'Seis cuadrados de 70 mm', text: 'Con línea fina, en las mismas posiciones que en la lámina N°2.', els: squaresOutline('fino') },
    { title: 'Cuadrado N°1', text: 'Dos diagonales cruzadas con la escuadra de 45° y un círculo de Ø40 centrado en el cruce.', els: [...diagonals(0), ...circles(0, L5_CIRCLES[0][1], 20)] },
    {
      title: 'Cuadrado N°2',
      text: 'Diagonales; línea horizontal y vertical por el centro; paralelas a las diagonales uniendo los extremos (queda un rombo); dos horizontales por los cruces; dos círculos de Ø20.',
      els: [...diagonals(1), ...axes(1), ...rombo(1), ...hLines(1), ...circles(1, L5_CIRCLES[1][1], 10)],
    },
    {
      title: 'Cuadrado N°3',
      text: 'Diagonales, ejes y paralelas a una sola de las diagonales. Tres círculos de Ø20 en los cruces.',
      els: [...diagonals(2), ...axes(2), ...rombo(2, 'una'), ...circles(2, L5_CIRCLES[2][1], 10)],
    },
    {
      title: 'Cuadrado N°4',
      text: 'Diagonales, ejes, el rombo y dos verticales por los cruces. Seis círculos de Ø14.',
      els: [...diagonals(3), ...axes(3), ...rombo(3), ...vLines(3), ...circles(3, L5_CIRCLES[3][1], 7)],
    },
    { title: 'Cuadrado N°5', text: 'Diagonales, ejes y el rombo. Cinco círculos de Ø20 en los cruces.', els: [...diagonals(4), ...axes(4), ...rombo(4), ...circles(4, L5_CIRCLES[4][1], 10)] },
    {
      title: 'Cuadrado N°6',
      text: 'Diagonales, ejes, el rombo y paralelas horizontales y verticales por los cruces. Cuatro círculos de Ø20.',
      els: [...diagonals(5), ...axes(5), ...rombo(5), ...hLines(5), ...vLines(5), ...circles(5, L5_CIRCLES[5][1], 10)],
    },
    repasar([...squaresOutline('grueso'), ...L5_CIRCLES.flatMap(([i, pts, r]) => circles(i, pts, r, 'grueso'))]),
  ],
}

/* ------------------------------------------------------------------ lámina 6: compás */

const RW = 160
const RH = 80
const RX = FX + (FW - RW) / 2
const RECTS = [0, 1, 2].map((j) => ({ x: RX, y: FY + ((FH - 3 * RH) / 4) * (j + 1) + RH * j }))
const RADII = [10, 20, 30, 40]

function l6rect1(c: Cls): El[] {
  const r = RECTS[0]
  const cx = r.x + RW / 2
  const cy = r.y + RH / 2
  return [
    ...RADII.map((rr) => ({ k: 'circle' as const, cx, cy, r: rr, c })),
    // semicírculos en los puntos medios de los costados, hacia adentro
    ...RADII.map((rr) => ({ k: 'path' as const, d: `M${r.x} ${cy - rr}A${rr} ${rr} 0 0 1 ${r.x} ${cy + rr}`, c })),
    ...RADII.map((rr) => ({ k: 'path' as const, d: `M${r.x + RW} ${cy + rr}A${rr} ${rr} 0 0 1 ${r.x + RW} ${cy - rr}`, c })),
  ]
}
function l6rect2(c: Cls): El[] {
  const r = RECTS[1]
  const cx = r.x + RW / 2
  const cy = r.y + RH
  return [10, 20, 30, 40, 50, 60, 70, 80].map((rr) => ({ k: 'path' as const, d: `M${cx - rr} ${cy}A${rr} ${rr} 0 0 1 ${cx + rr} ${cy}`, c }))
}
function l6rect3(c: Cls): El[] {
  const r = RECTS[2]
  const X = r.x + RW
  const Y = r.y + RH
  return [
    ...RADII.map((rr) => ({ k: 'path' as const, d: `M${r.x + rr} ${r.y}A${rr} ${rr} 0 0 1 ${r.x} ${r.y + rr}`, c })),
    ...RADII.map((rr) => ({ k: 'path' as const, d: `M${X - rr} ${Y}A${rr} ${rr} 0 0 1 ${X} ${Y - rr}`, c })),
  ]
}
const rectsOutline = (c: Cls): El[] => RECTS.map((q) => ({ k: 'rect', x: q.x, y: q.y, w: RW, h: RH, c }))

const lamina6: Lamina = {
  n: 6,
  title: 'Arcos y circunferencias con el compás',
  tools: ['Lápiz de trazo grueso y portaminas de trazo fino', 'Goma blanca', 'Hoja lisa A4', 'Regla de 300 mm', 'Escuadras de 45° y de 30° × 60°', 'Plantilla de círculos', 'Compás'],
  goal: 'Trazar circunferencias concéntricas y arcos con el compás, aumentando el radio de a 10 mm.',
  steps: [
    { title: 'Recuadro y rótulo', text: 'Con línea fina, igual que en la lámina N°1.', els: frame('fino') },
    { title: 'Tres rectángulos de 160 × 80 mm', text: 'Centrados en la hoja, con línea fina.', els: rectsOutline('fino') },
    {
      title: 'Rectángulo N°1',
      text: 'Diagonales para hallar el centro y llevar los puntos medios a los costados. Círculo de Ø20 con la plantilla y, con el compás, radios de 10 en 10 mm hasta Ø80. Lo mismo, en semicírculos, en los puntos medios de los costados.',
      els: [
        { k: 'line', x1: RECTS[0].x, y1: RECTS[0].y, x2: RECTS[0].x + RW, y2: RECTS[0].y + RH, c: 'cons' },
        { k: 'line', x1: RECTS[0].x + RW, y1: RECTS[0].y, x2: RECTS[0].x, y2: RECTS[0].y + RH, c: 'cons' },
        { k: 'line', x1: RECTS[0].x, y1: RECTS[0].y + RH / 2, x2: RECTS[0].x + RW, y2: RECTS[0].y + RH / 2, c: 'cons' },
        ...l6rect1('fino'),
      ],
    },
    { title: 'Rectángulo N°2', text: 'Un punto en la mitad del borde inferior. Semicírculos desde Ø20 (plantilla) hasta Ø160 (compás), de 10 en 10 mm de radio.', els: l6rect2('fino') },
    { title: 'Rectángulo N°3', text: 'Centros en la esquina superior izquierda y en la inferior derecha. Arcos desde Ø20 hasta Ø80.', els: l6rect3('fino') },
    repasar([...rectsOutline('grueso')]),
  ],
}

/* ------------------------------------------------------------------ todas */

export const LAMINAS: Lamina[] = [
  {
    n: 1,
    title: 'Recuadro y rótulo',
    tools: ['Lápiz o portaminas de trazo fino', 'Goma blanca', 'Hoja lisa A4', 'Regla de 300 mm'],
    goal: 'Dibujar el recuadro y el rótulo base. Se repite en todas las láminas; el rótulo se completa con letra técnica.',
    steps: [
      {
        title: 'Paralela al borde izquierdo',
        text: 'A 25 mm del borde izquierdo (el margen más ancho es para encarpetar).',
        els: [
          { k: 'line', x1: FX, y1: 0, x2: FX, y2: H, c: 'cons' },
          { k: 'dim', x1: 0, y1: 40, x2: FX, y2: 40, t: '25' },
        ],
      },
      {
        title: 'Paralelas arriba y a la derecha',
        text: 'A 10 mm del borde superior y del borde derecho.',
        els: [
          { k: 'line', x1: 0, y1: FY, x2: W, y2: FY, c: 'cons' },
          { k: 'line', x1: W - 10, y1: 0, x2: W - 10, y2: H, c: 'cons' },
          { k: 'dim', x1: 160, y1: 0, x2: 160, y2: FY, t: '10' },
          { k: 'dim', x1: W - 10, y1: 60, x2: W, y2: 60, t: '10' },
        ],
      },
      {
        title: 'Dos paralelas abajo',
        text: 'Una a 10 mm y otra a 22 mm del borde inferior. Quedan dos rectángulos: uno de 175 × 265 mm (el área de dibujo) y otro de 175 × 12 mm (el rótulo).',
        els: [
          { k: 'line', x1: 0, y1: H - 10, x2: W, y2: H - 10, c: 'cons' },
          { k: 'line', x1: 0, y1: RY, x2: W, y2: RY, c: 'cons' },
          { k: 'dim', x1: 15, y1: H - 10, x2: 15, y2: H, t: '10' },
          { k: 'dim', x1: 8, y1: RY, x2: 8, y2: H, t: '22' },
        ],
      },
      {
        title: 'Recuadro terminado',
        text: 'Las líneas empiezan y terminan en un punto: que no se crucen ni queden cortas.',
        els: [
          ...frame('fino'),
          { k: 'dim', x1: FX, y1: 150, x2: FX + FW, y2: 150, t: '175' },
          { k: 'dim', x1: 110, y1: FY, x2: 110, y2: RY, t: '265' },
          { k: 'text', x: FX + FW / 2, y: RY + 8, t: 'RÓTULO (con letra técnica)', size: 4 },
        ],
      },
    ],
  },
  hatchLamina(2, [45, 45], ['Lápiz de trazo grueso y portaminas de trazo fino', 'Goma blanca', 'Hoja lisa A4', 'Regla de 300 mm', 'Escuadra de 45° × 45°']),
  hatchLamina(3, [60, 30], ['Lápiz de trazo grueso y portaminas de trazo fino', 'Goma blanca', 'Hoja lisa A4', 'Regla de 300 mm', 'Escuadra de 30° × 60°']),
  hatchLamina(4, [75, 15], ['Lápiz de trazo grueso y portaminas de trazo fino', 'Goma blanca', 'Hoja lisa A4', 'Regla de 300 mm', 'Escuadra de 45° × 45°', 'Escuadra de 30° × 60°']),
  lamina5,
  lamina6,
]

/* ------------------------------------------------------------------ dibujo */

function ElView({ e, now }: { e: El; now: boolean }) {
  const cls = `${'c' in e ? e.c : ''} ${now ? 'now' : ''}`
  switch (e.k) {
    case 'line':
      return <line x1={e.x1} y1={e.y1} x2={e.x2} y2={e.y2} className={cls} />
    case 'rect':
      return <rect x={e.x} y={e.y} width={e.w} height={e.h} className={cls} />
    case 'circle':
      return <circle cx={e.cx} cy={e.cy} r={e.r} className={cls} />
    case 'path':
      return <path d={e.d} className={cls} />
    case 'text':
      return (
        <text x={e.x} y={e.y} fontSize={e.size ?? 5} textAnchor="middle" className="d1-sheet-text">
          {e.t}
        </text>
      )
    case 'dim': {
      const mx = (e.x1 + e.x2) / 2
      const my = (e.y1 + e.y2) / 2
      const vert = Math.abs(e.x1 - e.x2) < 0.01
      return (
        <g className={`dim ${now ? 'now' : ''}`}>
          <line x1={e.x1} y1={e.y1} x2={e.x2} y2={e.y2} markerStart="url(#d1-arrow)" markerEnd="url(#d1-arrow)" />
          <text x={vert ? mx - 1.5 : mx} y={vert ? my : my - 1.5} fontSize={5} textAnchor="middle" transform={vert ? `rotate(-90 ${mx - 1.5} ${my})` : undefined}>
            {e.t}
          </text>
        </g>
      )
    }
  }
}

/** La hoja A4 con los pasos hasta `upTo` (el último resaltado). Si `final`, sólo el resultado terminado. */
export function Sheet({ lamina, upTo, final = false, className = '' }: { lamina: Lamina; upTo: number; final?: boolean; className?: string }) {
  const steps = final ? lamina.steps : lamina.steps.slice(0, upTo + 1)
  // al repasar, las figuras finas quedan debajo del trazo grueso
  return (
    <svg viewBox={`-4 -4 ${W + 8} ${H + 8}`} className={`d1-sheet ${final ? 'final' : ''} ${className}`} role="img" aria-label={`Lámina N°${lamina.n}: ${lamina.title}`}>
      <defs>
        <marker id="d1-arrow" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M0 2L10 5L0 8z" />
        </marker>
      </defs>
      <rect x={0} y={0} width={W} height={H} className="paper" />
      {steps.map((s, i) =>
        s.els
          .filter((e) => !(final && e.k === 'dim'))
          .map((e, j) => <ElView key={`${i}-${j}`} e={e} now={!final && i === upTo} />),
      )}
    </svg>
  )
}

export function LaminasPage() {
  const [n, setN] = useState(1)
  const [step, setStep] = useState(0)
  const [final, setFinal] = useState(false)
  const lam = LAMINAS.find((l) => l.n === n)!
  const st = lam.steps[step]
  const pick = (k: number) => {
    setN(k)
    setStep(0)
    setFinal(false)
  }
  return (
    <div className="page">
      <h1>
        Láminas <span className="accent">paso a paso</span>
      </h1>
      <p className="lead">
        Las láminas 1 a 6 del apunte, dibujadas en una hoja A4 a escala. Avanzá paso por paso: lo nuevo de cada paso aparece resaltado.
      </p>
      <Segmented<number> value={n} onChange={pick} options={LAMINAS.map((l) => ({ value: l.n, label: `N°${l.n}` }))} />
      <div className="d1-lam">
        <div className="d1-lam-sheet">
          <Sheet lamina={lam} upTo={step} final={final} />
        </div>
        <div className="d1-lam-side card">
          <h2>
            Lámina N°{lam.n}: {lam.title}
          </h2>
          <p>{lam.goal}</p>
          <details>
            <summary>Elementos necesarios</summary>
            <ul>
              {lam.tools.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          </details>
          <Toggle label="Ver la lámina terminada" value={final} onChange={setFinal} />
          {!final && (
            <>
              <ol className="d1-steps">
                {lam.steps.map((s, i) => (
                  <li key={i} className={i === step ? 'on' : i < step ? 'done' : ''}>
                    <button type="button" onClick={() => setStep(i)}>
                      {s.title}
                    </button>
                  </li>
                ))}
              </ol>
              <div className="d1-step-text">
                <b>
                  Paso {step + 1} de {lam.steps.length}: {st.title}
                </b>
                <p>{st.text}</p>
              </div>
              <div className="row">
                <button type="button" className="btn" disabled={step === 0} onClick={() => setStep(step - 1)}>
                  ← Anterior
                </button>
                <button type="button" className="btn primary" disabled={step === lam.steps.length - 1} onClick={() => setStep(step + 1)}>
                  Siguiente →
                </button>
              </div>
            </>
          )}
          <p className="hint">
            Línea <span className="d1-key fino" /> fina · <span className="d1-key grueso" /> gruesa · <span className="d1-key cons" /> de construcción
          </p>
        </div>
      </div>
    </div>
  )
}
