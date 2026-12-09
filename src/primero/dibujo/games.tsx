// Juegos de Dibujo Técnico, 1er año.
import type { GameDef } from '../../games/registry'
import { QuizGame, pickOne, shuffle, type QuizRound } from '../../games/QuizGame'
import { ANGULOS, CirculoSvg, DUREZAS, LINEAS } from './theory'
import './d1.css'

/* ------------------------------------------------------------------ ¿qué ángulo es? */

const ANG_LIST = Object.keys(ANGULOS).map(Number)

function AngleSvg({ a }: { a: number }) {
  const r = (a * Math.PI) / 180
  const cx = 110
  const cy = 110
  return (
    <svg viewBox="0 0 220 125" className="d1-esc d1-quiz-svg" aria-hidden>
      <line x1={10} x2={210} y1={cy} y2={cy} className="base" />
      <path d={`M${cx + 30} ${cy} A30 30 0 0 0 ${cx + 30 * Math.cos(r)} ${cy - 30 * Math.sin(r)}`} className="arc" />
      <line x1={cx} y1={cy} x2={cx + 95 * Math.cos(r)} y2={cy - 95 * Math.sin(r)} className="ray" />
    </svg>
  )
}

function angleRounds(): QuizRound[] {
  return shuffle(ANG_LIST.filter((a) => a > 0))
    .slice(0, 10)
    .map((a) => {
      const asHow = Math.random() < 0.5
      if (asHow) {
        const wrong = shuffle(ANG_LIST.filter((x) => x !== a && x > 0)).slice(0, 3)
        return {
          prompt: '¿Cómo se traza esta recta con las escuadras?',
          visual: <AngleSvg a={a} />,
          options: shuffle([a, ...wrong]).map((x) => ({ id: String(x), label: ANGULOS[x] })),
          answer: String(a),
          explain: `Son ${a}°.`,
        }
      }
      const wrong = shuffle(ANG_LIST.filter((x) => x !== a && x > 0 && Math.abs(x - a) <= 60)).slice(0, 3)
      return {
        prompt: '¿Cuántos grados mide el ángulo marcado?',
        visual: <AngleSvg a={a} />,
        options: shuffle([a, ...wrong]).map((x) => ({ id: String(x), label: `${x}°` })),
        answer: String(a),
        explain: ANGULOS[a],
      }
    })
}

/* ------------------------------------------------------------------ tipos de línea */

function LineSvg({ id }: { id: string }) {
  const l = LINEAS.find((x) => x.id === id)!
  return (
    <svg viewBox="0 0 160 16" className="d1-quiz-svg d1-linea" style={{ display: 'block', padding: 10 }} aria-hidden>
      {l.zig ? (
        <path d="M4 8 C20 2, 30 14, 46 8 S 76 3, 92 9 S 130 13, 156 7" className={`ln ${l.thick ? 'thick' : ''}`} />
      ) : (
        <line x1={4} x2={156} y1={8} y2={8} strokeDasharray={l.dash} className={`ln ${l.thick ? 'thick' : ''}`} />
      )}
    </svg>
  )
}

function lineRounds(): QuizRound[] {
  return Array.from({ length: 10 }, () => {
    const l = pickOne(LINEAS)
    const others = shuffle(LINEAS.filter((x) => x.id !== l.id)).slice(0, 3)
    if (Math.random() < 0.5) {
      return {
        prompt: '¿Para qué se usa esta línea?',
        visual: <LineSvg id={l.id} />,
        options: shuffle([l, ...others]).map((x) => ({ id: x.id, label: x.uso })),
        answer: l.id,
        explain: l.name,
      }
    }
    return {
      prompt: l.uso,
      visual: <span className="quiz-emoji">📏</span>,
      options: shuffle([l, ...others]).map((x) => ({ id: x.id, label: x.name })),
      answer: l.id,
    }
  })
}

/* ------------------------------------------------------------------ lápiz */

const LAPIZ_CASES: [string, string, string[], string][] = [
  ['Un croquis rápido a mano alzada.', 'Blanda (B, 2B)', ['Extra dura (9H)', 'Dura (3H)', 'Cualquiera'], 'Trazo negro que se borra fácil.'],
  ['Las líneas de guía de la letra técnica.', 'Dura (H, 2H)', ['Blanda (6B)', 'Blanda (8B)', 'Una birome'], 'Muy finas, casi sin presión.'],
  ['Escribir las letras del rótulo.', 'HB, B o 2B', ['9H', '6H', '4H'], 'El lápiz duro deja líneas grises y marca el papel.'],
  ['Dibujar sobre papel vegetal.', 'Extra dura (6H a 9H)', ['Blanda (4B)', 'HB', '8B'], 'Sobre papel vegetal se usa el grafito más duro.'],
  ['La mina que está justo en el medio de la escala.', 'HB', ['8B', '9H', '4H'], 'Es la de uso corriente.'],
  ['¿Qué letra indica una mina blanda?', 'B', ['H', 'F', 'Ninguna'], 'B de black (negra); H de hard (dura).'],
  ['¿Qué letra indica una mina dura?', 'H', ['B', 'HB', 'Ninguna'], 'H de hard.'],
  ['¿Cuál es más blanda?', '6B', ['2B', 'HB', '2H'], 'Cuanto más grande el número antes de la B, más blanda.'],
  ['¿Cuál es más dura?', '6H', ['2H', 'HB', 'B'], 'Cuanto más grande el número antes de la H, más dura.'],
  ['¿Qué ventaja tiene el portaminas?', 'Mantiene siempre el mismo grosor', ['Nunca se rompe', 'Escribe en tinta', 'No hace falta goma'], 'Además se elige la dureza de la mina.'],
  ['¿Cada cuántos trazos se hace rodar el lápiz al escribir?', 'Cada 3 o 4', ['Nunca', 'Cada 20', 'Sólo al empezar'], 'Así la punta se gasta pareja.'],
  ['¿A qué distancia de la punta se toma el lápiz?', 'Unos 3 cm', ['Unos 10 cm', 'Pegado a la punta', 'Del extremo de atrás'], 'Entre el mayor y el pulgar, presionando con el índice.'],
]

/* ------------------------------------------------------------------ circunferencia y triángulos */

type Circ = 'radio' | 'diametro' | 'cuerda' | 'tangente' | 'arco'
const CIRC_NAMES: Record<Circ, string> = { radio: 'Radio', diametro: 'Diámetro', cuerda: 'Cuerda', tangente: 'Tangente', arco: 'Arco' }

const TRI: { name: string; pts: string; kind: 'lados' | 'angulos' }[] = [
  { name: 'Equilátero', pts: '100,20 30,141 170,141', kind: 'lados' },
  { name: 'Isósceles', pts: '100,15 55,145 145,145', kind: 'lados' },
  { name: 'Escaleno', pts: '40,140 180,140 75,40', kind: 'lados' },
  { name: 'Rectángulo', pts: '40,140 170,140 40,40', kind: 'angulos' },
  { name: 'Obtusángulo', pts: '20,130 185,130 60,85', kind: 'angulos' },
  { name: 'Acutángulo', pts: '45,140 165,140 115,35', kind: 'angulos' },
]

function geoRounds(): QuizRound[] {
  const out: QuizRound[] = []
  for (let k = 0; k < 10; k++) {
    if (k % 2 === 0) {
      const c = pickOne(Object.keys(CIRC_NAMES) as Circ[])
      out.push({
        prompt: '¿Qué elemento de la circunferencia está marcado?',
        visual: <CirculoSvg on={c} className="d1-quiz-svg" />,
        options: shuffle(Object.keys(CIRC_NAMES) as Circ[]).map((x) => ({ id: x, label: CIRC_NAMES[x] })),
        answer: c,
      })
    } else {
      const t = pickOne(TRI)
      const group = TRI.filter((x) => x.kind === t.kind)
      out.push({
        prompt: t.kind === 'lados' ? 'Según sus lados, este triángulo es…' : 'Según sus ángulos, este triángulo es…',
        visual: (
          <svg viewBox="0 0 200 160" className="d1-geo d1-quiz-svg" aria-hidden>
            <polygon points={t.pts} className="res fill" />
          </svg>
        ),
        options: shuffle(group).map((x) => ({ id: x.name, label: x.name })),
        answer: t.name,
      })
    }
  }
  return out
}

export const DIBUJO1_GAMES: GameDef[] = [
  {
    id: 'd1-angulos',
    title: 'Ángulos con escuadras',
    icon: '📐',
    desc: '¿Cuántos grados mide? ¿Con qué escuadra, o qué combinación, se traza?',
    max: '200',
    component: () => (
      <QuizGame
        game="d1-angulos"
        title="Ángulos con escuadras"
        icon="📐"
        info="10 rectas. Rápido = más puntos."
        intro={<p>Las escuadras dan 30°, 45°, 60° y 90°; combinadas, 15° y 75°; dadas vuelta, 120°, 135° y 150°.</p>}
        makeRounds={angleRounds}
      />
    ),
  },
  {
    id: 'd1-lineas',
    title: 'Tipos de línea',
    icon: '〰️',
    desc: 'Continua, de trazos, de trazo y punto, a mano alzada: ¿para qué se usa cada una?',
    max: '200',
    component: () => (
      <QuizGame game="d1-lineas" title="Tipos de línea" icon="〰️" info="10 preguntas. Rápido = más puntos." intro={<p>Mirá el espesor y el tipo de trazo.</p>} makeRounds={lineRounds} />
    ),
  },
  {
    id: 'd1-lapiz',
    title: 'El lápiz justo',
    icon: '✏️',
    desc: 'Durezas B, HB y H: elegí la mina para cada trabajo.',
    max: '200',
    component: () => (
      <QuizGame
        game="d1-lapiz"
        title="El lápiz justo"
        icon="✏️"
        info="10 situaciones. Rápido = más puntos."
        intro={<p>Escala de durezas: {DUREZAS.map((d) => d.g).join(' · ')}.</p>}
        makeRounds={() =>
          shuffle(LAPIZ_CASES)
            .slice(0, 10)
            .map(([p, ok, w, ex]) => ({
              prompt: p,
              visual: <span className="quiz-emoji">✏️</span>,
              options: shuffle([ok, ...w]).map((x) => ({ id: x, label: x })),
              answer: ok,
              explain: ex,
            }))
        }
      />
    ),
  },
  {
    id: 'd1-geometria',
    title: 'Circunferencias y triángulos',
    icon: '⭕',
    desc: 'Reconocé radio, diámetro, cuerda, tangente y arco, y clasificá triángulos por lados y por ángulos.',
    max: '200',
    component: () => (
      <QuizGame
        game="d1-geometria"
        title="Circunferencias y triángulos"
        icon="⭕"
        info="10 figuras. Rápido = más puntos."
        intro={<p>Triángulos por sus lados: equilátero, isósceles, escaleno. Por sus ángulos: acutángulo, rectángulo, obtusángulo.</p>}
        makeRounds={geoRounds}
      />
    ),
  },
]
