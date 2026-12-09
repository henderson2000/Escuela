// Armador de piezas en 3D (2do año, Dibujo Técnico): la pieza es un conjunto de cubos sueltos, así que puede tener huecos,
// túneles y voladizos. Se gira con el mouse y se dibujan sus vistas ISO E con aristas visibles y ocultas.
import { useEffect, useMemo, useState } from 'react'
import { Canvas, useThree, type ThreeEvent } from '@react-three/fiber'
import { Edges, OrbitControls } from '@react-three/drei'
import { Segmented, Toggle } from '../../components/ui'
import { ErrorBoundary } from '../../components/ErrorBoundary'
import { PIEZAS, SimboloISOE } from './vistas'
import './d2.css'

/** tamaño máximo de la pieza, en cubos (filas × columnas × altura) */
const N = 5
const key = (r: number, c: number, z: number) => `${r},${c},${z}`
const parse = (k: string) => k.split(',').map(Number) as [number, number, number]
export type Vox = Set<string>

/** pasa una pieza de "pilas de cubos" (h[fila][col]) a cubos sueltos */
export const fromHeights = (h: number[][]): Vox => {
  const s = new Set<string>()
  h.forEach((row, r) => row.forEach((n, c) => Array.from({ length: n }, (_, z) => s.add(key(r, c, z)))))
  return s
}

/** pieza por capas: capas de abajo hacia arriba; en cada capa, filas del frente hacia atrás; "X" = cubo */
const fromLayers = (layers: string[][]): Vox => {
  const s = new Set<string>()
  layers.forEach((rows, z) => rows.forEach((row, r) => [...row].forEach((ch, c) => ch === 'X' && s.add(key(r, c, z)))))
  return s
}

const EXTRA: { id: string; name: string; v: Vox }[] = [
  { id: 'puente', name: 'Puente (con arco)', v: fromLayers([['X.X', 'X.X'], ['X.X', 'X.X'], ['XXX', 'XXX']]) },
  { id: 'tunel', name: 'Bloque con túnel de lado a lado', v: fromLayers([['XXX', 'XXX', 'XXX'], ['XXX', '...', 'XXX'], ['XXX', 'XXX', 'XXX']]) },
  { id: 'ventana', name: 'Marco con ventana', v: fromLayers([['XXX'], ['X.X'], ['XXX']]) },
  { id: 'oculto', name: 'Bloque con hueco escondido', v: fromLayers([['XXX', 'XXX', 'XXX'], ['XXX', 'X.X', 'XXX'], ['XXX', 'XXX', 'XXX']]) },
  { id: 'voladizo', name: 'Ménsula (voladizo)', v: fromLayers([['X..', 'X..'], ['X..', 'X..'], ['XXX', 'XXX']]) },
]

/** centra la pieza sobre el piso de N × N casillas */
const center = (v: Vox): Vox => {
  const cs = [...v].map(parse)
  const dr = Math.floor((N - 1 - Math.max(...cs.map((q) => q[0]))) / 2)
  const dc = Math.floor((N - 1 - Math.max(...cs.map((q) => q[1]))) / 2)
  return new Set(cs.map(([r, c, z]) => key(r + dr, c + dc, z)))
}

export const PRESETS: { id: string; name: string; v: Vox }[] = [...PIEZAS.map((p) => ({ id: p.id, name: p.name, v: fromHeights(p.h) })), ...EXTRA].map((p) => ({
  ...p,
  v: center(p.v),
}))

/* ------------------------------------------------------------------ vistas con aristas ocultas */

type VId = 'alzado' | 'planta' | 'perfil'
type Seg = [number, number, number, number]

function bounds(v: Vox) {
  const cs = [...v].map(parse)
  const mn = [0, 1, 2].map((i) => Math.min(...cs.map((q) => q[i])))
  const mx = [0, 1, 2].map((i) => Math.max(...cs.map((q) => q[i])))
  return { r0: mn[0], c0: mn[1], z0: mn[2], r1: mx[0], c1: mx[1], z1: mx[2] }
}

/**
 * Proyección de una vista: una grilla H×W donde cada casilla tiene, para cada capa de profundidad (de la más cercana
 * al observador a la más lejana), si hay cubo o no.
 */
function project(v: Vox, view: VId) {
  const b = bounds(v)
  const has = (r: number, c: number, z: number) => v.has(key(r, c, z))
  const nr = b.r1 - b.r0 + 1
  const nc = b.c1 - b.c0 + 1
  const nz = b.z1 - b.z0 + 1
  // (i, j, d) → (r, c, z)
  let H: number, W: number, D: number, at: (i: number, j: number, d: number) => boolean
  if (view === 'alzado') {
    // mirando de frente: columnas de izquierda a derecha, altura de arriba hacia abajo, profundidad desde el frente
    ;[H, W, D] = [nz, nc, nr]
    at = (i, j, d) => has(b.r0 + d, b.c0 + j, b.z1 - i)
  } else if (view === 'planta') {
    // mirando desde arriba; va debajo del alzado, con el frente de la pieza abajo
    ;[H, W, D] = [nr, nc, nz]
    at = (i, j, d) => has(b.r1 - i, b.c0 + j, b.z1 - d)
  } else {
    // perfil izquierdo: mirando desde la izquierda; va a la derecha del alzado, con el frente a la derecha
    ;[H, W, D] = [nz, nr, nc]
    at = (i, j, d) => has(b.r1 - j, b.c0 + d, b.z1 - i)
  }
  return { H, W, D, at }
}

/**
 * Aristas de la vista. Entre dos casillas vecinas hay una arista si en alguna capa una tiene cubo y la otra no.
 * Es visible si eso pasa en la primera capa ocupada (nada la tapa); si sólo pasa más atrás, es oculta.
 */
export function viewEdges(v: Vox, view: VId) {
  const { H, W, D, at } = project(v, view)
  const cell = (i: number, j: number) => (i < 0 || j < 0 || i >= H || j >= W ? null : Array.from({ length: D }, (_, d) => at(i, j, d)))
  const vis: Seg[] = []
  const hid: Seg[] = []
  const test = (a: boolean[] | null, b: boolean[] | null, seg: Seg) => {
    let first = -1
    for (let d = 0; d < D; d++) if (a?.[d] || b?.[d]) (first = d), (d = D)
    if (first < 0) return
    const diff = (d: number) => !!a?.[d] !== !!b?.[d]
    if (diff(first)) vis.push(seg)
    else for (let d = first + 1; d < D; d++) if (diff(d)) return void hid.push(seg)
  }
  for (let i = 0; i <= H; i++) for (let j = 0; j < W; j++) test(cell(i - 1, j), cell(i, j), [j, i, j + 1, i])
  for (let j = 0; j <= W; j++) for (let i = 0; i < H; i++) test(cell(i, j - 1), cell(i, j), [j, i, j, i + 1])
  const filled: [number, number][] = []
  for (let i = 0; i < H; i++) for (let j = 0; j < W; j++) if (cell(i, j)!.some(Boolean)) filled.push([i, j])
  return { H, W, vis, hid, filled }
}

export function VoxViewSvg({ v, view, k = 24 }: { v: Vox; view: VId; k?: number }) {
  const { H, W, vis, hid, filled } = useMemo(() => viewEdges(v, view), [v, view])
  return (
    <svg viewBox={`-4 -4 ${W * k + 8} ${H * k + 8}`} className="d2-view" width={W * k + 8} role="img" aria-label={view}>
      {filled.map(([i, j]) => (
        <rect key={`${i}-${j}`} x={j * k} y={i * k} width={k} height={k} className="face" />
      ))}
      {hid.map(([x1, y1, x2, y2], n) => (
        <line key={`h${n}`} x1={x1 * k} y1={y1 * k} x2={x2 * k} y2={y2 * k} className="edge hid" />
      ))}
      {vis.map(([x1, y1, x2, y2], n) => (
        <line key={`v${n}`} x1={x1 * k} y1={y1 * k} x2={x2 * k} y2={y2 * k} className="edge" />
      ))}
    </svg>
  )
}

function VoxLayout({ v, hide }: { v: Vox; hide: boolean }) {
  const b = bounds(v)
  const n = Math.max(b.r1 - b.r0, b.c1 - b.c0, b.z1 - b.z0) + 1
  const k = n > 4 ? 18 : 24
  const cell = (view: VId, cls: string, cap: string) => (
    <div className={`cell ${cls}`}>
      {hide ? <span className="q">?</span> : <VoxViewSvg v={v} view={view} k={k} />}
      <span className="cap">{cap}</span>
    </div>
  )
  return (
    <div className="d2-layout">
      {cell('alzado', 'a', 'Alzado')}
      {cell('perfil', 'p', 'Perfil izquierdo')}
      {cell('planta', 'pl', 'Planta')}
      <div className="cell sym">
        <SimboloISOE />
        <span className="cap">Símbolo ISO E</span>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ editor 3D */

type Cam = 'iso' | 'frente' | 'arriba' | 'izquierda'
const CAMS: Record<Cam, [number, number, number]> = {
  iso: [-7, 6, 8],
  frente: [0, 2.5, 11],
  arriba: [0, 12, 0.01],
  izquierda: [-11, 2.5, 0],
}

const pos = (r: number, c: number, z: number): [number, number, number] => [c + 0.5 - N / 2, z + 0.5, N / 2 - r - 0.5]

function CameraRig({ cam, nonce }: { cam: Cam; nonce: number }) {
  const camera = useThree((s) => s.camera)
  const controls = useThree((s) => s.controls) as unknown as { target: { set: (x: number, y: number, z: number) => void }; update: () => void } | null
  useEffect(() => {
    camera.position.set(...CAMS[cam])
    camera.lookAt(0, 1.5, 0)
    controls?.target.set(0, 1.5, 0)
    controls?.update()
  }, [cam, nonce, camera, controls])
  return null
}

function Scene({ v, mode, onAdd, onRemove }: { v: Vox; mode: 'agregar' | 'quitar'; onAdd: (r: number, c: number, z: number) => void; onRemove: (k: string) => void }) {
  const [hover, setHover] = useState<string | null>(null)
  const click = (e: ThreeEvent<MouseEvent>, fn: () => void) => {
    e.stopPropagation()
    if (e.delta > 6) return // fue un arrastre para girar, no un clic
    fn()
  }
  return (
    <>
      <ambientLight intensity={0.75} />
      <directionalLight position={[5, 10, 7]} intensity={1.6} />
      <directionalLight position={[-6, 4, -3]} intensity={0.5} />
      {/* piso: tocá una casilla para poner un cubo */}
      {Array.from({ length: N * N }, (_, i) => {
        const r = Math.floor(i / N)
        const c = i % N
        const [x, , zz] = pos(r, c, 0)
        return (
          <mesh
            key={i}
            position={[x, 0, zz]}
            rotation={[-Math.PI / 2, 0, 0]}
            onClick={(e) => click(e, () => mode === 'agregar' && onAdd(r, c, 0))}
          >
            <planeGeometry args={[0.96, 0.96]} />
            <meshStandardMaterial color={(r + c) % 2 ? '#1e3a5f' : '#22466f'} />
          </mesh>
        )
      })}
      {[...v].map((kk) => {
        const [r, c, z] = parse(kk)
        const hot = hover === kk
        return (
          <mesh
            key={kk}
            position={pos(r, c, z)}
            onPointerOver={(e) => (e.stopPropagation(), setHover(kk))}
            onPointerOut={() => setHover((h) => (h === kk ? null : h))}
            onClick={(e) =>
              click(e, () => {
                if (mode === 'quitar') return onRemove(kk)
                const nrm = e.face?.normal
                if (!nrm) return
                onAdd(r - Math.round(nrm.z), c + Math.round(nrm.x), z + Math.round(nrm.y))
              })
            }
          >
            <boxGeometry args={[1, 1, 1]} />
            <meshStandardMaterial color={hot ? (mode === 'quitar' ? '#f87171' : '#7dd3fc') : '#cbd5e1'} />
            <Edges color="#0f172a" />
          </mesh>
        )
      })}
      {/* flecha amarilla en el piso: señala el frente (desde donde se mira el alzado) */}
      <mesh position={[0, 0.01, N / 2 + 0.75]} rotation={[-Math.PI / 2, 0, Math.PI]}>
        <circleGeometry args={[0.5, 3]} />
        <meshBasicMaterial color="#fbbf24" />
      </mesh>
      <mesh position={[0, 0.01, N / 2 + 1.35]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.3, 0.8]} />
        <meshBasicMaterial color="#fbbf24" />
      </mesh>
      <OrbitControls makeDefault enablePan={false} minDistance={5} maxDistance={20} target={[0, 1.5, 0]} />
    </>
  )
}

export function VistasPage() {
  const [pid, setPid] = useState(PRESETS[0].id)
  const [v, setV] = useState<Vox>(() => new Set(PRESETS[0].v))
  const [hist, setHist] = useState<Vox[]>([])
  const [mode, setMode] = useState<'agregar' | 'quitar'>('agregar')
  const [hide, setHide] = useState(false)
  const [cam, setCam] = useState<Cam>('iso')
  const [nonce, setNonce] = useState(0)

  const change = (next: Vox) => {
    setHist((h) => [...h.slice(-30), v])
    setV(next)
    setPid('')
  }
  const add = (r: number, c: number, z: number) => {
    if (r < 0 || c < 0 || z < 0 || r >= N || c >= N || z >= N || v.has(key(r, c, z))) return
    const n = new Set(v)
    n.add(key(r, c, z))
    change(n)
  }
  const remove = (kk: string) => {
    if (v.size <= 1) return
    const n = new Set(v)
    n.delete(kk)
    change(n)
  }
  const pick = (id: string) => {
    const p = PRESETS.find((x) => x.id === id)
    if (!p) return
    setHist((h) => [...h.slice(-30), v])
    setV(new Set(p.v))
    setPid(id)
  }
  const undo = () => {
    const prev = hist[hist.length - 1]
    if (!prev) return
    setHist(hist.slice(0, -1))
    setV(prev)
    setPid('')
  }
  const goCam = (c: Cam) => {
    setCam(c)
    setNonce((x) => x + 1)
  }

  return (
    <div className="page">
      <h1>
        Vistas <span className="accent">ISO E</span>
      </h1>
      <p className="lead">
        Elegí una pieza o armá la tuya con cubos: girala con el mouse (o el dedo), agregá y sacá cubos para hacerle huecos, túneles y voladizos,
        y mirá cómo quedan el alzado, la planta y el perfil izquierdo según el método europeo (IRAM 4501).
      </p>
      <div className="row wrap">
        <select className="input" value={pid} onChange={(e) => pick(e.target.value)} aria-label="Pieza">
          {pid === '' && <option value="">Pieza propia</option>}
          {PRESETS.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
        <Segmented<'agregar' | 'quitar'>
          value={mode}
          onChange={setMode}
          options={[
            { value: 'agregar', label: '➕ Agregar cubos' },
            { value: 'quitar', label: '➖ Sacar cubos (huecos)' },
          ]}
        />
        <button type="button" className="btn" onClick={undo} disabled={!hist.length}>
          ↶ Deshacer
        </button>
        <button type="button" className="btn" onClick={() => change(new Set([key(Math.floor(N / 2), Math.floor(N / 2), 0)]))}>
          Empezar de cero
        </button>
        <Toggle label="Ocultar las vistas (para practicar)" value={hide} onChange={setHide} />
      </div>
      <div className="d2-vistas">
        <div className="card d2-3d">
          <div className="d2-3d-cams">
            <Segmented<Cam>
              value={cam}
              onChange={goCam}
              options={[
                { value: 'iso', label: 'Perspectiva' },
                { value: 'frente', label: 'De frente' },
                { value: 'arriba', label: 'De arriba' },
                { value: 'izquierda', label: 'Desde la izquierda' },
              ]}
            />
          </div>
          <div className="d2-3d-canvas">
            <ErrorBoundary fallback={() => <p className="hint">Esta computadora no pudo abrir la vista 3D.</p>}>
              <Canvas camera={{ position: CAMS.iso, fov: 40 }} dpr={[1, 2]}>
                <CameraRig cam={cam} nonce={nonce} />
                <Scene v={v} mode={mode} onAdd={add} onRemove={remove} />
              </Canvas>
            </ErrorBoundary>
          </div>
          <p className="hint">
            {mode === 'agregar'
              ? 'Tocá una cara de un cubo para pegarle otro de ese lado, o una casilla del piso para empezar una pila. Arrastrá para girar y usá la rueda para acercar.'
              : 'Tocá un cubo para sacarlo. Así se hacen huecos, ranuras y túneles. Arrastrá para girar.'}{' '}
            La flecha amarilla del piso marca el frente: desde ahí se mira el alzado. Máximo {N} × {N} × {N} cubos.
          </p>
        </div>
        <div className="card">
          <VoxLayout v={v} hide={hide} />
          <p className="hint">Línea gruesa: arista visible. Línea de trazos: arista oculta (un hueco o un escalón que queda detrás).</p>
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
          <li>Lo que no se ve desde ese lado (un hueco interior, un escalón de atrás) se dibuja con línea de trazos.</li>
        </ul>
      </div>
    </div>
  )
}
