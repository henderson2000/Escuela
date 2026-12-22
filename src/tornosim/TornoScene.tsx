import { memo, useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import { LocalEnvironment } from '../three/Viewer'
import { MATERIALS, N, STEP, STOCK_L, type LatheSim } from './engine'
import { Carros, Cola, Maquina, Plato } from './Maquina'
import { Taller } from './Taller'

const S = 0.01 // milímetros → unidades de la escena

export type CamView = 'operador' | 'arriba' | 'detalle'

const VIEWS: Record<CamView, { pos: [number, number, number]; target: [number, number, number] }> = {
  operador: { pos: [40, 330, 400], target: [72, -38, 22] },
  arriba: { pos: [60, 620, 60], target: [60, 0, 20] },
  detalle: { pos: [-28, 128, 92], target: [0, 0, 0] }, // se corre a la herramienta
}

/**
 * Perfil de la pieza: aros (radio, x) desde el plato hasta la punta y, si hay agujero, de vuelta por adentro.
 * Sólo se guardan los puntos donde cambia algo. `cell` ≥ 0 marca los aros que llevan rosca.
 */
interface Aro {
  r: number
  x: number
  f: number
  cell: number
}
function buildProfile(sim: LatheSim) {
  const pts: Aro[] = []
  const push = (r: number, x: number, f: number, cell = -1) => {
    const last = pts[pts.length - 1]
    if (last && Math.abs(last.r - r) < 1e-4 && Math.abs(last.x - x) < 1e-4) return
    pts.push({ r, x, f, cell })
  }
  const hueca = sim.b[0] > 0.05
  push(hueca ? sim.b[0] : 0, -30, 0)
  push(sim.stockR, -30, 0)
  push(sim.stockR, 0, 0)
  let lastR = sim.r[0]
  let lastF = sim.finish[0]
  let end = 0
  let lastCell = 0
  push(lastR, 0, lastF)
  for (let i = 1; i < N; i++) {
    const r = sim.r[i]
    const f = sim.finish[i]
    const x = i * STEP
    if (r <= 0.001 && lastR <= 0.001) continue
    const rosca = r > 0.001 && sim.th[i] > 0.02
    const dr = Math.abs(r - lastR)
    if (dr > 0.002 || f !== lastF || rosca) {
      // un cambio chico es un cono o un chaflán: se une en diagonal. Uno grande es un escalón.
      if (dr > 0.32 || r <= 0.001) {
        push(lastR, x, lastF)
        push(r, x, f, rosca ? i : -1)
      } else {
        push(lastR, x - STEP, lastF, sim.th[i - 1] > 0.02 ? i - 1 : -1)
        push(r, x, f, rosca ? i : -1)
      }
      lastR = r
      lastF = f
    }
    if (r > 0.001) {
      end = x
      lastCell = i
    }
  }
  if (lastR > 0.001) push(lastR, end, lastF)
  // frente y, si está agujereada, la pared de adentro
  let b = sim.b[lastCell]
  push(b > 0.05 ? b : 0, Math.max(end, 0.01), Math.max(1, lastF))
  if (b > 0.05) {
    for (let i = lastCell - 1; i >= 0 && b > 0.05; i--) {
      const nb = sim.b[i]
      if (Math.abs(nb - b) > 0.01 || i === 0) {
        push(b, (i + 1) * STEP, 2)
        push(Math.max(0, nb), i * STEP, 2)
        b = nb
      }
    }
    if (hueca) push(sim.b[0], -30, 2)
  }
  return pts
}

const SEG = 48
const MAX_PTS = 4 * N + 24
const COS = Array.from({ length: SEG + 1 }, (_, j) => Math.cos((j / SEG) * 2 * Math.PI))
const SIN = Array.from({ length: SEG + 1 }, (_, j) => Math.sin((j / SEG) * 2 * Math.PI))

/** Rayitas que deja la cuchilla al avanzar, como mapa de normales (se repite cada 4 mm a lo largo de la pieza). */
function marcasDeCuchilla() {
  const W = 8
  const H = 256
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const ctx = c.getContext('2d')!
  const img = ctx.createImageData(W, H)
  const alto = Array.from({ length: H }, (_, y) => {
    const t = ((y / H) * 12) % 1
    return (1 - 4 * (t - 0.5) * (t - 0.5)) * 0.8 + Math.sin(y * 1.7) * 0.06
  })
  for (let y = 0; y < H; y++) {
    const d = (alto[(y + 1) % H] - alto[(y + H - 1) % H]) * 2.4
    const n = 1 / Math.hypot(d, 1)
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4
      img.data[i] = 128
      img.data[i + 1] = (-d * n * 0.5 + 0.5) * 255
      img.data[i + 2] = (n * 0.5 + 0.5) * 255
      img.data[i + 3] = 255
    }
  }
  ctx.putImageData(img, 0, 0)
  const t = new THREE.CanvasTexture(c)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.anisotropy = 8
  return t
}

/** Cada terminación tiene su brillo: barra en bruto, corte bueno, corte regular y corte arrancado. */
function materialesDePieza() {
  const marcas = marcasDeCuchilla()
  const m = (metalness: number, roughness: number, surco: number) =>
    new THREE.MeshStandardMaterial({ vertexColors: true, metalness, roughness, side: THREE.DoubleSide, normalMap: surco ? marcas : null, normalScale: new THREE.Vector2(surco, surco) })
  return { marcas, mats: [m(0.55, 0.62, 0), m(0.95, 0.2, 0.16), m(0.92, 0.3, 0.4), m(0.85, 0.46, 1.3)] }
}

/**
 * La pieza se dibuja siempre sobre los mismos buffers: cada tramo del perfil son dos aros de vértices. Al cortar
 * sólo se reescribe lo que se usa, sin crear geometrías nuevas (en las compus lentas eso trababa la imagen).
 */
function Workpiece({ sim }: { sim: LatheSim }) {
  const spin = useRef<THREE.Group>(null)
  const ver = useRef(-1)
  const hecho = useRef(0)
  const geom = useMemo(() => {
    const g = new THREE.BufferGeometry()
    const verts = 2 * MAX_PTS * (SEG + 1)
    for (const name of ['position', 'normal', 'color']) {
      const at = new THREE.BufferAttribute(new Float32Array(verts * 3), 3)
      at.setUsage(THREE.DynamicDrawUsage)
      g.setAttribute(name, at)
    }
    const uv = new THREE.BufferAttribute(new Float32Array(verts * 2), 2)
    uv.setUsage(THREE.DynamicDrawUsage)
    g.setAttribute('uv', uv)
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
  const { marcas, mats } = useMemo(materialesDePieza, [])
  useEffect(
    () => () => {
      geom.dispose()
      marcas.dispose()
      mats.forEach((m) => m.dispose())
    },
    [geom, marcas, mats],
  )

  useFrame(() => {
    if (spin.current) {
      spin.current.rotation.x = sim.angle
      spin.current.visible = !sim.thrown
    }
    // mientras se corta alcanza con rehacer la pieza 25 veces por segundo
    const ahora = performance.now()
    if (ver.current === sim.version || ahora - hecho.current < 40) return
    hecho.current = ahora
    ver.current = sim.version
    const pts = buildProfile(sim)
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
    const uvs = geom.attributes.uv as THREE.BufferAttribute
    const U = uvs.array as Float32Array
    geom.clearGroups()
    let run = { mat: -1, from: 0 }
    let q = 0
    const segs = Math.min(MAX_PTS, pts.length - 1)
    let k = 0
    for (let s = 0; s < segs; s++) {
      const a = pts[s]
      const b = pts[s + 1]
      // la normal del tramo apunta hacia afuera de la pieza (en el agujero, hacia el eje)
      const len = Math.hypot(b.r - a.r, b.x - a.x) || 1
      const nr = (b.x - a.x) / len
      const nx = -(b.r - a.r) / len
      const f = a.f && b.f ? Math.max(a.f, b.f) : b.f || a.f
      const c = f === 0 ? scale : f === 3 ? rough : cut
      const mi = Math.max(0, Math.min(3, Math.round(f)))
      if (mi !== run.mat) {
        if (run.mat >= 0) geom.addGroup(run.from * SEG * 6, (s - run.from) * SEG * 6, run.mat)
        run = { mat: mi, from: s }
      }
      // en los frentes las marcas son círculos: la textura corre con el radio
      const cara = Math.abs(nx) > 0.7
      for (const p of [a, b]) {
        const h = p.cell >= 0 ? sim.th[p.cell] : 0
        const paso = h ? sim.thPitch[p.cell] || 1 : 1
        const fase = h ? sim.thPhase[p.cell] : 0
        for (let j = 0; j <= SEG; j++) {
          const m = f === 0 && j % 12 === 0 ? 0.7 : 1 // unas franjas para que se note el giro
          let r = p.r
          let ax = nx
          let ar = nr
          let luz = m
          if (h) {
            // el surco es una hélice a la derecha: su centro está donde pasó la punta de la cuchilla
            const u = j / SEG - 0.25 + fase - p.x / paso
            const t = u - Math.round(u) // −0,5 … 0,5 del paso
            const fondo = Math.max(0, 1 - Math.abs(t) * 2.15)
            r -= h * fondo
            if (fondo > 0) {
              // flancos a 60°
              const s = t > 0 ? 1 : -1
              ax = 0.8 * s
              ar = 0.6
            }
            luz = 1 - 0.45 * fondo
          }
          U[q++] = j / SEG
          U[q++] = (cara ? p.r : p.x) / 4
          P[k] = p.x
          P[k + 1] = r * COS[j]
          P[k + 2] = r * SIN[j]
          Q[k] = ax
          Q[k + 1] = ar * COS[j]
          Q[k + 2] = ar * SIN[j]
          C[k] = c.r * luz
          C[k + 1] = c.g * luz
          C[k + 2] = c.b * luz
          k += 3
        }
      }
    }
    for (const at of [pos, nor, col]) {
      at.clearUpdateRanges()
      at.addUpdateRange(0, k)
      at.needsUpdate = true
    }
    if (run.mat >= 0) geom.addGroup(run.from * SEG * 6, (segs - run.from) * SEG * 6, run.mat)
    uvs.clearUpdateRanges()
    uvs.addUpdateRange(0, q)
    uvs.needsUpdate = true
    geom.setDrawRange(0, segs * SEG * 6)
  })

  return (
    <group ref={spin}>
      <mesh geometry={geom} material={mats} castShadow receiveShadow />
    </group>
  )
}

interface Chip {
  p: THREE.Vector3
  v: THREE.Vector3
  life: number
  rot: number
  size: number
  color: number
}
const MAX_CHIPS = 90
const PISO_BANDEJA = -488

/** Rulo de viruta: una cinta fina enroscada en hélice. */
function rulo(vueltas: number, radio: number, paso: number, ancho: number) {
  const n = Math.round(vueltas * 14)
  const pos: number[] = []
  const idx: number[] = []
  for (let i = 0; i <= n; i++) {
    const a = (i / 14) * 2 * Math.PI
    const r = radio * (0.75 + (0.25 * i) / n)
    const y = (i / 14) * paso
    for (const w of [0, ancho]) pos.push(Math.cos(a) * r, y + w, Math.sin(a) * r)
    if (i < n) idx.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}

/** color de la viruta: el acero pasa a pajizo y después a azul cuando sale caliente */
function colorViruta(sim: LatheSim, out: THREE.Color) {
  out.set(MATERIALS[sim.material].color)
  if (sim.vib > 0.15) out.lerp(TINTE.set('#4a4038'), Math.min(0.6, sim.vib)) // corte forzado: viruta oscura y quebrada
  if (sim.material === 'acero') out.lerp(TINTE.set(sim.heat > 32 ? '#2f49b0' : '#b08433'), Math.min(0.85, Math.max(0, (sim.heat - 10) / 30)))
  return out
}
const TINTE = new THREE.Color()

/** Viruta larga que va creciendo pegada al filo mientras se corta (el bronce no la hace: sale en polvo). */
function VirutaLarga({ sim }: { sim: LatheSim }) {
  const ref = useRef<THREE.Mesh>(null)
  const mat = useRef<THREE.MeshStandardMaterial>(null)
  const geo = useMemo(() => rulo(9, 3.4, 3.4, 2), [])
  useEffect(() => () => geo.dispose(), [geo])
  const largo = useRef(0)
  useFrame((_, dt) => {
    const m = ref.current
    if (!m) return
    const on = sim.cutting && !sim.broken && sim.material !== 'bronce' && !sim.tailNear && sim.vib < 0.3
    largo.current = on ? largo.current + dt * 0.9 : 0
    if (largo.current > 1) largo.current = 0.12 // se corta sola y empieza otra
    m.visible = on
    if (!on) return
    m.position.set(sim.x + 1.5, 3, sim.rad + 4)
    m.scale.set(1.25, Math.max(0.05, largo.current * 1.3), 1.25)
    m.rotation.set(0.95, 0, -0.35)
    m.rotateY(performance.now() * 0.012)
    if (mat.current) colorViruta(sim, mat.current.color)
  })
  return (
    <mesh ref={ref} geometry={geo} visible={false} castShadow>
      <meshStandardMaterial ref={mat} metalness={0.9} roughness={0.25} side={THREE.DoubleSide} />
    </mesh>
  )
}

/** Chorro de refrigerante: sale de la boquilla y cae sobre la punta que está cortando, con salpicaduras. */
const BOQUILLA = new THREE.Vector3(44 - 25 - 20, 45, -60) // respecto del carro (mm)
const GOTAS = 26
function Refrigerante({ sim }: { sim: LatheSim }) {
  const chorro = useRef<THREE.Mesh>(null)
  const gotas = useRef<THREE.InstancedMesh>(null)
  const st = useMemo(() => ({ a: new THREE.Vector3(), b: new THREE.Vector3(), d: new THREE.Vector3(), up: new THREE.Vector3(0, 1, 0), m: new THREE.Matrix4() }), [])
  const fase = useMemo(() => Array.from({ length: GOTAS }, () => [Math.random(), Math.random() * 2 * Math.PI, 0.5 + Math.random()]), [])
  useFrame(() => {
    const c = chorro.current
    const g = gotas.current
    if (!c || !g) return
    c.visible = g.visible = sim.coolant
    if (!sim.coolant) return
    const { a, b, d, up, m } = st
    a.copy(BOQUILLA)
    a.x += sim.carX
    // cae sobre la pieza, justo arriba del filo (o en la entrada de la broca)
    if (sim.tailNear) b.set(sim.length(), sim.stockR * 0.4, 0)
    else b.set(sim.x + 1, 2, Math.max(2, sim.rad))
    d.subVectors(b, a)
    const L = d.length()
    c.position.copy(a).addScaledVector(d, 0.5)
    c.quaternion.setFromUnitVectors(up, d.normalize())
    const late = 1 + 0.08 * Math.sin(performance.now() * 0.03)
    c.scale.set(late, L, late)
    const t = performance.now() / 1000
    fase.forEach(([f, ang, v], i) => {
      const u = (t * 1.8 * v + f) % 1
      m.makeScale(1 - u * 0.5, 1 - u * 0.5, 1 - u * 0.5)
      m.setPosition(b.x + Math.cos(ang) * 22 * u * v, b.y + 26 * u * v - 95 * u * u, b.z + Math.sin(ang) * 22 * u * v)
      g.setMatrixAt(i, m)
    })
    g.instanceMatrix.needsUpdate = true
  })
  const mat = <meshStandardMaterial color="#f0f6f3" transparent opacity={0.78} roughness={0.08} metalness={0.1} depthWrite={false} />
  return (
    <>
      <mesh ref={chorro} visible={false}>
        <cylinderGeometry args={[2.3, 3.2, 1, 10, 1, true]} />
        {mat}
      </mesh>
      <instancedMesh ref={gotas} args={[undefined, undefined, GOTAS]} visible={false} frustumCulled={false}>
        <sphereGeometry args={[1.1, 6, 5]} />
        {mat}
      </instancedMesh>
    </>
  )
}

function Chips({ sim }: { sim: LatheSim }) {
  const inst = useRef<THREE.InstancedMesh>(null)
  const chips = useRef<Chip[]>([])
  const m = useMemo(() => new THREE.Matrix4(), [])
  const q = useMemo(() => new THREE.Quaternion(), [])
  const e = useMemo(() => new THREE.Euler(), [])
  const sc = useMemo(() => new THREE.Vector3(1, 1, 1), [])
  const color = useMemo(() => new THREE.Color(), [])
  const geo = useMemo(() => rulo(2.2, 2.6, 2.2, 1.4), [])
  useEffect(() => () => geo.dispose(), [geo])
  useFrame((_, dt) => {
    const list = chips.current
    if ((sim.cutting || sim.drilling) && sim.chips > 0 && list.length < MAX_CHIPS) {
      const k = Math.min(3, sim.chips)
      for (let i = 0; i < k; i++)
        list.push({
          p: sim.drilling ? new THREE.Vector3(sim.length() + 1, 3, 5) : new THREE.Vector3(sim.x, 2, sim.rad + 2),
          v: new THREE.Vector3((Math.random() - 0.3) * 80, 60 + Math.random() * 120, 60 + Math.random() * 80),
          life: 1.4,
          rot: Math.random() * 6,
          size: sim.material === 'bronce' ? 0.25 + Math.random() * 0.25 : sim.vib > 0.3 ? 0.35 + Math.random() * 1.5 : 0.6 + Math.random() * 0.8,
          color: colorViruta(sim, new THREE.Color()).getHex(),
        })
    }
    for (const c of list) {
      c.v.y -= 600 * dt
      c.p.addScaledVector(c.v, dt)
      // caen sobre la bandeja, que está debajo de la bancada
      if (c.p.y < PISO_BANDEJA) {
        c.p.y = PISO_BANDEJA
        c.v.set(0, 0, 0)
      } else c.rot += dt * 8
      c.life -= dt * 0.25
    }
    chips.current = list.filter((c) => c.life > 0)
    const mesh = inst.current
    if (!mesh) return
    chips.current.forEach((c, i) => {
      e.set(c.rot, c.rot * 0.7, 0)
      q.setFromEuler(e)
      m.compose(c.p, q, sc.setScalar(c.size))
      mesh.setMatrixAt(i, m)
      color.setHex(c.color)
      mesh.setColorAt(i, color)
    })
    mesh.count = chips.current.length
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  })
  return (
    <instancedMesh ref={inst} args={[geo, undefined, MAX_CHIPS]} frustumCulled={false}>
      <meshStandardMaterial metalness={0.9} roughness={0.28} side={THREE.DoubleSide} />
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

/** lo que mira la vista de la cuchilla: la punta de la herramienta que está trabajando */
const foco = (sim: LatheSim) => (sim.tailNear ? new THREE.Vector3(Math.max(sim.length(), sim.drillX), 0, 0) : new THREE.Vector3(sim.x, 0, sim.rad))

/** avanza la simulación en cada cuadro y mueve la cámara a la vista pedida */
function Driver({ sim, view, viewNonce, vibra }: { sim: LatheSim; view: CamView; viewNonce: number; vibra: boolean }) {
  const controls = useThree((s) => s.controls) as unknown as OrbitControlsImpl | null
  const camera = useThree((s) => s.camera)
  const follow = useRef<THREE.Vector3 | null>(null)
  const anim = useRef<{ t: number; from: THREE.Vector3; to: THREE.Vector3; tf: THREE.Vector3; tt: THREE.Vector3 } | null>(null)

  useEffect(() => {
    if (!controls) return
    const v = VIEWS[view]
    const off = view === 'detalle' ? foco(sim) : new THREE.Vector3()
    anim.current = {
      t: 0,
      from: camera.position.clone(),
      to: new THREE.Vector3(...v.pos).add(off).multiplyScalar(S),
      tf: controls.target.clone(),
      tt: new THREE.Vector3(...v.target).add(off).multiplyScalar(S),
    }
  }, [view, viewNonce, controls, camera, sim])

  // la sacudida se suma al dibujar y se descuenta en el cuadro siguiente: la cámara nunca se corre de lugar
  const temblor = useRef(new THREE.Vector3())
  useFrame((_, dt) => {
    camera.position.sub(temblor.current)
    temblor.current.set(0, 0, 0)
    // varios pasos chicos por cuadro: el corte queda prolijo aunque la computadora sea lenta
    const d = Math.min(dt, 0.1) * sim.timeScale
    const n = Math.max(1, Math.ceil(d / (1 / 120)))
    for (let i = 0; i < n; i++) sim.step(d / n)
    // en la vista de la cuchilla, la cámara acompaña a la herramienta
    if (view === 'detalle' && controls && !anim.current) {
      const now = foco(sim).multiplyScalar(S)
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
    if (vibra && sim.vib > 0.03) {
      const d = controls ? camera.position.distanceTo(controls.target) : 3
      const k = sim.vib * d * 0.0022
      const t = performance.now() / 1000
      temblor.current.set(Math.sin(t * 97) * k * 0.6, Math.sin(t * 131 + 1) * k, 0)
      camera.position.add(temblor.current)
    }
  })
  return null
}

/**
 * Prepara de entrada los materiales que aparecen después (viruta, refrigerante): si no, la imagen se traba la primera
 * vez. En compus lentas la sombra se rehace cada tanto; apagarla obligaría a preparar todos los materiales otra vez.
 */
function Preparar({ lenta }: { lenta: boolean }) {
  const { gl, scene, camera } = useThree()
  const n = useRef(0)
  useFrame(() => {
    n.current++
    if (n.current === 2) gl.compile(scene, camera)
    gl.shadowMap.autoUpdate = !lenta
    if (lenta && n.current % 8 === 0) gl.shadowMap.needsUpdate = true
  })
  return null
}

/** Corre la imagen hacia arriba cuando los volantes tapan la parte de abajo. */
function Encuadre({ tapa }: { tapa: number }) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera
  const size = useThree((s) => s.size)
  useEffect(() => {
    if (tapa > 0) camera.setViewOffset(size.width, size.height, 0, tapa / 2, size.width, size.height)
    else camera.clearViewOffset()
  }, [camera, size, tapa])
  return null
}

/** Luz principal: la sombra cubre sólo la zona de trabajo, así sale nítida sin gastar de más. */
function Sol() {
  const ref = useRef<THREE.DirectionalLight>(null)
  useEffect(() => {
    const l = ref.current
    if (!l) return
    const c = l.shadow.camera
    c.left = -7
    c.right = 7
    c.top = 5
    c.bottom = -7
    c.near = 1
    c.far = 26
    c.updateProjectionMatrix()
    l.shadow.normalBias = 0.02
  }, [])
  return <directionalLight ref={ref} position={[3, 9, 6]} intensity={1.6} color="#fff4e4" castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} />
}

export const TornoScene = memo(function TornoScene({ sim, view, viewNonce, vibra, tapa, barra }: { sim: LatheSim; view: CamView; viewNonce: number; vibra: boolean; tapa: number; barra: number }) {
  const v = VIEWS.operador
  // en computadoras lentas se bajan sombras y resolución (la simulación es la misma)
  const [level, setLevel] = useState(0)
  return (
    <Canvas
      shadows="percentage"
      dpr={level === 0 ? [1, 1.75] : level === 1 ? 1 : 0.7}
      camera={{ position: v.pos.map((p) => p * S) as [number, number, number], fov: 40, near: 0.05, far: 60 }}
      gl={{ antialias: true, powerPreference: 'high-performance', toneMappingExposure: 0.95 }}
    >
      <color attach="background" args={['#9aa3ab']} />
      <LocalEnvironment />
      <fog attach="fog" args={['#9aa3ab', 14, 44]} />
      <hemisphereLight args={['#f0f5fb', '#4a4640', 0.25]} />
      <Sol />
      <Encuadre tapa={tapa} />
      <Preparar lenta={level > 0} />
      <directionalLight position={[-5, 4, -3]} intensity={0.45} color="#a9c4ff" />
      <group scale={S}>
        <Maquina sim={sim} />
        <Plato sim={sim} barra={barra} />
        <Cola sim={sim} />
        <Refrigerante sim={sim} />
        <Workpiece sim={sim} />
        <Carros sim={sim} />
        <Chips sim={sim} />
        <VirutaLarga sim={sim} />
        <Taller />
      </group>
      <OrbitControls makeDefault target={v.target.map((p) => p * S) as [number, number, number]} minDistance={0.4} maxDistance={12} maxPolarAngle={Math.PI * 0.52} />
      <Driver sim={sim} view={view} viewNonce={viewNonce} vibra={vibra} />
      {level < 2 && <Quality key={level} onSlow={() => setLevel((l) => l + 1)} />}
    </Canvas>
  )
})
