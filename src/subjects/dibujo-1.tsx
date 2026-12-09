import type { SubjectEntry } from '.'
import { SubjectHome } from '../pages/SubjectHome'
import { DIBUJO1_TOPICS } from '../primero/dibujo/theory'
import { DIBUJO1_GUIDE } from '../primero/dibujo/guide'
import { DIBUJO1_GAMES } from '../primero/dibujo/games'
import { LAMINAS, LaminasPage, Sheet } from '../primero/dibujo/laminas'

function Home() {
  const lam = LAMINAS[4]
  return (
    <SubjectHome
      title={
        <>
          Dibujo Técnico: <span className="accent">el lenguaje del taller</span>
        </>
      }
      lead="Letra técnica, normas IRAM, el uso de los instrumentos, geometría aplicada y croquizado. Y las láminas del año, paso a paso y con las medidas exactas."
      heroArt={<Sheet lamina={lam} upTo={lam.steps.length - 1} final className="hero-sheet" />}
      actions={[
        { to: '/laminas', label: 'Láminas paso a paso', primary: true },
        { to: '/teoria', label: 'Teoría' },
      ]}
      sections={[
        { to: '/teoria', icon: '📘', title: 'Teoría', text: 'Caligrafía técnica, normalización y tipos de línea, instrumentos, geometría aplicada y croquizado, con dibujos interactivos.' },
        { to: '/laminas', icon: '📄', title: 'Láminas', text: 'Las láminas 1 a 6 en una hoja A4 a escala: recuadro, rayados con escuadras, plantilla de círculos y compás.' },
        { to: '/ejercicios', icon: '📝', title: 'Guía', text: 'Medidas de las láminas, materiales y geometría. Se corrige sola.' },
        { to: '/juegos', icon: '🎮', title: 'Juegos', text: 'Ángulos con escuadras, tipos de línea, el lápiz justo y figuras geométricas.' },
      ]}
    />
  )
}

const entry: Omit<SubjectEntry, 'nav'> = {
  Home,
  catalog: [],
  topics: DIBUJO1_TOPICS,
  games: DIBUJO1_GAMES,
  guide: DIBUJO1_GUIDE,
  routes: [{ path: 'laminas', Page: LaminasPage }],
  labels: {
    guideLead: 'Preguntas sobre las láminas, los materiales y la geometría del año. Se corrigen solas.',
  },
}
export default entry
