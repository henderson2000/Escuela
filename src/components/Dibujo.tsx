import type { ReactNode } from 'react'
import { useId } from 'react'
import './dibujo.css'

/** Lámina de teoría: dibujo con su pie. `children` recibe un prefijo único para los degradés. */
export function Dibujo({ viewBox, label, pie, children }: { viewBox: string; label: string; pie?: ReactNode; children: (id: string) => ReactNode }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '')
  // los dibujos anchos no se achican de más en el celular: se deslizan de costado, así las letras se leen
  const ancho = Number(viewBox.split(' ')[2]) > 400
  return (
    <figure className={ancho ? 'dib dib-ancho' : 'dib'}>
      <div className="dib-marco" tabIndex={ancho ? 0 : undefined}>
      <svg viewBox={viewBox} role="img" aria-label={label}>
        <Degrades id={id} />
        {children(id)}
      </svg>
      </div>
      {ancho && <div className="dib-pista">Deslizá el dibujo para verlo entero →</div>}
      {pie && <figcaption>{pie}</figcaption>}
    </figure>
  )
}

/** Degradés comunes: acero, chapa, madera, calor y revestimiento. */
function Degrades({ id }: { id: string }) {
  const g = (n: string, stops: [number, string][], v = true) => (
    <linearGradient id={`${id}${n}`} x1={0} y1={0} x2={v ? 0 : 1} y2={v ? 1 : 0}>
      {stops.map(([o, c]) => (
        <stop key={o} offset={o} stopColor={c} />
      ))}
    </linearGradient>
  )
  return (
    <defs>
      {g('acero', [[0, '#eef2f6'], [0.25, '#aab3be'], [0.6, '#76818e'], [1, '#4b545f']])}
      {g('aceroH', [[0, '#59626d'], [0.3, '#e9eef3'], [0.55, '#a3adb8'], [1, '#474f59']], false)}
      {g('chapa', [[0, '#8a95a3'], [0.12, '#6b7684'], [1, '#434c58']])}
      {g('chapa2', [[0, '#7a8694'], [0.12, '#5d6875'], [1, '#394250']])}
      {g('madera', [[0, '#d9a468'], [0.4, '#b97d43'], [1, '#77481f']])}
      {g('flux', [[0, '#8e8163'], [0.35, '#e8dcbb'], [0.7, '#c9bb93'], [1, '#7d7153']], false)}
      {g('escoria', [[0, '#5b5148'], [0.3, '#38312b'], [1, '#1c1815']])}
      {g('cordon', [[0, '#e2e7ec'], [0.5, '#98a2ae'], [1, '#5f6975']])}
      {g('caliente', [[0, '#8d97a3'], [0.45, '#a04a2a'], [0.75, '#f97316'], [1, '#fff1b8']], false)}
      <radialGradient id={`${id}arco`}>
        <stop offset={0} stopColor="#ffffff" />
        <stop offset={0.25} stopColor="#d9f1ff" stopOpacity={0.95} />
        <stop offset={0.6} stopColor="#5bb8ff" stopOpacity={0.35} />
        <stop offset={1} stopColor="#3b82f6" stopOpacity={0} />
      </radialGradient>
      <radialGradient id={`${id}charco`}>
        <stop offset={0} stopColor="#fffbe0" />
        <stop offset={0.5} stopColor="#ffc53d" />
        <stop offset={1} stopColor="#e2570b" />
      </radialGradient>
      <marker id={`${id}f`} viewBox="0 0 10 10" refX={9} refY={5} markerWidth={7} markerHeight={7} orient="auto-start-reverse">
        <path d="M0 0 L10 5 L0 10z" fill="#38bdf8" />
      </marker>
    </defs>
  )
}
