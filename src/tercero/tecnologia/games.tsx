// Juegos de Educación Tecnológica, 3er año.
import type { GameDef } from '../../games/registry'
import { QuizGame, pickOne, shuffle, type QuizRound } from '../../games/QuizGame'
import { ANALISIS, OBJETOS } from './analisis'
import { ETAPAS } from './theory'

function analisisRounds(): QuizRound[] {
  return Array.from({ length: 10 }, () => {
    const o = pickOne(OBJETOS)
    const a = pickOne(ANALISIS)
    const wrong = shuffle(ANALISIS.filter((x) => x.id !== a.id)).slice(0, 3)
    return {
      prompt: `${o.name}: "${o.resp[a.id]}" ¿Qué análisis es?`,
      visual: <span className="quiz-emoji">{o.icon}</span>,
      options: shuffle([a, ...wrong]).map((x) => ({ id: x.id, label: `${x.icon} ${x.name}` })),
      answer: a.id,
      explain: a.pregunta,
    }
  })
}

const AMB: [string, string, string, string[]][] = [
  ['Se agota y tarda millones de años en formarse.', '⛽', 'Recurso no renovable', ['Recurso renovable', 'Energía eólica', 'Biomasa']],
  ['El agua de un río, usada con medida.', '💧', 'Recurso renovable', ['Recurso no renovable', 'Residuo', 'Contaminante']],
  ['Gas que sale de quemar nafta y retiene calor.', '🏭', 'CO₂', ['Oxígeno', 'Nitrógeno', 'Vapor de nafta']],
  ['Usar hoy sin comprometer a las generaciones futuras.', '🌱', 'Desarrollo sustentable', ['Economía lineal', 'Consumismo', 'Deforestación']],
  ['Pilas y baterías usadas.', '🔋', 'Punto de recolección especial', ['Basura común', 'Compost', 'Inodoro']],
  ['Cáscaras y restos de verdura.', '🥕', 'Compost', ['Contenedor de vidrio', 'Pilas', 'Quemar']],
  ['La más importante de las 3R.', '♻️', 'Reducir', ['Reciclar', 'Reutilizar', 'Rellenar']],
  ['Temperatura media del planeta en aumento.', '🌡️', 'Cambio climático', ['Capa de ozono sana', 'Erosión', 'Biodiversidad']],
  ['Talar bosques sin reponerlos.', '🌳', 'Deforestación', ['Forestación', 'Reciclado', 'Compostaje']],
  ['Efluentes de una fábrica en un arroyo.', '🏞️', 'Contaminación del agua', ['Contaminación sonora', 'Contaminación del aire', 'Erosión eólica']],
  ['Ruido constante de tránsito y obras.', '🔊', 'Contaminación sonora', ['Contaminación del suelo', 'Efecto invernadero', 'Deforestación']],
  ['Recorrer 20 km en colectivo en vez de auto.', '🚌', 'Menos CO₂ por persona', ['Más CO₂ por persona', 'Lo mismo', 'No emite nada']],
]

function proyectoRounds(): QuizRound[] {
  return shuffle([
    ...ETAPAS.map((e) => ({ q: e.desc, ok: e.name, emoji: '🛠️' })),
    { q: 'Decir ideas sin criticarlas, cuantas más mejor.', ok: 'Lluvia de ideas', emoji: '💡' },
    { q: 'Cambiar el material del objeto por otro.', ok: 'SCAMPER: Sustituir', emoji: '🔁' },
    { q: 'Unir dos objetos en uno.', ok: 'SCAMPER: Combinar', emoji: '🔗' },
    { q: 'Representa la forma, a escala, con cartón o telgopor.', ok: 'Maqueta', emoji: '📦' },
    { q: 'Funciona y sirve para probar antes de fabricar.', ok: 'Prototipo', emoji: '⚙️' },
    { q: 'Agrega plástico fundido capa por capa.', ok: 'Impresión 3D', emoji: '🖨️' },
    { q: 'Dibujo rápido a mano alzada para explorar formas.', ok: 'Boceto', emoji: '✏️' },
    { q: 'Modelo en la computadora que se ve desde cualquier lado.', ok: 'Modelo 3D (CAD)', emoji: '🖥️' },
  ])
    .slice(0, 10)
    .map(({ q, ok, emoji }) => {
      const pool = [...ETAPAS.map((e) => e.name), 'Lluvia de ideas', 'SCAMPER: Sustituir', 'SCAMPER: Combinar', 'Maqueta', 'Prototipo', 'Impresión 3D', 'Boceto', 'Modelo 3D (CAD)']
      const wrong = shuffle(pool.filter((x) => x !== ok)).slice(0, 3)
      return { prompt: q, visual: <span className="quiz-emoji">{emoji}</span>, options: shuffle([ok, ...wrong]).map((x) => ({ id: x, label: x })), answer: ok }
    })
}

export const TEC3_GAMES: GameDef[] = [
  {
    id: 't3-analisis',
    title: '¿Qué análisis es?',
    icon: '🔍',
    desc: 'Leé una descripción de un objeto y decí qué tipo de análisis es.',
    max: '200',
    component: () => (
      <QuizGame game="t3-analisis" title="¿Qué análisis es?" icon="🔍" info="10 frases. Rápido = más puntos." intro={<p>Forma, partes, función, funcionamiento, materiales, costo, comparación o historia.</p>} makeRounds={analisisRounds} />
    ),
  },
  {
    id: 't3-ambiente',
    title: 'El hombre y el ambiente',
    icon: '🌎',
    desc: 'Recursos, contaminación, residuos y desarrollo sustentable.',
    max: '200',
    component: () => (
      <QuizGame
        game="t3-ambiente"
        title="El hombre y el ambiente"
        icon="🌎"
        info="10 preguntas. Rápido = más puntos."
        intro={<p>¿Renovable o no? ¿Qué contamina? ¿Dónde va cada residuo?</p>}
        makeRounds={() =>
          shuffle(AMB)
            .slice(0, 10)
            .map(([q, e, ok, w]) => ({ prompt: q, visual: <span className="quiz-emoji">{e}</span>, options: shuffle([ok, ...w]).map((x) => ({ id: x, label: x })), answer: ok }))
        }
      />
    ),
  },
  {
    id: 't3-proyecto',
    title: 'Del problema al prototipo',
    icon: '🛠️',
    desc: 'Etapas del proyecto, técnicas de creatividad, maquetas, prototipos e impresión 3D.',
    max: '200',
    component: () => (
      <QuizGame game="t3-proyecto" title="Del problema al prototipo" icon="🛠️" info="10 preguntas. Rápido = más puntos." intro={<p>Necesidad → antecedentes → diseño y maqueta → evaluación.</p>} makeRounds={proyectoRounds} />
    ),
  },
]
