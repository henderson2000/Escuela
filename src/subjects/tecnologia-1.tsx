import type { SubjectEntry } from '.'
import { SubjectHome } from '../pages/SubjectHome'
import { AJUSTE1_CATALOG } from '../primero/ajuste/catalog'
import { TEC1_TOPICS } from '../primero/tecnologia/theory'
import { TEC1_GUIDE } from '../primero/tecnologia/guide'
import { TEC1_GAMES } from '../primero/tecnologia/games'
import { CalibrePage } from '../primero/tecnologia/calibre'

// en 3D se reusan los modelos del taller de Ajuste: la morsa, los instrumentos de trazado y la lima
const CATALOG = ['morsa', 'instrumentos', 'lima'].map((id) => AJUSTE1_CATALOG.find((c) => c.id === id)!)

function Home() {
  return (
    <SubjectHome
      title={
        <>
          Educación Tecnológica: <span className="accent">el banco del ajustador</span>
        </>
      }
      lead="Las herramientas y las operaciones del taller (trazar, limar, taladrar, aserrar), cómo se mide en mm y en pulgadas, el calibre, la verificación y los materiales."
      heroModel="morsa"
      actions={[
        { to: '/calibre', label: 'Practicar con el calibre', primary: true },
        { to: '/teoria', label: 'Teoría' },
      ]}
      sections={[
        { to: '/teoria', icon: '📘', title: 'Teoría', text: 'Banco y morsas, trazado, limado, taladrado (con calculadora de rpm), aserrado, medición, verificación y materiales.' },
        { to: '/calibre', icon: '📏', title: 'Calibre', text: 'Simulador del calibre con nonio de 1/10, 1/20 y 1/50: explorá y practicá la lectura.' },
        { to: '/componentes', icon: '🧊', title: 'En 3D', text: 'La morsa, los instrumentos de trazado y la lima, para mirar por dentro.' },
        { to: '/ejercicios', icon: '📝', title: 'Guía', text: 'Conversiones mm-pulgadas, lectura del calibre, cálculo de rpm y el programa de examen.' },
        { to: '/juegos', icon: '🎮', title: 'Juegos', text: 'Leé el calibre, mm y pulgadas, metales y propiedades, y la herramienta justa.' },
      ]}
    />
  )
}

const entry: Omit<SubjectEntry, 'nav'> = {
  environment: 'banco',
  Home,
  catalog: CATALOG,
  topics: TEC1_TOPICS,
  games: TEC1_GAMES,
  guide: TEC1_GUIDE,
  routes: [{ path: 'calibre', Page: CalibrePage }],
  labels: {
    components: 'Herramientas en 3D',
    componentsLead: 'La morsa paralela, los instrumentos de trazado y la lima.',
    componentsBack: 'Herramientas en 3D',
    guideLead: 'Ejercicios como los de las evaluaciones: conversiones, calibre, rpm y el programa de examen. Se corrigen solos.',
  },
}
export default entry
