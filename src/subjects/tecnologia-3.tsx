import type { SubjectEntry } from '.'
import { SubjectHome } from '../pages/SubjectHome'
import { TEC3_TOPICS, ETAPAS } from '../tercero/tecnologia/theory'
import { TEC3_GUIDE } from '../tercero/tecnologia/guide'
import { TEC3_GAMES } from '../tercero/tecnologia/games'
import { AnalisisPage } from '../tercero/tecnologia/analisis'

function Home() {
  return (
    <SubjectHome
      title={
        <>
          Educación Tecnológica: <span className="accent">del problema al prototipo</span>
        </>
      }
      lead="Cómo la tecnología transforma el ambiente, cómo analizar un objeto, técnicas de creatividad, dibujo 3D y prototipado, y el proyecto tecnológico en cuatro etapas."
      heroArt={
        <div className="t3-flow hero">
          {ETAPAS.map((e) => (
            <div key={e.n}>
              <b>{e.n}</b>
              <span>
                <strong>{e.name}</strong>
              </span>
            </div>
          ))}
        </div>
      }
      actions={[
        { to: '/analisis', label: 'Analizar un objeto', primary: true },
        { to: '/teoria', label: 'Teoría' },
      ]}
      sections={[
        { to: '/teoria', icon: '📘', title: 'Teoría', text: 'El hombre y el ambiente (con tu huella de carbono), análisis de objetos, creatividad, 3D y prototipado, proyecto tecnológico.' },
        { to: '/analisis', icon: '🔍', title: 'Análisis de objetos', text: 'Recorré un objeto con los ocho tipos de análisis: preguntas guía y una respuesta de ejemplo.' },
        { to: '/ejercicios', icon: '📝', title: 'Guía', text: 'Cuestionarios como los de cada unidad. Se corrigen solos.' },
        { to: '/juegos', icon: '🎮', title: 'Juegos', text: '¿Qué análisis es?, el hombre y el ambiente, y del problema al prototipo.' },
      ]}
    />
  )
}

const entry: Omit<SubjectEntry, 'nav'> = {
  Home,
  catalog: [],
  topics: TEC3_TOPICS,
  games: TEC3_GAMES,
  guide: TEC3_GUIDE,
  routes: [{ path: 'analisis', Page: AnalisisPage }],
  labels: { guideLead: 'Cuestionarios como los trabajos prácticos de cada unidad. Se corrigen solos.' },
}
export default entry
