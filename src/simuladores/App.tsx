import { Suspense, useEffect, useState } from 'react'
import { HashRouter, Link, MemoryRouter, NavLink, Route, Routes, useLocation } from 'react-router-dom'
import { ErrorBoundary } from '../components/ErrorBoundary'
import { lazyNamed } from '../lib/lazy'
import { TALLERES_URL } from '../lib/sites'

// cada simulador se descarga recién al abrirlo
const KopPage = lazyNamed(() => import('./KopPage'), 'KopPage')
const FupPage = lazyNamed(() => import('./FupPage'), 'FupPage')
const TornoPage = lazyNamed(() => import('./TornoPage'), 'TornoPage')

const inFrame = (() => {
  try {
    return window.self !== window.top
  } catch {
    return true
  }
})()
const Router = inFrame ? MemoryRouter : HashRouter

export const SIMS = [
  {
    to: '/plc/kop',
    icon: '⚡',
    title: 'PLC · Contactos (KOP / Ladder)',
    where: '3er año · Electricidad',
    text: 'Programá el LOGO! con contactos y bobinas, como un tablero de contactores: enclavamientos, Set/Reset, temporizadores y contadores. Simulación en vivo.',
  },
  {
    to: '/plc/fup',
    icon: '🧩',
    title: 'PLC · Bloques (FUP)',
    where: '3er año · Electricidad',
    text: 'El mismo LOGO! programado con compuertas y funciones especiales, como en LOGO!Soft Comfort.',
  },
  {
    to: '/torno',
    icon: '⚙️',
    title: 'Torno paralelo',
    where: '3er año · Torno',
    text: 'Manejá el torno: seguridad, velocidades, volantes, avance automático. Cortá la pieza según el plano y medila con el calibre.',
  },
]

function Title() {
  const { pathname } = useLocation()
  useEffect(() => {
    const s = SIMS.find((x) => pathname.startsWith(x.to))
    document.title = s ? `${s.title} · Simuladores ITS Villada` : 'ITS Villada · Simuladores'
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

function Home() {
  return (
    <div className="page">
      <h1>
        🕹 Simuladores de los <span className="accent">talleres</span>
      </h1>
      <p className="lead">Elegí un simulador. Todo queda guardado en esta computadora y no hace falta iniciar sesión.</p>
      <div className="sim-grid">
        {SIMS.map((s) => (
          <Link key={s.to} to={s.to} className="sim-card">
            <span className="sim-icon">{s.icon}</span>
            <strong>{s.title}</strong>
            <span className="sim-where">{s.where}</span>
            <span>{s.text}</span>
          </Link>
        ))}
        <a className="sim-card soon" href={TALLERES_URL + '#/3/electronica/laboratorio/mesa'} target="_blank" rel="noopener">
          <span className="sim-icon">🔌</span>
          <strong>Simulador Arduino ↗</strong>
          <span className="sim-where">3er año · Electrónica</span>
          <span>Armá el circuito en la protoboard, programalo en C y probalo. Está en la página del taller, con sus misiones.</span>
        </a>
      </div>
    </div>
  )
}

function Loading() {
  return <div className="page">Cargando el simulador…</div>
}

export function SimApp() {
  const [menu, setMenu] = useState(false)
  return (
    <ErrorBoundary>
      <Router>
        <Title />
        <header className="topbar">
          <Link to="/" className="brand" onClick={() => setMenu(false)}>
            <span className="brand-icon">🕹</span>
            <span>
              ITS <strong>Villada</strong> · Simuladores
            </span>
          </Link>
          <nav className={'sim-nav' + (menu ? ' open' : '')} aria-label="Simuladores">
            {SIMS.map((s) => (
              <NavLink key={s.to} to={s.to} onClick={() => setMenu(false)}>
                {s.icon} {s.title.split(' · ')[1] ?? s.title}
              </NavLink>
            ))}
            <a href={TALLERES_URL} className="sim-back">
              ← Talleres
            </a>
          </nav>
        </header>
        <main>
          <ErrorBoundary>
            <Suspense fallback={<Loading />}>
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/plc/kop" element={<KopPage />} />
                <Route path="/plc/fup" element={<FupPage />} />
                <Route path="/torno" element={<TornoPage />} />
                <Route path="*" element={<Home />} />
              </Routes>
            </Suspense>
          </ErrorBoundary>
        </main>
      </Router>
    </ErrorBoundary>
  )
}
