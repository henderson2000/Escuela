import type { SubjectEntry } from '.'
import { SubjectHome } from '../pages/SubjectHome'
import { TEC2_TOPICS } from '../segundo/tecnologia/theory'
import { TEC2_GUIDE } from '../segundo/tecnologia/guide'
import { TEC2_GAMES } from '../segundo/tecnologia/games'
import { InstrumentosPage, MicrometroSvg } from '../segundo/tecnologia/instrumentos'

function Home() {
  return (
    <SubjectHome
      title={
        <>
          Educación Tecnológica: <span className="accent">medir, roscar y elegir materiales</span>
        </>
      }
      lead="Instrumentos de precisión (calibre, micrómetro y goniómetro), tolerancias, roscado a mano, plásticos, reciclado y energías renovables."
      heroArt={
        <div className="card" style={{ overflowX: 'auto', background: '#0c1220' }}>
          <MicrometroSvg value={5.78} help />
        </div>
      }
      actions={[
        { to: '/instrumentos', label: 'Simuladores de medición', primary: true },
        { to: '/teoria', label: 'Teoría' },
      ]}
      sections={[
        { to: '/teoria', icon: '📘', title: 'Teoría', text: 'Calibre, micrómetro, goniómetro, tolerancias, roscado y mechas, plásticos, reciclado y energías renovables.' },
        { to: '/instrumentos', icon: '🔩', title: 'Instrumentos', text: 'Micrómetro, goniómetro y calibre: explorá cómo se leen y practicá con medidas al azar.' },
        { to: '/ejercicios', icon: '📝', title: 'Guía', text: 'Como las evaluaciones: lecturas, mm-pulgadas, tolerancias, roscas y rpm. Se corrige sola.' },
        { to: '/juegos', icon: '🎮', title: 'Juegos', text: 'Leé el micrómetro y el goniómetro, plásticos y reciclado, roscas y tolerancias.' },
      ]}
    />
  )
}

const entry: Omit<SubjectEntry, 'nav'> = {
  Home,
  catalog: [],
  topics: TEC2_TOPICS,
  games: TEC2_GAMES,
  guide: TEC2_GUIDE,
  routes: [{ path: 'instrumentos', Page: InstrumentosPage }],
  labels: { guideLead: 'Ejercicios como los de las evaluaciones del taller. Se corrigen solos.' },
}
export default entry
