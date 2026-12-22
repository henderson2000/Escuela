import { memo, useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import { LocalEnvironment } from '../three/Viewer'
import { CHUCK_R, MATERIALS, N, STEP, STOCK_L, STOCK_R, TOOL_W, type Axis, type LatheSim } from './engine'

const S = 0.01 // milímetros → unidades de la escena
const GREEN = '#4c6b5c'
const DARK = '#2b3138'

export type CamView = 'operador' | 'arriba' | 'detalle'

const VIEWS: Record<CamView, { pos: [number, number, number]; target: [number, number, number] }> = {
  operador: { pos: [95, 225, 455], target: [70, -42, 20] },
  arriba: { pos: [60, 620, 60], target: [60, 0, 20] },
  detalle: { pos: [55, 165, 75], target: [0, 0, 0] }, // se corre a la herramienta
}

/** perfil de la pieza para LatheGeometry: (radio, x) — sólo los puntos donde cambia el radio */
function buildProfile(sim: LatheSim) {
  const pts: THREE.Vector2[] = []
  const fin: number[] = []
  const push = (r: number, x: number, f: number) => {
    const last = pts[pts.length - 1]
    if (last && Math.abs(last.x - r) < 1e-4 && Math.abs(last.y - x) < 1e-4) return
    pts.push(new THREE.Vector2(r, x))
    fin.push(f)
  }
  push(0, -30, 0)
  push(STOCK_R, -30, 0)
  push(STOCK_R, 0, 0)
  let lastR = sim.r[0]
  let lastF = sim.finish[0]
  push(lastR, 0, lastF)
  let end = 0
  for (let i = 1; i < N; i++) {
    const r = sim.r[i]
    const f = sim.finish[i]
    const x = i * STEP
    if (r <= 0.001 && lastR <= 0.001) continue
    if (Math.abs(r - lastR) > 0.002 || f !== lastF) {
      push(lastR, x, lastF)
      push(r, x, f)
      lastR = r
      lastF = f
    }
    if (r > 0.001) end = x
  }
  if (lastR > 0.001) push(lastR, Math.min(STOCK_L, end + STEP * 0), lastF)
  push(0, Math.max(end, 0.01), lastF)
  return { pts, fin }
}

const SEG = 48
const MAX_PTS = 2 * N + 12
const COS = Array.from({ length: SEG + 1 }, (_, j) => Math.cos((j / SEG) * 2 * Math.PI))
const SIN = Array.from({ length: SEG + 1 }, (_, j) => Math.sin((j / SEG) * 2 * Math.PI))

/**
 * La pieza se dibuja siempre sobre los mismos buffers: cada tramo del perfil son dos aros de vértices. Al cortar
 * sólo se reescribe lo que se usa, sin crear geometrías nuevas (en las compus lentas eso trababa la imagen).
 */
function Workpiece({ sim }: { sim: LatheSim }) {
  const spin = useRef<THREE.Group>(null)
  const ver = useRef(-1)
  const geom = useMemo(() => {
    const g = new THREE.BufferGeometry()
    const verts = 2 * MAX_PTS * (SEG + 1)
    for (const name of ['position', 'normal', 'color']) {
      const at = new THREE.BufferAttribute(new Float32Array(verts * 3), 3)
      at.setUsage(THREE.DynamicDrawUsage)
      g.setAttribute(name, at)
    }
    const idx = new Uint32Array(MAX_PTS * SEG * 6)
    let k = 0
    for (let s = 0; s < MAX_PTS; s++)
      for (let j = 0; j < SEG; j++) {
        const a = 2 * s * (SEG + 1) + j
        const b = a + SEG + 1
        idx[k++] = a
        idx[k++] = a + 1
        idx[k++] = b
        idx[k++] = b
        idx[k++] = a + 1
        idx[k++] = b + 1
      }
    g.setIndex(new THREE.BufferAttribute(idx, 1))
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(STOCK_L / 2, 0, 0), STOCK_L)
    return g
  }, [])
  useEffect(() => () => geom.dispose(), [geom])

  useFrame(() => {
    if (spin.current) {
      spin.current.rotation.x = sim.angle
      spin.current.visible = !sim.thrown
    }
    if (ver.current === sim.version) return
    ver.current = sim.version
    const { pts, fin } = buildProfile(sim)
    const mat = MATERIALS[sim.material]
    const cut = new THREE.Color(mat.color)
    const rough = new THREE.Color(mat.color).lerp(new THREE.Color('#6b7280'), 0.35)
    const scale = new THREE.Color(mat.scale)
    const pos = geom.attributes.position as THREE.BufferAttribute
    const nor = geom.attributes.normal as THREE.BufferAttribute
    const col = geom.attributes.color as THREE.BufferAttribute
    const P = pos.array as Float32Array
    const Q = nor.array as Float32Array
    const C = col.array as Float32Array
    const segs = Math.min(MAX_PTS, pts.length - 1)
    let k = 0
    for (let s = 0; s < segs; s++) {
      const a = pts[s]
      const b = pts[s + 1]
      // pts guarda (radio, x): la normal del tramo apunta hacia afuera de la pieza
      const len = Math.hypot(b.x - a.x, b.y - a.y) || 1
      const nr = (b.y - a.y) / len
      const nx = -(b.x - a.x) / len
      const f = fin[s + 1] || fin[s]
      const c = f === 0 ? scale : f === 3 ? rough : cut
      for (const p of [a, b])
        for (let j = 0; j <= SEG; j++) {
          const m = f === 0 && j % 12 === 0 ? 0.7 : 1 // unas franjas para que se note el giro
          P[k] = p.y
          P[k + 1] = p.x * COS[j]
          P[k + 2] = p.x * SIN[j]
          Q[k] = nx
          Q[k + 1] = nr * COS[j]
          Q[k + 2] = nr * SIN[j]
          C[k] = c.r * m
          C[k + 1] = c.g * m
          C[k + 2] = c.b * m
          k += 3
        }
    }
    for (const at of [pos, nor, col]) {
      at.clearUpdateRanges()
      at.addUpdateRange(0, k)
      at.needsUpdate = true
    }
    geom.setDrawRange(0, segs * SEG * 6)
  })

  return (
    <group ref={spin}>
      <mesh geometry={geom} castShadow>
        <meshStandardMaterial vertexColors metalness={0.75} roughness={0.32} side={THREE.DoubleSide} />
      </mesh>
    </group>
  )
}

function Chuck({ sim }: { sim: LatheSim }) {
  const g = useRef<THREE.Group>(null)
  const key = useRef<THREE.Group>(null)
  const guard = useRef<THREE.Group>(null)
  useFrame(() => {
    if (g.current) g.current.rotation.x = sim.angle
    if (key.current) key.current.visible = sim.safety.llave
    if (guard.current) {
      const target = sim.safety.proteccion ? -0.5 : -2.6
      guard.current.rotation.x += (target - guard.current.rotation.x) * 0.15
    }
  })
  const jawR = (STOCK_R + CHUCK_R) / 2
  return (
    <group>
      <group ref={g}>
        {/* cuerpo del plato */}
        <mesh position={[-55, 0, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[80, 80, 50, 48]} />
          <meshStandardMaterial color="#8b939c" metalness={0.8} roughness={0.35} />
        </mesh>
        <mesh position={[-29, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[76, 80, 2, 48]} />
          <meshStandardMaterial color="#a8b0b8" metalness={0.8} roughness={0.3} />
        </mesh>
        {/* tres garras */}
        {[0, 1, 2].map((k) => {
          const a = (k * 2 * Math.PI) / 3
          return (
            <group key={k} rotation={[a, 0, 0]}>
              <mesh position={[-14, jawR, 0]} castShadow>
                <boxGeometry args={[30, CHUCK_R - STOCK_R, 18]} />
                <meshStandardMaterial color="#6c747d" metalness={0.8} roughness={0.4} />
              </mesh>
              {/* agujero de la llave */}
              <mesh position={[-55, 80, 0]}>
                <cylinderGeometry args={[6, 6, 2, 12]} />
                <meshStandardMaterial color="#1f2328" />
              </mesh>
            </group>
          )
        })}
        {/* llave del plato */}
        <group ref={key} rotation={[Math.PI / 3, 0, 0]}>
          <mesh position={[-55, 100, 0]}>
            <cylinderGeometry args={[5, 5, 50, 12]} />
            <meshStandardMaterial color="#c43c32" metalness={0.4} roughness={0.5} />
          </mesh>
          <mesh position={[-55, 125, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[5, 5, 80, 12]} />
            <meshStandardMaterial color="#c43c32" metalness={0.4} roughness={0.5} />
          </mesh>
        </group>
      </group>
      {/* protección del plato */}
      <group ref={guard} position={[-55, 0, 0]} rotation={[-2.6, 0, 0]}>
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[100, 100, 70, 32, 1, true, -Math.PI / 2, Math.PI]} />
          <meshStandardMaterial color="#f2c230" transparent opacity={0.45} side={THREE.DoubleSide} />
        </mesh>
      </group>
    </group>
  )
}

function Machine() {
  return (
    <group>
      {/* bancada */}
      <mesh position={[60, -175, -10]} receiveShadow castShadow>
        <boxGeometry args={[760, 70, 200]} />
        <meshStandardMaterial color={GREEN} roughness={0.7} />
      </mesh>
      {/* guías */}
      {[-60, 40].map((z) => (
        <mesh key={z} position={[60, -134, z]} receiveShadow>
          <boxGeometry args={[760, 12, 26]} />
          <meshStandardMaterial color="#9aa3ad" metalness={0.8} roughness={0.3} />
        </mesh>
      ))}
      {/* patas */}
      {[-280, 400].map((x) => (
        <mesh key={x} position={[x, -330, -10]}>
          <boxGeometry args={[110, 250, 220]} />
          <meshStandardMaterial color={GREEN} roughness={0.75} />
        </mesh>
      ))}
      {/* cabezal */}
      <mesh position={[-200, -10, -10]} castShadow receiveShadow>
        <boxGeometry args={[200, 260, 230]} />
        <meshStandardMaterial color={GREEN} roughness={0.65} />
      </mesh>
      <mesh position={[-90, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[40, 46, 20, 32]} />
        <meshStandardMaterial color="#7d868f" metalness={0.7} roughness={0.4} />
      </mesh>
      {/* contrapunta */}
      <group position={[380, 0, 0]}>
        <mesh position={[30, -40, -10]} castShadow>
          <boxGeometry args={[110, 160, 150]} />
          <meshStandardMaterial color={GREEN} roughness={0.65} />
        </mesh>
        <mesh position={[-40, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[18, 18, 60, 24]} />
          <meshStandardMaterial color="#9aa3ad" metalness={0.8} roughness={0.3} />
        </mesh>
        <mesh position={[-80, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <coneGeometry args={[14, 22, 24]} />
          <meshStandardMaterial color="#c5ccd3" metalness={0.85} roughness={0.25} />
        </mesh>
      </group>
    </group>
  )
}

/** corrimiento del charriot con el que arranca la máquina: ahí la torreta queda centrada sobre el carro */
const REST = 20

/** volante de la máquina: gira con el carro que mueve */
function HandWheel({ sim, axis, r }: { sim: LatheSim; axis: Axis; r: number }) {
  const g = useRef<THREE.Group>(null)
  useFrame(() => {
    if (g.current) g.current.rotation.z = (axis === 'r' ? 1 : -1) * sim.turns(axis) * 2 * Math.PI
  })
  return (
    <group ref={g}>
      <mesh>
        <torusGeometry args={[r, r * 0.12, 8, 28]} />
        <meshStandardMaterial color="#b9c0c7" metalness={0.8} roughness={0.3} />
      </mesh>
      <mesh>
        <boxGeometry args={[r * 2, r * 0.16, r * 0.14]} />
        <meshStandardMaterial color="#8b939c" metalness={0.8} roughness={0.35} />
      </mesh>
      <mesh position={[r, 0, r * 0.45]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[r * 0.14, r * 0.14, r * 0.8, 10]} />
        <meshStandardMaterial color="#15191e" roughness={0.5} />
      </mesh>
    </group>
  )
}

function Carriage({ sim }: { sim: LatheSim }) {
  const saddle = useRef<THREE.Group>(null)
  const cross = useRef<THREE.Group>(null)
  const top = useRef<THREE.Group>(null)
  const tip = useRef<THREE.MeshStandardMaterial>(null)
  useFrame(() => {
    if (saddle.current) saddle.current.position.x = sim.carX - REST
    if (cross.current) cross.current.position.z = sim.crossR
    if (top.current) top.current.position.set(sim.x - (sim.carX - REST), 0, sim.rad - sim.crossR)
    if (tip.current) {
      const h = sim.heat / 100
      tip.current.color.set(sim.broken ? '#3b3b3b' : '#d9dde2').lerp(new THREE.Color('#ff5a1f'), sim.broken ? 0 : h * 0.9)
      tip.current.emissive.set('#ff3300').multiplyScalar(sim.broken ? 0 : h * h * 0.8)
    }
  })
  return (
    <group ref={saddle}>
      {/* carro principal (sobre las guías) */}
      <mesh position={[40, -110, 30]} castShadow>
        <boxGeometry args={[140, 36, 250]} />
        <meshStandardMaterial color={GREEN} roughness={0.6} />
      </mesh>
      {/* delantal con volante */}
      <mesh position={[40, -170, 175]} castShadow>
        <boxGeometry args={[170, 110, 40]} />
        <meshStandardMaterial color={GREEN} roughness={0.6} />
      </mesh>
      <group position={[0, -170, 206]}>
        <HandWheel sim={sim} axis="x" r={34} />
      </group>
      <group ref={cross}>
        {/* carro transversal */}
        <mesh position={[20, -84, 70]} castShadow>
          <boxGeometry args={[100, 16, 150]} />
          <meshStandardMaterial color="#5c7a6b" roughness={0.55} />
        </mesh>
        <group position={[20, -86, 158]}>
          <HandWheel sim={sim} axis="r" r={20} />
        </group>
        <group ref={top}>
        {/* charriot: corre sobre el transversal, con su volante a la derecha */}
        <mesh position={[42, -68, 62]} castShadow>
          <boxGeometry args={[120, 16, 54]} />
          <meshStandardMaterial color="#6f8f7f" roughness={0.5} />
        </mesh>
        <group position={[112, -68, 62]} rotation={[0, Math.PI / 2, 0]}>
          <HandWheel sim={sim} axis="c" r={15} />
        </group>
        {/* torreta portaherramientas */}
        <mesh position={[22, -36, 62]} castShadow>
          <boxGeometry args={[58, 48, 58]} />
          <meshStandardMaterial color={DARK} metalness={0.5} roughness={0.5} />
        </mesh>
        <mesh position={[22, 8, 62]}>
          <cylinderGeometry args={[9, 9, 30, 12]} />
          <meshStandardMaterial color="#8b939c" metalness={0.8} roughness={0.3} />
        </mesh>
        {/* cuchilla: la punta queda en (x, 0, radio) */}
        <mesh position={[TOOL_W / 2 + 5, 0, 48]} castShadow>
          <boxGeometry args={[12, 12, 84]} />
          <meshStandardMaterial color="#aab1b8" metalness={0.85} roughness={0.25} />
        </mesh>
        <mesh position={[TOOL_W / 2 + 2, 0, 4]} rotation={[-Math.PI / 2, Math.PI / 4, 0]}>
          <coneGeometry args={[6, 8, 4]} />
          <meshStandardMaterial ref={tip} color="#d9dde2" metalness={0.85} roughness={0.25} />
        </mesh>
        </group>
      </group>
    </group>
  )
}

interface Chip {
  p: THREE.Vector3
  v: THREE.Vector3
  life: number
  rot: number
}
const MAX_CHIPS = 90

function Chips({ sim }: { sim: LatheSim }) {
  const inst = useRef<THREE.InstancedMesh>(null)
  const chips = useRef<Chip[]>([])
  const m = useMemo(() => new THREE.Matrix4(), [])
  const q = useMemo(() => new THREE.Quaternion(), [])
  const e = useMemo(() => new THREE.Euler(), [])
  const sc = useMemo(() => new THREE.Vector3(1, 1, 1), [])
  const color = useMemo(() => new THREE.Color(), [])
  useFrame((_, dt) => {
    const list = chips.current
    if (sim.cutting && sim.chips > 0 && list.length < MAX_CHIPS) {
      const k = Math.min(3, sim.chips)
      for (let i = 0; i < k; i++)
        list.push({
          p: new THREE.Vector3(sim.x, 2, sim.rad + 2),
          v: new THREE.Vector3((Math.random() - 0.3) * 80, 60 + Math.random() * 120, 60 + Math.random() * 80),
          life: 1.4,
          rot: Math.random() * 6,
        })
    }
    for (const c of list) {
      c.v.y -= 600 * dt
      c.p.addScaledVector(c.v, dt)
      if (c.p.y < -125) {
        c.p.y = -125
        c.v.set(0, 0, 0)
      }
      c.life -= dt * 0.25
      c.rot += dt * 8
    }
    chips.current = list.filter((c) => c.life > 0)
    const mesh = inst.current
    if (!mesh) return
    const hot = sim.material === 'acero' && sim.heat > 30
    chips.current.forEach((c, i) => {
      e.set(c.rot, c.rot * 0.7, 0)
      q.setFromEuler(e)
      m.compose(c.p, q, sc)
      mesh.setMatrixAt(i, m)
      color.set(hot ? '#3b4f9c' : MATERIALS[sim.material].color)
      mesh.setColorAt(i, color)
    })
    mesh.count = chips.current.length
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  })
  return (
    <instancedMesh ref={inst} args={[undefined, undefined, MAX_CHIPS]} frustumCulled={false}>
      <torusGeometry args={[3, 0.7, 4, 8, Math.PI * 1.4]} />
      <meshStandardMaterial metalness={0.8} roughness={0.3} />
    </instancedMesh>
  )
}

/** mide los cuadros por segundo y avisa si la computadora no llega */
function Quality({ onSlow }: { onSlow: () => void }) {
  const m = useRef({ skip: 1.5, t: 0, n: 0 })
  useFrame((_, dt) => {
    const s = m.current
    if (dt > 0.7) return // pestaña en segundo plano
    if (s.skip > 0) {
      s.skip -= dt
      return
    }
    s.t += dt
    s.n++
    if (s.t < 2) return
    if (s.n / s.t < 50) onSlow()
    s.t = 0
    s.n = 0
  })
  return null
}

/** avanza la simulación en cada cuadro y mueve la cámara a la vista pedida */
function Driver({ sim, view, viewNonce }: { sim: LatheSim; view: CamView; viewNonce: number }) {
  const controls = useThree((s) => s.controls) as unknown as OrbitControlsImpl | null
  const camera = useThree((s) => s.camera)
  const follow = useRef<THREE.Vector3 | null>(null)
  const anim = useRef<{ t: number; from: THREE.Vector3; to: THREE.Vector3; tf: THREE.Vector3; tt: THREE.Vector3 } | null>(null)

  useEffect(() => {
    if (!controls) return
    const v = VIEWS[view]
    const off = view === 'detalle' ? new THREE.Vector3(sim.x, 0, sim.rad) : new THREE.Vector3()
    anim.current = {
      t: 0,
      from: camera.position.clone(),
      to: new THREE.Vector3(...v.pos).add(off).multiplyScalar(S),
      tf: controls.target.clone(),
      tt: new THREE.Vector3(...v.target).add(off).multiplyScalar(S),
    }
  }, [view, viewNonce, controls, camera, sim])

  useFrame((_, dt) => {
    // varios pasos chicos por cuadro: el corte queda prolijo aunque la computadora sea lenta
    const d = Math.min(dt, 0.1) * sim.timeScale
    const n = Math.max(1, Math.ceil(d / (1 / 120)))
    for (let i = 0; i < n; i++) sim.step(d / n)
    // en la vista de la cuchilla, la cámara acompaña a la herramienta
    if (view === 'detalle' && controls && !anim.current) {
      const now = new THREE.Vector3(sim.x, 0, sim.rad).multiplyScalar(S)
      if (follow.current) {
        const d = now.clone().sub(follow.current)
        if (d.lengthSq() > 0) {
          camera.position.add(d)
          controls.target.add(d)
          controls.update()
        }
      }
      follow.current = now
    } else if (view !== 'detalle') follow.current = null
    const a = anim.current
    if (a && controls) {
      a.t = Math.min(1, a.t + dt * 2.2)
      const k = 1 - Math.pow(1 - a.t, 3)
      camera.position.lerpVectors(a.from, a.to, k)
      controls.target.lerpVectors(a.tf, a.tt, k)
      controls.update()
      if (a.t >= 1) {
        anim.current = null
        follow.current = null
      }
    }
  })
  return null
}

export const TornoScene = memo(function TornoScene({ sim, view, viewNonce }: { sim: LatheSim; view: CamView; viewNonce: number }) {
  const v = VIEWS.operador
  // en computadoras lentas se bajan sombras y resolución (la simulación es la misma)
  const [level, setLevel] = useState(0)
  return (
    <Canvas
      shadows="percentage"
      dpr={level === 0 ? [1, 1.75] : level === 1 ? 1 : 0.7}
      camera={{ position: v.pos.map((p) => p * S) as [number, number, number], fov: 40, near: 0.05, far: 60 }}
      gl={{ antialias: true }}
    >
      <color attach="background" args={['#0d141f']} />
      <LocalEnvironment />
      <hemisphereLight args={['#dfe9f5', '#2a2f36', 0.6]} />
      <directionalLight position={[2, 5, 4]} intensity={1.6} castShadow={level === 0} shadow-mapSize={[1024, 1024]} />
      <group scale={S}>
        <Machine />
        <Chuck sim={sim} />
        <Workpiece sim={sim} />
        <Carriage sim={sim} />
        <Chips sim={sim} />
        {/* piso */}
        <mesh position={[60, -456, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[3000, 3000]} />
          <meshStandardMaterial color="#1a222d" roughness={0.95} />
        </mesh>
      </group>
      <OrbitControls makeDefault target={v.target.map((p) => p * S) as [number, number, number]} minDistance={0.4} maxDistance={12} maxPolarAngle={Math.PI * 0.52} />
      <Driver sim={sim} view={view} viewNonce={viewNonce} />
      {level < 2 && <Quality key={level} onSlow={() => setLevel((l) => l + 1)} />}
    </Canvas>
  )
})
