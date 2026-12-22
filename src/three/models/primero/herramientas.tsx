import { useMemo } from 'react'
import * as THREE from 'three'
import { Caja } from '../../Caja'
import { AC, USO_R, perfilSuave } from '../../acabados'
import { latheGeometry } from '../../helpers'
import { box, cone, sdfGeometry, smax, smin, tube, type Sdf } from '../../sdf'
import { canvasTex, normalTex, rng } from '../segundo/soldaduraShared'

/* ------------------------------------------------------------------ */
/* Herramientas de banco a escala real (1 unidad = 1 cm), compartidas  */
/* por Ajuste y Hojalatería: martillos, escuadras, gramil, punta,      */
/* granete, compás, tijera, bigornia y mármol de trazar.               */
/* ------------------------------------------------------------------ */

export type V3 = [number, number, number]

/** Moleteado en diamante (relieve del agarre de las puntas y granetes). */
const KNURL_N = normalTex(
  128,
  (x, y) => {
    const a = Math.abs(((x + y) % 16) - 8)
    const b = Math.abs(((x - y + 128) % 16) - 8)
    return Math.min(a, b) / 4
  },
  2.2,
  [3, 7],
)

/** Granito negro del mármol de trazar: grano fino, sin motas grandes (que titilaban de lejos). */
const GRANITE = canvasTex(
  512,
  512,
  (ctx, w, h) => {
    ctx.fillStyle = '#2b2d31'
    ctx.fillRect(0, 0, w, h)
    const r = rng(5)
    for (let i = 0; i < 14000; i++) {
      const g = r()
      ctx.fillStyle = g < 0.6 ? `rgba(8,8,10,${0.4 * r()})` : g < 0.95 ? `rgba(130,134,142,${0.24 * r()})` : `rgba(205,208,214,${0.22 * r()})`
      ctx.beginPath()
      ctx.arc(r() * w, r() * h, 0.8 + r() * 2.2, 0, 7)
      ctx.fill()
    }
  },
  [2, 1.3],
)

const std = (p: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(p)
const knurl = (color: string, roughness: number) => std({ color, metalness: 0.95, roughness, normalMap: KNURL_N ?? undefined, normalScale: new THREE.Vector2(1.5, 1.5) })

export const TM = {
  forged: AC.forja,
  polished: AC.pulido,
  steel: AC.acero,
  blued: AC.pavonado,
  knurl: knurl('#9ba0a7', 0.4),
  knurlDark: knurl('#3a3f47', 0.45),
  wood: AC.madera,
  grip: AC.pvcRojo,
  brass: AC.laton,
  hammertone: AC.fundicionAzul,
  granite: std({ map: GRANITE ?? undefined, roughness: 0.3, metalness: 0.02 }),
  graniteSide: std({ map: GRANITE ?? undefined, roughness: 0.7, color: '#c8c8c8' }),
  hole: std({ color: '#0b0c0e', roughness: 0.9 }),
}

/* ------------------------------------------------------------------ escala grabada */

/** Escala en milímetros grabada (textura para reglas y escuadras). */
export function scaleTex(lengthCm: number, widthPx = 128, marca = '') {
  return canvasTex(Math.round(lengthCm * 70), widthPx, (ctx, w, h) => {
    ctx.fillStyle = '#c2c7cd'
    ctx.fillRect(0, 0, w, h)
    // satinado del acero, a lo largo
    const r = rng(9)
    for (let y = 0; y < h; y++) {
      ctx.fillStyle = `rgba(${r() < 0.5 ? '255,255,255' : '50,56,64'},${r() * 0.07})`
      ctx.fillRect(0, y, w, 1)
    }
    ctx.strokeStyle = '#101215'
    ctx.fillStyle = '#101215'
    ctx.font = `600 ${Math.round(h * 0.23)}px Arial, sans-serif`
    ctx.textAlign = 'center'
    const mm = lengthCm * 10
    for (let i = 0; i <= mm; i++) {
      const x = 8 + (i / mm) * (w - 16)
      const l = i % 10 === 0 ? h * 0.42 : i % 5 === 0 ? h * 0.31 : h * 0.2
      ctx.lineWidth = i % 10 === 0 ? 2.2 : 1.3
      ctx.beginPath()
      ctx.moveTo(x, 0)
      ctx.lineTo(x, l)
      ctx.stroke()
      if (i % 10 === 0 && i > 0 && i < mm) ctx.fillText(String(i / 10), x, h * 0.66)
    }
    if (marca) {
      ctx.font = `600 ${Math.round(h * 0.15)}px Arial, sans-serif`
      ctx.textAlign = 'left'
      ctx.fillText(marca, 24, h * 0.92)
    }
  })
}

const Grabado = ({ tex }: { tex: THREE.Texture | null }) => (
  <meshStandardMaterial map={tex ?? undefined} metalness={0.75} roughness={0.42} roughnessMap={USO_R} polygonOffset polygonOffsetFactor={-1} />
)

/** Regla metálica de acero inoxidable (apoya en y = 0, a lo largo de x). */
export function SteelRule({ length = 30 }: { length?: number }) {
  const tex = useMemo(() => scaleTex(length, 128, 'ACERO INOXIDABLE'), [length])
  const L = length + 1.6
  const geo = useMemo(() => {
    // un extremo recto (el cero) y el otro redondeado, con el agujero para colgarla
    const s = new THREE.Shape()
    const w = 1.25
    s.moveTo(-L / 2, -w)
    s.lineTo(L / 2 - w, -w)
    s.absarc(L / 2 - w, 0, w, -Math.PI / 2, Math.PI / 2, false)
    s.lineTo(-L / 2, w)
    s.closePath()
    const hole = new THREE.Path()
    hole.absarc(L / 2 - 0.75, 0, 0.27, 0, Math.PI * 2, true)
    s.holes.push(hole)
    return new THREE.ExtrudeGeometry(s, { depth: 0.06, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 2, curveSegments: 20 }).rotateX(-Math.PI / 2)
  }, [L])
  return (
    <group position={[0, 0.02, 0]}>
      <mesh castShadow receiveShadow geometry={geo} material={TM.steel} />
      <mesh position={[-L / 2 + length / 2 + 0.02, 0.079, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[length, 2.44]} />
        <Grabado tex={tex} />
      </mesh>
    </group>
  )
}

/* ------------------------------------------------------------------ martillos */

/** Mango de madera ovalado: cintura fina debajo de la cabeza y panza donde va la mano. */
function handleGeometry(len: number, r = 0.78) {
  return latheGeometry(
    [
      ...perfilSuave([
        [0, -len],
        [r * 0.86, -len + 0.12],
        [r * 1.16, -len + 0.6],
        [r * 1.3, -len + 1.9],
        [r * 1.24, -len * 0.84],
        [r * 1.12, -len * 0.7],
        [r * 1.16, -len * 0.56],
        [r * 1.04, -len * 0.42],
        [r * 0.82, -len * 0.26],
        [r * 0.8, -3.6],
        [r * 0.98, -1.7],
      ]),
      [r * 0.98, 1.24],
      [0, 1.32],
    ],
    36,
    0.5,
  ).scale(1, 1, 0.72)
}

function Mango({ len, r }: { len: number; r?: number }) {
  const geo = useMemo(() => handleGeometry(len, r), [len, r])
  return (
    <>
      <mesh geometry={geo} material={TM.wood} castShadow />
      {/* cuñas de acero clavadas en la madera, arriba del ojo */}
      <mesh position={[0, 1.31, 0]} material={TM.steel}>
        <boxGeometry args={[0.9, 0.06, 0.1]} />
      </mesh>
      <mesh position={[0.05, 1.31, 0]} rotation={[0, 0.5, 0]} material={TM.steel}>
        <boxGeometry args={[0.1, 0.05, 0.7]} />
      </mesh>
    </>
  )
}

/** Cilindro a lo largo de x, con los cantos redondeados. */
const cylX = (x: number, y: number, z: number, a: number, b: number, r: number, e: number) => {
  const q = Math.hypot(y, z) - r + e
  const p = Math.abs(x - (a + b) / 2) - (b - a) / 2 + e
  return Math.min(Math.max(q, p), 0) + Math.hypot(Math.max(q, 0), Math.max(p, 0)) - e
}
/** Agujero ovalado del ojo (a lo largo de y). */
const ojo = (x: number, z: number, a: number, b: number) => (Math.hypot(x / a, z / b) - 1) * Math.min(a, b)

/**
 * Martillo de bola (de banco) de 300 g: boca redonda pulida, ojo con mejillas, cuello y bola.
 * La cabeza va a lo largo de x (boca en −x), el mango sale hacia −y. Origen = centro del ojo.
 */
export function BallPeenHammer({ len = 30 }: { len?: number }) {
  const head = useMemo(() => {
    const f: Sdf = (x, y, z) => {
      let d = cylX(x, y, z, -4.7, -3.2, 1.2, 0.18)
      d = smin(d, cone(x, y, z, [-3.2, 0, 0], [0, 0, 0], 0.88, 0.95), 0.6)
      d = smin(d, box(x, y, z, 1.45, 1.25, 1.12, 0.4), 0.8)
      d = smin(d, cone(x, y, z, [0, 0, 0], [3.4, 0, 0], 0.98, 0.76), 0.5)
      d = smin(d, Math.hypot(x - 4.2, y, z) - 1.12, 0.5)
      return smax(d, -ojo(x, z, 0.8, 0.6), 0.12)
    }
    return sdfGeometry(f, [-5, -1.6, -1.5], [5.6, 1.6, 1.5], 0.11, 0.22)
  }, [])
  // boca y bola pulidas
  const face = useMemo(() => latheGeometry([[0, -5.12], [0.7, -5.1], [1.05, -5.04], [1.22, -4.88], [1.225, -4.2], [1.19, -4.16]], 48, 0.06).rotateZ(-Math.PI / 2), [])
  return (
    <group>
      <mesh geometry={head} material={TM.forged} castShadow />
      <mesh geometry={face} material={TM.polished} castShadow />
      <mesh position={[4.2, 0, 0]} rotation={[0, 0, -Math.PI / 2]} material={TM.polished} castShadow>
        <sphereGeometry args={[1.135, 36, 20, 0, Math.PI * 2, 0, Math.PI * 0.56]} />
      </mesh>
      <Mango len={len} />
    </group>
  )
}

/** Martillo de hojalatero: boca cuadrada plana y peña en cuña (el filo queda a lo ancho, cruzado al mango). */
export function TinsmithHammer({ len = 32 }: { len?: number }) {
  const head = useMemo(() => {
    const f: Sdf = (x, y, z) => {
      // cuerpo cuadrado con las aristas matadas
      const oct = (Math.abs(y) + Math.abs(z)) * 0.7071 - 1.18
      let d = smax(box(x + 3.6, y, z, 1.75, 1, 1, 0.08), oct, 0.08)
      d = smin(d, box(x, y, z, 3.4, 0.84, 0.86, 0.2), 0.35)
      d = smin(d, box(x, y, z, 1.4, 1.2, 1.08, 0.3), 0.6)
      // peña: baja en cuña hasta el filo
      const h = 0.98 - (x - 1.2) * 0.2
      const w = Math.max(Math.abs(z) - 1, (Math.abs(y) - h) * 0.98, 1 - x, x - 5.45)
      d = smin(d, w, 0.3)
      return smax(d, -ojo(x, z, 0.75, 0.56), 0.1)
    }
    return sdfGeometry(f, [-5.6, -1.5, -1.4], [5.7, 1.5, 1.4], 0.1, 0.22)
  }, [])
  return (
    <group>
      <mesh geometry={head} material={TM.forged} castShadow />
      <Caja args={[0.5, 1.86, 1.86]} radius={0.12} smoothness={3} position={[-5.2, 0, 0]} material={TM.polished} castShadow />
      {/* filo de la peña, pulido */}
      <mesh position={[5.42, 0, 0]} rotation={[Math.PI / 2, 0, 0]} material={TM.polished} castShadow>
        <capsuleGeometry args={[0.15, 1.75, 6, 14]} />
      </mesh>
      <Mango len={len} r={0.72} />
    </group>
  )
}

/* ------------------------------------------------------------------ trazado */

/** Escuadra de 90° con talón: talón grueso de acero pavonado con remaches y hoja graduada. Apoyada plana. */
export function TrySquare({ blade = 20, stock = 12 }: { blade?: number; stock?: number }) {
  const tex = useMemo(() => scaleTex(blade, 128), [blade])
  return (
    <group>
      <Caja args={[1.6, 1.1, stock]} radius={0.1} smoothness={3} position={[-0.8, 0.55, stock / 2]} material={TM.blued} castShadow receiveShadow />
      {/* cara de apoyo rectificada */}
      <mesh position={[0.012, 0.55, stock / 2 + 1.3]} material={TM.polished}>
        <boxGeometry args={[0.03, 0.86, stock - 3]} />
      </mesh>
      {/* remaches de bronce, apenas salientes */}
      {[0.7, 1.9, stock - 1.6].map((z, i) => (
        <mesh key={z} position={[i === 1 ? -0.45 : -1.05, 1.09, z]} material={TM.brass}>
          <cylinderGeometry args={[0.2, 0.22, 0.06, 24]} />
        </mesh>
      ))}
      {/* hoja: sale del talón a 90° */}
      <Caja args={[blade + 1.6, 0.18, 2.6]} radius={0.04} smoothness={2} position={[blade / 2 - 0.8, 0.55, 1.3]} material={TM.steel} castShadow receiveShadow />
      <mesh position={[blade / 2 + 0.05, 0.642, 1.3]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[blade - 0.2, 2.52]} />
        <Grabado tex={tex} />
      </mesh>
    </group>
  )
}

/** Escuadra plana de hojalatero (en L, chapa de 2 mm graduada en los dos brazos). Apoyada plana. */
export function FlatSquare({ a = 30, b = 20, w = 3 }: { a?: number; b?: number; w?: number }) {
  const geo = useMemo(() => {
    const s = new THREE.Shape()
    s.moveTo(0, 0)
    s.lineTo(a, 0)
    s.lineTo(a, w)
    s.lineTo(w, w)
    s.lineTo(w, b)
    s.lineTo(0, b)
    s.closePath()
    // agujeros para colgarla en el tablero
    for (const [x, y] of [[a - 0.7, w / 2], [w / 2, b - 0.7]]) {
      const hole = new THREE.Path()
      hole.absarc(x, y, 0.28, 0, Math.PI * 2, true)
      s.holes.push(hole)
    }
    return new THREE.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2, curveSegments: 18 }).rotateX(Math.PI / 2).translate(0, 0.18, 0)
  }, [a, b, w])
  const la = a - 1.4
  const lb = b - w - 1.4
  const ta = useMemo(() => scaleTex(la, 128, 'INOX'), [la])
  const tb = useMemo(() => scaleTex(lb, 128), [lb])
  return (
    <group>
      <mesh geometry={geo} material={TM.steel} castShadow receiveShadow />
      <mesh position={[la / 2, 0.203, w / 2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[la, w - 0.06]} />
        <Grabado tex={ta} />
      </mesh>
      <mesh position={[w / 2, 0.203, w + lb / 2]} rotation={[-Math.PI / 2, 0, -Math.PI / 2]} receiveShadow>
        <planeGeometry args={[lb, w - 0.06]} />
        <Grabado tex={tb} />
      </mesh>
    </group>
  )
}

/** Punta de trazar de 20 cm: cuerpo moleteado, una punta recta y la otra doblada a 90°. Eje = x. */
export function Scriber() {
  const body = useMemo(
    () =>
      latheGeometry(
        [[0, -10.4], [0.03, -10.32], [0.13, -8.9], [0.17, -7.4], [0.18, -5.3], [0.3, -5.0], [0.36, -4.85], [0.36, -4.45], [0.3, -4.38], [0.3, -4.25], [0.36, -4.18], [0.36, 3.18], [0.3, 3.25], [0.3, 3.38], [0.36, 3.45], [0.36, 3.85], [0.3, 4.0], [0.18, 4.3], [0.17, 7]],
        28,
        0.08,
      ).rotateZ(-Math.PI / 2),
    [],
  )
  const grip = useMemo(() => new THREE.CylinderGeometry(0.375, 0.375, 7.2, 32, 1, true).rotateZ(Math.PI / 2), [])
  const bent = useMemo(() => tube([[6.9, 0, 0], [8.1, 0, 0], [8.75, 0, 0.12], [9.0, 0, 0.7], [9.02, 0, 1.3]], 0.17, 36, 14), [])
  return (
    <group>
      <mesh geometry={body} material={TM.polished} castShadow />
      <mesh geometry={grip} position={[-0.5, 0, 0]} material={TM.knurl} castShadow />
      <mesh geometry={bent} material={TM.polished} castShadow />
      <mesh position={[9.02, 0, 2.0]} rotation={[Math.PI / 2, 0, 0]} material={TM.polished} castShadow>
        <coneGeometry args={[0.17, 1.4, 16]} />
      </mesh>
    </group>
  )
}

/** Granete de 12 cm: punta cónica a 120°, cuerpo moleteado y cabeza achaflanada (algo aplastada por los golpes). Eje = x. */
export function CenterPunch() {
  const geo = useMemo(
    () => ({
      punta: latheGeometry([[0, 0], [0.19, 0.11], [0.23, 0.5], [0.44, 2.6], [0.47, 2.75]], 32, 0.08).rotateZ(-Math.PI / 2),
      cuerpo: latheGeometry([[0.47, 2.7], [0.5, 2.85], [0.5, 3.1], [0.46, 3.18], [0.46, 9.7], [0.5, 9.78], [0.5, 10.5], [0.4, 11.1], [0.41, 11.5]], 32, 0.08).rotateZ(-Math.PI / 2),
      cabeza: latheGeometry([[0.41, 11.45], [0.47, 11.7], [0.45, 11.86], [0.3, 11.95], [0, 11.98]], 32, 0.04).rotateZ(-Math.PI / 2),
      grip: new THREE.CylinderGeometry(0.5, 0.5, 6.4, 32, 1, true).rotateZ(Math.PI / 2),
    }),
    [],
  )
  return (
    <group>
      <mesh geometry={geo.punta} material={TM.polished} castShadow />
      <mesh geometry={geo.cuerpo} material={TM.blued} castShadow />
      <mesh geometry={geo.cabeza} material={TM.polished} castShadow />
      <mesh geometry={geo.grip} position={[6.44, 0, 0]} material={TM.knurlDark} castShadow />
    </group>
  )
}

/** Perilla moleteada con los cantos torneados (eje = y). */
function Perilla({ r, h }: { r: number; h: number }) {
  return (
    <group>
      <mesh material={TM.knurl} castShadow>
        <cylinderGeometry args={[r, r, h, 36, 1, true]} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[0, s * (h / 2 + 0.03), 0]} material={TM.polished}>
          <cylinderGeometry args={[r * (s > 0 ? 0.84 : 1), r * (s > 0 ? 1 : 0.84), 0.07, 36]} />
        </mesh>
      ))}
    </group>
  )
}

/** Gramil: base de fundición pintada, columna, brida con tuerca moleteada y la aguja de trazar. */
export function SurfaceGauge({ height = 10 }: { height?: number }) {
  const base = useMemo(() => {
    const f: Sdf = (x, y, z) => {
      let d = box(x, y - 1.0, z, 4.5, 0.85, 3, 0.35)
      d = smin(d, box(x, y - 1.8, z, 3.4, 0.75, 1.5, 0.4), 0.7)
      // canaleta en V de la cara del frente, para apoyarlo sobre ejes
      return smax(d, -((Math.abs(x) + 0) * 0.7071 - (z - 2.45) * 0.7071), 0.12)
    }
    return sdfGeometry(f, [-4.8, 0, -3.3], [4.8, 2.8, 3.3], 0.16, 0.25)
  }, [])
  const needle = useMemo(() => {
    const g = tube([[5.4, 0, 0], [0, 0, 0], [-7.6, 0, 0], [-8.8, -0.12, 0], [-9.35, -0.7, 0]], 0.15, 60, 14)
    return g
  }, [])
  return (
    <group>
      <mesh geometry={base} material={TM.hammertone} castShadow receiveShadow />
      <Caja args={[8.9, 0.24, 5.9]} radius={0.05} smoothness={2} position={[0, 0.12, 0]} material={TM.steel} castShadow />
      {/* tornillo de ajuste fino */}
      <group position={[2.6, 2.95, 0]}>
        <mesh position={[0, -0.3, 0]} material={TM.polished}>
          <cylinderGeometry args={[0.22, 0.22, 0.7, 16]} />
        </mesh>
        <Perilla r={0.68} h={0.45} />
      </group>
      {/* columna */}
      <mesh position={[0, 2.75, 0]} material={TM.steel} castShadow>
        <cylinderGeometry args={[0.8, 0.95, 0.6, 32]} />
      </mesh>
      <mesh position={[0, 13.3, 0]} material={TM.polished} castShadow>
        <cylinderGeometry args={[0.48, 0.48, 21.6, 28]} />
      </mesh>
      <mesh position={[0, 24.1, 0]} material={TM.polished}>
        <sphereGeometry args={[0.48, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
      </mesh>
      {/* brida que se desliza por la columna, con su tuerca moleteada */}
      <group position={[0, height, 0]}>
        <mesh material={TM.blued} castShadow>
          <cylinderGeometry args={[0.85, 0.85, 1.5, 32]} />
        </mesh>
        <mesh position={[0, 0, 0.95]} rotation={[Math.PI / 2, 0, 0]} material={TM.steel} castShadow>
          <cylinderGeometry args={[0.55, 0.62, 0.7, 28]} />
        </mesh>
        <mesh position={[0, 0, 1.3]} rotation={[Math.PI / 2, 0, 0]} material={TM.polished} castShadow>
          <cylinderGeometry args={[0.5, 0.5, 0.5, 28]} />
        </mesh>
        <group position={[0, 0, 1.8]} rotation={[Math.PI / 2, 0, 0]}>
          <Perilla r={0.78} h={0.5} />
        </group>
        <group position={[0, 0, 1.3]}>
          <mesh geometry={needle} material={TM.polished} castShadow />
          <mesh position={[-9.55, -1.15, 0]} rotation={[0, 0, 2.75]} material={TM.polished} castShadow>
            <coneGeometry args={[0.15, 1.05, 14]} />
          </mesh>
          <mesh position={[5.9, 0, 0]} rotation={[0, 0, -Math.PI / 2]} material={TM.polished}>
            <coneGeometry args={[0.15, 1.1, 14]} />
          </mesh>
        </group>
      </group>
    </group>
  )
}

/** Mármol de trazar de granito negro con los cantos achaflanados (arriba en y = 0). */
export function SurfacePlate({ w = 40, d = 26, h = 6 }: { w?: number; d?: number; h?: number }) {
  return (
    <group>
      <Caja args={[w, h, d]} radius={0.35} smoothness={3} position={[0, -h / 2 - 0.05, 0]} material={TM.graniteSide} castShadow receiveShadow />
      <mesh position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]} material={TM.granite} receiveShadow>
        <planeGeometry args={[w - 0.7, d - 0.7]} />
      </mesh>
      {/* insertos roscados de los costados, para levantarlo */}
      {[-1, 1].flatMap((s) =>
        [-1, 1].map((x) => (
          <mesh key={`${s}${x}`} position={[x * w * 0.36, -h * 0.5, s * (d / 2)]} rotation={[Math.PI / 2, 0, 0]} material={TM.steel}>
            <cylinderGeometry args={[0.6, 0.6, 0.06, 24]} />
          </mesh>
        )),
      )}
    </group>
  )
}

/* ------------------------------------------------------------------ hojalatería */

/** Compás de puntas: cabeza con resorte, patas templadas y tornillo de regulación. Apoyado plano. */
export function Dividers({ open = 0.22, len = 15 }: { open?: number; len?: number }) {
  const leg = useMemo(() => {
    // pata plana que se afina y termina en una punta redonda
    const f: Sdf = (x, y, z) => {
      const t = Math.min(1, Math.max(0, -y / (len - 2.4)))
      const d = box(x, y + (len - 2.4) / 2, z, 0.46 - 0.2 * t, (len - 2.4) / 2, 0.24 - 0.04 * t, 0.07)
      return smin(d, cone(x, y, z, [0, -len + 2.9, 0], [0, -len + 0.03, 0], 0.2, 0.02), 0.12)
    }
    return sdfGeometry(f, [-0.65, -len - 0.1, -0.4], [0.65, 0.2, 0.4], 0.085, 0.3)
  }, [len])
  const spring = useMemo(() => {
    const pts: V3[] = []
    for (let i = 0; i <= 16; i++) {
      const a = -0.95 + (i / 16) * (Math.PI + 1.9)
      pts.push([Math.cos(a) * 0.95, 1.05 + Math.sin(a) * 0.95, 0])
    }
    return tube(pts, 0.17, 60, 12)
  }, [])
  const hy = -Math.cos(open) * len * 0.42
  const hx = Math.sin(open) * len * 0.42
  return (
    // en el plano xy (patas hacia −y) y después acostado sobre la mesa
    <group rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.5, 0]}>
      {[-1, 1].map((s) => (
        <mesh key={s} geometry={leg} rotation={[0, 0, s * open]} material={TM.polished} castShadow />
      ))}
      {/* rodillo del pivote y resorte */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0.1, 0]} material={TM.steel} castShadow>
        <cylinderGeometry args={[0.5, 0.5, 0.72, 28]} />
      </mesh>
      <mesh geometry={spring} material={TM.steel} castShadow />
      <mesh position={[0, 2.75, 0]} material={TM.knurl} castShadow>
        <cylinderGeometry args={[0.32, 0.32, 1.5, 24]} />
      </mesh>
      <mesh position={[0, 2.05, 0]} material={TM.polished}>
        <cylinderGeometry args={[0.38, 0.38, 0.16, 24]} />
      </mesh>
      {/* tornillo con su tuerca moleteada: regula la abertura */}
      <mesh position={[0.35, hy, 0]} rotation={[0, 0, Math.PI / 2]} material={TM.brass} castShadow>
        <cylinderGeometry args={[0.13, 0.13, hx * 2 + 2, 16]} />
      </mesh>
      <group position={[hx + 0.72, hy, 0]} rotation={[0, 0, -Math.PI / 2]}>
        <Perilla r={0.46} h={0.42} />
      </group>
    </group>
  )
}

/** Mitad de la tijera: hoja con el filo y mango curvo con su cubierta de PVC. En el plano xz (y = espesor). */
function SnipHalf({ side }: { side: 1 | -1 }) {
  const { steel, edge, grip } = useMemo(() => {
    const P: V3[] = [[-0.6, 0, -0.3], [-3, 0, 0.35], [-6, 0, 0.95], [-10, 0, 1.55], [-14, 0, 1.95], [-17.3, 0, 1.95], [-19.4, 0, 1.45]]
    const chain = (x: number, y: number, z: number, from: number, r: number[]) => {
      let d = 1e9
      for (let i = from; i < P.length - 1; i++) d = smin(d, cone(x, y, z, P[i], P[i + 1], r[i], r[i + 1]), 0.25)
      return d
    }
    const fSteel: Sdf = (x, y, z0) => {
      const z = z0 * side
      // hoja: lomo curvo del lado de afuera y filo recto sobre z = 0
      const lomo = 1.15 * Math.sqrt(Math.max(0, 1 - ((x + 0.4) / 8.4) ** 2))
      const hoja = Math.max(-z - lomo, z - 0.04, Math.abs(y) - 0.2 - 0.05 * Math.max(0, -z), -1.4 - x, x - 7.9)
      const disco = Math.max(Math.hypot(x, z + 0.25) - 1.25, Math.abs(y) - 0.24)
      return smin(smin(hoja, disco, 0.2), chain(x, y * 1.35, z, 0, [0.62, 0.5, 0.42, 0.4, 0.38, 0.38, 0.36]), 0.5)
    }
    const lo: V3 = side > 0 ? [-20, -0.8, -1.8] : [-20, -0.8, -2.6]
    const hi: V3 = side > 0 ? [8.2, 0.8, 2.6] : [8.2, 0.8, 1.8]
    const s = new THREE.Shape()
    s.moveTo(0.9, -0.42 * side)
    s.quadraticCurveTo(5, -0.42 * side, 7.7, -0.02 * side)
    s.lineTo(7.7, 0.045 * side)
    s.lineTo(0.9, 0.045 * side)
    s.closePath()
    return {
      steel: sdfGeometry(fSteel, lo, hi, 0.13, 0.2),
      edge: new THREE.ExtrudeGeometry(s, { depth: 0.44, bevelEnabled: false, curveSegments: 20 }).rotateX(Math.PI / 2).translate(0, 0.22, 0),
      grip: sdfGeometry(
        (x, y, z) => {
          const d = chain(x, y * 1.12, z * side, 2, [0, 0, 0.6, 0.66, 0.68, 0.66, 0.6])
          // estrías del agarre
          return d + (x < -8 && x > -17 ? 0.022 * Math.sin(x * 5.5) : 0)
        },
        [-20.4, -0.8, side > 0 ? -0.2 : -3],
        [-5, 0.8, side > 0 ? 3 : 0.2],
        0.13,
        0.2,
      ),
    }
  }, [side])
  return (
    <group>
      <mesh geometry={steel} material={TM.forged} castShadow />
      <mesh geometry={edge} material={TM.polished} castShadow />
      <mesh geometry={grip} material={TM.grip} castShadow />
    </group>
  )
}

/** Tijera de hojalatero de corte recto (unos 26 cm), apenas abierta. Acostada sobre la mesa, punta hacia +x. */
export function TinSnips({ open = 0.08 }: { open?: number }) {
  return (
    <group position={[0, 0.7, 0]}>
      <group rotation={[0, open, 0]} position={[0, 0.21, 0]}>
        <SnipHalf side={1} />
      </group>
      <group rotation={[0, -open, 0]} position={[0, -0.21, 0]}>
        <SnipHalf side={-1} />
      </group>
      {/* bulón, arandela y tuerca del eje */}
      <mesh position={[0, 0.48, 0]} material={TM.steel} castShadow>
        <cylinderGeometry args={[0.68, 0.68, 0.08, 32]} />
      </mesh>
      <mesh position={[0, 0.66, 0]} material={TM.polished} castShadow>
        <cylinderGeometry args={[0.46, 0.48, 0.32, 6]} />
      </mesh>
      <mesh position={[0, 0.86, 0]} material={TM.steel}>
        <cylinderGeometry args={[0.2, 0.24, 0.12, 20]} />
      </mesh>
    </group>
  )
}

/** Bigornia de hojalatero: mesa de trabajo pulida, cuerno cónico, cuerno cuadrado, cintura y pie. */
export function Bigornia() {
  const body = useMemo(() => {
    const f: Sdf = (x, y, z) => {
      let d = box(x, y - 0.95, z, 6, 0.95, 4.5, 0.4)
      // arco del pie: apoya sólo en las cuatro puntas
      d = smax(d, -(Math.hypot(x / 3.4, (y + 0.4) / 1.1) - 1), 0.3)
      const w = 1.9 + Math.pow(Math.abs(y - 7) / 6, 2) * 1.6
      d = smin(d, Math.max(box(x, 0, z, w, 1, w * 0.8, 0.5), Math.abs(y - 7) - 5.6), 1.6)
      d = smin(d, box(x, y - 12.6, z, 4.5, 1.72, 3.1, 0.28), 1.3)
      // cuerno cónico (para curvar), con el lomo a la altura de la mesa
      d = smin(d, cone(x, y, z, [3.6, 12.05, 0], [15.4, 13.6, 0], 1.95, 0.28), 0.7)
      // cuerno cuadrado (para cantos y esquinas)
      const t = Math.min(1, Math.max(0, (-x - 4) / 7.4))
      const hh = 1.25 - 0.8 * t
      d = smin(d, box(x + 7.4, y - 13.95 + hh, z, 3.7, hh, 1.5 - 0.9 * t, 0.12) * 0.9, 0.5)
      return Math.max(d, -y)
    }
    return sdfGeometry(f, [-11.6, -0.2, -5], [16.2, 14.8, 5], 0.25, 0.12)
  }, [])
  return (
    <group>
      <mesh geometry={body} material={AC.fundicion} castShadow receiveShadow />
      {/* mesa rectificada */}
      <Caja args={[8.7, 0.24, 5.9]} radius={0.08} smoothness={2} position={[0, 14.27, 0]} material={TM.steel} castShadow receiveShadow />
      {/* agujeros para estampas */}
      <mesh position={[-3.2, 14.395, 1.4]} rotation={[-Math.PI / 2, 0, 0]} material={TM.hole}>
        <planeGeometry args={[0.95, 0.95]} />
      </mesh>
      <mesh position={[-3.2, 14.395, -1.4]} rotation={[-Math.PI / 2, 0, 0]} material={TM.hole}>
        <circleGeometry args={[0.38, 24]} />
      </mesh>
    </group>
  )
}
