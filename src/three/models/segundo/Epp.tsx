import { useMemo } from 'react'
import * as THREE from 'three'
import { Part } from '../../Part'
import { Caja } from '../../Caja'
import { AC } from '../../acabados'
import { useCanvasTexture } from '../../helpers'
import { box, cone, guardado, sdfGeometry, smax, smin, tube, type Sdf } from '../../sdf'
import { LEATHER_N, PLASTIC_N, blotch, canvasTex, rng, speckle } from './soldaduraShared'
import { filtroDin } from './Soldadura.data'

/* ------------------------------------------------------------------ */
/* Protección personal del soldador: máscara, lentes, guantes,         */
/* delantal y zapatos, colgados en un perchero de taller.              */
/* ------------------------------------------------------------------ */

type P = [number, number, number]
const std = (p: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(p)

/** Descarne: color desparejo, con zonas más gastadas. */
const cuero = (base: string, oscuro: string, claro: string, seed: number) =>
  canvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = base
    ctx.fillRect(0, 0, w, h)
    blotch(ctx, w, h, 26, oscuro, 60, seed)
    blotch(ctx, w, h, 22, claro, 50, seed + 3)
    speckle(ctx, w, h, 20, seed)
  })
const leather = (map: THREE.Texture | null, k = 0.7, roughness = 0.86) =>
  new THREE.MeshPhysicalMaterial({ map, roughness, normalMap: LEATHER_N, normalScale: new THREE.Vector2(k, k), sheen: 0.35, sheenColor: new THREE.Color('#ffe9c8'), sheenRoughness: 0.6 })

const M = {
  casco: new THREE.MeshPhysicalMaterial({ color: '#16181c', roughness: 0.42, clearcoat: 0.45, clearcoatRoughness: 0.35, normalMap: PLASTIC_N, normalScale: new THREE.Vector2(0.18, 0.18) }),
  marco: std({ color: '#24272c', roughness: 0.55 }),
  arnes: std({ color: '#3a3e45', roughness: 0.6 }),
  espuma: std({ color: '#55585e', roughness: 1 }),
  guante: leather(cuero('#c9954f', 'rgba(120,72,28,0.22)', 'rgba(240,205,150,0.22)', 5)),
  puno: leather(cuero('#a86a30', 'rgba(82,44,14,0.25)', 'rgba(214,160,100,0.18)', 9)),
  refuerzo: leather(cuero('#8d5524', 'rgba(60,32,10,0.25)', 'rgba(190,130,76,0.2)', 14)),
  bota: leather(cuero('#2c2420', 'rgba(10,8,6,0.35)', 'rgba(110,88,70,0.16)', 21), 0.55, 0.55),
  forro: std({ color: '#8b7355', roughness: 1 }),
  suela: std({ color: '#15161a', roughness: 0.82 }),
  hilo: std({ color: '#ecd9ac', roughness: 0.8 }),
  cordon: std({ color: '#c2a06a', roughness: 0.85 }),
  hierro: std({ color: '#2f3338', metalness: 0.6, roughness: 0.5 }),
}

const hook = (a: P, b: P) => tube([a, [a[0], (a[1] + b[1]) / 2 - 0.12, (a[2] + b[2]) / 2], b, [b[0], b[1] + 0.09, b[2] + 0.03]], 0.025, 24, 8)

/** Perchero de taller donde se cuelga la protección personal (no es una pieza: sólo sostiene). */
function Perchero() {
  const y0 = -1.7
  const bar = 3.05
  const z = -0.7
  const hooks = useMemo(() => [hook([-2.8, bar, z], [-2.8, 3.02, -0.3]), hook([0, bar - 0.55, z], [0, 2.3, -0.36]), ...[1.82, 3.38].map((x) => hook([x, bar, z], [x, 2.95, -0.45]))], [])
  return (
    <group>
      <mesh position={[0, (y0 + bar + 0.25) / 2, z]} material={M.hierro} castShadow>
        <cylinderGeometry args={[0.07, 0.07, bar + 0.25 - y0, 20]} />
      </mesh>
      <mesh position={[0, bar, z]} rotation={[0, 0, Math.PI / 2]} material={M.hierro} castShadow>
        <cylinderGeometry args={[0.05, 0.05, 7, 20]} />
      </mesh>
      {[-3.5, 3.5].map((x) => (
        <mesh key={x} position={[x, bar, z]} material={AC.goma}>
          <sphereGeometry args={[0.075, 16, 12]} />
        </mesh>
      ))}
      {/* pie de chapa pesada, con su cuello */}
      <mesh position={[0, y0 + 0.04, z]} material={M.hierro} castShadow receiveShadow>
        <cylinderGeometry args={[0.78, 0.84, 0.08, 48]} />
      </mesh>
      <mesh position={[0, y0 + 0.17, z]} material={M.hierro} castShadow>
        <cylinderGeometry args={[0.1, 0.17, 0.2, 24]} />
      </mesh>
      {hooks.map((g, i) => (
        <mesh key={i} geometry={g} material={AC.pulido} />
      ))}
    </group>
  )
}

/* ------------------------------------------------------------------ máscara */

const cascoOut = (x: number, y: number, z: number) => {
  // frente alto que se angosta en el mentón y se adelanta un poco abajo
  const low = Math.max(0, -y) / 1.5
  const w = 1.08 - 0.2 * low * low
  const n = 2.7
  const q = Math.pow(Math.pow(Math.abs(x) / w, n) + Math.pow(Math.abs(y + 0.05) / 1.46, n) + Math.pow(Math.max(0, z + 0.3) / (1.12 - 0.08 * low), n), 1 / n)
  return (q - 1) * 0.95
}

function Mascara({ sticker }: { sticker: THREE.Texture }) {
  const casco = guardado('casco', () => {
    const f: Sdf = (x, y, z) => {
      let d = cascoOut(x, y, z)
      // caja saliente del portafiltro
      d = smin(d, box(x, y - 0.22, z - 0.62, 0.78, 0.5, 0.26, 0.07), 0.12)
      // hueco de atrás (cáscara fina) y ventana
      d = smax(d, -(cascoOut(x, y, z) + 0.075), 0.03)
      d = smax(d, -box(x, y - 0.27, z - 0.8, 0.6, 0.31, 0.6, 0.03), 0.02)
      // tres ranuras de ventilación a cada lado del mentón
      for (const i of [0, 1, 2]) d = Math.max(d, -box(Math.abs(x) - 0.42, y + 0.72 + i * 0.13, z - 0.9, 0.16, 0.022, 0.6, 0.02))
      return smax(d, -z - 0.42 + Math.abs(y) * 0.12, 0.03)
    }
    return sdfGeometry(f, [-1.2, -1.65, -0.5], [1.2, 1.6, 1.05], 0.036, 1)
  })
  const banda = useMemo(() => {
    const a: P[] = []
    for (let i = 0; i < 24; i++) {
      const t = (i / 24) * Math.PI * 2
      a.push([Math.sin(t) * 0.76, 0.34 + Math.cos(t) * 0.12, -0.3 + Math.cos(t) * 0.78])
    }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(a.map((p) => new THREE.Vector3(...p)), true), 96, 0.055, 8, true)
  }, [])
  const arco = useMemo(() => tube([[-0.76, 0.34, -0.3], [-0.6, 0.95, -0.32], [0, 1.2, -0.34], [0.6, 0.95, -0.32], [0.76, 0.34, -0.3]], 0.05, 48, 8), [])
  return (
    <group position={[-2.8, 2.4, 0]}>
      <mesh geometry={casco} material={M.casco} castShadow />
      {/* arnés: banda regulable con su perilla atrás y las trabas de los costados */}
      <mesh geometry={banda} material={M.arnes} castShadow />
      <mesh geometry={arco} material={M.arnes} />
      <mesh position={[0, 0.34, 0.42]} rotation={[0.1, 0, 0]} material={M.espuma}>
        <boxGeometry args={[0.7, 0.16, 0.06]} />
      </mesh>
      <mesh position={[0, 0.22, -1.12]} rotation={[Math.PI / 2, 0, 0]} material={M.marco} castShadow>
        <cylinderGeometry args={[0.17, 0.17, 0.14, 12]} />
      </mesh>
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 1.06, 0.12, -0.12]} rotation={[0, 0, (-s * Math.PI) / 2]}>
          <mesh position={[0, 0.03, 0]} material={M.arnes} castShadow>
            <cylinderGeometry args={[0.2, 0.23, 0.12, 28]} />
          </mesh>
          <mesh position={[0, 0.13, 0]} material={M.marco} castShadow>
            <cylinderGeometry args={[0.14, 0.17, 0.1, 10]} />
          </mesh>
        </group>
      ))}
      {/* tapa del portafiltro, que se levanta */}
      <group position={[0, 0.27, 0.88]}>
        {[
          { p: [0, 0.35, 0.02], a: [1.4, 0.1, 0.09] },
          { p: [0, -0.35, 0.02], a: [1.4, 0.1, 0.09] },
          { p: [-0.65, 0, 0.02], a: [0.1, 0.62, 0.09] },
          { p: [0.65, 0, 0.02], a: [0.1, 0.62, 0.09] },
        ].map((q, i) => (
          <Caja key={i} args={q.a as P} radius={0.03} position={q.p as P} material={M.marco} castShadow />
        ))}
        {[-0.45, 0.45].map((x) => (
          <mesh key={x} position={[x, 0.42, 0.02]} rotation={[0, 0, Math.PI / 2]} material={AC.pulido}>
            <cylinderGeometry args={[0.03, 0.03, 0.24, 12]} />
          </mesh>
        ))}
      </group>
      <mesh position={[0, -0.21, 0.885]}>
        <planeGeometry args={[0.42, 0.13]} />
        <meshStandardMaterial map={sticker} roughness={0.5} />
      </mesh>
    </group>
  )
}

/* ------------------------------------------------------------------ lentes */

function Lentes() {
  const g = useMemo(() => {
    const R = 0.95
    // contorno de cada vidrio envolvente: alto en el centro, se afina hacia la patilla y tiene el hueco de la nariz
    const top = (a: number) => 0.2 - 0.05 * Math.abs(a) - 0.05 * a * a
    const bot = (a: number) => {
      const n = Math.abs(a)
      return -0.24 + 0.3 * Math.exp(-((n / 0.13) ** 2)) + 0.16 * Math.pow(n / 0.86, 4)
    }
    const at = (a: number, y: number, r = R): P => [Math.sin(a) * r, y, Math.cos(a) * r]
    const NU = 60
    const NV = 8
    const pos: number[] = []
    const idx: number[] = []
    for (let i = 0; i <= NU; i++) {
      const a = -0.86 + (1.72 * i) / NU
      for (let j = 0; j <= NV; j++) pos.push(...at(a, bot(a) + ((top(a) - bot(a)) * j) / NV))
    }
    for (let i = 0; i < NU; i++)
      for (let j = 0; j < NV; j++) {
        const q = i * (NV + 1) + j
        idx.push(q, q + NV + 1, q + 1, q + 1, q + NV + 1, q + NV + 2)
      }
    const lens = new THREE.BufferGeometry()
    lens.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    lens.setIndex(idx)
    lens.computeVertexNormals()
    const edge = (f: (a: number) => number, r: number, n = 28) => tube(Array.from({ length: n + 1 }, (_, i) => at(-0.87 + (1.74 * i) / n, f(-0.87 + (1.74 * i) / n), R + 0.005)), r, 90, 8)
    return {
      lens,
      ceja: edge((a) => top(a) + 0.015, 0.042),
      canto: edge(bot, 0.014, 60),
      pat: [-1, 1].map((s) => tube([[s * 0.72, 0.13, 0.62], [s * 0.82, 0.13, 0.3], [s * 0.82, 0.12, -0.35], [s * 0.78, 0.05, -0.72], [s * 0.74, -0.12, -0.95]], 0.034, 40, 8)),
      nariz: [-1, 1].map((s) => tube([[s * 0.09, 0.02, 0.96], [s * 0.13, -0.1, 0.92], [s * 0.16, -0.19, 0.88]], 0.03, 16, 8)),
    }
  }, [])
  return (
    <group position={[0, 3.07, -0.1]} rotation={[0.03, 0, 0]}>
      <mesh geometry={g.lens} userData={{ shaded: true }}>
        <meshPhysicalMaterial color="#cfe4f2" roughness={0.03} metalness={0} clearcoat={1} transparent opacity={0.34} side={THREE.DoubleSide} depthWrite={false} envMapIntensity={1.6} />
      </mesh>
      <mesh geometry={g.ceja} castShadow>
        <meshStandardMaterial color="#1d6fb8" roughness={0.4} />
      </mesh>
      <mesh geometry={g.canto}>
        <meshStandardMaterial color="#9fc4dc" roughness={0.15} />
      </mesh>
      {g.pat.map((q, i) => (
        <mesh key={i} geometry={q} material={M.marco} castShadow />
      ))}
      {g.nariz.map((q, i) => (
        <mesh key={i} geometry={q} material={M.espuma} />
      ))}
    </group>
  )
}

/* ------------------------------------------------------------------ guantes */

/** Mano derecha con los dedos hacia +y y el pulgar hacia +x: palma, dedos apenas flexionados y pulgar. */
const DEDOS: { a: P; b: P; c: P; r: number }[] = [
  { a: [-0.27, 0.3, 0], b: [-0.315, 0.66, 0.02], c: [-0.33, 0.92, 0.09], r: 0.088 },
  { a: [-0.095, 0.34, 0], b: [-0.11, 0.78, 0.02], c: [-0.115, 1.08, 0.1], r: 0.096 },
  { a: [0.09, 0.34, 0], b: [0.1, 0.8, 0.02], c: [0.105, 1.1, 0.1], r: 0.098 },
  { a: [0.27, 0.3, 0], b: [0.3, 0.72, 0.02], c: [0.31, 1.0, 0.09], r: 0.094 },
]
const mano: Sdf = (x, y, z) => {
  let d = box(x, y - 0.02, z, 0.37 - 0.05 * Math.max(0, -y), 0.42, 0.16, 0.15)
  d = smin(d, cone(x, y, z, [0, -0.3, 0], [0, -0.62, 0], 0.25, 0.27), 0.25)
  for (const q of DEDOS) d = smin(d, Math.min(cone(x, y, z, q.a, q.b, q.r + 0.012, q.r), cone(x, y, z, q.b, q.c, q.r, q.r * 0.9)), 0.05)
  const p = smin(cone(x, y, z, [0.2, -0.26, 0.05], [0.47, 0.06, 0.13], 0.15, 0.12), cone(x, y, z, [0.47, 0.06, 0.13], [0.58, 0.36, 0.17], 0.12, 0.098), 0.06)
  d = smin(d, p, 0.16)
  // pliegues de uso en la palma y los nudillos
  return d + 0.006 * Math.sin(y * 24 + x * 5) * Math.max(0, 1 - Math.abs(y - 0.38) * 3)
}

function Guantes() {
  const g = guardado('guantes', () => {
    const lo: P = [-0.55, -0.85, -0.42]
    const hi: P = [0.8, 1.3, 0.42]
    return {
      mano: sdfGeometry(mano, lo, hi, 0.034, 1.1),
      // refuerzo cosido de la palma y del pulgar
      parche: sdfGeometry((x, y, z) => smax(mano(x, y, z) - 0.02, smax(Math.hypot((x - 0.03) / 0.33, (y + 0.02) / 0.36) * 0.33 - 0.33, 0.06 - z, 0.02), 0.02), lo, hi, 0.034, 1.1),
      puno: sdfGeometry(
        (x, y, z) => {
          // manga larga que se abre, con arrugas blandas
          const t = Math.min(1, Math.max(0, (-0.42 - y) / 1.0))
          const r = 0.31 + 0.2 * t + 0.012 * Math.sin(y * 15 + x * 3) * (1 - t)
          const q = (Math.hypot(x / r, z / (r * 0.66)) - 1) * r * 0.66
          return Math.max(smax(q, -(q + 0.05), 0.02), y + 0.42, -1.44 - y)
        },
        [-0.62, -1.5, -0.45],
        [0.62, -0.36, 0.45],
        0.034,
        1.1,
      ),
      costuras: DEDOS.slice(0, 3).map((q, i) => {
        const n = DEDOS[i + 1]
        const x = (q.a[0] + n.a[0]) / 2
        return tube([[x, 0.02, 0.165], [x, 0.24, 0.168], [x, 0.4, 0.1]], 0.009, 14, 6)
      }),
    }
  })
  return (
    <>
      {[-0.78, 0.78].map((x) => (
        <group key={x} position={[2.6 + x, 1.7, -0.27]} rotation={[0, 0, Math.PI + x * 0.08]} scale={[x < 0 ? -1 : 1, 1, 1]}>
          <mesh geometry={g.mano} material={M.guante} castShadow />
          <mesh geometry={g.parche} material={M.refuerzo} castShadow />
          <mesh geometry={g.puno} material={M.puno} castShadow />
          {/* ribete entre la mano y el puño, y dobladillo de la boca */}
          <mesh position={[0, -0.44, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 0.67, 1]} material={M.refuerzo}>
            <torusGeometry args={[0.322, 0.026, 8, 48]} />
          </mesh>
          <mesh position={[0, -1.42, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 0.67, 1]} material={M.refuerzo}>
            <torusGeometry args={[0.49, 0.03, 8, 56]} />
          </mesh>
          <Puntadas y={-0.5} r={0.332} />
          <Puntadas y={-1.34} r={0.5} />
          {g.costuras.map((c, i) => (
            <mesh key={i} geometry={c} material={M.hilo} />
          ))}
        </group>
      ))}
    </>
  )
}

/** Costura a la vista: puntadas sueltas alrededor del puño (una sola malla). */
function Puntadas({ y, r }: { y: number; r: number }) {
  const geo = useMemo(() => {
    const n = 34
    const pos: number[] = []
    const nor: number[] = []
    const base = new THREE.BoxGeometry(0.045, 0.014, 0.012).toNonIndexed()
    const m = new THREE.Matrix4()
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2
      const g = base.clone()
      m.makeRotationY(Math.atan2(Math.sin(a) / 0.67, Math.cos(a)) * 0 + a).setPosition(Math.sin(a) * r, y, Math.cos(a) * r * 0.67)
      g.applyMatrix4(m)
      pos.push(...(g.attributes.position.array as Float32Array))
      nor.push(...(g.attributes.normal.array as Float32Array))
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3))
    return g
  }, [y, r])
  return <mesh geometry={geo} material={M.hilo} />
}

/* ------------------------------------------------------------------ delantal */

const halfW = (y: number) => {
  // pechera angosta que se abre en la sisa hasta la cintura
  if (y > 1.05) {
    const t = (y - 1.05) / 0.9
    return 0.5 + 0.12 * (1 - t) ** 2
  }
  if (y > 0.72) {
    const t = (1.05 - y) / 0.33
    return 0.62 + 0.36 * t * t * (3 - 2 * t)
  }
  const b = Math.max(0, -0.62 - y) / 0.28
  return 0.98 + 0.02 * (0.72 - y) - 0.2 * (1 - Math.sqrt(Math.max(0, 1 - b * b)))
}
const Y0 = -0.9
const Y1 = 1.95
/** caída del cuero: curvado sobre el cuerpo y con pliegues que se abren hacia abajo */
const caida = (x: number, y: number) => {
  const k = Math.min(1, Math.max(0, (0.9 - y) / 1.8))
  return -x * x * 0.2 + k * 0.055 * Math.sin(x * 6.5 + 0.6) + k * 0.03 * Math.sin(x * 13 + y * 1.5) + 0.02 * Math.sin(y * 2.4)
}

function Delantal() {
  const geo = guardado('delantal', () => {
    const NX = 44
    const NY = 64
    const pos: number[] = []
    const uv: number[] = []
    const idx: number[] = []
    for (let j = 0; j <= NY; j++) {
      const y = Y0 + ((Y1 - Y0) * j) / NY
      const w = halfW(y)
      for (let i = 0; i <= NX; i++) {
        const x = -w + (2 * w * i) / NX
        pos.push(x, y, caida(x, y))
        uv.push((x + 1.05) / 2.1, (y - Y0) / (Y1 - Y0))
      }
    }
    for (let j = 0; j < NY; j++)
      for (let i = 0; i < NX; i++) {
        const a = j * (NX + 1) + i
        idx.push(a, a + 1, a + NX + 1, a + 1, a + NX + 2, a + NX + 1)
      }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
    g.setIndex(idx)
    g.computeVertexNormals()
    // ribete: el borde completo, como una tira doblada
    const borde: THREE.Vector3[] = []
    for (let j = 0; j <= 40; j++) {
      const y = Y0 + ((Y1 - Y0) * j) / 40
      borde.push(new THREE.Vector3(halfW(y), y, caida(halfW(y), y)))
    }
    for (let i = 1; i < 10; i++) {
      const x = halfW(Y1) * (1 - i / 5)
      borde.push(new THREE.Vector3(x, Y1, caida(x, Y1)))
    }
    for (let j = 40; j >= 0; j--) {
      const y = Y0 + ((Y1 - Y0) * j) / 40
      borde.push(new THREE.Vector3(-halfW(y), y, caida(-halfW(y), y)))
    }
    for (let i = 1; i < 16; i++) {
      const x = halfW(Y0) * (-1 + i / 8)
      borde.push(new THREE.Vector3(x, Y0, caida(x, Y0)))
    }
    return {
      g,
      borde: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(borde, true), 260, 0.024, 6, true),
      tira: tube([[-0.43, 1.9, -0.02], [-0.36, 2.35, -0.14], [-0.16, 2.6, -0.24], [0, 2.64, -0.26], [0.16, 2.6, -0.24], [0.36, 2.35, -0.14], [0.43, 1.9, -0.02]], 0.04, 60, 8),
      atar: tube([[0.94, 0.66, -0.17], [1.14, 0.62, -0.32], [1.2, 0.3, -0.42], [1.12, -0.1, -0.4], [1.17, -0.42, -0.38]], 0.032, 40, 8),
    }
  })
  const tex = guardado(
    'delantal-cuero',
    () =>
      canvasTex(840, 1140, (ctx, W, H) => {
        const X = (x: number) => ((x + 1.05) / 2.1) * W
        const Y = (y: number) => (1 - (y - Y0) / (Y1 - Y0)) * H
        ctx.fillStyle = '#a56f38'
        ctx.fillRect(0, 0, W, H)
        blotch(ctx, W, H, 46, 'rgba(92,52,18,0.2)', 200, 4)
        blotch(ctx, W, H, 40, 'rgba(226,176,112,0.16)', 170, 8)
        speckle(ctx, W, H, 18, 3)
        // quemaduras chiquitas de las chispas
        const r = rng(12)
        for (let i = 0; i < 46; i++) {
          const x = r() * W
          const y = H * (0.25 + r() * 0.7)
          ctx.fillStyle = `rgba(38,20,8,${0.3 + r() * 0.4})`
          ctx.beginPath()
          ctx.arc(x, y, 1 + r() * 3, 0, 7)
          ctx.fill()
        }
        const costura = (pts: [number, number][], doble = true) => {
          for (const off of doble ? [0, 9] : [0]) {
            ctx.strokeStyle = 'rgba(50,26,8,0.5)'
            ctx.lineWidth = 4
            ctx.setLineDash([])
            const p = () => {
              ctx.beginPath()
              pts.forEach(([x, y], i) => (i ? ctx.lineTo(X(x) + off, Y(y) + off) : ctx.moveTo(X(x) + off, Y(y) + off)))
            }
            p()
            ctx.stroke()
            ctx.strokeStyle = '#efdcae'
            ctx.lineWidth = 3
            ctx.setLineDash([12, 7])
            p()
            ctx.stroke()
          }
          ctx.setLineDash([])
        }
        // bolsillo del pecho, de otro retazo
        ctx.fillStyle = 'rgba(84,46,16,0.34)'
        ctx.fillRect(X(-0.32), Y(1.42), X(0.32) - X(-0.32), Y(0.88) - Y(1.42))
        ctx.fillStyle = 'rgba(30,14,4,0.4)'
        ctx.fillRect(X(-0.32), Y(1.42) - 5, X(0.32) - X(-0.32), 6)
        costura([[-0.3, 1.4], [-0.3, 0.9], [0.28, 0.9], [0.28, 1.4]])
        // unión de los dos retazos a la altura de la cintura
        ctx.fillStyle = 'rgba(40,20,6,0.35)'
        ctx.fillRect(0, Y(0.7) - 3, W, 5)
        costura([[-1.0, 0.68], [1.0, 0.68]])
        for (const s of [-1, 1]) {
          const lado: [number, number][] = []
          for (let y = Y0 + 0.06; y < Y1 - 0.04; y += 0.05) lado.push([s * (halfW(y) - 0.055), y])
          costura(lado, false)
        }
        costura([[-0.78, Y0 + 0.06], [0.78, Y0 + 0.06]], false)
      }),
  )
  return (
    <group position={[0, -0.2, -0.3]}>
      <mesh geometry={geo.g} castShadow receiveShadow>
        <meshStandardMaterial map={tex} roughness={0.84} normalMap={LEATHER_N} normalScale={new THREE.Vector2(0.55, 0.55)} side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={geo.borde} material={M.refuerzo} castShadow />
      <mesh geometry={geo.tira} material={M.refuerzo} castShadow />
      <mesh geometry={geo.atar} material={M.refuerzo} castShadow />
      <mesh geometry={geo.atar} scale={[-1, 1, 1]} material={M.refuerzo} castShadow />
      {/* hebillas y remaches */}
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh position={[s * 0.41, 2.02, 0]} rotation={[0.2, 0, s * -0.1]} material={AC.pulido} castShadow>
            <torusGeometry args={[0.075, 0.017, 8, 4]} />
          </mesh>
          {[
            [0.42, 1.86],
            [0.9, 0.66],
          ].map(([x, y]) => (
            <mesh key={y} position={[s * x, y, caida(x, y) + 0.02]} scale={[1, 1, 0.45]} material={AC.laton} castShadow>
              <sphereGeometry args={[0.042, 14, 10]} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  )
}

/* ------------------------------------------------------------------ zapatos */

const botaOut: Sdf = (x, y, z) => {
  const sx = x / 1.08
  let d = cone(sx, y, z, [0, 0.33, -0.36], [0, 0.35, -0.1], 0.27, 0.27)
  // empeine y puntera ancha (la puntera de acero no se ve, pero le da la forma)
  d = smin(d, cone(sx, y, z, [0, 0.36, 0], [0.02, 0.27, 0.6], 0.29, 0.29), 0.22)
  d = smin(d, box(sx - 0.01, y - 0.27, z - 0.62, 0.32, 0.22, 0.27, 0.2), 0.12)
  // caña que cubre el tobillo
  d = smin(d, cone(sx, y, z * 0.92, [0, 0.55, -0.24], [0, 1.5, -0.27], 0.3, 0.315), 0.28)
  // arrugas de uso donde dobla el pie
  d += 0.008 * Math.sin((z - y * 0.4) * 30) * Math.exp(-(((z - 0.27) / 0.12) ** 2))
  return Math.max(d, 0.13 - y)
}
const suela2d = (x: number, z: number) => smin(cone(x, 0, z, [0, 0, -0.36], [0, 0, 0], 0.3, 0.26), smin(cone(x, 0, z, [0, 0, 0], [0.02, 0, 0.35], 0.26, 0.35), cone(x, 0, z, [0.02, 0, 0.35], [0.02, 0, 0.62], 0.35, 0.33), 0.1), 0.1)

function Zapatos() {
  const g = guardado('zapatos', () => {
    const lo: P = [-0.48, 0.05, -0.75]
    const hi: P = [0.48, 1.36, 1.05]
    const hueco = (x: number, y: number, z: number) => cone(x / 1.08, y, z * 0.92, [0, 0.7, -0.24], [0, 1.7, -0.27], 0.22, 0.27)
    const bota = sdfGeometry((x, y, z) => Math.max(smax(botaOut(x, y, z), -hueco(x, y, z), 0.03), y - 1.26), lo, hi, 0.036, 1)
    // puntera y talonera cosidas encima
    const punta = sdfGeometry((x, y, z) => smax(botaOut(x, y, z) - 0.018, 0.5 - z + Math.abs(x) * 0.25, 0.02), lo, hi, 0.036, 1)
    const talon = sdfGeometry((x, y, z) => smax(botaOut(x, y, z) - 0.018, smax(z + 0.34 - Math.max(0, 0.62 - y) * 0.3, y - 0.72, 0.05), 0.02), lo, hi, 0.036, 1)
    const suela = sdfGeometry(
      (x, y, z) => {
        const p = suela2d(x, z) - 0.02
        // tacos: ranuras cruzadas en el borde de abajo, y taco separado del arco
        const taco = Math.max(Math.abs(((z * 7 + 20) % 1) - 0.5) * 0.14 - 0.018, y - 0.075)
        const arco = box(x, y, z + 0.06, 1, 0.06, 0.09, 0.02)
        return smax(smax(Math.max(p, Math.abs(y - 0.09) - 0.08), -Math.max(taco, -0.09 - p), 0.01), -arco, 0.02)
      },
      [-0.48, -0.03, -0.78],
      [0.48, 0.24, 1.08],
      0.032,
      1,
    )
    // cordones: se busca la superficie del empeine para apoyarlos justo encima
    const sup = (x: number, y: number) => {
      let z = 1.2
      for (let i = 0; i < 160 && botaOut(x, y, z) > 0.012; i++) z -= 0.008
      return z
    }
    const rows = [0.62, 0.74, 0.86, 0.98, 1.1, 1.2]
    const W = 0.13
    const q = (s: number, i: number): P => [s * W, rows[i], sup(s * W, rows[i]) + 0.012]
    const lazos: THREE.BufferGeometry[] = [tube([q(-1, 0), [0, rows[0], sup(0, rows[0]) + 0.03], q(1, 0)], 0.017, 14, 6)]
    for (let i = 0; i < rows.length - 1; i++)
      for (const s of [-1, 1]) {
        const y = (rows[i] + rows[i + 1]) / 2
        lazos.push(tube([q(s, i), [0, y, sup(0, y) + 0.028 + (s > 0 ? 0.02 : 0)], q(-s, i + 1)], 0.017, 16, 6))
      }
    // moño
    const top = q(0, rows.length - 1)
    for (const s of [-1, 1]) {
      lazos.push(tube([top, [s * 0.12, top[1] + 0.05, top[2] + 0.05], [s * 0.2, top[1] - 0.04, top[2] + 0.03], [s * 0.1, top[1] - 0.06, top[2] + 0.05], top], 0.016, 26, 6))
      lazos.push(tube([top, [s * 0.06, top[1] - 0.12, top[2] + 0.07], [s * 0.1, top[1] - 0.28, top[2] + 0.1]], 0.016, 14, 6))
    }
    const lengueta = tube([[0, 0.74, sup(0, 0.74) - 0.1], [0, 0.95, sup(0, 0.9) - 0.03], [0, 1.3, sup(0, 1.2) - 0.02], [0, 1.4, sup(0, 1.2) + 0.03]], 0.1, 24, 12).scale(1, 1, 1)
    return { bota, punta, talon, suela, lazos, lengueta, ojales: rows.flatMap((_, i) => [q(-1, i), q(1, i)]) }
  })
  return (
    <>
      {[-0.5, 0.5].map((x) => (
        <group key={x} position={[x, -1.7, 0.6]} rotation={[0, x * 0.16, 0]} scale={[x < 0 ? -1 : 1, 1, 1]}>
          <mesh geometry={g.suela} material={M.suela} castShadow receiveShadow />
          <mesh geometry={g.bota} material={M.bota} castShadow receiveShadow />
          <mesh geometry={g.punta} material={M.bota} castShadow />
          <mesh geometry={g.talon} material={M.bota} castShadow />
          <mesh geometry={g.lengueta} material={M.bota} castShadow />
          {/* cuello acolchado */}
          <mesh position={[0, 1.24, -0.29]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 1.02, 1]} material={M.puno} castShadow>
            <torusGeometry args={[0.305, 0.055, 12, 48]} />
          </mesh>
          {g.ojales.map((p, i) => (
            <mesh key={i} position={p} rotation={[-0.35, 0, 0]} material={AC.laton}>
              <torusGeometry args={[0.024, 0.01, 6, 14]} />
            </mesh>
          ))}
          {g.lazos.map((q, i) => (
            <mesh key={i} geometry={q} material={M.cordon} castShadow />
          ))}
        </group>
      ))}
    </>
  )
}

/* ------------------------------------------------------------------ conjunto */

export interface EppParams {
  amperaje: number
}

export function EppModel({ amperaje }: EppParams) {
  const { din } = filtroDin(amperaje)
  const shade = Math.min(1, 0.35 + (din - 9) * 0.12)
  const sticker = useCanvasTexture(
    256,
    80,
    (ctx, w, h) => {
      ctx.fillStyle = '#f3f3f0'
      ctx.fillRect(0, 0, w, h)
      ctx.fillStyle = '#111'
      ctx.font = 'bold 42px system-ui, sans-serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(`DIN ${din}`, w / 2, h * 0.38)
      ctx.font = '17px system-ui, sans-serif'
      ctx.fillText('EN 169 · 105 × 50 mm', w / 2, h * 0.8)
    },
    [din],
  )
  return (
    <group position={[0, -0.6, 0]}>
      <Perchero />
      <Part id="mascara" offset={[0, 1.5, 0]} labelAt={[-2.8, 4.1, 0]}>
        <Mascara sticker={sticker} />
      </Part>
      <Part id="vidrio" offset={[0, 1, 1.5]} labelAt={[-2.8, 2.8, 1.1]}>
        <group position={[-2.8, 2.67, 0.82]}>
          {/* vidrio inactínico: verde oscuro, más oscuro cuanto mayor es el DIN */}
          <mesh>
            <boxGeometry args={[1.22, 0.62, 0.04]} />
            <meshPhysicalMaterial color={new THREE.Color('#1d6a3c').multiplyScalar(1 - shade * 0.75)} roughness={0.06} clearcoat={1} clearcoatRoughness={0.03} envMapIntensity={0.7} />
          </mesh>
          {/* vidrio transparente de protección, adelante */}
          <mesh position={[0, 0, 0.05]} userData={{ shaded: true }}>
            <boxGeometry args={[1.22, 0.62, 0.015]} />
            <meshStandardMaterial color="#e8f0f5" roughness={0.05} transparent opacity={0.12} envMapIntensity={0.6} depthWrite={false} />
          </mesh>
        </group>
      </Part>
      <Part id="lentes" offset={[0, 1, 1]} labelAt={[0, 3.4, 0.6]}>
        <Lentes />
      </Part>
      <Part id="guantes" offset={[1.5, 0, 0]} labelAt={[2.6, 1.2, 0]}>
        <Guantes />
      </Part>
      <Part id="delantal" offset={[0, 0, -1.5]} labelAt={[0, 1.6, 0.3]}>
        <Delantal />
      </Part>
      <Part id="zapatos" offset={[0, -1, 1]} labelAt={[0, -0.2, 1.4]}>
        <Zapatos />
      </Part>
    </group>
  )
}
