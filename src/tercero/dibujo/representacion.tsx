// Dibujo Técnico 3er año: cortes y rayados, representación de roscas y perspectivas (isométrica y caballera).
import { useState } from 'react'
import { Field, Readout, Segmented, Slider, Toggle } from '../../components/ui'
import { IsoSvg, PIEZAS } from '../../segundo/dibujo/vistas'
import '../../segundo/dibujo/d2.css'
import './d3.css'

const fmt = (n: number, d = 2) => Number(n.toFixed(d)).toString().replace('.', ',')

/* ------------------------------------------------------------------ cortes */

export type TipoCorte = 'sin' | 'total' | 'medio'

/**
 * Buje con brida, eje horizontal. Medidas en mm: brida Ø60 × 10, cuerpo Ø40 × 40,
 * agujero pasante Ø20 y caja (avellanado cilíndrico) Ø28 × 12 del lado de la brida.
 */
export function CorteSvg({ tipo, sep = 2, ang = 45, plano = true }: { tipo: TipoCorte; sep?: number; ang?: number; plano?: boolean }) {
  const k = 4
  const ox = 30
  const oy = 150
  const X = (x: number) => ox + x * k
  const Y = (r: number) => oy - r * k
  const outer = `M${X(0)},${Y(30)} H${X(10)} V${Y(20)} H${X(50)} V${Y(-20)} H${X(10)} V${Y(-30)} H${X(0)} Z`
  const secTop = `M${X(0)},${Y(30)} H${X(10)} V${Y(20)} H${X(50)} V${Y(10)} H${X(12)} V${Y(14)} H${X(0)} Z`
  const secBot = `M${X(0)},${Y(-30)} H${X(10)} V${Y(-20)} H${X(50)} V${Y(-10)} H${X(12)} V${Y(-14)} H${X(0)} Z`
  const cutTop = tipo !== 'sin'
  const cutBot = tipo === 'total'
  const p = sep * k
  // perfil izquierdo (a la derecha del alzado)
  const cx = 360
  return (
    <svg viewBox="0 0 520 320" className="d3-svg d2-paper" role="img" aria-label="Buje en corte">
      <defs>
        <pattern id={`hatch-${sep}-${ang}`} width={p} height={p} patternUnits="userSpaceOnUse" patternTransform={`rotate(${ang})`}>
          <line x1={0} y1={0} x2={0} y2={p} className="hl" />
        </pattern>
      </defs>
      {/* eje */}
      <line x1={X(-4)} x2={X(54)} y1={oy} y2={oy} className="ax" />
      {cutTop && <path d={secTop} fill={`url(#hatch-${sep}-${ang})`} />}
      {cutBot && <path d={secBot} fill={`url(#hatch-${sep}-${ang})`} />}
      <path d={outer} className="ln g" />
      {/* arista del escalón de la brida (vista exterior): sólo en la mitad que no está cortada */}
      {!cutTop && <line x1={X(10)} x2={X(10)} y1={Y(20)} y2={oy} className="ln g" />}
      {!cutBot && <line x1={X(10)} x2={X(10)} y1={oy} y2={Y(-20)} className="ln g" />}
      {/* interior: visible si está cortado, oculto (trazos) si no; en medio corte la mitad sin cortar no lleva ocultas */}
      {[1, -1].map((s) => {
        const cut = s === 1 ? cutTop : cutBot
        if (!cut && tipo === 'medio') return null
        const cls = cut ? 'ln g' : 'ln hid'
        return (
          <g key={s}>
            <line x1={X(0)} x2={X(12)} y1={Y(14 * s)} y2={Y(14 * s)} className={cls} />
            <line x1={X(12)} x2={X(50)} y1={Y(10 * s)} y2={Y(10 * s)} className={cls} />
            <line x1={X(12)} x2={X(12)} y1={Y(14 * s)} y2={oy} className={cls} />
          </g>
        )
      })}
      {tipo !== 'sin' && plano && (
        <text x={X(25)} y={16} className="lbl" textAnchor="middle">
          {tipo === 'total' ? 'Corte A-A' : 'Medio corte A-A'}
        </text>
      )}
      {/* perfil izquierdo */}
      <line x1={cx - 140} x2={cx + 140} y1={oy} y2={oy} className="ax" />
      <line x1={cx} x2={cx} y1={oy - 136} y2={oy + 136} className="ax" />
      <circle cx={cx} cy={oy} r={30 * k} className="ln g" />
      <circle cx={cx} cy={oy} r={20 * k} className="ln hid" />
      <circle cx={cx} cy={oy} r={14 * k} className="ln g" />
      <circle cx={cx} cy={oy} r={10 * k} className="ln g" />
      {tipo !== 'sin' && plano && (
        <g className="plano">
          {/* recorrido del plano de corte: trazo y punto fino con los extremos gruesos */}
          <line x1={cx} x2={cx} y1={oy - 132} y2={oy - 118} className="thick" />
          <line x1={cx} x2={cx} y1={oy + 118} y2={oy + 132} className="thick" />
          {[-1, 1].map((s) => (
            <g key={s}>
              <line x1={cx} x2={cx - 22} y1={oy + s * 128} y2={oy + s * 128} className="arrow" />
              <path d={`M${cx - 26},${oy + s * 128} l8,-4 l0,8 z`} className="arrowhead" />
              <text x={cx - 34} y={oy + s * 128 + 5} className="lbl" textAnchor="end">
                A
              </text>
            </g>
          ))}
        </g>
      )}
      <text x={cx} y={312} className="lbl" textAnchor="middle">
        Perfil izquierdo
      </text>
      <text x={X(25)} y={312} className="lbl" textAnchor="middle">
        Alzado
      </text>
    </svg>
  )
}

function CortesPanel() {
  const [tipo, setTipo] = useState<TipoCorte>('total')
  const [sep, setSep] = useState(2)
  const [ang, setAng] = useState(45)
  return (
    <div className="calc">
      <Segmented<TipoCorte>
        value={tipo}
        onChange={setTipo}
        options={[
          { value: 'sin', label: 'Sin corte' },
          { value: 'total', label: 'Corte total' },
          { value: 'medio', label: 'Medio corte' },
        ]}
      />
      <div className="row wrap">
        <Slider label="Separación del rayado" value={sep} min={0.7} max={3} step={0.1} onChange={setSep} format={(v) => `${fmt(v)} mm`} />
        <Segmented<number>
          value={ang}
          onChange={setAng}
          options={[
            { value: 45, label: 'Rayado a 45°' },
            { value: 135, label: 'Rayado a 135°' },
          ]}
        />
      </div>
      <CorteSvg tipo={tipo} sep={sep} ang={ang} />
      <p className="hint">
        {tipo === 'sin' &&
          'Sin corte, el interior del buje sólo se ve con líneas ocultas (trazos). Con muchos huecos el dibujo se vuelve difícil de leer.'}
        {tipo === 'total' &&
          'El plano A-A corta el buje por el eje y se saca la mitad más cercana al observador. Las aristas interiores pasan a ser visibles (línea gruesa) y lo que tocó el plano se raya.'}
        {tipo === 'medio' &&
          'En las piezas simétricas se corta sólo un cuarto: media vista en corte y media vista exterior, separadas por el eje. En la mitad exterior no se dibujan aristas ocultas.'}
      </p>
    </div>
  )
}

/* ------------------------------------------------------------------ roscas */

export const ROSCAS3: [string, number, number][] = [
  ['M6', 6, 1],
  ['M8', 8, 1.25],
  ['M10', 10, 1.5],
  ['M12', 12, 1.75],
  ['M16', 16, 2],
  ['M20', 20, 2.5],
]

/** Arco de 3/4 de circunferencia (fondo de la rosca en la vista según el eje). */
const arc34 = (cx: number, cy: number, r: number) => `M${cx + r},${cy} A${r},${r} 0 1 1 ${cx},${cy - r}`

export function RoscaSvg({ tipo, i = 2, mark }: { tipo: 'macho' | 'hembra'; i?: number; mark?: 'cresta' | 'raiz' }) {
  const [name, D, p] = ROSCAS3[i]
  const d1 = D - 1.2268 * p // diámetro del núcleo (aprox.)
  const k = 8 // px por mm
  const s = (D * k) / 2 < 48 ? 48 / ((D * k) / 2) : 1
  const R = (D * k * s) / 2
  const r1 = (d1 * k * s) / 2
  const oy = 120
  const x0 = 40
  const L = 220
  const lr = 150 // largo roscado
  const crest = tipo === 'macho' ? R : r1
  const root = tipo === 'macho' ? r1 : R
  const cls = (what: 'cresta' | 'raiz') => `${what === 'cresta' ? 'ln g' : 'ln'} ${mark === what ? 'mark' : ''}`
  const cx = 400
  return (
    <svg viewBox="0 0 520 240" className="d3-svg d2-paper" role="img" aria-label={`Rosca ${tipo} ${name}`}>
      <defs>
        <pattern id="hatch-r" width={8} height={8} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1={0} y1={0} x2={0} y2={8} className="hl" />
        </pattern>
      </defs>
      <line x1={x0 - 10} x2={x0 + L + 10} y1={oy} y2={oy} className="ax" />
      {tipo === 'macho' ? (
        <>
          {/* bulón: chaflán, cresta gruesa, raíz fina hasta el fin de rosca */}
          <path d={`M${x0 + 6},${oy - R} H${x0 + L} V${oy + R} H${x0 + 6} L${x0},${oy + R - 6} V${oy - R + 6} Z`} className="ln g" />
          <line x1={x0} x2={x0 + lr} y1={oy - root} y2={oy - root} className={cls('raiz')} />
          <line x1={x0} x2={x0 + lr} y1={oy + root} y2={oy + root} className={cls('raiz')} />
          <line x1={x0 + 6} x2={x0 + L} y1={oy - crest} y2={oy - crest} className={cls('cresta')} />
          <line x1={x0 + 6} x2={x0 + L} y1={oy + crest} y2={oy + crest} className={cls('cresta')} />
          <line x1={x0 + lr} x2={x0 + lr} y1={oy - R} y2={oy + R} className="ln g" />
          <text x={x0 + lr + 6} y={oy - R - 8} className="lbl">
            fin de rosca
          </text>
        </>
      ) : (
        <>
          {/* agujero roscado en corte: el rayado llega hasta la cresta (línea gruesa) */}
          <rect x={x0} y={oy - 90} width={L} height={90 - crest} fill="url(#hatch-r)" />
          <rect x={x0} y={oy + crest} width={L} height={90 - crest} fill="url(#hatch-r)" />
          <rect x={x0} y={oy - 90} width={L} height={180} className="ln g" fill="none" />
          <line x1={x0} x2={x0 + L} y1={oy - root} y2={oy - root} className={cls('raiz')} />
          <line x1={x0} x2={x0 + L} y1={oy + root} y2={oy + root} className={cls('raiz')} />
          <line x1={x0} x2={x0 + L} y1={oy - crest} y2={oy - crest} className={cls('cresta')} />
          <line x1={x0} x2={x0 + L} y1={oy + crest} y2={oy + crest} className={cls('cresta')} />
        </>
      )}
      <text x={x0 + 70} y={tipo === 'hembra' ? oy - 98 : oy - R - 10} className="cota-t" textAnchor="middle">
        {name} × {fmt(p)}
      </text>
      {/* vista según el eje */}
      <line x1={cx - R - 14} x2={cx + R + 14} y1={oy} y2={oy} className="ax" />
      <line x1={cx} x2={cx} y1={oy - R - 14} y2={oy + R + 14} className="ax" />
      <circle cx={cx} cy={oy} r={crest} className={cls('cresta')} fill="none" />
      <path d={arc34(cx, oy, root)} className={cls('raiz')} fill="none" />
      <text x={cx} y={232} className="lbl" textAnchor="middle">
        Vista según el eje
      </text>
    </svg>
  )
}

function RoscasPanel() {
  const [tipo, setTipo] = useState<'macho' | 'hembra'>('macho')
  const [i, setI] = useState(2)
  const [name, D, p] = ROSCAS3[i]
  return (
    <div className="calc">
      <div className="row wrap">
        <Segmented<'macho' | 'hembra'>
          value={tipo}
          onChange={setTipo}
          options={[
            { value: 'macho', label: 'Rosca macho (bulón)' },
            { value: 'hembra', label: 'Rosca hembra (agujero)' },
          ]}
        />
        <Field label="Rosca">
          <select className="input" value={i} onChange={(e) => setI(Number(e.target.value))}>
            {ROSCAS3.map(([n, , pp], j) => (
              <option key={n} value={j}>
                {n} × {fmt(pp)}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <RoscaSvg tipo={tipo} i={i} />
      <div className="readouts">
        <Readout label="Cresta" value={tipo === 'macho' ? `exterior, Ø ${D}: línea gruesa` : `interior, Ø ${fmt(D - 1.2268 * p)}: línea gruesa`} />
        <Readout label="Raíz (fondo)" value={tipo === 'macho' ? `Ø ${fmt(D - 1.2268 * p)}: línea fina` : `Ø ${D}: línea fina`} />
        <Readout label="Vista según el eje" value={'la raíz es un arco fino de 3/4 de vuelta'} />
      </div>
      <p className="hint">
        {name}: diámetro nominal {D} mm y paso {fmt(p)} mm. En la rosca macho la cresta está afuera; en la hembra, adentro. Por eso las líneas
        gruesa y fina se invierten.
      </p>
    </div>
  )
}

/* ------------------------------------------------------------------ perspectiva caballera */

/** Pieza de cubos en perspectiva caballera: el frente en verdadera magnitud y la profundidad a 45°, reducida por el coeficiente. */
export function CaballeraSvg({ h, k = 30, coef = 0.5, className = '' }: { h: number[][]; k?: number; coef?: number; className?: string }) {
  const rows = h.length
  const cols = h[0].length
  const top = Math.max(1, ...h.flat())
  const d = k * coef * Math.SQRT1_2
  const P = (c: number, r: number, z: number): [number, number] => [c * k + r * d, -z * k - r * d]
  const pts = (a: [number, number][]) => a.map((q) => q.join(',')).join(' ')
  const cubes: [number, number, number][] = []
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) for (let z = 0; z < h[r][c]; z++) cubes.push([r, c, z])
  cubes.sort((a, b) => b[0] - a[0] || a[1] - b[1] || a[2] - b[2])
  const minX = -4
  const maxX = cols * k + rows * d + 4
  const minY = -top * k - rows * d - 4
  const maxY = 4
  return (
    <svg viewBox={`${minX} ${minY} ${maxX - minX} ${maxY - minY}`} className={`d2-iso ${className}`} role="img" aria-label="Pieza en perspectiva caballera">
      {cubes.map(([r, c, z]) => (
        <g key={`${r}-${c}-${z}`}>
          <polygon points={pts([P(c, r, z + 1), P(c + 1, r, z + 1), P(c + 1, r + 1, z + 1), P(c, r + 1, z + 1)])} className="top" />
          <polygon points={pts([P(c + 1, r, z), P(c + 1, r + 1, z), P(c + 1, r + 1, z + 1), P(c + 1, r, z + 1)])} className="left" />
          <polygon points={pts([P(c, r, z), P(c + 1, r, z), P(c + 1, r, z + 1), P(c, r, z + 1)])} className="front" />
        </g>
      ))}
    </svg>
  )
}

function PerspectivasPanel() {
  const [pid, setPid] = useState(PIEZAS[0].id)
  const [tipo, setTipo] = useState<'iso' | 'cab'>('iso')
  const [coef, setCoef] = useState(0.5)
  const h = PIEZAS.find((p) => p.id === pid)!.h
  return (
    <div className="calc">
      <div className="row wrap">
        <select className="input" value={pid} onChange={(e) => setPid(e.target.value)} aria-label="Pieza">
          {PIEZAS.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
        <Segmented<'iso' | 'cab'>
          value={tipo}
          onChange={setTipo}
          options={[
            { value: 'iso', label: 'Isométrica' },
            { value: 'cab', label: 'Caballera' },
          ]}
        />
        {tipo === 'cab' && <Toggle label="Profundidad reducida a la mitad" value={coef === 0.5} onChange={(v) => setCoef(v ? 0.5 : 1)} />}
      </div>
      <div className="d3-persp">{tipo === 'iso' ? <IsoSvg h={h} k={40} /> : <CaballeraSvg h={h} k={46} coef={coef} />}</div>
      <p className="hint">
        {tipo === 'iso'
          ? 'Isométrica: los ejes X e Y forman 30° con la horizontal (escuadra de 30°-60°) y las tres medidas van en verdadera magnitud.'
          : `Caballera (oblicua): el frente se dibuja en verdadera magnitud y la profundidad va a 45°${coef === 0.5 ? ', reducida a la mitad para que no se vea alargada' : ' en verdadera magnitud (se ve más larga de lo que es)'}.`}
      </p>
    </div>
  )
}

/* ------------------------------------------------------------------ página */

export function RepresentacionPage() {
  const [tab, setTab] = useState<'cortes' | 'roscas' | 'persp'>('cortes')
  return (
    <div className="page">
      <h1>
        Cortes, roscas y <span className="accent">perspectivas</span>
      </h1>
      <p className="lead">Probá cómo cambia el dibujo de una pieza al cortarla, cómo se representan las roscas y las dos perspectivas del apunte.</p>
      <Segmented<typeof tab>
        value={tab}
        onChange={setTab}
        options={[
          { value: 'cortes', label: '✂️ Cortes' },
          { value: 'roscas', label: '🔩 Roscas' },
          { value: 'persp', label: '🧊 Perspectivas' },
        ]}
      />
      <div style={{ marginTop: 14 }}>
        {tab === 'cortes' && <CortesPanel />}
        {tab === 'roscas' && <RoscasPanel />}
        {tab === 'persp' && <PerspectivasPanel />}
      </div>
    </div>
  )
}
