// Teoría de Educación Tecnológica, 3er año (planificación: El hombre y el ambiente, Análisis de un objeto, Workshop de creatividad y dibujo 3D, Proyecto tecnológico).
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import type { Topic } from '../../data/theory'
import { Field, Formula, Readout } from '../../components/ui'
import { useSub } from '../../lib/nav'
import { shuffle } from '../../games/QuizGame'
import { ANALISIS } from './analisis'
import './t3.css'

const fmt = (n: number, d = 1) => Number(n.toFixed(d)).toString().replace('.', ',')

/* ------------------------------------------------------------------ huella de carbono */

/** factores aproximados (kg de CO₂ equivalente), sólo para comparar órdenes de magnitud */
export const FACTORES = { auto: 0.2, colectivo: 0.05, kwh: 0.35, garrafa: 30 }

function HuellaDemo() {
  const [auto, setAuto] = useState(50)
  const [cole, setCole] = useState(40)
  const [kwh, setKwh] = useState(200)
  const [gar, setGar] = useState(1)
  const mes = auto * 4 * FACTORES.auto + cole * 4 * FACTORES.colectivo + kwh * FACTORES.kwh + gar * FACTORES.garrafa
  const parts = [
    ['🚗 Auto', auto * 4 * FACTORES.auto],
    ['🚌 Colectivo', cole * 4 * FACTORES.colectivo],
    ['💡 Electricidad', kwh * FACTORES.kwh],
    ['🔥 Gas (garrafas)', gar * FACTORES.garrafa],
  ] as const
  return (
    <div className="calc">
      <div className="row wrap">
        <Field label="km en auto por semana">
          <input className="input" type="number" min={0} value={auto} onChange={(e) => setAuto(Math.max(0, Number(e.target.value)))} />
        </Field>
        <Field label="km en colectivo por semana">
          <input className="input" type="number" min={0} value={cole} onChange={(e) => setCole(Math.max(0, Number(e.target.value)))} />
        </Field>
        <Field label="kWh de luz por mes (mirá la factura)">
          <input className="input" type="number" min={0} value={kwh} onChange={(e) => setKwh(Math.max(0, Number(e.target.value)))} />
        </Field>
        <Field label="Garrafas de 10 kg por mes">
          <input className="input" type="number" min={0} value={gar} onChange={(e) => setGar(Math.max(0, Number(e.target.value)))} />
        </Field>
      </div>
      <div className="t3-bars">
        {parts.map(([n, v]) => (
          <div key={n}>
            <span>{n}</span>
            <i style={{ width: `${mes > 0 ? (v / mes) * 100 : 0}%` }} />
            <b>{fmt(v)} kg</b>
          </div>
        ))}
      </div>
      <div className="readouts">
        <Readout label="Por mes" value={`${fmt(mes)} kg de CO₂`} />
        <Readout label="Por año" value={`${fmt((mes * 12) / 1000, 2)} toneladas`} />
      </div>
      <p className="hint">
        Factores aproximados: auto ≈ 0,2 kg/km, colectivo ≈ 0,05 kg/km por pasajero, electricidad ≈ 0,35 kg/kWh, garrafa de 10 kg ≈ 30 kg. Sirven
        para comparar, no son una medición exacta.
      </p>
    </div>
  )
}

/* ------------------------------------------------------------------ etapas del proyecto */

export const ETAPAS: { n: number; name: string; desc: string }[] = [
  { n: 1, name: 'Búsqueda de la necesidad', desc: 'Detectar un problema o necesidad real y formularlo con claridad.' },
  { n: 2, name: 'Búsqueda de antecedentes', desc: 'Investigar qué soluciones existen, cómo funcionan, sus ventajas y defectos (análisis de objetos).' },
  { n: 3, name: 'Diseño y maqueta funcional', desc: 'Generar ideas, elegir la mejor, dibujarla (bocetos, planos, 3D) y construir un prototipo.' },
  { n: 4, name: 'Evaluación y perfeccionamiento', desc: 'Probar el prototipo, corregir lo que falla y sacar conclusiones. Se presenta oralmente con diapositivas y monografía.' },
]

function OrdenarEtapas() {
  const [seed, setSeed] = useState(0)
  const mezcla = useMemo(() => shuffle(ETAPAS), [seed])
  const [elegidas, setElegidas] = useState<number[]>([])
  const [error, setError] = useState(false)
  const pick = (n: number) => {
    if (elegidas.includes(n)) return
    if (n === elegidas.length + 1) {
      setElegidas([...elegidas, n])
      setError(false)
    } else setError(true)
  }
  const reset = () => {
    setSeed(seed + 1)
    setElegidas([])
    setError(false)
  }
  return (
    <div className="calc">
      <p>Tocá las etapas en el orden en que se hacen:</p>
      <div className="t3-etapas">
        {mezcla.map((e) => (
          <button key={e.n} type="button" className={elegidas.includes(e.n) ? 'on' : ''} onClick={() => pick(e.n)}>
            {elegidas.includes(e.n) && <b>{e.n}</b>}
            {e.name}
          </button>
        ))}
      </div>
      {error && <p className="feedback bad">Esa no va ahora. ¿Qué hace falta saber antes?</p>}
      {elegidas.length === 4 && (
        <p className="feedback ok">
          ¡Bien! {ETAPAS.map((e) => e.name).join(' → ')}.{' '}
          <button type="button" className="btn" onClick={reset}>
            Otra vez
          </button>
        </p>
      )}
    </div>
  )
}

function AnalisisLink() {
  const sub = useSub()
  return (
    <p>
      <Link to={sub('/analisis')} className="btn primary">
        Analizar objetos paso a paso →
      </Link>
    </p>
  )
}

/* ------------------------------------------------------------------ temas */

export const TEC3_TOPICS: Topic[] = [
  {
    id: 't3-ambiente',
    title: 'El hombre y el ambiente',
    icon: '🌎',
    summary: 'Recursos naturales, impacto de la tecnología, contaminación, cambio climático y desarrollo sustentable.',
    content: (
      <>
        <p>
          El <b>ambiente</b> es el conjunto de elementos naturales (agua, aire, suelo, seres vivos) y sociales (ciudades, cultura, tecnología) que
          interactúan entre sí. El ser humano lo transforma con la tecnología para satisfacer sus necesidades, y eso tiene consecuencias.
        </p>
        <h3>Recursos naturales</h3>
        <ul>
          <li><b>Renovables</b>: se regeneran si se usan con medida (agua, bosques, suelo fértil, sol, viento).</li>
          <li><b>No renovables</b>: se agotan (petróleo, gas, carbón, minerales).</li>
        </ul>
        <h3>Impacto ambiental</h3>
        <p>Es el efecto que produce una actividad sobre el ambiente. Los principales problemas:</p>
        <ul>
          <li><b>Contaminación del aire</b>: humo de industrias y vehículos, quema de residuos.</li>
          <li><b>Contaminación del agua</b>: efluentes industriales y cloacales, agroquímicos.</li>
          <li><b>Contaminación del suelo</b>: basurales a cielo abierto, pilas y baterías, derrames.</li>
          <li><b>Deforestación y pérdida de biodiversidad</b>.</li>
          <li>
            <b>Efecto invernadero y cambio climático</b>: los gases como el CO₂ y el metano retienen calor. Al quemar combustibles fósiles aumentan y
            la temperatura media sube.
          </li>
        </ul>
        <h3>Desarrollo sustentable</h3>
        <p>
          Es satisfacer las necesidades del presente <b>sin comprometer</b> las de las generaciones futuras. Se apoya en lo ambiental, lo social y
          lo económico: usar energías renovables, ahorrar energía, reducir, reutilizar y reciclar, y diseñar productos que duren.
        </p>
        <h3>Tu huella de carbono</h3>
        <HuellaDemo />
      </>
    ),
    activities: [
      { id: 't3-am-1', type: 'mc', q: '¿Cuál es un recurso no renovable?', options: ['El gas natural', 'El viento', 'El agua de lluvia', 'La madera de un bosque cultivado'], answer: 0, explain: 'Tarda millones de años en formarse.' },
      { id: 't3-am-2', type: 'mc', q: '¿Qué gas es el principal responsable del efecto invernadero por la actividad humana?', options: ['Dióxido de carbono (CO₂)', 'Oxígeno', 'Nitrógeno', 'Helio'], answer: 0, explain: 'Sale de quemar combustibles fósiles.' },
      { id: 't3-am-3', type: 'mc', q: 'Desarrollo sustentable es…', options: ['Satisfacer las necesidades actuales sin comprometer las futuras', 'Producir lo más posible', 'No usar tecnología', 'Usar sólo recursos importados'], answer: 0, explain: 'Equilibra lo ambiental, lo social y lo económico.' },
      { id: 't3-am-4', type: 'mc', q: 'Las pilas usadas…', options: ['Van a puntos de recolección especiales', 'Van con la basura común', 'Se entierran en el patio', 'Se queman'], answer: 0, explain: 'Contienen metales que contaminan el suelo y el agua.' },
      { id: 't3-am-5', type: 'num', q: 'Con 0,2 kg de CO₂ por km, ¿cuánto emite un viaje de 30 km en auto?', answer: 6, tolerance: 0.001, unit: 'kg', explain: '30 × 0,2.' },
    ],
  },
  {
    id: 't3-analisis',
    title: 'Análisis de un objeto',
    icon: '🔍',
    summary: 'Para qué sirve analizar objetos y los tipos de análisis: morfológico, estructural, funcional, tecnológico, económico y más.',
    content: (
      <>
        <p>
          Todo objeto tecnológico es la respuesta a una necesidad. <b>Analizarlo</b> es estudiarlo de manera ordenada para entender cómo es, cómo
          funciona, de qué está hecho y por qué es así. Es la base para mejorarlo o para diseñar algo nuevo (la etapa de antecedentes del proyecto).
        </p>
        <div className="t3-tipos">
          {ANALISIS.map((a) => (
            <div key={a.id}>
              <b>
                {a.icon} {a.name}
              </b>
              <span>{a.pregunta}</span>
            </div>
          ))}
        </div>
        <p>
          El orden habitual va de lo más visible (la forma) a lo más profundo (el funcionamiento, los materiales, el costo y la historia). El
          trabajo se hace en grupo y se expone oralmente.
        </p>
        <AnalisisLink />
      </>
    ),
    activities: [
      { id: 't3-an-1', type: 'mc', q: '"Está hecho de acero y plástico inyectado" corresponde al análisis…', options: ['Tecnológico', 'Morfológico', 'Funcional', 'Histórico'], answer: 0, explain: 'Materiales y procesos.' },
      { id: 't3-an-2', type: 'mc', q: '"Sirve para sujetar hojas" corresponde al análisis…', options: ['Funcional', 'Estructural', 'Económico', 'Comparativo'], answer: 0, explain: 'Responde ¿para qué sirve?' },
      { id: 't3-an-3', type: 'mc', q: 'Dibujar el despiece y ver cómo se unen las partes es el análisis…', options: ['Estructural', 'Morfológico', 'Funcional', 'Económico'], answer: 0, explain: 'Partes y uniones.' },
      { id: 't3-an-4', type: 'mc', q: '"Mide 15 cm, es cilíndrico y azul" corresponde al análisis…', options: ['Morfológico', 'Tecnológico', 'De funcionamiento', 'Histórico'], answer: 0, explain: 'La forma.' },
      { id: 't3-an-5', type: 'mc', q: 'Comparar una linterna LED con una de lámpara es el análisis…', options: ['Comparativo', 'Estructural', 'Morfológico', 'Funcional'], answer: 0, explain: 'Otros objetos con la misma función.' },
    ],
  },
  {
    id: 't3-creatividad',
    title: 'Creatividad y búsqueda de ideas',
    icon: '💡',
    summary: 'Lluvia de ideas, la técnica SCAMPER y cómo elegir la mejor idea.',
    content: (
      <>
        <p>
          La <b>creatividad</b> es la capacidad de generar ideas nuevas y útiles. Se puede entrenar con técnicas que ayudan a no quedarse con la
          primera idea.
        </p>
        <h3>Lluvia de ideas (brainstorming)</h3>
        <ol>
          <li>Plantear bien el problema.</li>
          <li>Decir todas las ideas que surjan, <b>sin criticarlas</b>: la cantidad importa más que la calidad.</li>
          <li>Se vale combinar y mejorar las ideas de otros.</li>
          <li>Anotar todo; recién después se evalúa y se elige.</li>
        </ol>
        <h3>SCAMPER</h3>
        <p>Preguntas para transformar un objeto que ya existe:</p>
        <ul>
          <li><b>S</b>ustituir: ¿qué material o parte puedo cambiar?</li>
          <li><b>C</b>ombinar: ¿con qué otro objeto lo puedo unir?</li>
          <li><b>A</b>daptar: ¿qué idea de otro lado puedo usar?</li>
          <li><b>M</b>odificar: ¿qué agrando, achico o cambio de forma?</li>
          <li><b>P</b>oner otro uso: ¿para qué más sirve?</li>
          <li><b>E</b>liminar: ¿qué le saco y sigue funcionando?</li>
          <li><b>R</b>eordenar: ¿qué pasa si invierto o reacomodo las partes?</li>
        </ul>
        <h3>Elegir la mejor idea</h3>
        <p>
          Se arma una tabla con criterios (que resuelva la necesidad, costo, materiales disponibles, dificultad, seguridad, impacto ambiental) y se
          le da un puntaje a cada idea.
        </p>
      </>
    ),
    activities: [
      { id: 't3-cr-1', type: 'mc', q: 'En una lluvia de ideas…', options: ['No se critican las ideas mientras se generan', 'Se descarta la idea apenas parece mala', 'Habla sólo el coordinador', 'Se elige la primera idea'], answer: 0, explain: 'Primero cantidad, después se evalúa.' },
      { id: 't3-cr-2', type: 'mc', q: 'Agregarle una linterna a una lapicera es, en SCAMPER…', options: ['Combinar', 'Eliminar', 'Sustituir', 'Reordenar'], answer: 0, explain: 'Se unen dos objetos.' },
      { id: 't3-cr-3', type: 'mc', q: 'Hacer un vaso de bambú en vez de plástico es…', options: ['Sustituir', 'Combinar', 'Poner otro uso', 'Modificar'], answer: 0, explain: 'Se cambia el material.' },
      { id: 't3-cr-4', type: 'mc', q: 'Usar una botella como maceta es…', options: ['Poner otro uso', 'Eliminar', 'Adaptar', 'Combinar'], answer: 0, explain: 'Otra función para el mismo objeto.' },
    ],
  },
  {
    id: 't3-3d',
    title: 'Dibujo 3D y prototipado',
    icon: '🖨️',
    summary: 'Del boceto al modelo 3D, maquetas y prototipos, e impresión 3D.',
    content: (
      <>
        <p>Para pasar de una idea a un objeto real se va de lo más rápido a lo más preciso:</p>
        <ol>
          <li><b>Bocetos</b> a mano alzada: rápidos, para explorar formas.</li>
          <li><b>Planos</b> con vistas y cotas (lo que se aprende en Dibujo Técnico).</li>
          <li>
            <b>Modelo 3D</b> en una computadora (CAD: por ejemplo Tinkercad, SketchUp o Fusion). Se arma con sólidos que se suman, se restan y se
            agujerean, se ve desde cualquier lado y se sacan las vistas automáticamente.
          </li>
          <li><b>Maqueta</b>: representa la forma, a escala y con materiales simples (cartón, telgopor).</li>
          <li><b>Prototipo</b> o maqueta funcional: además de la forma, funciona, y permite probar y corregir antes de fabricar.</li>
        </ol>
        <h3>Impresión 3D</h3>
        <p>
          La impresora más común (FDM) funde un filamento plástico y lo deposita <b>capa por capa</b> siguiendo el modelo. Es fabricación{' '}
          <b>aditiva</b>: agrega material, al revés del torneado o el fresado, que lo sacan (sustractiva).
        </p>
        <ul>
          <li>El modelo se exporta (STL) y un programa "laminador" lo corta en capas y genera las instrucciones.</li>
          <li>Materiales: PLA (fácil, bioplástico), PETG (más resistente), ABS (resiste más el calor).</li>
          <li>Las partes en voladizo necesitan soportes; el relleno interno ahorra material y tiempo.</li>
        </ul>
      </>
    ),
    activities: [
      { id: 't3-3d-1', type: 'mc', q: '¿Qué diferencia hay entre una maqueta y un prototipo?', options: ['El prototipo funciona', 'La maqueta es más cara', 'No hay diferencia', 'El prototipo es sólo un dibujo'], answer: 0, explain: 'La maqueta representa la forma.' },
      { id: 't3-3d-2', type: 'mc', q: 'La impresión 3D es fabricación…', options: ['Aditiva', 'Sustractiva', 'Por fundición', 'Por estampado'], answer: 0, explain: 'Agrega material capa por capa.' },
      { id: 't3-3d-3', type: 'mc', q: 'El torneado es fabricación…', options: ['Sustractiva', 'Aditiva', 'Por soplado', 'Por inyección'], answer: 0, explain: 'Saca material en forma de viruta.' },
      { id: 't3-3d-4', type: 'mc', q: '¿Qué filamento es un bioplástico?', options: ['PLA', 'ABS', 'PVC', 'PS'], answer: 0, explain: 'Se hace a partir de almidón de maíz.' },
      { id: 't3-3d-5', type: 'mc', q: 'CAD significa…', options: ['Diseño asistido por computadora', 'Corte automático de piezas', 'Control de calidad', 'Cálculo de áreas'], answer: 0, explain: 'Computer Aided Design.' },
    ],
  },
  {
    id: 't3-proyecto',
    title: 'El proyecto tecnológico',
    icon: '🛠️',
    summary: 'Las cuatro etapas: necesidad, antecedentes, diseño y maqueta funcional, evaluación. Cómo se presenta.',
    content: (
      <>
        <p>
          El <b>proyecto tecnológico</b> es el camino ordenado para resolver un problema con un producto (objeto, sistema o servicio). En 3er año se
          trabaja en grupo y en cuatro etapas:
        </p>
        <div className="t3-flow">
          {ETAPAS.map((e) => (
            <div key={e.n}>
              <b>{e.n}</b>
              <span>
                <strong>{e.name}</strong>
                {e.desc}
              </span>
            </div>
          ))}
        </div>
        <OrdenarEtapas />
        <h3>La presentación final</h3>
        <ul>
          <li><b>Monografía impresa</b>: necesidad, antecedentes, ideas, diseño (planos y 3D), materiales, costos, pruebas y conclusiones.</li>
          <li><b>Exposición oral</b> con diapositivas y la maqueta funcional.</li>
        </ul>
        <Formula>Costo del prototipo = Σ (cantidad de cada material × precio unitario)</Formula>
      </>
    ),
    activities: [
      { id: 't3-pr-1', type: 'mc', q: '¿Cuál es la primera etapa del proyecto?', options: ['Búsqueda de la necesidad', 'Diseño', 'Maqueta', 'Evaluación'], answer: 0, explain: 'Sin un problema claro no hay qué resolver.' },
      { id: 't3-pr-2', type: 'mc', q: 'Investigar qué productos parecidos existen es la etapa de…', options: ['Antecedentes', 'Evaluación', 'Necesidad', 'Perfeccionamiento'], answer: 0, explain: 'Ahí se usa el análisis de objetos.' },
      { id: 't3-pr-3', type: 'mc', q: 'Probar el prototipo y corregir lo que falla es…', options: ['Evaluación y perfeccionamiento', 'Búsqueda de antecedentes', 'Búsqueda de la necesidad', 'Lluvia de ideas'], answer: 0, explain: 'Es la 4ª etapa.' },
      { id: 't3-pr-4', type: 'num', q: 'Se usan 3 placas de MDF a $2500 y 2 tubos de pegamento a $1200. ¿Costo de materiales?', answer: 9900, tolerance: 0, unit: '$', explain: '3 × 2500 + 2 × 1200.' },
      { id: 't3-pr-5', type: 'num', q: '¿Cuántas etapas tiene el proyecto tecnológico de 3er año?', answer: 4, tolerance: 0, unit: 'etapas', explain: 'Necesidad, antecedentes, diseño y maqueta, evaluación.' },
    ],
  },
]
