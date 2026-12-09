// Juegos de Dibujo Técnico, 3er año.
import type { GameDef } from '../../games/registry'
import { QuizGame, pickOne, shuffle, type QuizRound } from '../../games/QuizGame'
import { PIEZAS, IsoSvg } from '../../segundo/dibujo/vistas'
import { CaballeraSvg, CorteSvg, RoscaSvg, ROSCAS3 } from './representacion'
import { SEIS } from './theory'

const opts = (ok: string, wrong: string[]) =>
  shuffle([ok, ...wrong.filter((w) => w !== ok)].filter((x, i, a) => a.indexOf(x) === i).slice(0, 4)).map((x) => ({ id: x, label: x }))

const POS = ['En el centro', 'Debajo del alzado', 'A la derecha del alzado', 'A la izquierda del alzado', 'Arriba del alzado', 'Junto a una lateral, en un extremo']

function vistasRounds(): QuizRound[] {
  return Array.from({ length: 10 }, () => {
    const v = pickOne(SEIS.filter((s) => s.id !== 'A'))
    const ok = POS[SEIS.indexOf(v)]
    return {
      prompt: `ISO E: ¿dónde se dibuja la ${v.name.toLowerCase()}?`,
      visual: <span className="quiz-emoji">🧊</span>,
      options: opts(ok, shuffle(POS.slice(1).filter((p) => p !== ok)).slice(0, 3)),
      answer: ok,
      explain: `Se mira ${v.desde}.`,
    }
  })
}

const NORMAS: [string, string, string[]][] = [
  ['¿A cuántos grados va el rayado?', '45°', ['30°', '60°', '90°']],
  ['Separación mínima del rayado', '0,7 mm', ['0,1 mm', '2 mm', '5 mm']],
  ['Separación máxima del rayado', '3 mm', ['10 mm', '1 mm', '6 mm']],
  ['Superficie cortada muy delgada', 'Se ennegrece', ['Se raya doble', 'Se deja en blanco', 'Se dibuja con trazos']],
  ['Dos piezas vecinas en un corte de conjunto', 'Distinta inclinación de rayado', ['El mismo rayado', 'Colores', 'Líneas ocultas']],
  ['Extremos del plano de corte', 'Trazo grueso, letra y flecha', ['Un círculo', 'Nada', 'Línea de trazos']],
  ['Cresta de la rosca', 'Línea llena gruesa', ['Línea fina', 'Trazos', 'Trazo y punto']],
  ['Raíz de la rosca en la vista según el eje', 'Arco fino de 3/4', ['Circunferencia gruesa', 'Hexágono', 'No se dibuja']],
  ['Relación de la flecha de cota', '4 : 1', ['2 : 1', '1 : 1', '10 : 1']],
  ['Arco de 90° se acota con', 'R', ['Ø', 'M', '□']],
  ['Las líneas auxiliares superan a la de cota en', '2 a 3 mm', ['10 mm', '0 mm', '5 a 8 mm']],
  ['Isométrica: ángulo de los ejes con la horizontal', '30°', ['45°', '60°', '15°']],
  ['Caballera: ángulo de la profundidad', '45°', ['30°', '60°', '90°']],
  ['Detalle ampliado: cómo se marca la zona', 'Círculo fino y letra', ['Rectángulo grueso', 'Flecha roja', 'Rayado']],
  ['Vista parcial: cómo se limita', 'Línea fina a mano alzada', ['Línea gruesa', 'Trazo y punto', 'Trazos']],
]

function representacionRounds(): QuizRound[] {
  return Array.from({ length: 10 }, (_, i) => {
    const kind = i % 3
    if (kind === 0) {
      const tipo = pickOne(['sin', 'total', 'medio'] as const)
      const names = { sin: 'Vista sin corte', total: 'Corte total', medio: 'Medio corte' }
      return {
        prompt: '¿Cómo está representado el buje?',
        visual: <CorteSvg tipo={tipo} plano={false} />,
        options: shuffle(Object.entries(names)).map(([id, label]) => ({ id, label })),
        answer: tipo,
        explain: tipo === 'medio' ? 'Media vista exterior y medio corte, separados por el eje.' : undefined,
      }
    }
    if (kind === 1) {
      const tipo = pickOne(['macho', 'hembra'] as const)
      const mark = pickOne(['cresta', 'raiz'] as const)
      return {
        prompt: `Rosca ${tipo}: ¿qué representa la línea marcada en rojo?`,
        visual: <RoscaSvg tipo={tipo} i={Math.floor(Math.random() * ROSCAS3.length)} mark={mark} />,
        options: [
          { id: 'cresta', label: 'La cresta (línea gruesa)' },
          { id: 'raiz', label: 'La raíz o fondo (línea fina)' },
        ],
        answer: mark,
      }
    }
    const [q, ok, w] = pickOne(NORMAS)
    return { prompt: q, visual: <span className="quiz-emoji">📏</span>, options: opts(ok, w), answer: ok }
  })
}

function perspRounds(): QuizRound[] {
  return Array.from({ length: 10 }, () => {
    const p = pickOne(PIEZAS)
    const t = pickOne(['iso', 'cab', 'cabr'] as const)
    const names = { iso: 'Isométrica', cab: 'Caballera (sin reducir)', cabr: 'Caballera reducida' }
    return {
      prompt: '¿Qué perspectiva es?',
      visual: (
        <div style={{ maxWidth: 300, margin: '0 auto' }}>
          {t === 'iso' ? <IsoSvg h={p.h} k={30} /> : <CaballeraSvg h={p.h} k={34} coef={t === 'cab' ? 1 : 0.5} />}
        </div>
      ),
      options: shuffle(Object.entries(names)).map(([id, label]) => ({ id, label })),
      answer: t,
      explain: t === 'iso' ? 'Ejes a 30°: no hay ninguna cara en verdadera forma.' : 'El frente está en verdadera forma y la profundidad a 45°.',
    }
  })
}

export const DIBUJO3_GAMES: GameDef[] = [
  {
    id: 'd3-seis',
    title: 'Las seis vistas',
    icon: '🧊',
    desc: '¿Dónde va cada vista según ISO E?',
    max: '200',
    component: () => (
      <QuizGame game="d3-seis" title="Las seis vistas" icon="🧊" info="10 preguntas. Rápido = más puntos." intro={<p>Cada vista va del lado opuesto al que se mira.</p>} makeRounds={vistasRounds} />
    ),
  },
  {
    id: 'd3-repr',
    title: 'Cortes, roscas y normas',
    icon: '✂️',
    desc: 'Reconocé cortes y líneas de rosca, y repasá las normas.',
    max: '200',
    component: () => (
      <QuizGame game="d3-repr" title="Cortes, roscas y normas" icon="✂️" info="10 preguntas. Rápido = más puntos." intro={<p>Rayado a 45°, cresta gruesa, raíz fina.</p>} makeRounds={representacionRounds} />
    ),
  },
  {
    id: 'd3-persp',
    title: '¿Qué perspectiva es?',
    icon: '📦',
    desc: 'Isométrica, caballera o caballera reducida.',
    max: '200',
    component: () => (
      <QuizGame game="d3-persp" title="¿Qué perspectiva es?" icon="📦" info="10 piezas. Rápido = más puntos." intro={<p>¿Hay una cara en verdadera forma? ¿La profundidad está reducida?</p>} makeRounds={perspRounds} />
    ),
  },
]
