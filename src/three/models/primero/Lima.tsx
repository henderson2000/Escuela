import { useMemo } from 'react'
import * as THREE from 'three'
import { Part } from '../../Part'
import { Label } from '../../Label'
import { AC, USO_R, perfilSuave } from '../../acabados'
import { latheGeometry } from '../../helpers'
import { box, sdfGeometry } from '../../sdf'
import { normalTex } from '../segundo/soldaduraShared'
import {  GRADO_INFO, sectionShape } from './Lima.data'
import type {  LimaParams } from './Lima.data'
export { FORMA_INFO, GRADO_INFO, limaParts, sectionShape } from './Lima.data'
export type { Forma, Picado, Grado, LimaParams } from './Lima.data'

/** Cuerpo de la lima: la sección se "estira" a lo largo de X y se afina hacia la punta. */
function loft(section: [number, number][], len: number, taper: (t: number) => [number, number]) {
  const n = section.length
  const seg = 40
  const pos: number[] = []
  const uv: number[] = []
  const idx: number[] = []
  // perímetro para las coordenadas de textura
  const per = [0]
  for (let k = 1; k <= n; k++) {
    const a = section[k - 1]
    const b = section[k % n]
    per.push(per[k - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]))
  }
  for (let i = 0; i <= seg; i++) {
    const t = i / seg
    const [sw, sh] = taper(t)
    for (let k = 0; k <= n; k++) {
      const [y, z] = section[k % n]
      pos.push(t * len, z * sh, y * sw)
      uv.push(t, per[k] / per[n])
    }
  }
  const row = n + 1
  for (let i = 0; i < seg; i++)
    for (let k = 0; k < n; k++) {
      const a = i * row + k
      const b = (i + 1) * row + k
      idx.push(a, b, a + 1, b, b + 1, a + 1)
    }
  // tapas
  for (const [i, flip] of [
    [0, true],
    [seg, false],
  ] as [number, boolean][]) {
    const [sw, sh] = taper(i / seg)
    const c = pos.length / 3
    pos.push((i / seg) * len, 0, 0)
    uv.push(0, 0)
    const ring = pos.length / 3
    for (let k = 0; k < n; k++) {
      const [y, z] = section[k]
      pos.push((i / seg) * len, z * sh, y * sw)
      uv.push(0, 0)
    }
    for (let k = 0; k < n; k++) {
      const a = ring + k
      const b = ring + ((k + 1) % n)
      if (flip) idx.push(c, a, b)
      else idx.push(c, b, a)
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}

/** contorno de la sección y medio ancho que falta cubrir con el hombro de la espiga (cm) */
const PERIMETRO = { plana: 5, paralela: 5, mediacana: 4.8, redonda: 2.6, cuadrada: 3, triangular: 3.6 }
const ANCHO = { plana: 0.55, paralela: 0.55, mediacana: 0.5, redonda: 0, cuadrada: 0, triangular: 0.1 }

export function LimaModel(p: LimaParams) {
  const L = p.pulgadas * 2.54
  const sec = useMemo(() => sectionShape(p.forma), [p.forma])
  const tip = p.forma === 'paralela' ? 0.98 : 0.58
  const taper = (t: number): [number, number] => {
    // t = 0 en la punta: los últimos 2/3 del cuerpo son parejos y se afina el tercio de la punta
    const k = t < 0.36 ? tip + (1 - tip) * (t / 0.36) : 1
    return p.forma === 'paralela' ? [1, t < 0.36 ? 0.85 + 0.15 * (t / 0.36) : 1] : [k, Math.max(0.65, k)]
  }
  const body = useMemo(() => loft(sec, L, taper), [sec, L, p.forma])
  const paso = GRADO_INFO[p.grado].paso
  // dientes en relieve: cada surco sube de a poco y cae de golpe, como los talla el cincel
  const teeth = useMemo(() => {
    const N = 512
    const n = Math.max(6, Math.round(N / 2.4 / paso))
    const saw = (v: number) => {
      const f = v - Math.floor(v)
      return f < 0.75 ? f / 0.75 : (1 - f) / 0.25
    }
    return normalTex(
      N,
      (x, y) => {
        const u = x / N
        const v = y / N
        if (p.picado === 'escofina') {
          const m = Math.max(4, Math.round(n / 2.2))
          const fila = Math.floor(v * m)
          const a = (u * m + (fila % 2) * 0.5) % 1
          const b = (v * m) % 1
          // diente suelto con forma de lágrima, con la punta levantada
          const d = Math.hypot((a - 0.5) * 2.6, (b - 0.5) * 3.2)
          return d < 1 ? (1 - d) * (0.4 + a) * 9 : 0
        }
        const uno = saw(u * n + v * Math.round(n * 0.45))
        if (p.picado === 'simple') return uno * 3
        return Math.min(uno, saw(u * Math.round(n * 0.82) - v * Math.round(n * 0.6)) * 0.9 + 0.2) * 3
      },
      0.9,
      [Math.round(L / 2.5), Math.max(1, Math.round(PERIMETRO[p.forma] / 2.5))],
    )
  }, [p.picado, p.forma, paso, L])
  const handle = useMemo(
    () =>
      latheGeometry(
        perfilSuave([[0.72, 0], [0.78, 0.7], [0.95, 1.5], [1.2, 2.9], [1.3, 4.4], [1.22, 6.2], [1.12, 7.4], [1.2, 8.8], [1.26, 9.8], [1.12, 10.7], [0.7, 11.15], [0, 11.25]]),
        48,
        0.4,
      ).rotateZ(-Math.PI / 2),
    [],
  )
  const virola = useMemo(() => latheGeometry([[0.55, -0.02], [0.82, 0], [0.86, 0.06], [0.86, 0.9], [0.9, 0.96], [0.9, 1.08], [0.86, 1.14], [0.9, 1.3], [0.86, 1.36]], 48, 0.03).rotateZ(-Math.PI / 2), [])
  // espiga: sale del cuerpo con un hombro redondeado y se afina hasta la punta
  const tang = useMemo(
    () =>
      sdfGeometry(
        (x, y, z) => {
          const t = Math.min(1, Math.max(0, x / 6.2))
          const hombro = Math.max(0, 1 - x / 1.1)
          const w = 0.42 - 0.24 * t + ANCHO[p.forma] * hombro * hombro
          return box(x - 3, y, z, 3.2, 0.2 - 0.06 * t, w, 0.05) * 0.8
        },
        [-0.4, -0.5, -1.2],
        [6.5, 0.5, 1.2],
        0.09,
        0.3,
      ),
    [p.forma],
  )
  return (
    <group position={[-(L + 14.5) / 2, 2, 0]}>
      <Part id="punta" offset={[-3, 0, 0]} labelAt={[0.3, 1.1, 0]}>
        <mesh position={[0, 0, 0]}>
          <sphereGeometry args={[0.18, 12, 8]} />
          <meshStandardMaterial color="#facc15" emissive="#a16207" emissiveIntensity={0.4} transparent opacity={0.85} />
        </mesh>
      </Part>
      <Part id="cuerpo" offset={[0, 0, 0]} labelAt={[L * 0.55, 1.4, 0]}>
        <mesh geometry={body} castShadow receiveShadow>
          <meshStandardMaterial normalMap={teeth} normalScale={new THREE.Vector2(1.3, 1.3)} color="#9ea4ac" metalness={0.95} roughness={0.42} roughnessMap={USO_R} />
        </mesh>
        {p.seccion && (
          <group position={[L * 0.6, 4.2, 0]}>
            {/* la sección, agrandada al doble y mirando de frente */}
            <mesh scale={2}>
              <extrudeGeometry args={[new THREE.Shape(sec.map(([y, z]) => new THREE.Vector2(y, z))), { depth: 0.12, bevelEnabled: false }]} />
              <meshStandardMaterial color="#f97316" />
            </mesh>
            <mesh position={[0, -2.4, 0]}>
              <cylinderGeometry args={[0.025, 0.025, 2.8, 6]} />
              <meshBasicMaterial color="#f97316" />
            </mesh>
            <Label position={[0, 1.6, 0]} center style={{ pointerEvents: 'none' }}>
              <div className="dim-tag">sección (×2)</div>
            </Label>
          </group>
        )}
      </Part>
      <Part id="espiga" offset={[3.5, 0, 0]} labelAt={[L + 2.6, 0.9, 0]}>
        <mesh geometry={tang} position={[L - 0.05, 0, 0]} material={AC.forja} castShadow />
      </Part>
      <Part id="mango" offset={[8, 0, 0]} labelAt={[L + 9, 1.8, 0]}>
        <group position={[L + 3.3, 0, 0]}>
          <mesh geometry={handle} material={AC.madera} castShadow />
          {/* virola metálica: evita que la madera se raje al clavar la espiga */}
          <mesh geometry={virola} material={AC.pulido} castShadow />
        </group>
      </Part>
    </group>
  )
}
