// Vistas ISO E de piezas hechas con cubos: la pieza es un "mapa de alturas" (cuántos cubos hay apilados en cada casilla).
// Se dibuja en isométrica y en sus tres vistas (alzado, planta y perfil izquierdo) dispuestas según el método europeo.
import { useState } from 'react'
import { Toggle } from '../../components/ui'
import './d2.css'

/** h[fila][col]: fila 0 = el frente de la pieza, col 0 = la izquierda. */
export type Pieza = { id: string; name: string; h: number[][] }

export const PIEZAS: Pieza[] = [
  { id: 'escalon', name: 'Escalón', h: [[1, 2, 3], [1, 2, 3]] },
  { id: 'ele', name: 'Ele', h: [[3, 1, 1], [3, 1, 1]] },
  { id: 'te', name: 'Te', h: [[1, 3, 1], [1, 3, 1], [0, 3, 0]] },
  { id: 'u', name: 'Canal en U', h: [[2, 1, 2], [2, 1, 2], [2, 1, 2]] },
  { id: 'esquina', name: 'Esquina', h: [[1, 1, 3], [1, 1, 2], [2, 2, 2]] },
  { id: 'torre', name: 'Base con torre', h: [[1, 1, 1], [1, 3, 1], [1, 1, 1]] },
  { id: 'rampa', name: 'Escalera doble', h: [[1, 1, 1], [2, 2, 2], [3, 3, 3]] },
  { id: 'cruz', name: 'Bloque con ranura', h: [[2, 2, 2], [0, 0, 0], [2, 2, 2]] },
  { id: 'silla', name: 'Silla', h: [[1, 1, 0], [1, 1, 0], [3, 3, 0]] },
  { id: 'zeta', name: 'Zeta', h: [[2, 1, 0], [0, 1, 0], [0, 1, 2]] },
]

type V = 'alzado' | 'planta' | 'perfil'
export const VISTA_NAMES: Record<V, string> = { alzado: 'Alzado (vista frontal)', planta: 'Planta (vista superior)', perfil: 'Perfil izquierdo' }

const dims = (h: number[][]) => ({ rows: h.length, cols: h[0].length, top: Math.max(1, ...h.flat()) })
const cube = (h: number[][], r: number, c: number, z: number) => r >= 0 && r < h.length && c >= 0 && c < h[0].length && z < h[r][c]

/**
 * Una vista como grilla: para cada casilla, la "profundidad" de la cara visible (o null si no hay pieza).
 * Entre casillas vecinas con distinta profundidad hay una arista visible.
 */
export function viewGrid(h: number[][], v: V): (number | null)[][] {
  const { rows, cols, top } = dims(h)
  if (v === 'alzado') {
    // u = columna (izq→der), w = altura (arriba→abajo en el dibujo); profundidad = primera fila con cubo
    return Array.from({ length: top }, (_, i) => {
      const z = top - 1 - i
      return Array.from({ length: cols }, (_, c) => {
        for (let r = 0; r < rows; r++) if (cube(h, r, c, z)) return r
        return null
      })
    })
  }
  if (v === 'planta') {
    // método europeo: la planta va debajo del alzado y el frente de la pieza queda abajo
    return Array.from({ length: rows }, (_, i) => {
      const r = rows - 1 - i
      return Array.from({ length: cols }, (_, c) => (h[r][c] > 0 ? top - h[r][c] : null))
    })
  }
  // perfil izquierdo (mirando desde la izquierda, va a la derecha del alzado): el frente de la pieza queda a la derecha
  return Array.from({ length: top }, (_, i) => {
    const z = top - 1 - i
    return Array.from({ length: rows }, (_, j) => {
      const r = rows - 1 - j
      for (let c = 0; c < cols; c++) if (cube(h, r, c, z)) return c
      return null
    })
  })
}

/** Segmentos de la vista (en unidades de casilla): contorno y aristas entre caras a distinta profundidad. */
export function viewSegments(g: (number | null)[][]) {
  const H = g.length
  const W = g[0].length
  const at = (i: number, j: number) => (i < 0 || j < 0 || i >= H || j >= W ? null : g[i][j])
  const segs: [number, number, number, number][] = []
  for (let i = 0; i <= H; i++)
    for (let j = 0; j < W; j++) {
      const a = at(i - 1, j)
      const b = at(i, j)
      if (a !== b) segs.push([j, i, j + 1, i])
    }
  for (let j = 0; j <= W; j++)
    for (let i = 0; i < H; i++) {
      const a = at(i, j - 1)
      const b = at(i, j)
      if (a !== b) segs.push([j, i, j, i + 1])
    }
  return segs
}

export function ViewSvg({ h, v, k = 22, className = '' }: { h: number[][]; v: V; k?: number; className?: string }) {
  const g = viewGrid(h, v)
  const H = g.length
  const W = g[0].length
  return (
    <svg viewBox={`-4 -4 ${W * k + 8} ${H * k + 8}`} className={`d2-view ${className}`} width={W * k + 8} role="img" aria-label={VISTA_NAMES[v]}>
      {g.map((row, i) => row.map((d, j) => d !== null && <rect key={`${i}-${j}`} x={j * k} y={i * k} width={k} height={k} className="face" />))}
      {viewSegments(g).map(([x1, y1, x2, y2], n) => (
        <line key={n} x1={x1 * k} y1={y1 * k} x2={x2 * k} y2={y2 * k} className="edge" />
      ))}
    </svg>
  )
}

/** Isométrica con cubos, pintando de atrás hacia adelante. */
export function IsoSvg({ h, k = 20, className = '', onCell }: { h: number[][]; k?: number; className?: string; onCell?: (r: number, c: number) => void }) {
  const { rows, cols, top } = dims(h)
  const cx = Math.cos(Math.PI / 6) * k
  const cy = Math.sin(Math.PI / 6) * k
  // las columnas van hacia la derecha-arriba y el frente queda abajo a la derecha: se ven el frente, la izquierda y arriba
  const P = (c: number, r: number, z: number): [number, number] => [(c + (rows - r)) * cx, (rows - r - c) * cy - z * k]
  const pts = (a: [number, number][]) => a.map((p) => p.join(',')).join(' ')
  const cubes: [number, number, number][] = []
  for (let r = rows - 1; r >= 0; r--) for (let c = 0; c < cols; c++) for (let z = 0; z < h[r][c]; z++) cubes.push([r, c, z])
  // orden del pintor: primero lo más lejano (atrás y a la derecha) y, en cada pila, de abajo hacia arriba
  cubes.sort((a, b) => b[0] + b[1] - (a[0] + a[1]) || a[2] - b[2])
  const all = [P(0, 0, 0), P(cols, 0, 0), P(0, rows, 0), P(cols, rows, 0), P(0, 0, top), P(cols, rows, top), P(0, rows, top), P(cols, 0, top)]
  const minX = Math.min(...all.map((p) => p[0])) - 4
  const minY = Math.min(...all.map((p) => p[1])) - 4
  const maxX = Math.max(...all.map((p) => p[0])) + 4
  const maxY = Math.max(...all.map((p) => p[1])) + 4
  return (
    <svg viewBox={`${minX} ${minY} ${maxX - minX} ${maxY - minY}`} className={`d2-iso ${className}`} role="img" aria-label="Pieza en isométrica">
      {onCell &&
        h.map((row, r) =>
          row.map((_, c) => (
            <polygon
              key={`b${r}-${c}`}
              points={pts([P(c, r, 0), P(c + 1, r, 0), P(c + 1, r + 1, 0), P(c, r + 1, 0)])}
              className="base"
              onClick={() => onCell(r, c)}
            />
          )),
        )}
      {cubes.map(([r, c, z]) => (
        <g key={`${r}-${c}-${z}`} onClick={onCell ? () => onCell(r, c) : undefined} className={onCell ? 'click' : ''}>
          <polygon points={pts([P(c, r, z + 1), P(c + 1, r, z + 1), P(c + 1, r + 1, z + 1), P(c, r + 1, z + 1)])} className="top" />
          <polygon points={pts([P(c, r, z), P(c + 1, r, z), P(c + 1, r, z + 1), P(c, r, z + 1)])} className="front" />
          <polygon points={pts([P(c, r, z), P(c, r + 1, z), P(c, r + 1, z + 1), P(c, r, z + 1)])} className="left" />
        </g>
      ))}
      {/* flecha: desde dónde se mira el alzado */}
      <text x={P(cols / 2, 0, 0)[0]} y={P(cols / 2, 0, 0)[1] + 18} className="iso-lbl" textAnchor="middle">
        frente
      </text>
    </svg>
  )
}

/** Las tres vistas dispuestas según ISO E: alzado arriba a la izquierda, planta debajo, perfil izquierdo a la derecha. */
export function IsoELayout({ h, k = 22, show = { alzado: true, planta: true, perfil: true } }: { h: number[][]; k?: number; show?: Record<V, boolean> }) {
  return (
    <div className="d2-layout">
      <div className="cell a">
        {show.alzado ? <ViewSvg h={h} v="alzado" k={k} /> : <span className="q">?</span>}
        <span className="cap">Alzado</span>
      </div>
      <div className="cell p">
        {show.perfil ? <ViewSvg h={h} v="perfil" k={k} /> : <span className="q">?</span>}
        <span className="cap">Perfil izquierdo</span>
      </div>
      <div className="cell pl">
        {show.planta ? <ViewSvg h={h} v="planta" k={k} /> : <span className="q">?</span>}
        <span className="cap">Planta</span>
      </div>
      <div className="cell sym">
        <SimboloISOE />
        <span className="cap">Símbolo ISO E</span>
      </div>
    </div>
  )
}

/** Símbolo del método de proyección europeo (primer diedro): tronco de cono y, a su derecha, la vista desde la izquierda. */
export function SimboloISOE({ size = 90 }: { size?: number }) {
  return (
    <svg viewBox="0 0 90 44" width={size} className="d2-sym" role="img" aria-label="Símbolo ISO E">
      <path d="M6 14 L38 6 L38 38 L6 30 Z" className="s" />
      <line x1={2} y1={22} x2={42} y2={22} className="ax" />
      <circle cx={66} cy={22} r={16} className="s" />
      <circle cx={66} cy={22} r={8} className="s" />
      <line x1={46} y1={22} x2={86} y2={22} className="ax" />
      <line x1={66} y1={2} x2={66} y2={42} className="ax" />
    </svg>
  )
}

export function VistasPage() {
  const [id, setId] = useState(PIEZAS[0].id)
  const [h, setH] = useState(PIEZAS[0].h.map((r) => [...r]))
  const [edit, setEdit] = useState(false)
  const [hide, setHide] = useState(false)
  const pick = (pid: string) => {
    setId(pid)
    setH(PIEZAS.find((p) => p.id === pid)!.h.map((r) => [...r]))
  }
  const bump = (r: number, c: number) => {
    if (!edit) return
    setId('')
    setH((old) => {
      const n = old.map((row) => [...row])
      n[r][c] = (n[r][c] + 1) % 4
      if (n.flat().every((x) => x === 0)) n[r][c] = 1
      return n
    })
  }
  const blank = () => {
    setId('')
    setH([
      [1, 0, 0],
      [0, 0, 0],
      [0, 0, 0],
    ])
    setEdit(true)
  }
  return (
    <div className="page">
      <h1>
        Vistas <span className="accent">ISO E</span>
      </h1>
      <p className="lead">
        Elegí una pieza (o armá la tuya con cubos) y mirá cómo quedan el alzado, la planta y el perfil izquierdo, ubicados como pide el método
        europeo (IRAM 4501).
      </p>
      <div className="row wrap">
        <select className="input" value={id} onChange={(e) => pick(e.target.value)} aria-label="Pieza">
          {id === '' && <option value="">Pieza propia</option>}
          {PIEZAS.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
        <button type="button" className="btn" onClick={blank}>
          Armar una pieza nueva
        </button>
        <Toggle label="Editar: tocá una casilla para apilar cubos (0 a 3)" value={edit} onChange={setEdit} />
        <Toggle label="Ocultar las vistas (para practicar)" value={hide} onChange={setHide} />
      </div>
      <div className="d2-vistas">
        <div className="card d2-vistas-iso">
          <IsoSvg h={h} k={34} onCell={edit ? bump : undefined} />
          {edit && <p className="hint">Cada clic suma un cubo en esa casilla; al pasar de 3 vuelve a 0.</p>}
        </div>
        <div className="card">
          <IsoELayout h={h} k={26} show={{ alzado: !hide, planta: !hide, perfil: !hide }} />
        </div>
      </div>
      <div className="card">
        <h2>Cómo se ubican (ISO E)</h2>
        <ul>
          <li>
            <b>Alzado</b>: la pieza vista de frente. Es la vista principal: la que más información da.
          </li>
          <li>
            <b>Planta</b>: vista desde arriba, se dibuja <b>debajo</b> del alzado. El frente de la pieza queda abajo.
          </li>
          <li>
            <b>Perfil izquierdo</b>: vista desde la izquierda, se dibuja a la <b>derecha</b> del alzado. El frente queda a la derecha.
          </li>
          <li>Las vistas se alinean: el alzado y la planta tienen el mismo largo; el alzado y el perfil, la misma altura.</li>
        </ul>
      </div>
    </div>
  )
}

export type { V as VistaId }
