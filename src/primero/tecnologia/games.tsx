// Juegos de Educación Tecnológica, 1er año.
import type { GameDef } from '../../games/registry'
import { QuizGame, pickOne, shuffle, type QuizRound } from '../../games/QuizGame'
import { PartsGame } from '../../games/PartsGame'
import { CalibreSvg } from './calibre'
import { toFraction } from './theory'

const fmt = (n: number, d = 2) => n.toFixed(d).replace('.', ',')

const mk = (prompt: string, emoji: string, ok: string, wrong: string[], explain?: string): QuizRound => ({
  prompt,
  visual: <span className="quiz-emoji">{emoji}</span>,
  options: shuffle([ok, ...wrong]).map((x) => ({ id: x, label: x })),
  answer: ok,
  explain,
})

/* ------------------------------------------------------------------ calibre */

function calibreRounds(): QuizRound[] {
  return Array.from({ length: 10 }, (_, i) => {
    const n = (i < 4 ? 10 : i < 7 ? 20 : 50) as 10 | 20 | 50
    const d = n === 10 ? 1 : 2
    const whole = 3 + Math.floor(Math.random() * 90)
    const idx = 1 + Math.floor(Math.random() * (n - 1))
    const v = whole + idx / n
    const wrong = shuffle([v + 1 / n, v - 1 / n, v + 1, v - 1, v + 2 / n])
      .slice(0, 3)
    return {
      prompt: `Nonio 1/${n}: ¿cuánto marca?`,
      visual: (
        <div style={{ overflowX: 'auto', maxWidth: '100%' }}>
          <CalibreSvg value={v} n={n} help={false} />
        </div>
      ),
      options: shuffle([v, ...wrong]).map((x) => ({ id: fmt(x, d), label: `${fmt(x, d)} mm` })),
      answer: fmt(v, d),
      explain: `${whole} mm + raya ${idx} × ${fmt(1 / n, d)} = ${fmt(v, d)} mm`,
    }
  })
}

/* ------------------------------------------------------------------ pulgadas */

const FRACS: [number, number][] = [
  [1, 2], [1, 4], [3, 4], [1, 8], [3, 8], [5, 8], [7, 8], [1, 16], [3, 16], [5, 16], [7, 16], [9, 16], [1, 32],
]

function pulgadaRounds(): QuizRound[] {
  return Array.from({ length: 10 }, () => {
    const [a, b] = pickOne(FRACS)
    const whole = Math.random() < 0.5 ? 0 : 1 + Math.floor(Math.random() * 4)
    const inch = whole + a / b
    const mm = inch * 25.4
    if (Math.random() < 0.5) {
      const wrong = [mm + 25.4, inch * 10, mm / 2, (whole + b / 100) * 25.4].filter((x) => Math.abs(x - mm) > 0.01).slice(0, 3)
      return {
        prompt: `¿Cuántos mm son ${toFraction(inch)}?`,
        visual: <span className="quiz-emoji">📏</span>,
        options: shuffle([mm, ...wrong]).map((x) => ({ id: fmt(x, 3), label: `${fmt(x, 3)} mm` })),
        answer: fmt(mm, 3),
        explain: `${fmt(inch, 4)} × 25,4 = ${fmt(mm, 3)} mm`,
      }
    }
    const others = shuffle(FRACS.filter(([x, y]) => x / y !== a / b))
      .slice(0, 3)
      .map(([x, y]) => toFraction(whole + x / y))
    const ok = toFraction(inch)
    return {
      prompt: `¿Cuántas pulgadas son ${fmt(mm, 3)} mm?`,
      visual: <span className="quiz-emoji">📐</span>,
      options: shuffle([ok, ...others]).map((x) => ({ id: x, label: x })),
      answer: ok,
      explain: `${fmt(mm, 3)} ÷ 25,4 = ${fmt(inch, 4)}" = ${ok}`,
    }
  })
}

/* ------------------------------------------------------------------ materiales */

const MATERIALES: [string, string, string, string[], string][] = [
  ['¿El acero es ferroso o no ferroso?', '🔩', 'Ferroso', ['No ferroso pesado', 'No ferroso ligero', 'No metal'], 'Hierro + carbono.'],
  ['¿Y la fundición?', '⚙️', 'Ferroso', ['No ferroso pesado', 'No ferroso ligero', 'No metal'], 'Hierro con más de 1,76 % de carbono.'],
  ['¿Y el cobre?', '🟠', 'No ferroso pesado', ['Ferroso', 'No ferroso ligero', 'No ferroso ultraligero'], 'Como el bronce, el latón, el estaño, el plomo y el cinc.'],
  ['¿Y el aluminio?', '🥫', 'No ferroso ligero', ['Ferroso', 'No ferroso pesado', 'No ferroso ultraligero'], 'Como el titanio.'],
  ['¿Y el magnesio?', '✨', 'No ferroso ultraligero', ['Ferroso', 'No ferroso pesado', 'No ferroso ligero'], 'Como el berilio.'],
  ['¿Y el plomo?', '🎣', 'No ferroso pesado', ['Ferroso', 'No ferroso ligero', 'No metal'], 'Muy denso y blando.'],
  ['El PVC es un…', '🧴', 'No metal (plástico)', ['Ferroso', 'No ferroso ligero', 'No ferroso pesado'], 'Termoplástico.'],
  ['Latón =', '🎺', 'Cobre + cinc', ['Cobre + estaño', 'Hierro + carbono', 'Aluminio + plomo'], 'El bronce es cobre + estaño.'],
  ['Bronce =', '🔔', 'Cobre + estaño', ['Cobre + cinc', 'Hierro + carbono', 'Plomo + cinc'], 'El latón es cobre + cinc.'],
  ['Con 0,5 % de carbono el material es…', '🔩', 'Acero', ['Fundición', 'Hierro puro', 'Bronce'], 'Entre 0,03 % y 1,76 %.'],
  ['Con 4 % de carbono el material es…', '🏭', 'Fundición', ['Acero', 'Hierro puro', 'Latón'], 'No forjable: se cuela.'],
  ['Se estira en hilos: es la…', '🧵', 'Ductilidad', ['Maleabilidad', 'Fragilidad', 'Dureza'], 'En láminas: maleabilidad.'],
  ['Se estira en láminas: es la…', '📄', 'Maleabilidad', ['Ductilidad', 'Tenacidad', 'Colabilidad'], 'En hilos: ductilidad.'],
  ['Resiste ser rayado: es la…', '💎', 'Dureza', ['Elasticidad', 'Ductilidad', 'Fatiga'], 'El diamante es lo más duro.'],
  ['Se rompe fácil con un golpe: es la…', '🪟', 'Fragilidad', ['Tenacidad', 'Elasticidad', 'Maleabilidad'], 'Lo contrario de la tenacidad.'],
  ['Vuelve a su forma después de deformarse: es la…', '🪀', 'Elasticidad', ['Plasticidad', 'Fragilidad', 'Colabilidad'], 'Como un resorte.'],
  ['¿Qué combustible se carga en el alto horno?', '⚫', 'Coque', ['Leña', 'Nafta', 'Gas natural'], 'Carbón con 95 % de carbono.'],
  ['¿Qué sale del alto horno, además de la escoria?', '🔥', 'Arrabio', ['Acero inoxidable', 'Aluminio', 'Bronce'], 'Con oxígeno, el arrabio se convierte en acero.'],
]

/* ------------------------------------------------------------------ taller */

const TALLER: [string, string, string, string[], string][] = [
  ['Cortar un perfil delgado de chapa.', '🪚', 'Hoja de 32 dientes por pulgada', ['Hoja de 14 dientes', 'Una escofina', 'Una mecha'], 'Al menos 3 dientes apoyados.'],
  ['Cortar una barra de aluminio de 25 mm.', '🪚', 'Hoja de 14–18 dientes por pulgada', ['Hoja de 32 dientes', 'Un granete', 'Un gramil'], 'Material blando y grueso: dientes grandes.'],
  ['Taladrar aluminio: ¿qué refrigerante?', '💧', 'Querosén o agua de sosa', ['Taladrina 50/50', 'Agua fría de a ratos', 'Ninguno'], ''],
  ['Taladrar acero duro: ¿qué refrigerante?', '💧', 'Taladrina 50 % aceite / 50 % agua', ['Querosén', 'En seco', 'Agua fría de a ratos'], ''],
  ['Taladrar latón o fundición.', '💨', 'En seco o con aire', ['Taladrina 50/50', 'Querosén', 'Agua fría de a ratos'], ''],
  ['Marcar el centro de un agujero antes de taladrar.', '🎯', 'Granete y martillo', ['Lima redonda', 'Sierra', 'Gramil solo'], 'La mecha no se desvía.'],
  ['Trazar una línea paralela a 20 mm de la base.', '📏', 'Gramil sobre el mármol', ['Granete', 'Compás de interiores', 'Lima'], ''],
  ['Encontrar el centro de una barra redonda.', '⭕', 'Escuadra para centrar', ['Falsa escuadra', 'Galga', 'Nivel'], ''],
  ['Ver si una cara quedó a escuadra.', '🔦', 'Escuadra a contraluz (rendija luminosa)', ['Gramil', 'Granete', 'Comparador de mm'], ''],
  ['Medir una rendija de 0,2 mm entre dos piezas.', '📐', 'Galgas de espesores', ['Regla graduada', 'Metro', 'Compás de puntas'], ''],
  ['Sujetar una pieza terminada sin marcarla.', '🗜️', 'Morsa paralela con mordazas postizas', ['Morsa articulada', 'Apretar a martillazos', 'Con la mano'], ''],
  ['Que se vean las líneas sobre acero limado.', '🎨', 'Sulfato de cobre', ['Agua', 'Aceite', 'Taladrina'], ''],
  ['Medir 23,45 mm.', '📏', 'Calibre con nonio de 1/20', ['Regla graduada', 'Metro', 'Calibre de 1/10'], 'El 1/10 sólo aprecia décimas.'],
  ['Sacar una mecha de cola cónica del husillo.', '🔨', 'Una cuña', ['La llave del mandril', 'Un destornillador', 'Golpearla con la mano'], ''],
]

export const TEC1_GAMES: GameDef[] = [
  {
    id: 't1-calibre',
    title: 'Leé el calibre',
    icon: '📏',
    desc: 'Nonios de 1/10, 1/20 y 1/50: ¿cuánto marca el calibre?',
    max: '200',
    component: () => (
      <QuizGame
        game="t1-calibre"
        title="Leé el calibre"
        icon="📏"
        info="10 medidas, cada vez más finas. Rápido = más puntos."
        intro={<p>mm enteros antes del cero del nonio + la raya del nonio que coincide × la apreciación.</p>}
        makeRounds={calibreRounds}
      />
    ),
  },
  {
    id: 't1-pulgadas',
    title: 'Milímetros y pulgadas',
    icon: '📐',
    desc: 'Pasá de fracciones de pulgada a mm y al revés. 1" = 25,4 mm.',
    max: '200',
    component: () => (
      <QuizGame game="t1-pulgadas" title="Milímetros y pulgadas" icon="📐" info="10 conversiones. Rápido = más puntos." intro={<p>Pulgadas × 25,4 = mm. mm ÷ 25,4 = pulgadas.</p>} makeRounds={pulgadaRounds} />
    ),
  },
  {
    id: 't1-materiales',
    title: 'Metales y propiedades',
    icon: '🧱',
    desc: 'Ferrosos y no ferrosos, aleaciones, acero o fundición y las propiedades de los materiales.',
    max: '200',
    component: () => (
      <QuizGame
        game="t1-materiales"
        title="Metales y propiedades"
        icon="🧱"
        info="10 preguntas. Rápido = más puntos."
        intro={<p>Ferroso = tiene hierro. Acero: hasta 1,76 % de carbono; fundición: más.</p>}
        makeRounds={() => shuffle(MATERIALES).slice(0, 10).map(([p, e, ok, w, ex]) => mk(p, e, ok, w, ex))}
      />
    ),
  },
  {
    id: 't1-taller',
    title: 'La herramienta justa',
    icon: '🧰',
    desc: 'Te cuentan un trabajo del taller: elegí la herramienta, la hoja o el refrigerante.',
    max: '200',
    component: () => (
      <QuizGame
        game="t1-taller"
        title="La herramienta justa"
        icon="🧰"
        info="10 situaciones del taller. Rápido = más puntos."
        intro={<p>Trazado, taladrado, aserrado y control.</p>}
        makeRounds={() => shuffle(TALLER).slice(0, 10).map(([p, e, ok, w, ex]) => mk(p, e, ok, w, ex || undefined))}
      />
    ),
  },
  {
    id: 't1-partes',
    title: '¿Qué parte es?',
    icon: '🔍',
    desc: 'La morsa, los instrumentos de trazado y la lima en 3D: identificá la parte marcada.',
    max: '200',
    component: () => <PartsGame game="t1-partes" />,
  },
]
