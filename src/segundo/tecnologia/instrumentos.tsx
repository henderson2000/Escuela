// Simuladores de instrumentos de medición, 2do año: micrómetro (0,01 mm), goniómetro (5') y calibre.
import { useId, useState, type CSSProperties } from 'react'
import { Field, Readout, Segmented, Slider, Toggle } from '../../components/ui'
import { CalibrePage } from '../../primero/tecnologia/calibre'
import './t2.css'

const fmt = (n: number, d: number) => n.toFixed(d).replace('.', ',')

/** Acabados de metal para los dibujos (degradés de cilindro, satinado y moleteado). */
function Metales({ id }: { id: string }) {
  const g = (n: string, st: [number, string][], x2 = 0, y2 = 1) => (
    <linearGradient id={`${id}-${n}`} x1="0" y1="0" x2={x2} y2={y2}>
      {st.map(([o, c]) => (
        <stop key={o} offset={o} stopColor={c} />
      ))}
    </linearGradient>
  )
  return (
    <defs>
      {g('cil', [[0, '#6f7780'], [0.18, '#cfd5db'], [0.36, '#fafbfc'], [0.62, '#cdd3da'], [1, '#69717b']])}
      {g('tam', [[0, '#5b636d'], [0.16, '#bcc3cb'], [0.34, '#f0f3f5'], [0.62, '#b3bac3'], [1, '#535b65']])}
      {g('arco', [[0, '#1f4f7d'], [0.3, '#3b79b3'], [1, '#143553']])}
      {g('sat', [[0, '#e3e7eb'], [0.3, '#f7f8fa'], [0.6, '#dde2e7'], [1, '#f1f3f5']], 1, 0.15)}
      {g('nonio', [[0, '#f3f5f7'], [0.3, '#cdd3da'], [1, '#aab2bb']])}
      <pattern id={`${id}-mol`} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <path d="M0 0H6M0 0V6" stroke="#1f2730" strokeOpacity="0.42" strokeWidth="1.6" />
        <path d="M2 2H5M2 2V5" stroke="#fff" strokeOpacity="0.4" strokeWidth="0.8" />
      </pattern>
    </defs>
  )
}
const useMetales = () => {
  const id = `m${useId().replace(/[^a-zA-Z0-9]/g, '')}`
  const style = Object.fromEntries(['cil', 'tam', 'arco', 'sat', 'nonio', 'mol'].map((x) => [`--m-${x}`, `url(#${id}-${x})`])) as CSSProperties
  return { id, style }
}

/* ------------------------------------------------------------------ micrómetro */

/** lectura de un micrómetro 0-25 mm: valor redondeado a 0,01 mm */
export const microParts = (v: number) => {
  const c = Math.round(v * 100)
  const mm = Math.floor(c / 100)
  const half = (c % 100) >= 50 ? 1 : 0
  const tambor = c % 50
  return { mm, half, tambor, value: c / 100 }
}

export function MicrometroSvg({ value, help }: { value: number; help: boolean }) {
  const { mm, half, tambor } = microParts(value)
  const { id, style } = useMetales()
  const k = 16 // px por mm
  const x0 = 30
  const edge = x0 + value * k
  const ly = 70 // línea del fiel
  const sp = 10 // separación de las divisiones del tambor
  return (
    <svg viewBox="-96 0 806 140" className="t2-micro" style={style} role="img" aria-label={`Micrómetro marcando ${fmt(value, 2)} mm`}>
      <Metales id={id} />
      {/* extremo del arco esmaltado, donde nace el cuerpo graduado */}
      <path d="M-96 6 H-34 Q-6 8 -4 34 V108 Q-8 118 -30 124 L-96 140 Z" className="frame" />
      <path d="M-92 12 H-36 Q-14 14 -11 34" className="shine" />
      <rect x={-6} y={28} width={10} height={84} rx={2} className="ratchet" />
      {/* cuerpo y husillo */}
      <rect x={0} y={34} width={edge + 2} height={72} className="sleeve" />
      <line x1={0} y1={ly} x2={edge} y2={ly} className="fiel" />
      {Array.from({ length: 26 }, (_, i) => x0 + i * k)
        .filter((x) => x <= edge + 0.1)
        .map((x, i) => (
          <g key={`m${i}`}>
            <line x1={x} y1={ly} x2={x} y2={ly - (i % 5 === 0 ? 16 : 11)} className={`tick ${help && i === mm ? 'hit' : ''}`} />
            {i % 5 === 0 && (
              <text x={x} y={ly - 19} className="num" textAnchor="middle">
                {i}
              </text>
            )}
          </g>
        ))}
      {Array.from({ length: 25 }, (_, i) => x0 + (i + 0.5) * k)
        .filter((x) => x <= edge + 0.1)
        .map((x, i) => (
          <line key={`h${i}`} x1={x} y1={ly} x2={x} y2={ly + 10} className={`tick ${help && half && i === mm ? 'hit' : ''}`} />
        ))}
      {/* tambor */}
      <path d={`M${edge} 22 L${edge + 16} 14 L${edge + 200} 14 L${edge + 200} 126 L${edge + 16} 126 L${edge} 118 Z`} className="thimble" />
      {/* moleteado del tambor, trinquete y su cuello */}
      <rect x={edge + 78} y={14} width={104} height={112} className="mol" />
      {[74, 184].map((q) => (
        <line key={q} x1={edge + q} x2={edge + q} y1={14} y2={126} className="ring" />
      ))}
      <rect x={edge + 200} y={44} width={12} height={52} className="ratchet" />
      <rect x={edge + 210} y={32} width={56} height={76} rx={6} className="ratchet" />
      <rect x={edge + 214} y={32} width={44} height={76} className="mol" />
      <path d={`M${edge} 22 L${edge + 16} 14 V126 L${edge} 118 Z`} className="bevel" />
      <clipPath id="t2-thc">
        <rect x={edge} y={18} width={40} height={104} />
      </clipPath>
      <g clipPath="url(#t2-thc)">
        {Array.from({ length: 15 }, (_, j) => {
          const d = tambor - 7 + j
          const y = ly - (d - tambor) * sp
          const n = ((d % 50) + 50) % 50
          return (
            <g key={j}>
              <line x1={edge} y1={y} x2={edge + (n % 5 === 0 ? 18 : 11)} y2={y} className={`tick ${help && d === tambor ? 'hit' : ''}`} />
              {n % 5 === 0 && (
                <text x={edge + 22} y={y + 4} className="num small">
                  {n}
                </text>
              )}
            </g>
          )
        })}
      </g>
    </svg>
  )
}

function MicrometroPanel() {
  const [mode, setMode] = useState<'libre' | 'practica'>('libre')
  const [v, setV] = useState(5.78)
  const [help, setHelp] = useState(true)
  const [target, setTarget] = useState(() => Math.round(Math.random() * 2500) / 100)
  const [ans, setAns] = useState('')
  const [ok, setOk] = useState<null | boolean>(null)
  const [score, setScore] = useState({ ok: 0, total: 0 })
  const value = mode === 'libre' ? Math.round(v * 100) / 100 : target
  const p = microParts(value)
  const check = () => {
    const good = Math.abs(Number(ans.replace(',', '.')) - target) < 1e-6
    setOk(good)
    setScore((s) => ({ ok: s.ok + (good ? 1 : 0), total: s.total + 1 }))
  }
  const next = () => {
    setTarget(Math.round(Math.random() * 2500) / 100)
    setAns('')
    setOk(null)
  }
  return (
    <>
      <Segmented<'libre' | 'practica'>
        value={mode}
        onChange={(m) => {
          setMode(m)
          setOk(null)
        }}
        options={[
          { value: 'libre', label: 'Explorar' },
          { value: 'practica', label: 'Practicar' },
        ]}
      />
      <div className="card t2-wrap">
        <MicrometroSvg value={value} help={mode === 'libre' ? help : ok !== null} />
      </div>
      {mode === 'libre' ? (
        <div className="card">
          <Slider label="Abertura (girá el tambor)" value={v} min={0} max={24.99} step={0.01} onChange={setV} format={(x) => `${fmt(x, 2)} mm`} />
          <Toggle label="Mostrar la ayuda" value={help} onChange={setHelp} />
          <div className="readouts">
            <Readout label="1. mm enteros (arriba de la línea)" value={`${p.mm} mm`} />
            <Readout label="2. ¿Se ve el medio mm (abajo)?" value={p.half ? 'Sí: + 0,5' : 'No: + 0'} />
            <Readout label="3. Tambor × 0,01" value={`${p.tambor} × 0,01 = ${fmt(p.tambor / 100, 2)}`} />
            <Readout label="Medida" value={`${fmt(value, 2)} mm`} />
          </div>
          <p className="hint">Paso del tornillo 0,5 mm: una vuelta del tambor avanza medio milímetro. El tambor tiene 50 divisiones: cada una vale 0,5 ÷ 50 = 0,01 mm.</p>
        </div>
      ) : (
        <div className="card">
          <Field label="¿Cuánto marca? (en mm, con dos decimales)">
            <input className="input" inputMode="decimal" value={ans} onChange={(e) => setAns(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && (ok === null ? check() : next())} placeholder="Ej.: 5,78" />
          </Field>
          <div className="row">
            {ok === null ? (
              <button type="button" className="btn primary" onClick={check} disabled={!ans.trim()}>
                Comprobar
              </button>
            ) : (
              <button type="button" className="btn primary" onClick={next}>
                Otra medida →
              </button>
            )}
            <span className="muted">
              Aciertos: {score.ok} de {score.total}
            </span>
          </div>
          {ok !== null && (
            <p className={`feedback ${ok ? 'ok' : 'bad'}`}>
              {ok ? '¡Correcto! ' : 'No. '}
              {p.mm} + {p.half ? '0,5' : '0'} + {fmt(p.tambor / 100, 2)} = <b>{fmt(target, 2)} mm</b>
            </p>
          )}
        </div>
      )}
    </>
  )
}

/* ------------------------------------------------------------------ goniómetro */

/** a en grados (múltiplos de 5'): grados enteros y minutos */
export const gonioParts = (a: number) => {
  const tot = Math.round(a * 12) // en "quintos de minuto": 1° = 12 × 5'
  return { deg: Math.floor(tot / 12), min: (tot % 12) * 5, value: tot / 12 }
}
export const fmtAng = (deg: number, min: number) => `${deg}° ${String(min).padStart(2, '0')}'`

export function GoniometroSvg({ value, help }: { value: number; help: boolean }) {
  const { id, style } = useMetales()
  const { deg, min } = gonioParts(value)
  const m = min / 5
  const k = 15 // px por grado en la escala desarrollada
  const from = Math.max(0, deg - 6)
  const to = Math.min(90, from + 34)
  const X = (g: number) => 20 + (g - from) * k
  const step = 23 / 12 // el nonio: 12 divisiones en 23°
  return (
    <svg viewBox={`0 0 ${X(to) + 30} 130`} className="t2-gonio" style={style} role="img" aria-label={`Goniómetro marcando ${fmtAng(deg, min)}`}>
      <Metales id={id} />
      <rect x={0} y={14} width={X(to) + 30} height={50} className="disc" />
      <line x1={0} x2={X(to) + 30} y1={15.5} y2={15.5} className="shine" />
      {Array.from({ length: to - from + 1 }, (_, i) => {
        const g = from + i
        const h = g % 10 === 0 ? 22 : g % 5 === 0 ? 16 : 10
        return (
          <g key={g}>
            <line x1={X(g)} x2={X(g)} y1={64} y2={64 - h} className={`tick ${help && g === deg + 2 * m ? 'hit' : ''} ${help && g === deg ? 'whole' : ''}`} />
            {g % 10 === 0 && (
              <text x={X(g)} y={34} className="num" textAnchor="middle">
                {g}
              </text>
            )}
          </g>
        )
      })}
      <rect x={X(value) - 10} y={64} width={12 * step * k + 20} height={50} className="vernier" />
      {Array.from({ length: 13 }, (_, i) => {
        const x = X(value + i * step)
        return (
          <g key={i}>
            <line x1={x} x2={x} y1={64} y2={64 + (i % 3 === 0 ? 18 : 11)} className={`tick nonio ${help && i === m ? 'hit' : ''} ${i === 0 ? 'zero' : ''}`} />
            {i % 3 === 0 && (
              <text x={x} y={100} className="num small" textAnchor="middle">
                {i * 5}'
              </text>
            )}
          </g>
        )
      })}
    </svg>
  )
}

function Dial({ value, obtuso }: { value: number; obtuso: boolean }) {
  const a = (value * Math.PI) / 180
  return (
    <svg viewBox="0 0 220 130" className="t2-dial" role="img" aria-label="Escuadra y regla del goniómetro">
      <path d="M30 110 A80 80 0 0 1 190 110" className="limbo" />
      <rect x={20} y={110} width={180} height={10} className="base" />
      <line x1={110} y1={110} x2={110 + 100 * Math.cos(Math.PI - a)} y2={110 - 100 * Math.sin(Math.PI - a)} className="regla" />
      <path d={`M150 110 A40 40 0 0 0 ${110 + 40 * Math.cos(Math.PI - a)} ${110 - 40 * Math.sin(Math.PI - a)}`} className={obtuso ? 'arc ob' : 'arc'} />
      {!obtuso && <path d={`M70 110 A40 40 0 0 1 ${110 + 40 * Math.cos(Math.PI - a)} ${110 - 40 * Math.sin(Math.PI - a)}`} className="arc" />}
    </svg>
  )
}

function GoniometroPanel() {
  const [v, setV] = useState(67.75)
  const [help, setHelp] = useState(true)
  const [obtuso, setObtuso] = useState(false)
  const p = gonioParts(v)
  const bTot = 180 * 60 - (p.deg * 60 + p.min)
  return (
    <>
      <div className="card t2-wrap">
        <GoniometroSvg value={p.value} help={help} />
      </div>
      <div className="card">
        <Slider label="Ángulo leído en el disco" value={v} min={0} max={90} step={1 / 12} onChange={setV} format={(x) => fmtAng(gonioParts(x).deg, gonioParts(x).min)} />
        <Toggle label="Mostrar la ayuda" value={help} onChange={setHelp} />
        <Toggle label="La pieza tiene un ángulo obtuso" value={obtuso} onChange={setObtuso} />
        <div className="t2-gonio-row">
          <Dial value={p.value} obtuso={obtuso} />
          <div className="readouts">
            <Readout label="1. Grados enteros (antes del cero)" value={`${p.deg}°`} />
            <Readout label="2. División del nonio que coincide" value={`${p.min / 5} → ${p.min}'`} />
            <Readout label={obtuso ? 'α (leído)' : 'Ángulo'} value={fmtAng(p.deg, p.min)} />
            {obtuso && <Readout label="β = 180° − α" value={fmtAng(Math.floor(bTot / 60), bTot % 60)} />}
          </div>
        </div>
        <p className="hint">
          Apreciación = 1° ÷ 12 divisiones = 60' ÷ 12 = <b>5'</b>. En un ángulo obtuso se lee el suplementario α y se calcula β = 180° − α.
        </p>
      </div>
    </>
  )
}

/* ------------------------------------------------------------------ página */

export function InstrumentosPage() {
  const [tab, setTab] = useState<'micro' | 'gonio' | 'calibre'>('micro')
  return (
    <div className="page">
      <h1>
        Instrumentos de <span className="accent">medición</span>
      </h1>
      <p className="lead">Simuladores del micrómetro, el goniómetro y el calibre. Explorá cómo se leen y después practicá.</p>
      <Segmented<typeof tab>
        value={tab}
        onChange={setTab}
        options={[
          { value: 'micro', label: '🔩 Micrómetro' },
          { value: 'gonio', label: '📐 Goniómetro' },
          { value: 'calibre', label: '📏 Calibre' },
        ]}
      />
      <div style={{ marginTop: 14 }}>
        {tab === 'micro' && <MicrometroPanel />}
        {tab === 'gonio' && <GoniometroPanel />}
        {tab === 'calibre' && <CalibrePage />}
      </div>
    </div>
  )
}
