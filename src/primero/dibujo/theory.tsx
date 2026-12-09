// Teoría de Dibujo Técnico, 1er año (apunte de la materia y planificación anual).
import { useState } from 'react'
import { Link } from 'react-router-dom'
import type { Topic } from '../../data/theory'
import { Readout, Segmented, Slider, Toggle } from '../../components/ui'
import { useSub } from '../../lib/nav'
import './d1.css'

const fmt = (n: number, d = 1) => Number(n.toFixed(d)).toString().replace('.', ',')

/* ------------------------------------------------------------------ caligrafía técnica */

// IRAM 4503-0 (toma la ISO 3098-0): alturas nominales
export const ALTURAS: { h: number; min: number; d: number }[] = [
  { h: 1.8, min: 1.3, d: 0.13 },
  { h: 2.5, min: 1.8, d: 0.18 },
  { h: 3.5, min: 2.5, d: 0.25 },
  { h: 5, min: 3.5, d: 0.35 },
  { h: 7, min: 5, d: 0.5 },
  { h: 10, min: 7, d: 0.7 },
  { h: 14, min: 10, d: 1 },
  { h: 20, min: 14, d: 1.4 },
]

function LetraDemo() {
  const [i, setI] = useState(3)
  const [incl, setIncl] = useState(false)
  const [text, setText] = useState('ITS Villada 2026')
  const a = ALTURAS[i]
  // en la pantalla: 6 px por mm
  const k = 6
  const h = a.h * k
  const mi = a.min * k
  const gap = a.h * 1.5 * k
  const base1 = 10 + h + 4
  const base2 = base1 + gap
  const lines = (b: number) => (
    <>
      <line x1={0} x2={600} y1={b} y2={b} className="guide base" />
      <line x1={0} x2={600} y1={b - mi} y2={b - mi} className="guide" />
      <line x1={0} x2={600} y1={b - h} y2={b - h} className="guide" />
    </>
  )
  return (
    <div className="calc">
      <Slider label="Altura de las mayúsculas (h)" value={i} min={1} max={6} onChange={setI} format={(x) => `${fmt(ALTURAS[x].h)} mm`} />
      <Toggle label="Escritura inclinada (75°)" value={incl} onChange={setIncl} />
      <input className="input" value={text} maxLength={28} onChange={(e) => setText(e.target.value)} aria-label="Texto de prueba" />
      <svg viewBox={`0 0 600 ${base2 + 14}`} className="d1-letra" role="img" aria-label="Renglón con líneas de guía">
        {lines(base1)}
        {lines(base2)}
        {[base1, base2].map((b, j) => (
          <text
            key={j}
            x={8}
            y={b}
            className="d1-letra-text"
            style={{ fontSize: h * 1.36, strokeWidth: Math.max(0.6, a.d * k * 0.6) }}
            transform={incl ? `skewX(-15) translate(${b * Math.tan((15 * Math.PI) / 180)} 0)` : undefined}
          >
            {j === 0 ? text.toUpperCase() : text}
          </text>
        ))}
        <line x1={590} x2={590} y1={base1 - h} y2={base1} className="dimv" />
        <text x={586} y={base1 - h / 2} className="dimt" textAnchor="end">
          h
        </text>
      </svg>
      <div className="readouts">
        <Readout label="Mayúscula (h)" value={`${fmt(a.h)} mm`} />
        <Readout label="Minúscula" value={`${fmt(a.min)} mm`} />
        <Readout label="Espesor de trazo" value={`${fmt(a.d, 2)} mm`} />
        <Readout label="Entre renglones (1,5 h)" value={`${fmt(a.h * 1.5, 2)} mm`} />
      </div>
      <p className="hint">Las líneas de guía se trazan muy finas, con lápiz duro y casi sin presión: apenas para el dibujante.</p>
    </div>
  )
}

/* ------------------------------------------------------------------ tipos de línea */

export const LINEAS: { id: string; name: string; uso: string; dash?: string; thick: boolean; zig?: boolean }[] = [
  { id: 'gruesa', name: 'Continua gruesa', uso: 'Contornos y aristas visibles. El recuadro y el rótulo.', thick: true },
  { id: 'fina', name: 'Continua fina', uso: 'Líneas de cota y auxiliares, rayados, líneas de construcción.', thick: false },
  { id: 'trazos', name: 'De trazos', uso: 'Contornos y aristas ocultas (las que no se ven).', dash: '10 4', thick: false },
  { id: 'eje', name: 'Trazo y punto fina', uso: 'Ejes de simetría y líneas de centro.', dash: '22 4 2 4', thick: false },
  { id: 'corte', name: 'Trazo y punto gruesa en los extremos', uso: 'Indica dónde se corta la pieza (plano de corte).', dash: '22 4 2 4', thick: true },
  { id: 'mano', name: 'A mano alzada fina', uso: 'Límite de una vista parcial o de una rotura.', thick: false, zig: true },
]

function LineasTable() {
  return (
    <div className="d1-lineas">
      {LINEAS.map((l) => (
        <div key={l.id} className="d1-linea">
          <svg viewBox="0 0 160 16" aria-hidden>
            {l.zig ? (
              <path d="M4 8 C20 2, 30 14, 46 8 S 76 3, 92 9 S 130 13, 156 7" className={`ln ${l.thick ? 'thick' : ''}`} />
            ) : (
              <line x1={4} x2={156} y1={8} y2={8} strokeDasharray={l.dash} className={`ln ${l.thick ? 'thick' : ''}`} />
            )}
          </svg>
          <div>
            <b>{l.name}</b>
            <span>{l.uso}</span>
          </div>
        </div>
      ))}
    </div>
  )
}

/* ------------------------------------------------------------------ lápiz */

export const DUREZAS: { g: string; n: string; grupo: string; uso: string }[] = [
  { g: '8B', n: '00', grupo: 'Blanda', uso: 'Croquis' },
  { g: '6B', n: '00', grupo: 'Blanda', uso: 'Croquis' },
  { g: '4B', n: '1', grupo: 'Blanda', uso: 'Croquis' },
  { g: '2B', n: '2', grupo: 'Media', uso: 'Uso corriente' },
  { g: 'B', n: '2', grupo: 'Media', uso: 'Uso corriente' },
  { g: 'HB', n: '3', grupo: 'Media', uso: 'Uso corriente' },
  { g: 'F', n: '3', grupo: 'Media', uso: 'Uso corriente' },
  { g: 'H', n: '4', grupo: 'Dura', uso: 'Líneas finas sobre papel blanco' },
  { g: '3H', n: '4-5', grupo: 'Dura', uso: 'Líneas finas, líneas de guía' },
  { g: '6H', n: '6', grupo: 'Extra dura', uso: 'Papel vegetal' },
  { g: '9H', n: '9', grupo: 'Extra dura', uso: 'Papel vegetal' },
]

function LapizDemo() {
  const [i, setI] = useState(5)
  const d = DUREZAS[i]
  // más blanda = más oscura
  const gray = Math.round(20 + (i / (DUREZAS.length - 1)) * 150)
  return (
    <div className="calc">
      <Slider label="Mina" value={i} min={0} max={DUREZAS.length - 1} onChange={setI} format={(x) => DUREZAS[x].g} />
      <svg viewBox="0 0 300 50" className="d1-lapiz" role="img" aria-label={`Trazo con mina ${d.g}`}>
        <rect x={0} y={0} width={300} height={50} className="paper" />
        <path d="M12 30 C 60 10, 110 44, 160 24 S 250 12, 288 28" fill="none" stroke={`rgb(${gray},${gray},${gray + 8})`} strokeWidth={i < 3 ? 4 : i < 7 ? 2.6 : 1.4} strokeLinecap="round" />
      </svg>
      <div className="readouts">
        <Readout label="Graduación" value={`${d.g} (n.° ${d.n})`} />
        <Readout label="Grupo" value={d.grupo} />
        <Readout label="Para" value={d.uso} />
      </div>
      <p className="hint">Las letras B son blandas (trazo negro y grueso); las H, duras (trazo gris y fino). HB está en el medio.</p>
    </div>
  )
}

/* ------------------------------------------------------------------ escuadras */

/** Cómo se consigue cada ángulo con las dos escuadras (desde la horizontal). */
export const ANGULOS: Record<number, string> = {
  0: 'Apoyando la escuadra sobre la regla (horizontal).',
  15: 'Combinando: 45° − 30°.',
  30: 'Escuadra de 30° × 60°.',
  45: 'Escuadra de 45°.',
  60: 'Escuadra de 30° × 60°.',
  75: 'Combinando: 45° + 30°.',
  90: 'Cualquiera de las dos (el ángulo recto).',
  105: 'Combinando: 60° + 45° (o 90° + 15°).',
  120: 'Escuadra de 30° × 60° dada vuelta (180° − 60°).',
  135: 'Escuadra de 45° dada vuelta (180° − 45°).',
  150: 'Escuadra de 30° × 60° dada vuelta (180° − 30°).',
  165: 'Combinando, dadas vuelta: 180° − 15°.',
}

function EscuadrasDemo() {
  const [a, setA] = useState(75)
  const r = (a * Math.PI) / 180
  const cx = 150
  const cy = 120
  return (
    <div className="calc">
      <Slider label="Ángulo" value={a} min={0} max={165} step={15} onChange={setA} format={(x) => `${x}°`} />
      <svg viewBox="0 0 300 135" className="d1-esc" role="img" aria-label={`Recta a ${a} grados`}>
        <line x1={10} x2={290} y1={cy} y2={cy} className="base" />
        <path d={`M${cx + 40} ${cy} A40 40 0 0 0 ${cx + 40 * Math.cos(r)} ${cy - 40 * Math.sin(r)}`} className="arc" />
        <line x1={cx} y1={cy} x2={cx + 110 * Math.cos(r)} y2={cy - 110 * Math.sin(r)} className="ray" />
        <text x={cx + 52 * Math.cos(r / 2)} y={cy - 52 * Math.sin(r / 2) + 4} className="lbl">
          {a}°
        </text>
      </svg>
      <p className="feedback ok">{ANGULOS[a]}</p>
      <p className="hint">Solas, las escuadras dan 0°, 30°, 45°, 60° y 90°. Combinadas suman o restan: así salen 15° y 75°.</p>
    </div>
  )
}

/* ------------------------------------------------------------------ geometría: construcciones paso a paso */

function Stepper({ n, step, setStep, labels }: { n: number; step: number; setStep: (s: number) => void; labels: string[] }) {
  return (
    <>
      <p className="d1-step-text">
        <b>
          Paso {step + 1} de {n}:
        </b>{' '}
        {labels[step]}
      </p>
      <div className="row">
        <button type="button" className="btn" disabled={step === 0} onClick={() => setStep(step - 1)}>
          ← Anterior
        </button>
        <button type="button" className="btn primary" disabled={step === n - 1} onClick={() => setStep(step + 1)}>
          Siguiente →
        </button>
      </div>
    </>
  )
}

function DivisionDemo() {
  const [parts, setParts] = useState(5)
  const [step, setStep] = useState(0)
  const A = { x: 20, y: 140 }
  const B = { x: 260, y: 140 }
  const ang = (-32 * Math.PI) / 180
  const u = 34 // abertura del compás
  const P = (k: number) => ({ x: A.x + Math.cos(ang) * u * k, y: A.y + Math.sin(ang) * u * k })
  const last = P(parts)
  const labels = [
    'Dibujar el segmento A-B.',
    'Trazar una recta r desde A, con cualquier ángulo y cualquier largo.',
    `Con el compás, con cualquier abertura, marcar ${parts} arcos iguales sobre r, desde A.`,
    'Unir la última marca con B.',
    'Trazar paralelas a esa última línea por cada marca: cortan a A-B en partes iguales.',
  ]
  // punto donde la paralela por la marca k corta a A-B
  const cut = (k: number) => A.x + ((B.x - A.x) * k) / parts
  return (
    <div className="calc">
      <Slider label="Partes iguales" value={parts} min={2} max={8} onChange={setParts} />
      <svg viewBox="0 0 280 160" className="d1-geo" role="img" aria-label="División de un segmento en partes iguales">
        <line x1={A.x} y1={A.y} x2={B.x} y2={B.y} className="seg" />
        <text x={A.x - 4} y={A.y + 14} className="lbl">A</text>
        <text x={B.x - 2} y={B.y + 14} className="lbl">B</text>
        {step >= 1 && (
          <>
            <line x1={A.x} y1={A.y} x2={A.x + Math.cos(ang) * 270} y2={A.y + Math.sin(ang) * 270} className={`cons ${step === 1 ? 'now' : ''}`} />
            <text x={A.x + Math.cos(ang) * 262} y={A.y + Math.sin(ang) * 262 - 6} className="lbl">r</text>
          </>
        )}
        {step >= 2 &&
          Array.from({ length: parts }, (_, k) => {
            const p = P(k + 1)
            return <circle key={k} cx={p.x} cy={p.y} r={2.4} className={`pt ${step === 2 ? 'now' : ''}`} />
          })}
        {step >= 3 && <line x1={last.x} y1={last.y} x2={B.x} y2={B.y} className={`aux ${step === 3 ? 'now' : ''}`} />}
        {step >= 4 &&
          Array.from({ length: parts - 1 }, (_, k) => {
            const p = P(k + 1)
            return (
              <g key={k}>
                <line x1={p.x} y1={p.y} x2={cut(k + 1)} y2={A.y} className="aux now" />
                <circle cx={cut(k + 1)} cy={A.y} r={2.6} className="pt hit" />
              </g>
            )
          })}
      </svg>
      <Stepper n={labels.length} step={step} setStep={setStep} labels={labels} />
    </div>
  )
}

function MediatrizDemo() {
  const [step, setStep] = useState(0)
  const A = { x: 70, y: 100 }
  const B = { x: 210, y: 100 }
  const R = 95
  const hgt = Math.sqrt(R * R - 70 * 70)
  const labels = [
    'Dibujar el segmento A-B.',
    'Con centro en A y una abertura mayor que la mitad de A-B, trazar un arco arriba y otro abajo.',
    'Con la misma abertura y centro en B, trazar otros dos arcos que corten a los anteriores.',
    'Unir los dos cruces: esa recta es la mediatriz. Es perpendicular a A-B y pasa por su punto medio.',
  ]
  const arcs = (c: { x: number; y: number }, now: boolean) => (
    <>
      <path d={`M${c.x + (c.x < 140 ? 1 : -1) * Math.sqrt(R * R - (hgt + 22) ** 2)} ${100 - hgt - 22} A${R} ${R} 0 0 ${c.x < 140 ? 1 : 0} ${c.x + (c.x < 140 ? 1 : -1) * Math.sqrt(R * R - (hgt - 22) ** 2)} ${100 - hgt + 22}`} className={`cons ${now ? 'now' : ''}`} />
      <path d={`M${c.x + (c.x < 140 ? 1 : -1) * Math.sqrt(R * R - (hgt - 22) ** 2)} ${100 + hgt - 22} A${R} ${R} 0 0 ${c.x < 140 ? 1 : 0} ${c.x + (c.x < 140 ? 1 : -1) * Math.sqrt(R * R - (hgt + 22) ** 2)} ${100 + hgt + 22}`} className={`cons ${now ? 'now' : ''}`} />
    </>
  )
  return (
    <div className="calc">
      <svg viewBox="0 0 280 200" className="d1-geo" role="img" aria-label="Construcción de la mediatriz">
        <line x1={A.x} y1={A.y} x2={B.x} y2={B.y} className="seg" />
        <text x={A.x - 14} y={A.y + 4} className="lbl">A</text>
        <text x={B.x + 6} y={B.y + 4} className="lbl">B</text>
        {step >= 1 && arcs(A, step === 1)}
        {step >= 2 && arcs(B, step === 2)}
        {step >= 3 && (
          <>
            <line x1={140} y1={100 - hgt - 14} x2={140} y2={100 + hgt + 14} className="res now" />
            <circle cx={140} cy={100} r={3} className="pt hit" />
            <path d="M140 92 h8 v8" className="right" />
          </>
        )}
      </svg>
      <Stepper n={labels.length} step={step} setStep={setStep} labels={labels} />
    </div>
  )
}

function BisectrizDemo() {
  const [deg, setDeg] = useState(70)
  const [step, setStep] = useState(0)
  const V = { x: 40, y: 170 }
  const a = (deg * Math.PI) / 180
  const L = 220
  const r1 = 80
  const P1 = { x: V.x + r1, y: V.y }
  const P2 = { x: V.x + r1 * Math.cos(a), y: V.y - r1 * Math.sin(a) }
  const half = a / 2
  // el cruce de los dos arcos queda sobre la bisectriz
  const r2 = 70
  const d = Math.hypot(P1.x - P2.x, P1.y - P2.y) / 2
  const dist = r1 * Math.cos(half) + Math.sqrt(Math.max(0, r2 * r2 - d * d))
  const X = { x: V.x + dist * Math.cos(half), y: V.y - dist * Math.sin(half) }
  const labels = [
    'Dibujar el ángulo con vértice en V.',
    'Con centro en V, trazar un arco que corte a los dos lados.',
    'Con centro en cada corte y la misma abertura, trazar dos arcos que se crucen.',
    'Unir V con el cruce: la bisectriz divide al ángulo en dos ángulos iguales.',
  ]
  return (
    <div className="calc">
      <Slider label="Ángulo" value={deg} min={20} max={160} step={5} onChange={setDeg} format={(x) => `${x}°`} />
      <svg viewBox="0 0 280 190" className="d1-geo" role="img" aria-label="Construcción de la bisectriz">
        <line x1={V.x} y1={V.y} x2={V.x + L} y2={V.y} className="seg" />
        <line x1={V.x} y1={V.y} x2={V.x + L * Math.cos(a)} y2={V.y - L * Math.sin(a)} className="seg" />
        <text x={V.x - 14} y={V.y + 4} className="lbl">V</text>
        {step >= 1 && <path d={`M${P1.x} ${P1.y} A${r1} ${r1} 0 0 0 ${P2.x} ${P2.y}`} className={`cons ${step === 1 ? 'now' : ''}`} />}
        {step >= 2 && (
          <>
            <circle cx={X.x} cy={X.y} r={2.5} className="pt now" />
            <path d={`M${X.x - 22 * Math.sin(half)} ${X.y - 22 * Math.cos(half)} L${X.x} ${X.y}`} className={`cons ${step === 2 ? 'now' : ''}`} />
            <path d={`M${X.x + 22 * Math.sin(half)} ${X.y + 22 * Math.cos(half)} L${X.x} ${X.y}`} className={`cons ${step === 2 ? 'now' : ''}`} />
          </>
        )}
        {step >= 3 && <line x1={V.x} y1={V.y} x2={V.x + 230 * Math.cos(half)} y2={V.y - 230 * Math.sin(half)} className="res now" />}
        {step >= 3 && (
          <text x={V.x + 120 * Math.cos(half)} y={V.y - 120 * Math.sin(half) - 6} className="lbl">
            {fmt(deg / 2)}° + {fmt(deg / 2)}°
          </text>
        )}
      </svg>
      <Stepper n={labels.length} step={step} setStep={setStep} labels={labels} />
    </div>
  )
}

const POLY_NAMES: Record<number, string> = { 3: 'Triángulo equilátero', 4: 'Cuadrado', 5: 'Pentágono', 6: 'Hexágono', 8: 'Octógono', 12: 'Dodecágono' }

function PoligonoDemo() {
  const [n, setN] = useState(6)
  const R = 70
  const pts = Array.from({ length: n }, (_, k) => {
    const t = -Math.PI / 2 + (2 * Math.PI * k) / n
    return `${(100 + R * Math.cos(t)).toFixed(2)},${(90 + R * Math.sin(t)).toFixed(2)}`
  })
  const interior = ((n - 2) * 180) / n
  return (
    <div className="calc">
      <Segmented<number> value={n} onChange={setN} options={[3, 4, 6, 8, 12].map((v) => ({ value: v, label: `${v}` }))} />
      <svg viewBox="0 0 200 180" className="d1-geo small" role="img" aria-label={POLY_NAMES[n]}>
        <circle cx={100} cy={90} r={R} className="cons" />
        <line x1={100} y1={90} x2={100} y2={20} className="cons" />
        <polygon points={pts.join(' ')} className="res fill" />
      </svg>
      <div className="readouts">
        <Readout label="Polígono" value={POLY_NAMES[n]} />
        <Readout label="Ángulo central" value={`360° ÷ ${n} = ${fmt(360 / n)}°`} />
        <Readout label="Cada ángulo interior" value={`${fmt(interior)}°`} />
      </div>
      {n === 6 && <p className="hint">En el hexágono el lado es igual al radio: con el compás abierto en R se recorre la circunferencia 6 veces.</p>}
    </div>
  )
}

type CircEl = 'radio' | 'diametro' | 'cuerda' | 'tangente' | 'arco'
const CIRC_INFO: Record<CircEl, string> = {
  radio: 'Segmento que une el centro con un punto de la circunferencia.',
  diametro: 'Segmento que pasa por el centro y une dos puntos de la circunferencia (dos radios).',
  cuerda: 'Recta que cruza el círculo sin pasar por el centro.',
  tangente: 'Recta que toca a la circunferencia en un solo punto, sin cortarla.',
  arco: 'Una parte de la circunferencia.',
}
export function CirculoSvg({ on, className = '' }: { on: CircEl | null; className?: string }) {
  const c = (k: CircEl) => (on === k ? 'res now' : on ? 'cons dim' : 'seg')
  return (
    <svg viewBox="0 0 220 180" className={`d1-geo small ${className}`} role="img" aria-label={on ? `Circunferencia: ${on}` : 'Circunferencia'}>
      <circle cx={100} cy={90} r={60} className="seg" />
      <circle cx={100} cy={90} r={2.5} className="pt" />
      <line x1={100} y1={90} x2={100 + 60 * Math.cos(-0.6)} y2={90 + 60 * Math.sin(-0.6)} className={c('radio')} />
      <line x1={40} y1={90} x2={160} y2={90} className={c('diametro')} />
      <line x1={58} y1={133} x2={145} y2={130} className={c('cuerda')} />
      <line x1={160} y1={20} x2={160} y2={165} className={c('tangente')} />
      <path d={`M${100 + 60 * Math.cos(-2.4)} ${90 + 60 * Math.sin(-2.4)} A60 60 0 0 1 ${100 + 60 * Math.cos(-1.4)} ${90 + 60 * Math.sin(-1.4)}`} className={c('arco')} style={{ strokeWidth: on === 'arco' ? 5 : undefined }} />
    </svg>
  )
}
function CirculoDemo() {
  const [on, setOn] = useState<CircEl>('radio')
  return (
    <div className="calc">
      <Segmented<CircEl>
        value={on}
        onChange={setOn}
        options={(Object.keys(CIRC_INFO) as CircEl[]).map((k) => ({ value: k, label: k === 'diametro' ? 'Diámetro' : k[0].toUpperCase() + k.slice(1) }))}
      />
      <CirculoSvg on={on} />
      <p className="feedback ok">{CIRC_INFO[on]}</p>
    </div>
  )
}

/* ------------------------------------------------------------------ croquis */

function jitter(d: [number, number][], amp: number, seed: number) {
  let s = seed
  const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280 - 0.5) * amp
  return d.map(([x, y]) => [x + rnd(), y + rnd()] as [number, number])
}
function CroquisDemo() {
  const [mano, setMano] = useState(true)
  // un bloque con un escalón en isométrica
  const iso = (x: number, y: number, z: number): [number, number] => [140 + (x - y) * 0.866 * 22, 130 + (x + y) * 0.5 * 22 - z * 22]
  const edges: [number, number, number][][] = [
    [[0, 0, 0], [4, 0, 0]], [[4, 0, 0], [4, 2, 0]], [[0, 0, 0], [0, 0, 2]], [[4, 0, 0], [4, 0, 1]], [[4, 2, 0], [4, 2, 1]],
    [[0, 0, 2], [2, 0, 2]], [[2, 0, 2], [2, 0, 1]], [[2, 0, 1], [4, 0, 1]], [[4, 0, 1], [4, 2, 1]], [[0, 0, 2], [0, 2, 2]],
    [[0, 2, 2], [2, 2, 2]], [[2, 0, 2], [2, 2, 2]], [[2, 2, 2], [2, 2, 1]], [[2, 0, 1], [2, 2, 1]], [[2, 2, 1], [4, 2, 1]],
  ]
  return (
    <div className="calc">
      <Toggle label="A mano alzada" value={mano} onChange={setMano} />
      <svg viewBox="0 0 280 200" className="d1-geo" role="img" aria-label="Croquis isométrico de un bloque con escalón">
        {edges.map((e, i) => {
          const pts = [iso(...e[0]), iso(...e[1])]
          const mid: [number, number] = [(pts[0][0] + pts[1][0]) / 2, (pts[0][1] + pts[1][1]) / 2]
          const [a, m, b] = mano ? jitter([pts[0], mid, pts[1]], 2.6, i * 17 + 3) : [pts[0], mid, pts[1]]
          return <path key={i} d={`M${a[0]} ${a[1]} Q${m[0]} ${m[1]} ${b[0]} ${b[1]}`} className="sketch" />
        })}
      </svg>
      <p className="hint">
        {mano
          ? 'Croquis: rápido, sin instrumentos y con medidas aproximadas, pero claro, proporcionado y acotado.'
          : 'Plano: con instrumentos, a escala y con las medidas exactas. Muchas veces se dibuja a partir del croquis.'}
      </p>
    </div>
  )
}

function LaminasLink() {
  const sub = useSub()
  return (
    <p>
      <Link to={sub('/laminas')} className="btn primary">
        Ver las láminas paso a paso →
      </Link>
    </p>
  )
}

/* ------------------------------------------------------------------ temas */

export const DIBUJO1_TOPICS: Topic[] = [
  {
    id: 'd1-letras',
    title: 'Letras y números: la caligrafía técnica',
    icon: '✍️',
    summary: 'Escritura normalizada (IRAM 4503): alturas, espesores, letra vertical e inclinada y líneas de guía.',
    content: (
      <>
        <p>
          Para describir una pieza hacen falta dos cosas: las <b>vistas</b>, que definen la forma, y la <b>escritura</b>, que indica medidas,
          materiales y notas. Por eso los textos del plano tienen que ser tan precisos, claros y limpios como el dibujo.
        </p>
        <p>
          La escritura técnica está descripta en la norma <b>IRAM 4503-0</b> (basada en la ISO 3098-0). Pide tres cosas: <b>legibilidad</b>{' '}
          (que no se confundan los caracteres), <b>uniformidad</b> (misma altura, proporción, inclinación y separación) y <b>adecuación</b>{' '}
          (se puede comprimir o ensanchar para que entre en el espacio).
        </p>
        <h3>Alturas normalizadas</h3>
        <p>
          El tamaño de la letra lo da la altura <b>h</b> de las mayúsculas:
        </p>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Mayúsculas (h)</th>
                {ALTURAS.map((a) => (
                  <td key={a.h}>{fmt(a.h)}</td>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr>
                <th>Minúsculas</th>
                {ALTURAS.map((a) => (
                  <td key={a.h}>{fmt(a.min)}</td>
                ))}
              </tr>
              <tr>
                <th>Espesor de trazo</th>
                {ALTURAS.map((a) => (
                  <td key={a.h}>{fmt(a.d, 2)}</td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
        <p className="hint">Medidas en mm. Los espesores son para dibujo en computadora; a mano se usan las minas comerciales (0,3 · 0,5 · 0,7 · 0,9 · 1,2 mm).</p>
        <LetraDemo />
        <h3>Vertical o inclinada</h3>
        <p>
          Las dos están normalizadas. La vertical se lee un poco mejor; la inclinada (75°) suele ser más fácil de dibujar. Se pueden usar
          las dos, pero <b>en un mismo plano va un único estilo</b>.
        </p>
        <h3>Técnica</h3>
        <ul>
          <li>Ojos a unos <b>30 cm</b> de la hoja; la luz desde la izquierda (si sos diestro) para no hacer sombra.</li>
          <li>Los trazos horizontales se hacen hacia la derecha; los verticales, inclinados y curvos, hacia abajo.</li>
          <li>
            El lápiz se toma a unos <b>3 cm</b> de la punta, entre el mayor y el pulgar, presionando con el índice. Se hace rodar cada tres o cuatro
            trazos para que el trazo sea parejo.
          </li>
          <li>Trazos oscuros y nítidos, con presión pareja, sin ir y volver con el lápiz. Lápiz HB, B o 2B: el duro deja líneas grises y marca el papel.</li>
          <li>Entre renglones se deja, en general, <b>una vez y media</b> la altura de la mayúscula.</li>
          <li>Cada 30 o 40 minutos, una pausa: el cansancio empeora la letra.</li>
          <li>Los zurdos aprenden igual: lo importante son las formas y las proporciones; cada uno busca el orden de trazos que mejor le sale.</li>
        </ul>
      </>
    ),
    activities: [
      { id: 'd1-t1-1', type: 'mc', q: '¿Qué norma describe la escritura técnica?', options: ['IRAM 4503', 'IRAM 1010', 'ISO 9001', 'IRAM 4502'], answer: 0, explain: 'IRAM 4503-0, basada en la ISO 3098-0.' },
      { id: 'd1-t1-2', type: 'mc', q: 'El tamaño nominal de la letra lo define…', options: ['La altura h de las mayúsculas', 'El ancho de la letra', 'La altura de las minúsculas', 'El espesor del trazo'], answer: 0, explain: 'Por eso se habla de letra de 3,5, de 5, de 7 mm…' },
      { id: 'd1-t1-3', type: 'num', q: 'Si las mayúsculas miden 5 mm, ¿cuánto miden las minúsculas?', answer: 3.5, tolerance: 0, unit: 'mm', explain: 'De la tabla: h 5 → minúscula 3,5.' },
      { id: 'd1-t1-4', type: 'num', q: 'Con letra de 10 mm, ¿cuántos mm se dejan entre renglones (1,5 h)?', answer: 15, tolerance: 0, unit: 'mm', explain: '1,5 × 10 = 15 mm.' },
      { id: 'd1-t1-5', type: 'mc', q: '¿Se pueden mezclar letra vertical e inclinada en el mismo plano?', options: ['No: se usa un único estilo', 'Sí, siempre', 'Sólo en el rótulo', 'Sólo en los números'], answer: 0, explain: 'Las dos son normalizadas, pero en un plano va una sola.' },
      { id: 'd1-t1-6', type: 'mc', q: 'Los trazos verticales y curvos de las letras se hacen…', options: ['Hacia abajo', 'Hacia arriba', 'En cualquier sentido', 'Yendo y volviendo'], answer: 0, explain: 'Los horizontales, hacia la derecha.' },
    ],
  },
  {
    id: 'd1-normas',
    title: 'Normalización y tipos de línea',
    icon: '📏',
    summary: 'Qué es una norma, las normas IRAM del dibujo técnico y el cuadro de los tipos de línea.',
    content: (
      <>
        <p>
          <b>Normalizar</b> es ponerse de acuerdo en un conjunto de reglas para unificar criterios. El idioma, la escritura, los números y
          las unidades de medida también son producto de la normalización.
        </p>
        <p>
          Una <b>norma</b> es una directiva: un dato de referencia, resultado de un acuerdo colectivo y razonado, que sirve de base para
          resolver problemas que se repiten. Tiene que ser clara, precisa y objetiva, y estar abierta al cambio para no quedar vieja.
        </p>
        <p>
          En la Argentina el dibujo técnico sigue las normas del <b>IRAM</b> (Instituto Argentino de Normalización), que se corresponden con
          las internacionales <b>ISO</b>. Regulan el tamaño y el plegado del papel, las líneas, la caligrafía, el sistema de representación, etc.
          Gracias a eso, un plano se entiende igual en cualquier taller.
        </p>
        <h3>Tipos de línea</h3>
        <LineasTable />
        <p className="hint">En las láminas se diferencia el espesor: recuadro, rótulo y figuras con trazo grueso; construcción y rayados con trazo fino.</p>
      </>
    ),
    activities: [
      { id: 'd1-t2-1', type: 'mc', q: '¿Qué institución hace las normas de dibujo en la Argentina?', options: ['IRAM', 'INTI', 'ISO', 'AFIP'], answer: 0, explain: 'Instituto Argentino de Normalización; se corresponden con las ISO.' },
      { id: 'd1-t2-2', type: 'mc', q: 'Un eje de simetría se dibuja con línea…', options: ['De trazo y punto fina', 'Continua gruesa', 'De trazos', 'A mano alzada'], answer: 0, explain: 'Trazo largo, punto, trazo largo.' },
      { id: 'd1-t2-3', type: 'mc', q: 'Las aristas que no se ven (ocultas) van con línea…', options: ['De trazos', 'Continua gruesa', 'Trazo y punto', 'Continua fina'], answer: 0, explain: 'Trazos cortos y parejos.' },
      { id: 'd1-t2-4', type: 'mc', q: 'Los contornos visibles de una pieza van con línea…', options: ['Continua gruesa', 'Continua fina', 'De trazos', 'Trazo y punto fina'], answer: 0, explain: 'Es la línea más marcada del plano.' },
      { id: 'd1-t2-5', type: 'mc', q: 'Una norma tiene que ser…', options: ['Clara, precisa, objetiva y abierta al cambio', 'Secreta', 'Igual para siempre', 'Distinta en cada escuela'], answer: 0, explain: 'Aspira a ser estable, pero se renueva para no quedar obsoleta.' },
    ],
  },
  {
    id: 'd1-instrumentos',
    title: 'Instrumentos de dibujo',
    icon: '✏️',
    summary: 'Lápiz y portaminas, durezas, goma, papel, regla, escuadras, plantilla de círculos y compás.',
    content: (
      <>
        <p>Para dibujar bien hacen falta hábitos de <b>limpieza y precisión</b> en el manejo de los instrumentos.</p>
        <h3>Lápiz y portaminas</h3>
        <p>
          La mina es grafito con caolín, tratada para lograr una dureza. Para croquis se usa grafito <b>blando</b>; sobre papel blanco, uno más{' '}
          <b>duro</b>; y más duro todavía sobre papel vegetal. El <b>portaminas</b> mantiene siempre el mismo grosor y permite elegir la dureza.
        </p>
        <LapizDemo />
        <h3>Goma y papel</h3>
        <p>
          Goma <b>blanca, blanda y flexible</b> para el grafito (más dura cuanto más duro el lápiz); para tinta, gomas con abrasivo. El papel
          puede ser blanco opaco (uso general), vegetal (transparente, para copias), de impresión o milimetrado. Tiene que ser grueso, rígido,
          blanco, que no deje huellas al borrar y que no se corte al doblar. Se fija con cinta adhesiva.
        </p>
        <h3>Regla y escuadras</h3>
        <p>
          La <b>regla</b> (de 3 a 5 mm de espesor, graduada en mm) sirve para trazar y medir segmentos. Las <b>escuadras</b> siempre tienen un
          ángulo de 90° y sus ángulos suman 180°: la de <b>45° × 45°</b> y la de <b>30° × 60°</b>. Se lavan con agua y jabón, y no hay que dejarlas
          caer para no despuntarlas.
        </p>
        <EscuadrasDemo />
        <h3>Plantilla de círculos y compás</h3>
        <p>
          La <b>plantilla</b> tiene agujeros de distintos diámetros; las rayitas alrededor de cada uno apuntan al centro y se hacen coincidir con
          los ejes dibujados. El <b>compás</b> de piezas (el de dibujo técnico) traza circunferencias y arcos; el de puntas secas sólo traslada
          medidas. Para usarlo: se ajusta la abertura con la regla (el <b>radio</b>), se apoya la punta fija en el centro exacto y se gira la
          punta del lápiz alrededor.
        </p>
        <LaminasLink />
      </>
    ),
    activities: [
      { id: 'd1-t3-1', type: 'mc', q: 'Para hacer un croquis conviene una mina…', options: ['Blanda (B)', 'Extra dura (9H)', 'Dura (3H)', 'Da igual'], answer: 0, explain: 'Las blandas dan trazo negro y se borran fácil.' },
      { id: 'd1-t3-2', type: 'mc', q: '¿Qué mina está justo en el medio de la escala?', options: ['HB', '8B', '9H', '4H'], answer: 0, explain: 'Por eso es la de uso corriente.' },
      { id: 'd1-t3-3', type: 'num', q: '¿Cuánto suman los ángulos de cualquier escuadra?', answer: 180, tolerance: 0, unit: '°', explain: '45 + 45 + 90 = 30 + 60 + 90 = 180.' },
      { id: 'd1-t3-4', type: 'num', q: 'Combinando las escuadras de 45° y de 30°, ¿qué ángulo da la resta?', answer: 15, tolerance: 0, unit: '°', explain: '45° − 30° = 15° (y la suma da 75°).' },
      { id: 'd1-t3-5', type: 'mc', q: 'Para trazar una circunferencia de Ø60 con el compás, ¿qué abertura se toma?', options: ['30 mm (el radio)', '60 mm', '120 mm', '15 mm'], answer: 0, explain: 'El compás se abre al radio: la mitad del diámetro.' },
      { id: 'd1-t3-6', type: 'mc', q: '¿Para qué sirven las rayitas alrededor de cada agujero de la plantilla?', options: ['Para hacerlas coincidir con los ejes y centrar el círculo', 'Para medir ángulos', 'Son decoración', 'Para cortar el papel'], answer: 0, explain: 'Apuntan al centro del círculo.' },
      { id: 'd1-t3-7', type: 'mc', q: 'El compás de puntas secas sirve para…', options: ['Trasladar y dividir medidas', 'Trazar circunferencias con lápiz', 'Borrar', 'Medir ángulos'], answer: 0, explain: 'No traza líneas.' },
    ],
  },
  {
    id: 'd1-geometria',
    title: 'Geometría aplicada',
    icon: '📐',
    summary: 'Vocabulario de la circunferencia, segmentos, mediatriz, bisectriz, ángulos, triángulos y polígonos regulares.',
    content: (
      <>
        <p>
          La <b>geometría</b> (del griego <i>geo</i>, tierra, y <i>metría</i>, medida) estudia las figuras y sus propiedades. En dibujo técnico
          las construcciones se resuelven <b>gráficamente</b>: con regla, escuadras y compás, sin hacer cuentas.
        </p>
        <h3>La circunferencia</h3>
        <CirculoDemo />
        <p>
          Círculos <b>concéntricos</b>: tienen el mismo centro. <b>Excéntricos</b>: uno dentro del otro, con distinto centro. <b>Tangentes</b>: se tocan
          en un punto. La circunferencia completa tiene <b>360°</b>; el semicírculo, <b>180°</b>.
        </p>
        <h3>Suma, resta y división de segmentos</h3>
        <p>
          La <b>suma</b> de dos segmentos es otro que va del origen del primero al final del segundo; la <b>resta</b>, uno que va del final del menor
          al final del mayor. Un segmento se puede <b>dividir en partes iguales</b> sin medir:
        </p>
        <DivisionDemo />
        <h3>Mediatriz</h3>
        <p>Es la recta <b>perpendicular</b> a un segmento que pasa por su <b>punto medio</b>.</p>
        <MediatrizDemo />
        <h3>Bisectriz</h3>
        <p>Es la semirrecta que sale del vértice y divide al ángulo en <b>dos ángulos iguales</b>.</p>
        <BisectrizDemo />
        <h3>Paralelas, perpendiculares y ángulos</h3>
        <p>
          Las <b>paralelas</b> nunca se cortan; las <b>perpendiculares</b> se cortan formando 90°. Un <b>ángulo</b> es la abertura entre dos
          semirrectas que salen de un vértice; se mide en grados y no depende del largo de los lados.
        </p>
        <h3>Triángulos</h3>
        <p>
          Tienen tres lados, tres vértices y tres ángulos interiores que <b>suman 180°</b>. Por sus <b>lados</b>: equilátero (3 iguales), isósceles (2
          iguales) y escaleno (todos distintos). Por sus <b>ángulos</b>: acutángulo (3 agudos), rectángulo (uno de 90°) y obtusángulo (uno mayor
          de 90°).
        </p>
        <h3>Polígonos regulares</h3>
        <p>Tienen todos los lados y todos los ángulos iguales. Los que más se usan en dibujo técnico:</p>
        <PoligonoDemo />
      </>
    ),
    activities: [
      { id: 'd1-t4-1', type: 'mc', q: 'El segmento que une el centro con un punto de la circunferencia es…', options: ['El radio', 'El diámetro', 'La cuerda', 'La tangente'], answer: 0, explain: 'El diámetro son dos radios en línea.' },
      { id: 'd1-t4-2', type: 'mc', q: 'Una recta que toca a la circunferencia en un solo punto es…', options: ['Tangente', 'Secante', 'Cuerda', 'Radio'], answer: 0, explain: 'No la corta.' },
      { id: 'd1-t4-3', type: 'mc', q: 'La mediatriz de un segmento…', options: ['Es perpendicular y pasa por su punto medio', 'Divide un ángulo en dos', 'Es paralela al segmento', 'Pasa por un extremo'], answer: 0, explain: 'Se construye con dos pares de arcos de igual abertura.' },
      { id: 'd1-t4-4', type: 'num', q: 'La bisectriz de un ángulo de 70°, ¿en qué ángulos lo divide?', answer: 35, tolerance: 0, unit: '°', explain: 'Dos ángulos iguales: 70 ÷ 2.' },
      { id: 'd1-t4-5', type: 'num', q: 'Un triángulo tiene ángulos de 50° y 60°. ¿Cuánto mide el tercero?', answer: 70, tolerance: 0, unit: '°', explain: '180 − 50 − 60 = 70°.' },
      { id: 'd1-t4-6', type: 'mc', q: 'Un triángulo con dos lados iguales es…', options: ['Isósceles', 'Equilátero', 'Escaleno', 'Rectángulo'], answer: 0, explain: 'Equilátero: los tres iguales; escaleno: ninguno.' },
      { id: 'd1-t4-7', type: 'num', q: '¿Cuánto mide cada ángulo interior de un hexágono regular?', answer: 120, tolerance: 0, unit: '°', explain: '(6 − 2) × 180 ÷ 6 = 120°.' },
      { id: 'd1-t4-8', type: 'mc', q: 'Para dividir un segmento en 5 partes iguales con el método gráfico…', options: ['Se marcan 5 arcos iguales sobre una recta auxiliar y se trazan paralelas', 'Se mide con la regla y se divide por 5', 'Se usa la plantilla de círculos', 'No se puede'], answer: 0, explain: 'La última marca se une con B y se trazan paralelas a esa línea.' },
    ],
  },
  {
    id: 'd1-croquizado',
    title: 'Croquizado',
    icon: '🖐️',
    summary: 'El croquis a mano alzada: qué es, en qué se diferencia del plano y cómo se hace bien.',
    content: (
      <>
        <p>
          El <b>croquis</b> es una representación rápida, <b>a mano alzada</b>, sin instrumentos y con medidas aproximadas, que permite ver e
          interpretar una pieza. Que sea a mano alzada no quiere decir que no tenga reglas: tiene que ser <b>claro, limpio, proporcionado y
          acotado</b>, para que otra persona lo pueda interpretar.
        </p>
        <p>
          El <b>plano</b> se dibuja con instrumentos, a escala y con medidas exactas. Muchas veces se dibuja a partir del croquis: primero se
          definen las vistas y después se ponen las cotas. Un croquis en <b>isométrica</b> bien acotado deja la pieza definida.
        </p>
        <CroquisDemo />
        <p className="hint">Para croquizar conviene una mina blanda (B o 2B) y hoja cuadriculada: ayuda a mantener las proporciones.</p>
      </>
    ),
    activities: [
      { id: 'd1-t5-1', type: 'mc', q: 'El croquis se hace…', options: ['A mano alzada, sin instrumentos', 'Con regla y compás', 'Sólo en computadora', 'A escala exacta'], answer: 0, explain: 'Pero claro, proporcionado y acotado.' },
      { id: 'd1-t5-2', type: 'mc', q: '¿Qué tiene el plano que no tiene el croquis?', options: ['Instrumentos, escala y medidas exactas', 'Cotas', 'Vistas', 'Nombre de la pieza'], answer: 0, explain: 'El croquis también lleva cotas, pero con proporciones aproximadas.' },
      { id: 'd1-t5-3', type: 'mc', q: 'Un buen croquis tiene que…', options: ['Poder ser interpretado por otra persona', 'Ser lo más rápido posible aunque no se entienda', 'No tener medidas', 'Hacerse con lápiz duro'], answer: 0, explain: 'Claro, conciso y completo.' },
    ],
  },
]
