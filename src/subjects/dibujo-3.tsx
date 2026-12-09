import type { SubjectEntry } from '.'
import { SubjectHome } from '../pages/SubjectHome'
import { DIBUJO3_TOPICS } from '../tercero/dibujo/theory'
import { DIBUJO3_GUIDE } from '../tercero/dibujo/guide'
import { DIBUJO3_GAMES } from '../tercero/dibujo/games'
import { CorteSvg, RepresentacionPage } from '../tercero/dibujo/representacion'

function Home() {
  return (
    <SubjectHome
      title={
        <>
          Dibujo Técnico: <span className="accent">cortes, roscas y perspectivas</span>
        </>
      }
      lead="Las seis vistas, cómo cortar una pieza para mostrar su interior, cómo se dibujan las roscas, las normas de acotación y las perspectivas isométrica y caballera."
      heroArt={<CorteSvg tipo="medio" />}
      actions={[
        { to: '/representacion', label: 'Cortes, roscas y perspectivas', primary: true },
        { to: '/teoria', label: 'Teoría' },
      ]}
      sections={[
        { to: '/teoria', icon: '📘', title: 'Teoría', text: 'Seis vistas, cortes y rayados, roscas, acotación, perspectivas y detalles.' },
        { to: '/representacion', icon: '✂️', title: 'Cortes, roscas y perspectivas', text: 'Cortá un buje, compará roscas macho y hembra, y pasá piezas a isométrica y caballera.' },
        { to: '/ejercicios', icon: '📝', title: 'Guía', text: 'Como los prácticos: centrado, escalas, acotación, cortes, roscas y perspectivas.' },
        { to: '/juegos', icon: '🎮', title: 'Juegos', text: 'Las seis vistas, cortes y roscas, y ¿qué perspectiva es?' },
      ]}
    />
  )
}

const entry: Omit<SubjectEntry, 'nav'> = {
  Home,
  catalog: [],
  topics: DIBUJO3_TOPICS,
  games: DIBUJO3_GAMES,
  guide: DIBUJO3_GUIDE,
  routes: [{ path: 'representacion', Page: RepresentacionPage }],
  labels: { guideLead: 'Ejercicios como los prácticos del apunte de 3er año. Se corrigen solos.' },
}
export default entry
