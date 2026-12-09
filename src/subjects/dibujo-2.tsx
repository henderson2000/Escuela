import type { SubjectEntry } from '.'
import { SubjectHome } from '../pages/SubjectHome'
import { DIBUJO2_TOPICS } from '../segundo/dibujo/theory'
import { DIBUJO2_GUIDE } from '../segundo/dibujo/guide'
import { DIBUJO2_GAMES } from '../segundo/dibujo/games'
import { IsoSvg, PIEZAS } from '../segundo/dibujo/vistas'
import { VistasPage } from '../segundo/dibujo/vistas3d'

function Home() {
  return (
    <SubjectHome
      title={
        <>
          Dibujo Técnico: <span className="accent">vistas y acotación</span>
        </>
      }
      lead="Del objeto al plano: alzado, planta y perfil según ISO E, cómo centrarlos en la hoja, la escala y cómo acotar sin repetir ni olvidar medidas."
      heroArt={<IsoSvg h={PIEZAS[4].h} k={46} />}
      actions={[
        { to: '/vistas', label: 'Armá piezas y mirá sus vistas', primary: true },
        { to: '/teoria', label: 'Teoría' },
      ]}
      sections={[
        { to: '/teoria', icon: '📘', title: 'Teoría', text: 'Líneas, formatos y rótulo; vistas ISO E y centrado; escala; acotación, diámetros y radios. Con calculadoras.' },
        { to: '/vistas', icon: '🧊', title: 'Vistas', text: 'Girá la pieza en 3D, agregale y sacale cubos (huecos, túneles) y mirá su triedro fundamental con aristas ocultas.' },
        { to: '/ejercicios', icon: '📝', title: 'Guía', text: 'La consigna de las láminas, centrado de vistas, escalas y acotación. Se corrige sola.' },
        { to: '/juegos', icon: '🎮', title: 'Juegos', text: '¿Cuál es la vista?, escalas, y acotación y normas.' },
      ]}
    />
  )
}

const entry: Omit<SubjectEntry, 'nav'> = {
  Home,
  catalog: [],
  topics: DIBUJO2_TOPICS,
  games: DIBUJO2_GAMES,
  guide: DIBUJO2_GUIDE,
  routes: [{ path: 'vistas', Page: VistasPage }],
  labels: { guideLead: 'Ejercicios sobre la consigna de las láminas, el centrado de vistas, las escalas y la acotación. Se corrigen solos.' },
}
export default entry
