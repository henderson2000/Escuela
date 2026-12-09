// Simulador de calibre con nonio de 1/10, 1/20 y 1/50 (Educación Tecnológica, 1er año).
import { useMemo, useState } from 'react'
import { Field, Readout, Segmented, Slider, Toggle } from '../../components/ui'
import './t1.css'

type Nonio = 10 | 20 | 50
const fmt = (n: number, d: number) => n.toFixed(d).replace('.', ',')
const decimals = (n: Nonio) => (n === 10 ? 1 : 2)

/** el valor se redondea a la apreciación para que siempre haya una raya que coincida */
const snap = (v: number, n: Nonio) => Math.round(v * n) / n

export function CalibreSvg({ value, n, help }: { value: number; n: Nonio; help: boolean }) {
  const k = n === 50 ? 13 : 16 // px por mm
  const step = (n - 1) / n // separación de las rayas del nonio, en mm
  const whole = Math.floor(value + 1e-9)
  const idx = Math.round((value - whole) * n) // raya del nonio que coincide
  const from = Math.max(0, whole - 6)
  const to = from + Math.ceil((n - 1) + 14)
  const X = (mm: number) => 20 + (mm - from) * k
  const W = X(to) + 20
  const z = X(value) // cero del nonio
  return (
    <svg viewBox={`0 0 ${W} 150`} className="t1-cal" role="img" aria-label={`Calibre marcando ${fmt(value, decimals(n))} mm`}>
      {/* regla fija */}
      <rect x={0} y={20} width={W} height={52} className="ruler" />
      {Array.from({ length: to - from + 1 }, (_, i) => {
        const mm = from + i
        const h = mm % 10 === 0 ? 24 : mm % 5 === 0 ? 18 : 12
        return (
          <g key={mm}>
            <line x1={X(mm)} x2={X(mm)} y1={72} y2={72 - h} className={`tick ${help && mm === whole + idx ? 'hit' : ''} ${help && mm === whole ? 'whole' : ''}`} />
            {mm % 10 === 0 && (
              <text x={X(mm)} y={40} className="num" textAnchor="middle">
                {mm / 10}
              </text>
            )}
          </g>
        )
      })}
      <text x={6} y={34} className="unit">cm</text>
      {/* nonio (corredera) */}
      <rect x={z - 14} y={72} width={(n - 1) * k + 28} height={56} className="slider" />
      {Array.from({ length: n + 1 }, (_, i) => {
        const x = z + i * step * k
        const long = n === 10 ? true : i % 5 === 0
        return (
          <g key={i}>
            <line x1={x} x2={x} y1={72} y2={72 + (long ? 20 : 12)} className={`tick nonio ${help && i === idx ? 'hit' : ''} ${i === 0 ? 'zero' : ''}`} />
            {(n === 10 || i % (n === 20 ? 5 : 10) === 0) && (
              <text x={x} y={110} className="num small" textAnchor="middle">
                {n === 10 ? i : n === 20 ? (i / 2).toString() : i / 5}
              </text>
            )}
          </g>
        )
      })}
      <text x={z + (n - 1) * k - 2} y={124} className="unit" textAnchor="end">
        1/{n} mm
      </text>
      {help && (
        <>
          <path d={`M${X(whole)} 6 L${X(whole)} 18`} className="hint-arrow" />
          <text x={X(whole)} y={12} className="hint-t" textAnchor="end" dx={-4}>
            {whole} mm
          </text>
        </>
      )}
    </svg>
  )
}

function newTarget(n: Nonio) {
  return snap(2 + Math.random() * 120, n)
}

export function CalibrePage() {
  const [n, setN] = useState<Nonio>(10)
  const [mode, setMode] = useState<'libre' | 'practica'>('libre')
  const [v, setV] = useState(23.7)
  const [help, setHelp] = useState(true)
  const [target, setTarget] = useState(() => newTarget(10))
  const [answer, setAnswer] = useState('')
  const [checked, setChecked] = useState<null | boolean>(null)
  const [score, setScore] = useState({ ok: 0, total: 0 })

  const value = mode === 'libre' ? snap(v, n) : target
  const whole = Math.floor(value + 1e-9)
  const idx = Math.round((value - whole) * n)
  const d = decimals(n)

  const changeN = (x: Nonio) => {
    setN(x)
    setTarget(newTarget(x))
    setAnswer('')
    setChecked(null)
  }
  const check = () => {
    const a = Number(answer.replace(',', '.'))
    const ok = Math.abs(a - target) < 1e-6
    setChecked(ok)
    setScore((s) => ({ ok: s.ok + (ok ? 1 : 0), total: s.total + 1 }))
  }
  const next = () => {
    setTarget(newTarget(n))
    setAnswer('')
    setChecked(null)
  }
  const apreciacion = useMemo(() => fmt(1 / n, d), [n, d])

  return (
    <div className="page">
      <h1>
        El <span className="accent">calibre</span>
      </h1>
      <p className="lead">Mové la corredera y aprendé a leer el nonio. Después, practicá leyendo medidas al azar.</p>
      <div className="row">
        <Segmented<Nonio>
          value={n}
          onChange={changeN}
          options={[
            { value: 10, label: 'Nonio 1/10' },
            { value: 20, label: 'Nonio 1/20' },
            { value: 50, label: 'Nonio 1/50' },
          ]}
        />
        <Segmented<'libre' | 'practica'>
          value={mode}
          onChange={(m) => {
            setMode(m)
            setChecked(null)
          }}
          options={[
            { value: 'libre', label: 'Explorar' },
            { value: 'practica', label: 'Practicar' },
          ]}
        />
      </div>
      <div className="card t1-cal-wrap">
        <CalibreSvg value={value} n={n} help={mode === 'libre' ? help : checked !== null} />
      </div>
      {mode === 'libre' ? (
        <div className="card">
          <Slider label="Abertura" value={v} min={0} max={130} step={1 / n} onChange={setV} format={(x) => `${fmt(snap(x, n), d)} mm`} />
          <Toggle label="Mostrar la ayuda (mm enteros y raya que coincide)" value={help} onChange={setHelp} />
          <div className="readouts">
            <Readout label="1. mm enteros (antes del cero)" value={`${whole} mm`} />
            <Readout label="2. Raya del nonio que coincide" value={`${idx}`} />
            <Readout label={`3. ${idx} × ${apreciacion}`} value={`${fmt(idx / n, d)} mm`} />
            <Readout label="Medida" value={`${fmt(value, d)} mm`} />
          </div>
          <p className="hint">
            Apreciación = 1 mm ÷ {n} divisiones = {apreciacion} mm. El nonio mide {n - 1} mm y está dividido en {n} partes.
          </p>
        </div>
      ) : (
        <div className="card">
          <Field label="¿Cuánto marca el calibre? (en mm)">
            <input
              className="input"
              inputMode="decimal"
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && (checked === null ? check() : next())}
              placeholder={n === 10 ? 'Ej.: 23,7' : 'Ej.: 23,45'}
            />
          </Field>
          <div className="row">
            {checked === null ? (
              <button type="button" className="btn primary" onClick={check} disabled={!answer.trim()}>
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
          {checked !== null && (
            <p className={`feedback ${checked ? 'ok' : 'bad'}`}>
              {checked ? '¡Correcto! ' : 'No. '}
              {whole} mm + {idx} × {apreciacion} = <b>{fmt(target, d)} mm</b>
            </p>
          )}
        </div>
      )}
    </div>
  )
}
