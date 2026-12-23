import { Suspense, useEffect, useRef, useState, type ReactNode } from 'react'
import * as THREE from 'three'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { AdaptiveDpr, ContactShadows, OrbitControls } from '@react-three/drei'
import { useKeepRendering } from './keepRendering'
import { PartsContext, type PartsState, type Vec3 } from './Part'
import { HtmlLayerContext } from './Label'
import { Preparar } from './Preparar'
import { ErrorBoundary } from '../components/ErrorBoundary'

/**
 * El "cuarto" que se refleja en los modelos: techo con tubos de luz largos, un ventanal a un costado, paredes
 * claras y piso oscuro. Las franjas de luz son las que dibujan los brillos en los metales y en la pintura.
 */
function estudio() {
  const scene = new THREE.Scene()
  const add = (w: number, h: number, d: number, x: number, y: number, z: number, color: string, k = 1, side: THREE.Side = THREE.FrontSide) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), side }))
    m.position.set(x, y, z)
    scene.add(m)
  }
  add(24, 0.1, 24, 0, -4, 0, '#8b8781', 1.15) // piso
  add(24, 0.1, 24, 0, 8, 0, '#cfd4da', 0.55) // techo
  add(24, 12, 24, 0, 2, 0, '#9aa1a9', 0.85, THREE.BackSide) // paredes
  for (const z of [-6, 0, 6]) add(16, 0.1, 0.9, 0, 7.6, z, '#ffffff', 11) // tubos del techo
  add(0.1, 5, 9, 11.6, 3, 2, '#dcebff', 5) // ventanal
  add(7, 3, 0.1, -4, 3.5, 11.6, '#fff1dc', 3) // pantalla de luz suave atrás de la cámara
  // sombras del cuarto: sin algo oscuro para reflejar, el metal parece plástico
  add(3, 7, 1, -9, -0.5, -8, '#1c1f24')
  add(5, 3, 1, 6, -2, -10, '#23272d')
  add(1, 5, 5, -10.5, -1, 5, '#1c1f24')
  return scene
}

/** Entorno de iluminación generado localmente (sin descargar HDRIs): hace que los metales se vean reales. */
export function LocalEnvironment() {
  const { gl, scene } = useThree()
  useEffect(() => {
    let env: THREE.Texture | null = null
    const pmrem = new THREE.PMREMGenerator(gl)
    try {
      const room = estudio()
      env = pmrem.fromScene(room, 0.02).texture
      room.traverse((o) => {
        const m = o as THREE.Mesh
        if (!m.isMesh) return
        m.geometry.dispose()
        ;(m.material as THREE.Material).dispose()
      })
      scene.environment = env
      scene.environmentIntensity = 0.8
    } catch {
      // algunas placas de video viejas no lo soportan: se ve igual, con menos reflejos
    }
    return () => {
      scene.environment = null
      env?.dispose()
      pmrem.dispose()
    }
  }, [gl, scene])
  return null
}

/** Avisa si el navegador pierde el contexto 3D (pasa en algunas computadoras con poca memoria de video). */
function ContextWatcher({ onLost }: { onLost: () => void }) {
  const { gl } = useThree()
  useEffect(() => {
    const el = gl.domElement
    const h = (e: Event) => {
      e.preventDefault()
      onLost()
    }
    el.addEventListener('webglcontextlost', h)
    return () => el.removeEventListener('webglcontextlost', h)
  }, [gl, onLost])
  return null
}

/**
 * Después de cada cambio (girar con el mouse, mover un control, despiezar) se sigue dibujando un rato para
 * que terminen las transiciones suaves; después el visor queda quieto sin gastar nada.
 */
function Settle({ until, onReady }: { until: React.RefObject<number>; onReady: (invalidate: () => void) => void }) {
  const invalidate = useThree((s) => s.invalidate)
  useEffect(() => onReady(invalidate), [invalidate, onReady])
  useFrame(() => {
    if (performance.now() < until.current) invalidate()
  })
  return null
}

/**
 * Libera de la memoria de video las formas (geometrías) que ya no están en la escena: cuando un modelo
 * cambia (mover un carro del torno, cambiar un valor) se crean formas nuevas y las viejas quedaban ocupando
 * memoria. Si alguna se vuelve a usar, three.js la carga de nuevo sola.
 */
function GeometryCollector() {
  const scene = useThree((s) => s.scene)
  const known = useRef(new Set<THREE.BufferGeometry>())
  const collect = (into: Set<THREE.BufferGeometry>) =>
    scene.traverse((o) => {
      const g = (o as THREE.Mesh).geometry
      if (g && (g as THREE.BufferGeometry).isBufferGeometry) into.add(g)
    })
  // en cada cuadro dibujado se anotan las formas que se usaron (aunque duren muy poco)
  useFrame(() => collect(known.current))
  useEffect(() => {
    const id = window.setInterval(() => {
      const used = new Set<THREE.BufferGeometry>()
      collect(used)
      known.current.forEach((g) => {
        if (!used.has(g)) g.dispose()
      })
      known.current = used
    }, 4000)
    return () => window.clearInterval(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scene])
  return null
}

/** Rotación automática: necesita dibujar todo el tiempo mientras está activa. */
function KeepAlive({ active }: { active: boolean }) {
  useKeepRendering(active)
  return null
}

/** ¿Se ve el visor en pantalla? (si no, no se dibuja nada) */
function useOnScreen(ref: React.RefObject<HTMLElement | null>) {
  const [on, setOn] = useState(true)
  useEffect(() => {
    const el = ref.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver(([e]) => setOn(e.isIntersecting), { rootMargin: '100px' })
    io.observe(el)
    return () => io.disconnect()
  }, [ref])
  return on
}

/**
 * Las cámaras de cada modelo están pensadas para el visor ancho de la computadora. En una pantalla angosta
 * (celular parado) se ve mucho menos a los costados, así que la cámara se aleja lo justo para que entre todo.
 */
const DESIGN_ASPECT = 1.45
function AspectFit({ camera, target }: { camera: Vec3; target: Vec3 }) {
  const width = useThree((s) => s.size.width)
  const height = useThree((s) => s.size.height)
  const cam = useThree((s) => s.camera)
  const invalidate = useThree((s) => s.invalidate)
  useEffect(() => {
    if (!width || !height) return
    const k = Math.min(Math.max(DESIGN_ASPECT / (width / height), 1), 1.9)
    const t = new THREE.Vector3(...target)
    cam.position.copy(new THREE.Vector3(...camera).sub(t).multiplyScalar(k).add(t))
    cam.updateMatrixWorld()
    invalidate()
    // sólo cuando cambia el ancho (al rotar el teléfono), no al girar el modelo
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [width])
  return null
}

const reducedMotion =typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches

let webglSupport: boolean | null = null
export function hasWebGL(): boolean {
  if (webglSupport !== null) return webglSupport
  try {
    const c = document.createElement('canvas')
    const ctx = c.getContext('webgl2') ?? c.getContext('webgl')
    webglSupport = !!ctx
    ;(ctx as WebGLRenderingContext | null)?.getExtension('WEBGL_lose_context')?.loseContext()
  } catch {
    webglSupport = false
  }
  return webglSupport
}

function NoWebGL({ reason, onRetry }: { reason?: string; onRetry?: () => void }) {
  return (
    <div className="no-webgl">
      <strong>No se pudo mostrar el modelo 3D en esta computadora.</strong>
      <span>
        Probá con Chrome, Edge o Firefox actualizados y revisá que esté activada la{' '}
        <em>aceleración por hardware</em> (Configuración → Sistema). El resto de la página funciona igual.
      </span>
      {reason && <code>{reason}</code>}
      {onRetry && (
        <button type="button" className="btn small primary" onClick={onRetry}>
          Reintentar
        </button>
      )}
    </div>
  )
}

interface ViewerProps {
  children: ReactNode
  camera?: Vec3
  target?: Vec3
  parts?: Partial<PartsState>
  autoRotate?: boolean
  shadowY?: number
  className?: string
  onBackgroundClick?: () => void
}

export function Viewer({
  children,
  camera = [4, 3, 5],
  target = [0, 0, 0],
  parts,
  autoRotate = false,
  shadowY = -1.5,
  className = 'viewer',
  onBackgroundClick,
}: ViewerProps) {
  const ctx: PartsState = {
    explode: 0,
    labels: false,
    hidden: {},
    selected: null,
    names: {},
    ...parts,
  }
  const layer = useRef<HTMLDivElement>(null)
  const box = useRef<HTMLDivElement>(null)
  const [attempt, setAttempt] = useState(0)
  const [lost, setLost] = useState(false)
  const onScreen = useOnScreen(box)
  const spin = autoRotate && !reducedMotion

  // dibujar a demanda: cada cambio "despierta" al visor por unos segundos
  const until = useRef(0)
  const invalidateRef = useRef<(() => void) | null>(null)
  const wake = (ms = 2500) => {
    until.current = Math.max(until.current, performance.now() + ms)
    invalidateRef.current?.()
  }
  const onReady = useRef((inv: () => void) => {
    invalidateRef.current = inv
    inv()
  }).current
  // cualquier cambio de lo que se muestra (parámetros, despiece, piezas ocultas…) vuelve a dibujar
  useEffect(() => {
    until.current = Math.max(until.current, performance.now() + 2500)
    invalidateRef.current?.()
  })

  if (!hasWebGL()) {
    return (
      <div className={className}>
        <NoWebGL />
      </div>
    )
  }

  return (
    <div className={className} ref={box} onPointerDown={() => wake()} onPointerMove={(e) => e.buttons && wake()} onWheel={() => wake()}>
      <div ref={layer} className="html-layer" />
      {lost ? (
        <NoWebGL
          reason="Se perdió el contexto 3D."
          onRetry={() => {
            setLost(false)
            setAttempt((a) => a + 1)
          }}
        />
      ) : (
        <ErrorBoundary
          key={attempt}
          fallback={(err, retry) => (
            <NoWebGL
              reason={err.message}
              onRetry={() => {
                retry()
                setAttempt((a) => a + 1)
              }}
            />
          )}
        >
          <Canvas
            frameloop={onScreen ? 'demand' : 'never'}
            performance={{ min: 0.75 }}
            camera={{ position: camera, fov: 40, near: 0.05, far: 200 }}
            dpr={[1, 1.5]}
            onPointerMissed={onBackgroundClick}
            gl={{ antialias: true, preserveDrawingBuffer: false, powerPreference: 'default' }}
          >
            <color attach="background" args={['#10151f']} />
            <ContextWatcher onLost={() => setLost(true)} />
            <AspectFit camera={camera} target={target} />
            <Settle until={until} onReady={onReady} />
            <GeometryCollector />
            <KeepAlive active={spin} />
            <AdaptiveDpr />
            <LocalEnvironment />
            <hemisphereLight args={['#ffffff', '#39404c', 0.35]} />
            <directionalLight position={[5, 8, 5]} intensity={2} color="#fff6ea" />
            <directionalLight position={[-6, 4, -4]} intensity={0.7} color="#a9c4ff" />
            <directionalLight position={[0, 3, 8]} intensity={0.35} />
            <Suspense fallback={null}>
              <HtmlLayerContext.Provider value={layer}>
                <PartsContext.Provider value={ctx}>
                  <Preparar>{children}</Preparar>
                </PartsContext.Provider>
              </HtmlLayerContext.Provider>
              <ContactShadows position={[0, shadowY, 0]} opacity={0.55} scale={20} blur={2.4} far={6} />
            </Suspense>
            <OrbitControls
              makeDefault
              regress
              target={target}
              enableDamping
              autoRotate={spin}
              autoRotateSpeed={1.5}
              minDistance={0.5}
              maxDistance={60}
            />
          </Canvas>
        </ErrorBoundary>
      )}
    </div>
  )
}
