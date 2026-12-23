import { Suspense, useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import * as THREE from 'three'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { ContactShadows, OrbitControls } from '@react-three/drei'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import { LocalEnvironment, hasWebGL } from '../three/Viewer'
import { PartsContext, type PartsState } from '../three/Part'
import { HtmlLayerContext } from '../three/Label'
import { Preparar } from '../three/Preparar'
import { ErrorBoundary } from '../components/ErrorBoundary'
import { ENV_BG, Environment, type EnvName } from './environments'

export type ViewName = 'iso' | 'top' | 'front' | 'side' | 'fit'

/** Pedido de cámara: cambia `n` cada vez que se pide (aunque sea la misma vista o la misma parte). */
export interface CameraRequest {
  view?: ViewName
  part?: string | null
  n: number
}

const DIRS: Record<Exclude<ViewName, 'fit'>, THREE.Vector3> = {
  iso: new THREE.Vector3(0.75, 0.95, 1.1).normalize(),
  top: new THREE.Vector3(0, 1, 0.0001).normalize(),
  front: new THREE.Vector3(0, 0.38, 1).normalize(),
  side: new THREE.Vector3(1, 0.38, 0).normalize(),
}

/* ------------------------------------------------------------------ apoyar el modelo sobre la mesa */

/** Caja de un modelo, sin contar lo marcado con `userData.noBounds` (lámparas, rayos de luz…). */
function measure(root: THREE.Object3D): THREE.Box3 {
  const box = new THREE.Box3()
  const tmp = new THREE.Box3()
  const visit = (o: THREE.Object3D) => {
    if (o.userData?.noBounds || !o.visible) return
    const m = o as THREE.Mesh | THREE.InstancedMesh
    if ((m as THREE.Mesh).isMesh && m.geometry) {
      if ((m as THREE.InstancedMesh).isInstancedMesh) {
        const im = m as THREE.InstancedMesh
        if (im.count > 0) {
          im.computeBoundingBox()
          if (im.boundingBox) tmp.copy(im.boundingBox).applyMatrix4(im.matrixWorld)
          else tmp.makeEmpty()
        } else tmp.makeEmpty()
      } else {
        if (!m.geometry.boundingBox) m.geometry.computeBoundingBox()
        tmp.copy(m.geometry.boundingBox!).applyMatrix4(m.matrixWorld)
      }
      const ok = [tmp.min.x, tmp.min.y, tmp.min.z, tmp.max.x, tmp.max.y, tmp.max.z].every(Number.isFinite)
      if (ok && !tmp.isEmpty()) box.union(tmp)
      else if (!tmp.isEmpty()) console.warn('[lab] caja inválida en', o.name || o.type, tmp)
    }
    o.children.forEach(visit)
  }
  visit(root)
  return box
}

/** Todas las piezas hacen y reciben sombra (menos lo transparente): es lo que más "asienta" al modelo en la mesa. */
function shade(root: THREE.Object3D) {
  root.traverse((o) => {
    const m = o as THREE.Mesh
    if (!m.isMesh || m.userData.shaded) return
    m.userData.shaded = true
    const mat = (Array.isArray(m.material) ? m.material[0] : m.material) as THREE.Material & { transmission?: number }
    const solid = !mat.transparent && !mat.transmission && !(mat as unknown as THREE.MeshBasicMaterial).isMeshBasicMaterial
    m.castShadow = solid
    m.receiveShadow = solid
  })
}

/** Centra el modelo y lo apoya sobre la plancha. Informa su tamaño para encuadrar la cámara. */
function Grounded({ children, onBox, k, explode, onExplode }: { children: ReactNode; onBox: (b: THREE.Box3) => void; k: string; explode: number; onExplode: (b: THREE.Box3) => void }) {
  const ref = useRef<THREE.Group>(null)
  const inner = useRef<THREE.Group>(null)
  const frames = useRef(0)
  const invalidate = useThree((s) => s.invalidate)
  const last = useRef<THREE.Box3 | null>(null)
  const place = (force = false) => {
    const g = inner.current
    const outer = ref.current
    if (!g || !outer) return
    shade(g)
    const prevPos = outer.position.clone()
    outer.position.set(0, 0, 0)
    outer.updateMatrixWorld(true)
    const box = measure(g)
    if (box.isEmpty() || !Number.isFinite(box.min.y)) {
      outer.position.copy(prevPos)
      outer.updateMatrixWorld(true)
      return
    }
    // sólo se vuelve a encuadrar si el modelo cambió de tamaño de verdad (terminó de cargarse, por ejemplo)
    const size = box.getSize(new THREE.Vector3()).length()
    const prev = last.current?.getSize(new THREE.Vector3()).length() ?? 0
    const c = box.getCenter(new THREE.Vector3())
    outer.position.set(-c.x, -box.min.y, -c.z)
    outer.updateMatrixWorld(true)
    if (force || Math.abs(size - prev) > prev * 0.03) {
      last.current = box
      onBox(measure(g))
    }
  }
  useLayoutEffect(() => {
    frames.current = 0
    last.current = null
    place(true)
    invalidate()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [k])
  // algunos modelos terminan de armarse en los primeros cuadros o segundos (instancias, texturas, partes que
  // se descargan aparte): se vuelve a medir durante un rato
  useFrame(() => {
    if (frames.current > 150) return
    frames.current++
    if (frames.current === 3 || frames.current % 15 === 0) place()
    invalidate()
  })
  // al despiezar, las partes que bajan se hundían en la mesa: se levanta todo el modelo para que se vean
  const hasta = useRef(0)
  const antes = useRef(explode)
  useEffect(() => {
    if (antes.current === explode) return
    antes.current = explode
    hasta.current = performance.now() + 900
    invalidate()
  }, [explode, invalidate])
  useFrame(() => {
    if (!hasta.current || !ref.current || !inner.current) return
    ref.current.updateMatrixWorld(true)
    const b = measure(inner.current)
    if (!b.isEmpty() && Number.isFinite(b.min.y)) ref.current.position.y -= b.min.y
    if (performance.now() > hasta.current) {
      hasta.current = 0
      ref.current.updateMatrixWorld(true)
      onExplode(measure(inner.current))
    }
    invalidate()
  })
  return (
    <Preparar k={k}>
      <group ref={ref}>
        <group ref={inner}>{children}</group>
      </group>
    </Preparar>
  )
}

/* ------------------------------------------------------------------ cámara que vuela */

/** Distancia justa para que las ocho esquinas de la caja entren en el visor mirando desde `dir`. */
function boxDistance(b: THREE.Box3, center: THREE.Vector3, dir: THREE.Vector3, fov: number, aspect: number) {
  const right = new THREE.Vector3(0, 1, 0).cross(dir).normalize()
  const up = dir.clone().cross(right).normalize()
  const ty = Math.tan(fov / 2)
  const c = new THREE.Vector3()
  let d = 0
  for (let i = 0; i < 8; i++) {
    c.set(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).sub(center)
    d = Math.max(d, c.dot(dir) + Math.abs(c.dot(right)) / (ty * aspect), c.dot(dir) + Math.abs(c.dot(up)) / ty)
  }
  return d * 1.08
}

function CameraRig({
  request,
  box,
  registry,
}: {
  request: CameraRequest
  box: RefObject<THREE.Box3 | null>
  registry: RefObject<Map<string, THREE.Group>>
}) {
  const { camera, controls, invalidate } = useThree() as unknown as {
    camera: THREE.PerspectiveCamera
    controls: OrbitControlsImpl | null
    invalidate: () => void
  }
  const goal = useRef<{ pos: THREE.Vector3; target: THREE.Vector3 } | null>(null)
  const born = useRef(0)

  useEffect(() => {
    const b = box.current
    if (!b || !controls) return
    if (!born.current) born.current = performance.now()
    const fov = (camera.fov * Math.PI) / 180
    // el lado más angosto del visor manda (en pantallas angostas se aleja más)
    const aspect = Math.min(camera.aspect, 1)
    const fit = (sphereR: number) => (sphereR / Math.sin(Math.atan(Math.tan(fov / 2) * aspect))) * 1.18
    if (request.part) {
      const g = registry.current.get(request.part)
      if (!g) return
      const pb = new THREE.Box3().setFromObject(g)
      if (pb.isEmpty()) return
      const center = pb.getCenter(new THREE.Vector3())
      const r = Math.max(pb.getBoundingSphere(new THREE.Sphere()).radius, 0.35)
      // se mantiene el ángulo actual, pero siempre mirando un poco desde arriba
      const dir = camera.position.clone().sub(controls.target).normalize()
      if (dir.y < 0.45) dir.setY(0.45).normalize()
      goal.current = { pos: center.clone().addScaledVector(dir, Math.max(fit(r) * 1.25, 1.4)), target: center }
    } else {
      const sphere = b.getBoundingSphere(new THREE.Sphere())
      // se mira un poco por encima del centro: así el modelo queda más abajo y la barra de botones no lo tapa
      const center = sphere.center.clone().add(new THREE.Vector3(0, sphere.radius * 0.1, 0))
      const v = request.view ?? 'iso'
      const dir = v === 'fit' ? camera.position.clone().sub(controls.target).normalize() : DIRS[v].clone()
      goal.current = { pos: center.clone().addScaledVector(dir, Math.min(boxDistance(b, center, dir, fov, camera.aspect), fit(sphere.radius) * 1.08)), target: center }
      // al abrir la página el modelo aparece ya encuadrado; después la cámara viaja suave
      if (performance.now() - born.current < 4000) {
        controls.target.copy(goal.current.target)
        camera.position.copy(goal.current.pos)
        controls.update()
      }
    }
    invalidate()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [request.n, controls])

  // si el usuario agarra la cámara, se cancela el vuelo
  useEffect(() => {
    if (!controls) return
    const stop = () => (goal.current = null)
    controls.addEventListener('start', stop)
    return () => controls.removeEventListener('start', stop)
  }, [controls])

  useFrame((_, dt) => {
    const g = goal.current
    if (!g || !controls) return
    const k = 1 - Math.exp(-dt * 6)
    camera.position.lerp(g.pos, k)
    controls.target.lerp(g.target, k)
    controls.update()
    if (camera.position.distanceTo(g.pos) < 0.005 && controls.target.distanceTo(g.target) < 0.005) goal.current = null
    invalidate()
  })
  return null
}

/* ------------------------------------------------------------------ escena */

export interface LabSceneProps {
  /** dónde se apoyan los modelos (plancha de electrónica, taller, cabina de soldadura…) */
  environment?: EnvName
  children: ReactNode
  /** cambia al cambiar de componente: vuelve a apoyar y encuadrar */
  modelKey: string
  parts: Partial<PartsState>
  camera: CameraRequest
  /** se dibuja junto al modelo (mismo sistema de coordenadas), por ejemplo los pines resaltados */
  overlay?: ReactNode
  onBackgroundClick?: () => void
  /** 'wall': la pared del fondo se pone justo detrás del modelo (tableros colgados) */
  mount?: 'wall'
}

export function LabScene({ children, modelKey, parts, camera, overlay, onBackgroundClick, environment = 'electronica', mount }: LabSceneProps) {
  const [size, setSize] = useState(4)
  const [wall, setWall] = useState<{ back: number; left: number } | null>(null)
  const layer = useRef<HTMLDivElement>(null)
  const registry = useRef(new Map<string, THREE.Group>())
  const box = useRef<THREE.Box3 | null>(null)
  const register = useRef((id: string, g: THREE.Group | null) => {
    if (g) registry.current.set(id, g)
    else registry.current.delete(id)
  }).current
  const [first, setFirst] = useStateN()
  const [fitAt, setFitAt] = useState(-1)

  const ctx: PartsState = { explode: 0, labels: false, hidden: {}, selected: null, names: {}, ...parts, register }

  if (!hasWebGL()) return <div className="no-webgl">No se pudo mostrar el 3D en esta computadora.</div>

  return (
    <div className="labx-canvas">
      <div ref={layer} className="html-layer" />
      <ErrorBoundary fallback={(err) => <div className="no-webgl">No se pudo mostrar el 3D: {err.message}</div>}>
        <Canvas
          shadows="percentage"
          frameloop="demand"
          dpr={[1, 2]}
          camera={{ position: [8, 9, 11], fov: 35, near: 0.05, far: 400 }}
          gl={{ antialias: true, powerPreference: 'high-performance', toneMappingExposure: 0.95 }}
          onPointerMissed={onBackgroundClick}
        >
          <color attach="background" args={[ENV_BG[environment]]} />
          <fog attach="fog" args={[ENV_BG[environment], size * 14, size * 45]} />
          <LocalEnvironment />
          <hemisphereLight args={['#f4f7ff', '#4a4238', 0.22]} />
          <SunLight size={size} />
          <ShadowGuard />
          <directionalLight position={[-8, 6, -6]} intensity={0.35} color="#a9c4ff" />
          <Preparar k={environment}>
            <Environment name={environment} size={size} wall={mount === 'wall' ? wall : null} />
          </Preparar>
          <WakeFor deps={[modelKey, size, environment]} ms={3000} />
          <Suspense fallback={null}>
            <HtmlLayerContext.Provider value={layer}>
              <PartsContext.Provider value={ctx}>
                <Grounded
                  k={modelKey}
                  explode={ctx.explode}
                  onExplode={(b) => {
                    // se aleja (o se acerca) lo justo, sin cambiar el ángulo de la cámara
                    box.current = b
                    setFitAt(camera.n)
                    setFirst()
                  }}
                  onBox={(b) => {
                    box.current = b
                    const r = b.getBoundingSphere(new THREE.Sphere()).radius
                    if (Number.isFinite(r) && Math.abs(r - size) > 0.05) setSize(r)
                    if (mount === 'wall' && Number.isFinite(b.min.z)) setWall((w) => (w && Math.abs(w.back - b.min.z) < 0.01 && Math.abs(w.left - b.min.x) < 0.01 ? w : { back: b.min.z, left: b.min.x }))
                    setFirst()
                  }}
                >
                  {children}
                  {overlay}
                </Grounded>
              </PartsContext.Provider>
            </HtmlLayerContext.Provider>
            <ContactShadows position={[0, 0.003, 0]} opacity={0.5} scale={size * 7} blur={2.2} far={size * 1.2} resolution={1024} />
          </Suspense>
          <OrbitControls makeDefault enableDamping dampingFactor={0.12} minDistance={size * 0.04} maxDistance={size * 12} maxPolarAngle={Math.PI / 2 - 0.03} />
          <CameraRig request={{ ...(fitAt === camera.n ? { view: 'fit' as const } : camera), n: camera.n * 1000 + first }} box={box} registry={registry} />
        </Canvas>
      </ErrorBoundary>
    </div>
  )
}

/**
 * El visor dibuja sólo cuando algo cambia. Después de cambiar de modelo o de entorno se sigue dibujando un rato,
 * para que terminen de aparecer las texturas, las sombras y las piezas que se arman en los primeros cuadros.
 */
function WakeFor({ deps, ms }: { deps: unknown[]; ms: number }) {
  const invalidate = useThree((s) => s.invalidate)
  const until = useRef(0)
  useEffect(() => {
    until.current = performance.now() + ms
    invalidate()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
  useFrame(() => {
    if (performance.now() < until.current) invalidate()
  })
  return null
}

/** Luz principal con la sombra ajustada al tamaño del modelo (un torno y un LED no miden lo mismo). */
function SunLight({ size }: { size: number }) {
  const ref = useRef<THREE.DirectionalLight>(null)
  useLayoutEffect(() => {
    const l = ref.current
    if (!l) return
    const s = size * 2.2
    l.position.set(size * 0.9, size * 2.4, size * 1.3)
    const cam = l.shadow.camera
    cam.left = -s
    cam.right = s
    cam.top = s
    cam.bottom = -s
    cam.near = size * 0.1
    cam.far = size * 8
    cam.updateProjectionMatrix()
    l.shadow.normalBias = size * 0.006
    l.shadow.needsUpdate = true
  }, [size])
  return <directionalLight ref={ref} intensity={2.1} color="#fff4e4" castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} shadow-radius={4} />
}

/**
 * En las computadoras lentas, mientras el modelo se mueve solo (un torno girando), la sombra se deja quieta:
 * dibujarla en cada cuadro casi duplica el trabajo.
 */
function ShadowGuard() {
  const gl = useThree((s) => s.gl)
  const m = useRef({ slow: 0, n: 0 })
  useFrame((_, dt) => {
    if (!gl.shadowMap.autoUpdate || dt > 0.5) return
    m.current.n++
    // los primeros cuadros siempre son lentos (se están cargando las texturas)
    if (m.current.n < 90) return
    m.current.slow = dt > 0.03 ? m.current.slow + 1 : Math.max(0, m.current.slow - 1)
    if (m.current.slow > 40) gl.shadowMap.autoUpdate = false
  })
  return null
}

/** Contador que se incrementa (para volver a encuadrar cuando el modelo ya se midió). */
function useStateN(): [number, () => void] {
  const [n, setN] = useState(0)
  return [n, () => setN((x) => x + 1)]
}
