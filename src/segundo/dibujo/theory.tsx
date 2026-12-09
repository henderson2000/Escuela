// Teoría de Dibujo Técnico, 2do año (apunte de la materia: líneas, vistas, escala y acotación).
import { useState } from 'react'
import { Link } from 'react-router-dom'
import type { Topic } from '../../data/theory'
import { Field, Formula, Readout, Segmented, Slider } from '../../components/ui'
import { useSub } from '../../lib/nav'
import { IsoELayout, IsoSvg, PIEZAS, SimboloISOE } from './vistas'
import './d2.css'

const fmt = (n: number, d = 2) => Number(n.toFixed(d)).toString().replace('.', ',')

/* ------------------------------------------------------------------ formatos */

export const FORMATOS: { id: string; w: number; h: number }[] = [
  { id: 'A0', w: 841, h: 1189 },
  { id: 'A1', w: 594, h: 841 },
  { id: 'A2', w: 420, h: 594 },
  { id: 'A3', w: 297, h: 420 },
  { id: 'A4', w: 210, h: 297 },
]

function FormatosDemo() {
  const [on, setOn] = useState('A3')
  const s = 0.18
  return (
    <div className="calc">
      <Segmented<string> value={on} onChange={setOn} options={FORMATOS.map((f) => ({ value: f.id, label: f.id }))} />
      <svg viewBox={`0 0 ${1189 * s + 8} ${841 * s + 8}`} className="d2-svg" role="img" aria-label="Formatos de la serie A">
        {FORMATOS.map((f, i) => {
          // A0 apaisado; cada formato es la mitad del anterior
          const land = i % 2 === 0
          const W = (land ? f.h : f.w) * s
          const H = (land ? f.w : f.h) * s
          return <rect key={f.id} x={4} y={4} width={W} height={H} className={`fmt ${f.id === on ? 'on' : ''}`} />
        })}
      </svg>
      <div className="readouts">
        {(() => {
          const f = FORMATOS.find((x) => x.id === on)!
          return (
            <>
              <Readout label="Medidas" value={`${f.w} × ${f.h} mm`} />
              <Readout label="Superficie" value={`${fmt((f.w * f.h) / 1e6, 4)} m²`} />
            </>
          )
        })()}
      </div>
      <p className="hint">Cada formato es la mitad del anterior, cortado por el lado largo. El A0 mide 1 m².</p>
    </div>
  )
}

function RotuloSvg() {
  return (
    <svg viewBox="0 0 185 34" className="d2-svg d2-paper" role="img" aria-label="Rótulo">
      <rect x={1} y={1} width={183} height={32} className="ln g" />
      <line x1={1} y1={12} x2={184} y2={12} className="ln" />
      <line x1={1} y1={22} x2={184} y2={22} className="ln" />
      <line x1={70} y1={12} x2={70} y2={33} className="ln" />
      <line x1={115} y1={12} x2={115} y2={33} className="ln" />
      <line x1={150} y1={1} x2={150} y2={33} className="ln" />
      <text x={6} y={9} className="t">APELLIDO, Nombre</text>
      <text x={155} y={9} className="t">LÁMINA N° 1</text>
      <text x={6} y={19} className="t">VISTAS - TEMA</text>
      <text x={74} y={19} className="t">CURSO 2C</text>
      <text x={118} y={19} className="t">ESC. 1:2</text>
      <text x={6} y={30} className="t">ITS VILLADA</text>
      <text x={74} y={30} className="t">FECHA</text>
      <text x={118} y={30} className="t">FORMATO A4</text>
      <g transform="translate(152 23) scale(0.34)">
        <path d="M6 14 L38 6 L38 38 L6 30 Z" className="ln" />
        <circle cx={66} cy={22} r={16} className="ln" />
        <circle cx={66} cy={22} r={8} className="ln" />
      </g>
    </svg>
  )
}

/* ------------------------------------------------------------------ centrado de vistas */

export const centrado = (disp: number, a: number, b: number, esp: number) => (disp - (a + b + esp)) / 2

function CentradoDemo() {
  const [fmtId, setFmt] = useState<'A4' | 'A3'>('A4')
  const [largo, setLargo] = useState(50)
  const [ancho, setAncho] = useState(50)
  const [alto, setAlto] = useState(60)
  const [esp, setEsp] = useState(20)
  // espacio útil: A4 vertical 175 × 277; A3 horizontal 385 × 277 (dentro del recuadro)
  const W = fmtId === 'A4' ? 175 : 385
  const H = 277
  const mx = centrado(W, largo, ancho, esp)
  const my = centrado(H, alto, ancho, esp)
  const ok = mx >= 0 && my >= 0
  const s = fmtId === 'A4' ? 0.9 : 0.6
  return (
    <div className="calc">
      <Segmented<'A4' | 'A3'>
        value={fmtId}
        onChange={setFmt}
        options={[
          { value: 'A4', label: 'A4 vertical (175 × 277)' },
          { value: 'A3', label: 'A3 apaisado (385 × 277)' },
        ]}
      />
      <Slider label="Largo de la pieza (alzado y planta)" value={largo} min={20} max={fmtId === 'A4' ? 90 : 200} onChange={setLargo} format={(x) => `${x} mm`} />
      <Slider label="Ancho / profundidad (perfil y planta)" value={ancho} min={10} max={fmtId === 'A4' ? 90 : 150} onChange={setAncho} format={(x) => `${x} mm`} />
      <Slider label="Alto (alzado y perfil)" value={alto} min={10} max={120} onChange={setAlto} format={(x) => `${x} mm`} />
      <Slider label="Espacio entre vistas" value={esp} min={20} max={50} onChange={setEsp} format={(x) => `${x} mm`} />
      <Formula>
        Horizontal: [{W} − ({largo} + {ancho} + {esp})] ÷ 2 = <b>{fmt(mx)} mm</b>
        <br />
        Vertical: [{H} − ({alto} + {ancho} + {esp})] ÷ 2 = <b>{fmt(my)} mm</b>
      </Formula>
      {ok ? (
        <svg viewBox={`-2 -2 ${W * s + 4} ${H * s + 4}`} className="d2-svg d2-paper" style={{ maxWidth: fmtId === 'A4' ? 220 : 420 }} role="img" aria-label="Ubicación de las vistas">
          <rect x={0} y={0} width={W * s} height={H * s} className="ln g" />
          <rect x={mx * s} y={my * s} width={largo * s} height={alto * s} className="view" />
          <rect x={(mx + largo + esp) * s} y={my * s} width={ancho * s} height={alto * s} className="view" />
          <rect x={mx * s} y={(my + alto + esp) * s} width={largo * s} height={ancho * s} className="view" />
          <text x={(mx + largo / 2) * s} y={(my + alto / 2) * s + 3} className="t" style={{ fontSize: 9 }} textAnchor="middle">Alzado</text>
          <text x={(mx + largo + esp + ancho / 2) * s} y={(my + alto / 2) * s + 3} className="t" style={{ fontSize: 9 }} textAnchor="middle">Perfil</text>
          <text x={(mx + largo / 2) * s} y={(my + alto + esp + ancho / 2) * s + 3} className="t" style={{ fontSize: 9 }} textAnchor="middle">Planta</text>
        </svg>
      ) : (
        <p className="feedback bad">Las vistas no entran: hay que usar una escala de reducción o un formato más grande.</p>
      )}
      <p className="hint">Se divide por 2 porque queda el mismo margen a cada lado. El espacio entre vistas se elige (entre 20 y 50 mm) y es el mismo entre alzado y perfil que entre alzado y planta.</p>
    </div>
  )
}

/* ------------------------------------------------------------------ escala */

export const ESCALAS: [number, number][] = [
  [1, 1],
  [1, 2],
  [1, 5],
  [1, 10],
  [1, 20],
  [1, 50],
  [1, 100],
  [2, 1],
  [5, 1],
  [10, 1],
]

function EscalaDemo() {
  const [i, setI] = useState(1)
  const [real, setReal] = useState(120)
  const [a, b] = ESCALAS[i]
  const dib = (real * a) / b
  return (
    <div className="calc">
      <Field label="Escala">
        <select className="input" value={i} onChange={(e) => setI(Number(e.target.value))}>
          {ESCALAS.map(([x, y], j) => (
            <option key={j} value={j}>
              {x}:{y} {x === y ? '(natural)' : x < y ? '(reducción)' : '(ampliación)'}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Medida real (mm)">
        <input className="input" type="number" min={1} value={real} onChange={(e) => setReal(Math.max(0, Number(e.target.value)))} />
      </Field>
      <Formula>
        Dibujo = real × {a} ÷ {b} = {fmt(real)} × {a} ÷ {b} = <b>{fmt(dib)} mm</b>
      </Formula>
      <p className="hint">
        En la cota se escribe siempre la <b>medida real</b> ({fmt(real)}), aunque en el papel la línea mida {fmt(dib)} mm.
      </p>
    </div>
  )
}

/* ------------------------------------------------------------------ acotación */

function Cota({ x1, x2, y, t, aux = [] }: { x1: number; x2: number; y: number; t: string; aux?: [number, number][] }) {
  return (
    <g className="cota">
      {aux.map(([x, y0], n) => (
        <line key={n} x1={x} y1={y0} x2={x} y2={y - 3} className="aux" />
      ))}
      <line x1={x1} y1={y} x2={x2} y2={y} markerStart="url(#d2-ar)" markerEnd="url(#d2-ar)" />
      <text x={(x1 + x2) / 2} y={y - 3} textAnchor="middle">
        {t}
      </text>
    </g>
  )
}

function AcotacionDemo() {
  const [modo, setModo] = useState<'cadena' | 'paralelo' | 'combinada'>('cadena')
  // pieza escalonada: tramos de 30, 40 y 50 mm (escala 2 px/mm)
  const k = 2
  const x0 = 20
  const xs = [0, 30, 70, 120].map((v) => x0 + v * k)
  const hs = [20, 35, 50]
  const yb = 150
  const d = `M${xs[0]} ${yb} L${xs[3]} ${yb} L${xs[3]} ${yb - hs[2] * k} L${xs[2]} ${yb - hs[2] * k} L${xs[2]} ${yb - hs[1] * k} L${xs[1]} ${yb - hs[1] * k} L${xs[1]} ${yb - hs[0] * k} L${xs[0]} ${yb - hs[0] * k} Z`
  return (
    <div className="calc">
      <Segmented<typeof modo>
        value={modo}
        onChange={setModo}
        options={[
          { value: 'cadena', label: 'En cadena' },
          { value: 'paralelo', label: 'En paralelo' },
          { value: 'combinada', label: 'Combinada' },
        ]}
      />
      <svg viewBox="0 0 290 200" className="d2-svg d2-paper" role="img" aria-label={`Acotación ${modo}`}>
        <defs>
          <marker id="d2-ar" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0 1.5L10 5L0 8.5z" fill="#e11d48" />
          </marker>
        </defs>
        <path d={d} className="ln g" />
        {modo === 'cadena' && (
          <>
            <Cota x1={xs[0]} x2={xs[1]} y={180} t="30" aux={[[xs[0], yb + 2], [xs[1], yb + 2]]} />
            <Cota x1={xs[1]} x2={xs[2]} y={180} t="40" aux={[[xs[2], yb + 2]]} />
            <Cota x1={xs[2]} x2={xs[3]} y={180} t="50" aux={[[xs[3], yb + 2]]} />
          </>
        )}
        {modo === 'paralelo' && (
          <>
            <Cota x1={xs[0]} x2={xs[1]} y={166} t="30" aux={[[xs[0], yb + 2], [xs[1], yb + 2]]} />
            <Cota x1={xs[0]} x2={xs[2]} y={180} t="70" aux={[[xs[2], yb + 2]]} />
            <Cota x1={xs[0]} x2={xs[3]} y={194} t="120" aux={[[xs[3], yb + 2]]} />
          </>
        )}
        {modo === 'combinada' && (
          <>
            <Cota x1={xs[0]} x2={xs[1]} y={170} t="30" aux={[[xs[0], yb + 2], [xs[1], yb + 2]]} />
            <Cota x1={xs[1]} x2={xs[2]} y={170} t="40" aux={[[xs[2], yb + 2]]} />
            <Cota x1={xs[0]} x2={xs[3]} y={190} t="120" aux={[[xs[3], yb + 2]]} />
          </>
        )}
      </svg>
      <p className="hint">
        {modo === 'cadena'
          ? 'Cada cota parte de la anterior. Sirve cuando importa la distancia entre elementos, pero los errores se van sumando.'
          : modo === 'paralelo'
            ? 'Todas las cotas parten de la misma base: los errores no se acumulan.'
            : 'Se combinan los dos sistemas: en cadena donde importa la distancia entre elementos y en paralelo desde una base.'}
      </p>
    </div>
  )
}

function DiametroRadio() {
  return (
    <svg viewBox="0 0 300 130" className="d2-svg d2-paper" role="img" aria-label="Acotación de diámetro y radio">
      <circle cx={70} cy={65} r={40} className="ln g" />
      <line x1={30} y1={65} x2={110} y2={65} className="ax" />
      <line x1={70} y1={20} x2={70} y2={110} className="ax" />
      <line x1={42} y1={93} x2={98} y2={37} markerStart="url(#d2-ar2)" markerEnd="url(#d2-ar2)" className="dim" />
      <text x={102} y={32} className="t cota-t">Ø80</text>
      <path d="M180 110 L180 50 A40 40 0 0 1 220 10 L270 10" className="ln g" fill="none" />
      <line x1={220} y1={50} x2={191.7} y2={21.7} markerEnd="url(#d2-ar2)" className="dim" />
      <circle cx={220} cy={50} r={1.6} className="dot" />
      <text x={226} y={60} className="t cota-t">R40</text>
      <defs>
        <marker id="d2-ar2" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0 1.5L10 5L0 8.5z" fill="#e11d48" />
        </marker>
      </defs>
    </svg>
  )
}

function VistasLink() {
  const sub = useSub()
  return (
    <p>
      <Link to={sub('/vistas')} className="btn primary">
        Armar piezas y ver sus vistas →
      </Link>
    </p>
  )
}

function VistasMini() {
  const [i, setI] = useState(0)
  const p = PIEZAS[i]
  return (
    <div className="calc">
      <Segmented<number> value={i} onChange={setI} options={PIEZAS.slice(0, 5).map((x, j) => ({ value: j, label: x.name }))} />
      <div className="d2-mini">
        <IsoSvg h={p.h} k={24} />
        <IsoELayout h={p.h} k={18} />
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ temas */

export const DIBUJO2_TOPICS: Topic[] = [
  {
    id: 'd2-lineas',
    title: 'Líneas, formatos y rótulo',
    icon: '📄',
    summary: 'Repaso de los tipos de línea, los formatos de la serie A, el plegado del A3 y el rótulo con el símbolo ISO E.',
    content: (
      <>
        <p>
          Cada tipo de línea tiene un propósito: <b>continua gruesa</b> para contornos visibles, <b>continua fina</b> para cotas, auxiliares y
          rayados, <b>de trazos</b> para aristas ocultas y <b>de trazo y punto fina</b> para ejes de simetría y centros.
        </p>
        <h3>Formatos</h3>
        <FormatosDemo />
        <p>
          En 2do año se trabaja en <b>A4 vertical</b> y en <b>A3</b>. El A3 se pliega hasta quedar del tamaño de un A4, dejando el rótulo a la
          vista y el margen para encarpetar.
        </p>
        <h3>El rótulo</h3>
        <p>
          Según la norma <b>IRAM 4508</b> va en la <b>esquina inferior derecha</b> del plano. Lleva el nombre del alumno, el número y el tema de la
          lámina, el curso, la fecha, el formato, la <b>escala</b> y, junto a ella, el <b>símbolo ISO E</b> (IRAM 4501), que indica que las vistas se
          dibujaron con el método europeo. Se completa con letra técnica.
        </p>
        <RotuloSvg />
        <p className="row">
          <SimboloISOE size={120} />
          <span className="hint">Símbolo ISO E: un tronco de cono en alzado y, a su derecha, cómo se ve desde la izquierda.</span>
        </p>
      </>
    ),
    activities: [
      { id: 'd2-t1-1', type: 'mc', q: '¿Dónde va el rótulo?', options: ['Abajo a la derecha', 'Arriba a la izquierda', 'En el centro', 'Abajo a la izquierda'], answer: 0, explain: 'Norma IRAM 4508.' },
      { id: 'd2-t1-2', type: 'mc', q: '¿Qué indica el símbolo del tronco de cono?', options: ['Que las vistas siguen el método europeo (ISO E)', 'La escala', 'Que la pieza es cónica', 'El material'], answer: 0, explain: 'Va en el rótulo junto a la escala.' },
      { id: 'd2-t1-3', type: 'mc', q: '¿Cuánto mide una hoja A3?', options: ['297 × 420 mm', '210 × 297 mm', '420 × 594 mm', '300 × 400 mm'], answer: 0, explain: 'Es el doble de un A4.' },
      { id: 'd2-t1-4', type: 'num', q: '¿Cuántas hojas A4 entran en una A3?', answer: 2, tolerance: 0, unit: 'hojas', explain: 'Cada formato es la mitad del anterior.' },
      { id: 'd2-t1-5', type: 'mc', q: 'Una arista oculta se dibuja con línea…', options: ['De trazos', 'Continua gruesa', 'Trazo y punto', 'A mano alzada'], answer: 0, explain: 'Trazos cortos y parejos.' },
    ],
  },
  {
    id: 'd2-vistas',
    title: 'Vistas ortogonales ISO E',
    icon: '🧊',
    summary: 'El triedro fundamental, cómo se ubican alzado, planta y perfil, y cómo elegir la vista principal.',
    content: (
      <>
        <p>
          Las <b>vistas</b> representan un objeto desde distintas posiciones para mostrar todos sus detalles. La norma <b>IRAM 4501</b> pide
          el método europeo (<b>ISO E</b>, primer diedro):
        </p>
        <ul>
          <li><b>Alzado</b> (vista frontal): la cara principal del objeto.</li>
          <li><b>Planta</b> (vista superior): se coloca <b>debajo</b> del alzado.</li>
          <li><b>Perfil izquierdo</b> (vista lateral izquierda): se coloca a la <b>derecha</b> del alzado.</li>
        </ul>
        <p>
          Esas tres forman el <b>triedro fundamental</b>: tres planos perpendiculares entre sí que se cortan en un punto. Las vistas secundarias
          son la inferior, el perfil derecho y la posterior. En el método americano (ISO A) las posiciones están invertidas.
        </p>
        <VistasMini />
        <h3>Elegir el alzado</h3>
        <p>La vista principal tiene que ser la que:</p>
        <ul>
          <li>Da más información sobre la forma.</li>
          <li>Muestra la pieza en la posición en que más se usa.</li>
          <li>Tiene menos líneas ocultas y muestra más claros los contornos.</li>
        </ul>
        <p>Se dibujan sólo las vistas necesarias para definir la pieza por completo.</p>
        <VistasLink />
        <h3>Centrar las vistas en la hoja</h3>
        <p>Las vistas se alinean y se centran en la hoja, con la misma distancia entre ellas. El margen se calcula así:</p>
        <Formula>Margen = [espacio útil − (vista 1 + vista 2 + espacio entre vistas)] ÷ 2</Formula>
        <CentradoDemo />
      </>
    ),
    activities: [
      { id: 'd2-t2-1', type: 'mc', q: 'En ISO E, ¿dónde va la planta?', options: ['Debajo del alzado', 'Arriba del alzado', 'A la derecha del alzado', 'A la izquierda'], answer: 0, explain: 'En ISO A va arriba.' },
      { id: 'd2-t2-2', type: 'mc', q: 'En ISO E, el perfil izquierdo va…', options: ['A la derecha del alzado', 'A la izquierda del alzado', 'Debajo de la planta', 'Arriba'], answer: 0, explain: 'Es la vista desde la izquierda, proyectada hacia la derecha.' },
      { id: 'd2-t2-3', type: 'mc', q: '¿Qué vistas forman el triedro fundamental?', options: ['Alzado, planta y perfil izquierdo', 'Alzado, inferior y posterior', 'Sólo el alzado', 'Planta y perfil derecho'], answer: 0, explain: 'Las otras son vistas secundarias.' },
      { id: 'd2-t2-4', type: 'mc', q: 'El alzado tiene que ser la vista que…', options: ['Da más información y tiene menos líneas ocultas', 'Es más chica', 'Tiene más líneas ocultas', 'Se ve desde abajo'], answer: 0, explain: 'Y la posición de uso de la pieza.' },
      { id: 'd2-t2-5', type: 'num', q: 'A4 (175 mm de ancho útil): alzado de 50, perfil de 50 y 20 de espacio. ¿Cuánto es el margen horizontal?', answer: 27.5, tolerance: 0.001, unit: 'mm', explain: '[175 − (50 + 50 + 20)] ÷ 2 = 27,5 mm.' },
      { id: 'd2-t2-6', type: 'num', q: 'Alto útil 277 mm: alzado de 60 de alto, planta de 50 y 20 de espacio. ¿Margen vertical?', answer: 73.5, tolerance: 0.001, unit: 'mm', explain: '[277 − (60 + 50 + 20)] ÷ 2 = 73,5 mm.' },
      { id: 'd2-t2-7', type: 'mc', q: 'El alzado y la planta tienen en común…', options: ['El largo', 'La altura', 'La profundidad', 'Nada'], answer: 0, explain: 'El alzado y el perfil comparten la altura.' },
    ],
  },
  {
    id: 'd2-escala',
    title: 'Escala',
    icon: '🔍',
    summary: 'Qué es la escala, escalas de reducción, natural y ampliación, y cómo se indica en el plano.',
    content: (
      <>
        <p>
          La <b>escala</b> es la relación entre las medidas del dibujo y las medidas reales: <b>Escala = dibujo : realidad</b>. El primer número es
          el papel; el segundo, la realidad.
        </p>
        <ul>
          <li><b>Reducción</b> (1:2, 1:5, 1:20…): el dibujo es más chico que el objeto. En 1:20, 1 mm del dibujo son 20 mm reales.</li>
          <li><b>Natural</b> (1:1): mismo tamaño.</li>
          <li><b>Ampliación</b> (2:1, 5:1, 10:1): el dibujo es más grande; para piezas chicas o detalles.</li>
        </ul>
        <EscalaDemo />
        <p>
          La escala se indica en el rótulo. Si en un mismo plano hay vistas con distintas escalas, se escribe cada una junto a su vista. Los planos
          de arquitectura usan reducciones como 1:50 o 1:100; los mecánicos, la que haga falta según el tamaño de la pieza y del formato.
        </p>
        <p>
          <b>Importante:</b> al acotar se escriben siempre las <b>medidas reales</b>, aunque el dibujo esté ampliado o reducido.
        </p>
      </>
    ),
    activities: [
      { id: 'd2-t3-1', type: 'mc', q: 'En la escala 1:5, el dibujo es…', options: ['5 veces más chico que la realidad', '5 veces más grande', 'Del mismo tamaño', '1,5 veces más chico'], answer: 0, explain: 'Es una escala de reducción.' },
      { id: 'd2-t3-2', type: 'num', q: 'Una pieza de 150 mm dibujada a escala 1:2, ¿cuánto mide en el papel?', answer: 75, tolerance: 0, unit: 'mm', explain: '150 × 1 ÷ 2 = 75 mm.' },
      { id: 'd2-t3-3', type: 'num', q: 'Un tornillo de 8 mm dibujado a 5:1, ¿cuánto mide en el papel?', answer: 40, tolerance: 0, unit: 'mm', explain: '8 × 5 = 40 mm.' },
      { id: 'd2-t3-4', type: 'mc', q: 'Si dibujé a 1:2 una medida real de 80 mm, ¿qué número escribo en la cota?', options: ['80', '40', '160', '1:2'], answer: 0, explain: 'Siempre la medida real.' },
      { id: 'd2-t3-5', type: 'num', q: 'En un plano 1:100, una pared mide 45 mm en el papel. ¿Cuántos metros mide en realidad?', answer: 4.5, tolerance: 0.001, unit: 'm', explain: '45 × 100 = 4500 mm = 4,5 m.' },
    ],
  },
  {
    id: 'd2-acotacion',
    title: 'Acotación',
    icon: '↔️',
    summary: 'Elementos de una cota, cotas de dimensión y posición, sistemas de acotación, principios, diámetros y radios.',
    content: (
      <>
        <p>
          <b>Acotar</b> es indicar en el dibujo las medidas, formas y posiciones de un objeto con líneas, números y símbolos normalizados (IRAM-ISO),
          para poder fabricarlo y controlarlo sin ambigüedades y sin tener que medir sobre el papel.
        </p>
        <h3>Elementos de una cota</h3>
        <ul>
          <li><b>Línea de cota</b>: continua fina, paralela a la medida.</li>
          <li><b>Líneas auxiliares</b>: continuas finas, perpendiculares a la de cota, la sobrepasan unos <b>2 mm</b> (si se confunden con el dibujo, a 60°).</li>
          <li><b>Flechas</b>: en los extremos; si no entran, se ponen por fuera o se usan puntos.</li>
          <li><b>Número de cota</b>: la medida real, centrado y <b>por encima</b> de la línea de cota; altura mínima 3,5 mm.</li>
        </ul>
        <p>
          Las <b>cotas de dimensión</b> dan el tamaño de cada elemento; las <b>cotas de posición</b> ubican un elemento respecto de otro.
        </p>
        <h3>Sistemas</h3>
        <AcotacionDemo />
        <h3>Principios</h3>
        <ol>
          <li>Distribuir las cotas en todas las vistas.</li>
          <li>Priorizar la claridad.</li>
          <li>No sobreacotar: cada medida una sola vez.</li>
          <li>Todas en las mismas unidades (mm, sin escribir la unidad).</li>
          <li>Por fuera de la pieza, no por dentro.</li>
          <li>No acotar aristas ocultas.</li>
          <li>No omitir ninguna cota.</li>
          <li>Respetar los elementos de la cota.</li>
        </ol>
        <p>Orden sugerido: primero radios y diámetros, después alturas, anchos y profundidades.</p>
        <h3>Diámetros y radios</h3>
        <DiametroRadio />
        <ul>
          <li>
            <b>Diámetro</b>: el símbolo <b>Ø</b> antes del número; la línea de cota atraviesa el círculo pasando por el centro. En un cilindro se acota en la
            vista donde se ve como rectángulo. Una rosca se acota con <b>M</b> y el diámetro nominal (M10), sin Ø. En un agujero ciego se indica también
            la profundidad.
          </li>
          <li>
            <b>Radio</b>: la letra <b>R</b> antes del número (R11), con una sola flecha sobre el arco. Se usa para arcos y redondeos, no para circunferencias
            completas.
          </li>
          <li>Errores comunes: olvidar Ø o R, poner la cifra dentro del contorno, líneas de cota incompletas, acotar lo que ya se deduce.</li>
        </ul>
      </>
    ),
    activities: [
      { id: 'd2-t4-1', type: 'num', q: '¿Cuántos mm sobrepasan las líneas auxiliares a la línea de cota?', answer: 2, tolerance: 0, unit: 'mm', explain: 'Unos 2 mm.' },
      { id: 'd2-t4-2', type: 'mc', q: '¿Dónde se escribe el número de cota?', options: ['Centrado y por encima de la línea de cota', 'Debajo de la pieza', 'Dentro de la pieza', 'En el rótulo'], answer: 0, explain: 'Altura mínima 3,5 mm.' },
      { id: 'd2-t4-3', type: 'mc', q: '¿En qué sistema NO se acumulan los errores?', options: ['En paralelo', 'En cadena', 'En ninguno', 'En los dos'], answer: 0, explain: 'Todas las cotas parten de la misma base.' },
      { id: 'd2-t4-4', type: 'mc', q: 'Un círculo completo de 30 mm se acota…', options: ['Ø30', 'R30', 'R15', '30 Ø'], answer: 0, explain: 'R se usa para arcos.' },
      { id: 'd2-t4-5', type: 'mc', q: 'Un redondeo de una esquina de 6 mm de radio se acota…', options: ['R6', 'Ø6', 'Ø12', '6'], answer: 0, explain: 'Con la letra R antes del número.' },
      { id: 'd2-t4-6', type: 'mc', q: 'Una rosca métrica de 10 mm se acota…', options: ['M10', 'Ø10', 'R5', '10 mm'], answer: 0, explain: 'La M ya indica el diámetro.' },
      { id: 'd2-t4-7', type: 'mc', q: '¿Se pueden acotar aristas ocultas?', options: ['No', 'Sí, siempre', 'Sólo en la planta', 'Sólo con R'], answer: 0, explain: 'Se acota en la vista donde la arista se ve.' },
      { id: 'd2-t4-8', type: 'mc', q: '¿Qué es sobreacotar?', options: ['Repetir una medida', 'Poner pocas cotas', 'Acotar por fuera', 'Usar flechas'], answer: 0, explain: 'Cada medida va una sola vez.' },
    ],
  },
]
