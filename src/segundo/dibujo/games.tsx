// Juegos de Dibujo Técnico, 2do año.
import type { GameDef } from '../../games/registry'
import { QuizGame, pickOne, shuffle, type QuizRound } from '../../games/QuizGame'
import { IsoSvg, PIEZAS, ViewSvg, VISTA_NAMES, viewGrid, viewSegments, type VistaId } from './vistas'
import { ESCALAS } from './theory'
import './d2.css'

const fmt = (n: number) => Number(n.toFixed(2)).toString().replace('.', ',')

/* ------------------------------------------------------------------ ¿cuál es la vista? */

function vistaRounds(): QuizRound[] {
  const out: QuizRound[] = []
  const vs: VistaId[] = ['alzado', 'planta', 'perfil']
  let guard = 0
  while (out.length < 10 && guard++ < 200) {
    const p = pickOne(PIEZAS)
    const v = pickOne(vs)
    // opciones: la vista pedida de otras piezas, que no se parezcan, y otra vista de la misma pieza
    const pool = shuffle([
      ...PIEZAS.filter((q) => q.id !== p.id).map((q) => ({ id: `${q.id}-${v}`, h: q.h, v })),
      ...vs.filter((w) => w !== v).map((w) => ({ id: `${p.id}-${w}`, h: p.h, v: w })),
    ])
    const opts: { id: string; h: number[][]; v: VistaId }[] = [{ id: `${p.id}-${v}`, h: p.h, v }]
    for (const o of pool) {
      if (opts.length === 4) break
      if (opts.some((x) => JSON.stringify(gridKey(x.h, x.v)) === JSON.stringify(gridKey(o.h, o.v)))) continue
      opts.push(o)
    }
    if (opts.length < 4) continue
    out.push({
      prompt: `¿Cuál es ${v === 'planta' ? 'la planta' : v === 'alzado' ? 'el alzado' : 'el perfil izquierdo'} de esta pieza?`,
      visual: <IsoSvg h={p.h} k={22} className="d2-quiz-iso" />,
      options: shuffle(opts).map((o) => ({ id: o.id, label: <ViewSvg h={o.h} v={o.v} k={14} className="d2-quiz-opt" /> })),
      answer: `${p.id}-${v}`,
      explain: VISTA_NAMES[v],
    })
  }
  return out
}
// para no ofrecer dos opciones que se dibujan igual
const gridKey = (h: number[][], v: VistaId) => {
  const g = viewGrid(h, v)
  return [g.length, g[0].length, viewSegments(g).map((s) => s.join(',')).sort()]
}

/* ------------------------------------------------------------------ escalas */

function escalaRounds(): QuizRound[] {
  return Array.from({ length: 10 }, () => {
    const [a, b] = pickOne(ESCALAS.filter(([x, y]) => x !== y))
    const real = a > b ? pickOne([4, 6, 8, 10, 12, 15]) : pickOne([40, 60, 80, 100, 120, 150, 200, 250, 300])
    const dib = (real * a) / b
    const asReal = Math.random() < 0.35
    if (asReal) {
      const wrong = [dib, real * 2, (real * b) / a].filter((x) => Math.abs(x - real) > 1e-6)
      const opts = [...new Set([real, ...wrong].map(fmt))].slice(0, 4)
      return {
        prompt: `Escala ${a}:${b}. En el papel la pieza mide ${fmt(dib)} mm. ¿Qué número va en la cota?`,
        visual: <span className="quiz-emoji">📏</span>,
        options: shuffle(opts).map((x) => ({ id: x, label: `${x}` })),
        answer: fmt(real),
        explain: 'En la cota va siempre la medida real.',
      }
    }
    const wrong = [(real * b) / a, real, dib * 2, dib / 2].filter((x) => Math.abs(x - dib) > 1e-6)
    const opts = [...new Set([dib, ...wrong].map(fmt))].slice(0, 4)
    return {
      prompt: `Escala ${a}:${b}. Una medida real de ${real} mm, ¿cuánto mide en el papel?`,
      visual: <span className="quiz-emoji">🔍</span>,
      options: shuffle(opts).map((x) => ({ id: x, label: `${x} mm` })),
      answer: fmt(dib),
      explain: `${real} × ${a} ÷ ${b} = ${fmt(dib)} mm`,
    }
  })
}

/* ------------------------------------------------------------------ acotación y normas */

const NORMAS: [string, string, string, string[], string][] = [
  ['Un agujero pasante de 12 mm.', '⭕', 'Ø12', ['R12', 'R6', 'M12'], 'Circunferencia completa: Ø.'],
  ['Un redondeo de 8 mm de radio.', '◜', 'R8', ['Ø8', 'Ø16', 'M8'], 'Arco: R.'],
  ['Una rosca métrica de 6 mm.', '🔩', 'M6', ['Ø6', 'R3', 'R6'], 'La M ya indica el diámetro.'],
  ['Un cilindro de 25 mm de diámetro, visto de costado (rectángulo).', '▭', 'Ø25', ['25', 'R12,5', 'M25'], 'Se acota en la vista donde se ve como rectángulo.'],
  ['¿Dónde va la planta en ISO E?', '🧭', 'Debajo del alzado', ['Arriba del alzado', 'A la izquierda', 'Al lado del rótulo'], ''],
  ['¿Dónde va el perfil izquierdo en ISO E?', '🧭', 'A la derecha del alzado', ['A la izquierda del alzado', 'Debajo de la planta', 'Arriba'], ''],
  ['¿Qué norma pide el método europeo?', '📘', 'IRAM 4501', ['IRAM 4503', 'IRAM 4508', 'ISO 9001'], 'IRAM 4508 es la del rótulo.'],
  ['¿Qué norma ubica el rótulo?', '📘', 'IRAM 4508', ['IRAM 4501', 'IRAM 4503', 'IRAM 1010'], 'Abajo a la derecha.'],
  ['Sistema de acotación donde los errores no se acumulan.', '📐', 'En paralelo', ['En cadena', 'A mano alzada', 'Isométrico'], 'Todas parten de una base.'],
  ['¿Cuánto sobrepasa la línea auxiliar a la de cota?', '↕️', 'Unos 2 mm', ['10 mm', 'Nada', '5 cm'], ''],
  ['¿Con qué línea se dibuja un eje de simetría?', '〰️', 'Trazo y punto fina', ['Continua gruesa', 'De trazos', 'A mano alzada'], ''],
  ['¿Qué se escribe en la cota de un dibujo a escala 1:2?', '🔢', 'La medida real', ['La mitad de la medida', 'El doble', 'La escala'], ''],
  ['¿Dónde se ubican las cotas?', '↔️', 'Por fuera de la pieza', ['Por dentro de la pieza', 'En el rótulo', 'Sobre las aristas ocultas'], ''],
  ['Repetir una misma medida en dos vistas es…', '🚫', 'Sobreacotar (no se hace)', ['Lo correcto', 'Acotar en cadena', 'Obligatorio'], ''],
]

export const DIBUJO2_GAMES: GameDef[] = [
  {
    id: 'd2-vistas',
    title: '¿Cuál es la vista?',
    icon: '🧊',
    desc: 'Mirá la pieza en isométrica y elegí su alzado, su planta o su perfil izquierdo (ISO E).',
    max: '200',
    component: () => (
      <QuizGame
        game="d2-vistas"
        title="¿Cuál es la vista?"
        icon="🧊"
        info="10 piezas. Rápido = más puntos."
        intro={<p>El frente de la pieza es la cara de abajo a la derecha. En la planta, el frente queda abajo; en el perfil izquierdo, a la derecha.</p>}
        makeRounds={vistaRounds}
      />
    ),
  },
  {
    id: 'd2-escalas',
    title: 'Escalas',
    icon: '🔍',
    desc: 'Reducción, ampliación y la medida que va en la cota.',
    max: '200',
    component: () => (
      <QuizGame game="d2-escalas" title="Escalas" icon="🔍" info="10 cálculos. Rápido = más puntos." intro={<p>Escala = dibujo : realidad.</p>} makeRounds={escalaRounds} />
    ),
  },
  {
    id: 'd2-normas',
    title: 'Acotación y normas',
    icon: '↔️',
    desc: 'Ø, R o M; dónde va cada vista; principios de la acotación.',
    max: '200',
    component: () => (
      <QuizGame
        game="d2-normas"
        title="Acotación y normas"
        icon="↔️"
        info="10 preguntas. Rápido = más puntos."
        intro={<p>Ø para circunferencias, R para arcos, M para roscas métricas.</p>}
        makeRounds={() =>
          shuffle(NORMAS)
            .slice(0, 10)
            .map(([p, e, ok, w, ex]) => ({
              prompt: p,
              visual: <span className="quiz-emoji">{e}</span>,
              options: shuffle([ok, ...w]).map((x) => ({ id: x, label: x })),
              answer: ok,
              explain: ex || undefined,
            }))
        }
      />
    ),
  },
]
