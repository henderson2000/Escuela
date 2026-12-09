// Juegos de Educación Tecnológica, 2do año.
import type { GameDef } from '../../games/registry'
import { QuizGame, pickOne, shuffle, type QuizRound } from '../../games/QuizGame'
import { GoniometroSvg, MicrometroSvg, fmtAng, gonioParts } from './instrumentos'
import { CODIGOS, ROSCAS } from './theory'

const f2 = (n: number) => n.toFixed(2).replace('.', ',')
const fx = (n: number) => Number(n.toFixed(3)).toString().replace('.', ',')

const opts = (ok: string, wrong: string[]) => {
  const list = [ok, ...wrong.filter((w) => w !== ok)].filter((x, i, a) => a.indexOf(x) === i).slice(0, 4)
  return shuffle(list).map((x) => ({ id: x, label: x }))
}

function microRounds(): QuizRound[] {
  return Array.from({ length: 10 }, () => {
    const v = Math.round(Math.random() * 2400 + 50) / 100
    const ok = f2(v)
    const wrong = [f2(v + 0.5 <= 25 ? v + 0.5 : v - 0.5), f2(v + 0.01), f2(Math.floor(v) + ((Math.round(v * 100) % 50) / 100)), f2(v - 1)]
    return {
      prompt: '¿Cuánto marca el micrómetro? (mm)',
      visual: (
        <div style={{ overflowX: 'auto', maxWidth: '100%' }}>
          <MicrometroSvg value={v} help={false} />
        </div>
      ),
      options: opts(ok, wrong),
      answer: ok,
      explain: '¿Se ve el medio milímetro? Sumalo antes del tambor.',
    }
  })
}

function gonioRounds(): QuizRound[] {
  return Array.from({ length: 10 }, () => {
    const p = gonioParts(Math.round(Math.random() * 85 * 12 + 12) / 12)
    const ok = fmtAng(p.deg, p.min)
    const m2 = (p.min + 5) % 60
    const wrong = [fmtAng(p.deg, m2), fmtAng(p.deg + 1, p.min), fmtAng(p.deg, p.min / 5), fmtAng(p.deg - 1, p.min)]
    return {
      prompt: '¿Qué ángulo marca el goniómetro?',
      visual: (
        <div style={{ overflowX: 'auto', maxWidth: '100%' }}>
          <GoniometroSvg value={p.value} help={false} />
        </div>
      ),
      options: opts(ok, wrong),
      answer: ok,
      explain: `${p.deg}° + división ${p.min / 5} × 5' = ${ok}`,
    }
  })
}

const PLAST: [string, string, string, string[], string][] = [
  ['Botella de agua mineral.', '🍶', '1 · PET', ['5 · PP', '6 · PS', '3 · PVC'], ''],
  ['Bolsa de supermercado.', '🛍️', '4 · PEBD', ['1 · PET', '6 · PS', '3 · PVC'], ''],
  ['Caño de agua gris.', '🚰', '3 · PVC', ['1 · PET', '4 · PEBD', '6 · PS'], ''],
  ['Vaso descartable de telgopor.', '🥤', '6 · PS', ['1 · PET', '2 · PEAD', '5 · PP'], ''],
  ['Tapita de la botella.', '🔘', '5 · PP', ['1 · PET', '3 · PVC', '6 · PS'], ''],
  ['Bidón de lavandina.', '🧴', '2 · PEAD', ['1 · PET', '4 · PEBD', '6 · PS'], ''],
  ['Se puede fundir y volver a moldear.', '🔥', 'Termoplástico', ['Termoestable', 'Elastómero', 'Cerámico'], ''],
  ['Una vez curado no se puede volver a fundir.', '🧱', 'Termoestable', ['Termoplástico', 'Bioplástico', 'Elastómero'], ''],
  ['Se estira y vuelve a su forma.', '🎈', 'Elastómero', ['Termoestable', 'Termoplástico rígido', 'Vidrio'], ''],
  ['Hecho de maíz (PLA).', '🌽', 'Bioplástico', ['Termoestable', 'Elastómero', 'Metal'], ''],
  ['Caños y perfiles continuos.', '➖', 'Extrusión', ['Moldeo al vacío', 'Compresión', 'Soplado'], ''],
  ['Botella de PET.', '🍾', 'Inyección - estirado - soplado', ['Compresión', 'Extrusión de perfiles', 'Moldeo al vacío'], ''],
  ['Bandeja de bombones o cubetera.', '🧊', 'Moldeo al vacío', ['Inyección', 'Compresión', 'Extrusión'], ''],
  ['Enchufe de baquelita.', '🔌', 'Moldeo por compresión', ['Soplado', 'Extrusión', 'Moldeo al vacío'], ''],
  ['Tapita, juguete o carcasa maciza.', '🧩', 'Inyección', ['Extrusión soplado', 'Moldeo al vacío', 'Compresión'], ''],
  ['¿Cuál es la más importante de las 3R?', '♻️', 'Reducir', ['Reciclar', 'Reutilizar', 'Rellenar'], ''],
  ['Se recicla infinitas veces sin perder calidad.', '🫙', 'Vidrio', ['Papel', 'Telgopor', 'Cartón'], ''],
  ['Energía del viento.', '🌬️', 'Eólica', ['Geotérmica', 'Biomasa', 'Mareomotriz'], ''],
  ['Panel que da electricidad con la luz.', '☀️', 'Solar fotovoltaica', ['Solar térmica', 'Eólica', 'Hidráulica'], ''],
]

function tallerRounds(): QuizRound[] {
  return Array.from({ length: 10 }, (_, i) => {
    if (i % 2 === 0) {
      const [n, d, p] = pickOne(ROSCAS)
      const ok = fx(d - p)
      return {
        prompt: `¿Con qué mecha se agujerea para roscar ${n} × ${fx(p)}?`,
        visual: <span className="quiz-emoji">🔩</span>,
        options: opts(`${ok} mm`, [`${fx(d)} mm`, `${fx(d + p)} mm`, `${fx(d - 2 * p)} mm`, `${fx(d - p / 2)} mm`]),
        answer: `${ok} mm`,
        explain: `Diámetro − paso = ${d} − ${fx(p)}`,
      }
    }
    const nom = pickOne([10, 20, 25, 30, 40, 50])
    const t = pickOne([0.02, 0.05, 0.1])
    const real = nom + pickOne([-2, -1, 0, 1, 2]) * t * 0.8
    const pasa = Math.abs(real - nom) <= t + 1e-9
    return {
      prompt: `Plano: ${nom} ±${fx(t)}. La pieza mide ${fx(real)}. ¿Se acepta?`,
      visual: <span className="quiz-emoji">🎯</span>,
      options: [
        { id: 'si', label: 'Sí, está dentro de la tolerancia' },
        { id: 'no', label: 'No, está fuera' },
      ],
      answer: pasa ? 'si' : 'no',
      explain: `Mínima ${fx(nom - t)}, máxima ${fx(nom + t)}.`,
    }
  })
}

export const TEC2_GAMES: GameDef[] = [
  {
    id: 't2-micro',
    title: 'Leé el micrómetro',
    icon: '🔩',
    desc: 'mm, medio mm y tambor: ¿cuánto marca?',
    max: '200',
    component: () => (
      <QuizGame game="t2-micro" title="Leé el micrómetro" icon="🔩" info="10 medidas. Rápido = más puntos." intro={<p>mm enteros + 0,5 si se ve la rayita de abajo + tambor × 0,01.</p>} makeRounds={microRounds} />
    ),
  },
  {
    id: 't2-gonio',
    title: 'Leé el goniómetro',
    icon: '📐',
    desc: "Grados y minutos con el nonio de 5'.",
    max: '200',
    component: () => (
      <QuizGame game="t2-gonio" title="Leé el goniómetro" icon="📐" info="10 ángulos. Rápido = más puntos." intro={<p>Grados antes del cero del nonio + la división que coincide × 5'.</p>} makeRounds={gonioRounds} />
    ),
  },
  {
    id: 't2-plasticos',
    title: 'Plásticos y reciclado',
    icon: '♻️',
    desc: 'Códigos de reciclado, tipos de plástico, cómo se fabrican, reciclado y energías.',
    max: '200',
    component: () => (
      <QuizGame
        game="t2-plasticos"
        title="Plásticos y reciclado"
        icon="♻️"
        info="10 preguntas. Rápido = más puntos."
        intro={<p>Códigos: {CODIGOS.map((c) => `${c.n} ${c.sigla}`).join(' · ')}.</p>}
        makeRounds={() =>
          shuffle(PLAST)
            .slice(0, 10)
            .map(([p, e, ok, w]) => ({ prompt: p, visual: <span className="quiz-emoji">{e}</span>, options: opts(ok, w), answer: ok }))
        }
      />
    ),
  },
  {
    id: 't2-taller',
    title: 'Roscas y tolerancias',
    icon: '🎯',
    desc: 'Elegí la mecha para roscar y decidí si la pieza pasa el control.',
    max: '200',
    component: () => (
      <QuizGame game="t2-taller" title="Roscas y tolerancias" icon="🎯" info="10 preguntas. Rápido = más puntos." intro={<p>Mecha = diámetro − paso. La pieza pasa si está entre la mínima y la máxima.</p>} makeRounds={tallerRounds} />
    ),
  },
]
