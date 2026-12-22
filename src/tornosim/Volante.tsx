import { useEffect, useRef, type ReactNode } from 'react'
import { WHEELS, type Axis, type LatheSim } from './engine'

const fmt = (v: number, d = 2) => v.toFixed(d).replace('.', ',')
const PX = 9 // ancho de una división en la lupa del nonio

/** para qué lado gira cada volante: +1 si en sentido horario la posición del carro aumenta */
const SIGN: Record<Axis, 1 | -1> = { x: 1, r: -1, c: 1, q: 1 }
const position = (sim: LatheSim, a: Axis) => (a === 'x' ? sim.carX : a === 'r' ? 2 * sim.crossR : a === 'q' ? sim.quill : sim.comp)
const zero = (sim: LatheSim, a: Axis) => (a === 'x' ? sim.zeroX : a === 'r' ? sim.zeroD : a === 'q' ? sim.zeroQ : sim.zeroC)
/** charriot y contrapunta: su medida crece al avanzar */
const crece = (a: Axis) => a === 'c' || a === 'q'
const ponerCero = (sim: LatheSim, a: Axis) => {
  if (a === 'x') sim.zeroX = sim.carX
  else if (a === 'r') sim.zeroD = 2 * sim.crossR
  else if (a === 'q') sim.zeroQ = sim.quill
  else sim.zeroC = sim.comp
}
/** lectura del nonio: crece al avanzar (hacia el plato o hacia el centro), como en la máquina */
const advance = (sim: LatheSim, a: Axis) => (position(sim, a) - zero(sim, a)) * (crece(a) ? 1 : -1)

/** milímetros que recorre el carro en una división del nonio */
const divMm = (a: Axis) => WHEELS[a].perTurn / WHEELS[a].divs
/** lo que dice el nonio en una división (el transversal está grabado en diámetro) */
export const divReading = (a: Axis) => divMm(a) * (WHEELS[a].diameter ? 2 : 1)

function ticks(a: Axis) {
  const { divs } = WHEELS[a]
  let d = ''
  for (let i = 0; i < divs; i++) {
    const t = (i / divs) * 2 * Math.PI
    const r0 = i % 10 === 0 ? 57 : i % 5 === 0 ? 60 : 62.5
    d += `M${(Math.sin(t) * r0).toFixed(2)} ${(-Math.cos(t) * r0).toFixed(2)}L${(Math.sin(t) * 66).toFixed(2)} ${(-Math.cos(t) * 66).toFixed(2)}`
  }
  return d
}
function stripTicks(a: Axis) {
  let d = ''
  for (let i = -20; i <= WHEELS[a].divs + 20; i++) d += `M${(a === 'x' ? i : -i) * PX} 0V${i % 10 === 0 ? 13 : i % 5 === 0 ? 10 : 7}`
  return d
}
const DIAL: Record<Axis, string> = { x: ticks('x'), r: ticks('r'), c: ticks('c'), q: ticks('q') }
const STRIP: Record<Axis, string> = { x: stripTicks('x'), r: stripTicks('r'), c: stripTicks('c'), q: stripTicks('q') }

/** un solo ciclo de dibujo para todos los volantes; si la compu no llega, se dibujan cuadro por medio */
const drawers = new Set<(now: number) => void>()
let frame = 0
let lastFrame = 0
let slow = 0
let odd = false
function loop(now: number) {
  frame = requestAnimationFrame(loop)
  slow += ((now - lastFrame > 20 ? 1 : 0) - slow) * 0.05
  lastFrame = now
  odd = !odd
  if (slow > 0.4 && odd) return
  for (const d of drawers) d(now)
}
function addDrawer(d: (now: number) => void) {
  drawers.add(d)
  if (drawers.size === 1) frame = requestAnimationFrame(loop)
  return () => {
    drawers.delete(d)
    if (drawers.size === 0) cancelAnimationFrame(frame)
  }
}

/**
 * Volante que se gira arrastrando (mouse o dedo), con su nonio. Se dibuja solo, cuadro a cuadro, a partir de la
 * posición real del carro: así también gira con las flechas, la ruedita y el avance automático.
 */
export function Volante({
  sim,
  axis,
  title,
  sub,
  minus,
  plus,
  notchDivs,
  showReal,
  onHold,
}: {
  sim: LatheSim
  axis: Axis
  title: string
  sub: string
  minus: ReactNode
  plus: ReactNode
  /** cuántas divisiones mueve un toque de la ruedita */
  notchDivs: number
  showReal: boolean
  onHold: (axis: Axis, d: number) => void
}) {
  const root = useRef<HTMLDivElement>(null)
  // cada parte que se mueve es una capa aparte: el navegador la gira sin volver a pintarla
  const wheel = useRef<SVGSVGElement>(null)
  const ring = useRef<SVGSVGElement>(null)
  const strip = useRef<SVGSVGElement>(null)
  const dro = useRef<HTMLSpanElement>(null)
  const drag = useRef<{ id: number; angle: number } | null>(null)
  const { divs } = WHEELS[axis]
  /** para qué lado crecen los números del nonio */
  const side = axis === 'x' ? 1 : -1
  const turnReading = divReading(axis) * divs

  useEffect(() => {
    let last = ''
    let textAt = 0
    const put = (el: SVGSVGElement | null, t: string) => {
      if (el) el.style.transform = t
    }
    const draw = (now: number) => {
      const adv = advance(sim, axis)
      const pos = showReal ? (axis === 'x' ? sim.x : axis === 'r' ? 2 * sim.rad : axis === 'q' ? sim.quill : sim.comp) : position(sim, axis) - zero(sim, axis)
      const key = `${adv.toFixed(4)}|${pos.toFixed(4)}|${sim.turns(axis).toFixed(5)}`
      if (key === last) return
      // el número alcanza con 15 veces por segundo; el último valor siempre se escribe
      const text = now - textAt > 66
      if (text) {
        textAt = now
        last = key
      }
      const cw = SIGN[axis] * sim.turns(axis) * 360
      put(wheel.current, `rotate(${(cw % 360).toFixed(2)}deg)`)
      const u = (((adv / turnReading) % 1) + 1) % 1 // vuelta del nonio, de 0 a 1
      put(ring.current, `rotate(${(-side * u * 360).toFixed(2)}deg)`)
      put(strip.current, `translateX(${(-side * u * divs * PX).toFixed(1)}px)`)
      const v = Math.abs(pos) < 0.005 ? 0 : pos
      if (text && dro.current) dro.current.textContent = axis === 'r' ? `Ø ${fmt(v)}` : `${fmt(v)} mm`
    }
    draw(performance.now())
    return addDrawer(draw)
  }, [sim, axis, showReal, divs, turnReading, side])

  // con { passive: false } la ruedita gira el volante y no mueve la página
  useEffect(() => {
    const el = root.current
    if (!el) return
    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey) return
      e.preventDefault()
      if (e.deltaY) sim.turn(axis, -Math.sign(e.deltaY) * SIGN[axis] * notchDivs * divMm(axis))
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [sim, axis, notchDivs])

  const angleAt = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    const x = e.clientX - (r.left + r.width / 2)
    const y = e.clientY - (r.top + r.height / 2)
    // muy cerca del centro el ángulo salta: ahí no se gira
    return Math.hypot(x, y) < r.width * 0.09 ? null : Math.atan2(y, x)
  }
  const down = (e: React.PointerEvent<HTMLDivElement>) => {
    const a = angleAt(e)
    if (a === null || e.button > 0) return
    e.preventDefault()
    try {
      e.currentTarget.setPointerCapture(e.pointerId)
    } catch {
      /* sin captura */
    }
    drag.current = { id: e.pointerId, angle: a }
  }
  const move = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current
    if (!d || d.id !== e.pointerId) return
    const a = angleAt(e)
    if (a === null) return
    let da = a - d.angle
    if (da > Math.PI) da -= 2 * Math.PI
    if (da < -Math.PI) da += 2 * Math.PI
    d.angle = a
    sim.turn(axis, SIGN[axis] * (da / (2 * Math.PI)) * WHEELS[axis].perTurn)
  }
  const up = (e: React.PointerEvent) => {
    if (drag.current?.id === e.pointerId) drag.current = null
  }

  const btn = (d: number, text: ReactNode, label: string) => (
    <button
      className="btn small ts-hold"
      aria-label={`${title}: ${label}`}
      onPointerDown={(e) => {
        try {
          e.currentTarget.setPointerCapture(e.pointerId)
        } catch {
          /* sin captura */
        }
        onHold(axis, d)
      }}
      onPointerUp={() => onHold(axis, 0)}
      onPointerCancel={() => onHold(axis, 0)}
      onContextMenu={(e) => e.preventDefault()}
    >
      {text}
    </button>
  )
  const labels: ReactNode[] = []
  const step = divs === 200 ? 20 : 10
  for (let i = 0; i < divs; i += step) {
    const t = (side * i * 2 * Math.PI) / divs
    labels.push(
      <text key={i} transform={`rotate(${((t * 180) / Math.PI).toFixed(1)})`} y={-48} textAnchor="middle">
        {fmt(i * divReading(axis), axis === 'x' ? 0 : 1)}
      </text>,
    )
  }
  const stripLabels: ReactNode[] = []
  for (let i = -20; i <= divs + 20; i += 10)
    stripLabels.push(
      <text key={i} x={side * i * PX} y={25} textAnchor="middle">
        {fmt((((i % divs) + divs) % divs) * divReading(axis), axis === 'x' ? 0 : 1)}
      </text>,
    )

  return (
    <div className="ts-wheel" ref={root} data-eje={axis} data-guia={`volante-${axis}`}>
      <div
        className="ts-dial"
        role="img"
        aria-label={`Volante del ${title.toLowerCase()}: arrastrá para girarlo`}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onContextMenu={(e) => e.preventDefault()}
      >
        <svg ref={ring} viewBox="-70 -70 140 140">
          <circle r={68} className="ring" />
          <path d={DIAL[axis]} className="marks" />
          {labels}
        </svg>
        <svg ref={wheel} viewBox="-70 -70 140 140">
          <circle r={36} className="rim" />
          <path d="M0 0V-35M0 0L30.3 17.5M0 0L-30.3 17.5" className="spokes" />
          <circle r={9} className="hub" />
          <circle cy={-36} r={9} className="knob" />
        </svg>
        <svg viewBox="-70 -70 140 140">
          <path d="M0 -58L-4 -69H4Z" className="index" />
        </svg>
      </div>
      <div className="ts-wheel-info">
        <div className="ts-wheel-head">
          <span>{title}</span>
          <button className="btn small ghost" onClick={() => ponerCero(sim, axis)} title="Girar el anillo del nonio hasta el cero (el carro no se mueve)">
            0
          </button>
        </div>
        <div className="ts-dro">
          <span ref={dro} />
          <small>{sub}</small>
        </div>
        <div className="ts-strip" aria-hidden="true">
          <svg ref={strip} viewBox={`${side === 1 ? -20 * PX : -(divs + 20) * PX} 0 ${(divs + 40) * PX} 29`} style={{ width: (divs + 40) * PX, marginLeft: side === 1 ? -20 * PX : -(divs + 20) * PX }}>
            <path d={STRIP[axis]} />
            {stripLabels}
          </svg>
          <i />
        </div>
        <p className="ts-div">1 div. = {fmt(divReading(axis))} mm{WHEELS[axis].diameter ? ' Ø' : ''}</p>
        <div className="ts-wheel-btns">
          {btn(crece(axis) ? 1 : -1, minus, 'avanzar')}
          {btn(crece(axis) ? -1 : 1, plus, 'retirar')}
        </div>
      </div>
    </div>
  )
}
