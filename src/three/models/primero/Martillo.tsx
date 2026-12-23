import { useMemo } from 'react'
import * as THREE from 'three'
import { Part } from '../../Part'
import { Label } from '../../Label'
import { AC, LIMA_N, MADERA, USO_R, perfilSuave } from '../../acabados'
import { latheGeometry, useCanvasTexture } from '../../helpers'
import { blotch, canvasTex, rng, speckle } from '../segundo/soldaduraShared'
import type { MartilloParams } from './Martillo.data'
export { ETAPAS, martilloParts } from './Martillo.data'
export type { MartilloParams } from './Martillo.data'

const S = 2.2 // lado (cm)
const LEN = 9.5
const PENA = 3.5
const TIP = 0.5
const C1 = 4.5
const C2 = 5.5
const R = 0.5

const BIS = 0.05 // aristas matadas a lima
const BEVEL = { bevelEnabled: true, bevelSize: BIS, bevelThickness: BIS, bevelSegments: 2, bevelOffset: -BIS }
/** Las texturas de las extrusiones salen en cm: se llevan a una repetición cada 3 cm. */
const uvCm = (g: THREE.BufferGeometry) => {
  const uv = g.attributes.uv as THREE.BufferAttribute
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 3, uv.getY(i) / 3)
  return g
}

/** Peña: el perfil de costado (trapecio) se extruye a lo ancho. */
function penaGeometry() {
  const sh = new THREE.Shape()
  sh.moveTo(0, 0)
  sh.lineTo(PENA + BIS, 0)
  sh.lineTo(PENA + BIS, S)
  sh.lineTo(PENA, S)
  sh.lineTo(0, TIP)
  sh.closePath()
  return uvCm(new THREE.ExtrudeGeometry(sh, { depth: S - 2 * BIS, ...BEVEL }).translate(0, 0, -S / 2 + BIS))
}

/** Barra de `x0` a `x1` (con el ojo si corresponde), vista desde arriba y extruida en altura. */
function bodyGeometry(withHole: boolean, x0 = PENA, x1 = LEN) {
  const sh = new THREE.Shape()
  sh.moveTo(x0, -S / 2)
  sh.lineTo(x1, -S / 2)
  sh.lineTo(x1, S / 2)
  sh.lineTo(x0, S / 2)
  sh.closePath()
  if (withHole) {
    const h = new THREE.Path()
    h.absarc(C1, 0, R, Math.PI / 2, (3 * Math.PI) / 2, false)
    h.lineTo(C2, -R)
    h.absarc(C2, 0, R, -Math.PI / 2, Math.PI / 2, false)
    h.lineTo(C1, R)
    sh.holes.push(h)
  }
  // la forma está en el plano (x, z): se extruye en y
  return uvCm(new THREE.ExtrudeGeometry(sh, { depth: S - 2 * BIS, ...BEVEL, curveSegments: 24 }).rotateX(Math.PI / 2).translate(0, S - BIS, 0))
}

type P3 = [number, number, number]
const DIM_COLOR = '#facc15'
const ARROW = new THREE.ConeGeometry(0.07, 0.24, 12).translate(0, -0.12, 0)
const DIM_MAT = new THREE.MeshBasicMaterial({ color: DIM_COLOR })

/**
 * Cota como en el plano: líneas auxiliares que salen de la pieza (a → la, b → lb, con un poquito de
 * sobrante), línea de cota con flechas entre la y lb, y el número en el medio, del lado de afuera.
 */
function Dim({ a, b, la, lb, text, push = [0, 0, 0] }: { a: P3; b: P3; la: P3; lb: P3; text: string; push?: P3 }) {
  const { lines, arrows, mid } = useMemo(() => {
    const A = new THREE.Vector3(...a)
    const B = new THREE.Vector3(...b)
    const LA = new THREE.Vector3(...la)
    const LB = new THREE.Vector3(...lb)
    // las auxiliares pasan 1,5 mm de la línea de cota
    const ext = (from: THREE.Vector3, to: THREE.Vector3) => {
      const d = to.clone().sub(from)
      const len = d.length()
      return len < 1e-6 ? to.clone() : to.clone().add(d.multiplyScalar(0.15 / len))
    }
    const pts = [A, ext(A, LA), B, ext(B, LB), LA, LB]
    const dir = LB.clone().sub(LA).normalize()
    const q1 = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().negate())
    const q2 = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir)
    const m = LA.clone().add(LB).multiplyScalar(0.5).add(new THREE.Vector3(...push))
    return {
      lines: new THREE.BufferGeometry().setFromPoints(pts),
      arrows: [
        { p: LA, q: q1 },
        { p: LB, q: q2 },
      ],
      mid: [m.x, m.y, m.z] as P3,
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [a.join(), b.join(), la.join(), lb.join(), push.join()])
  return (
    <group>
      <lineSegments geometry={lines}>
        <lineBasicMaterial color={DIM_COLOR} />
      </lineSegments>
      {/* las flechas apuntan hacia afuera, contra las líneas auxiliares */}
      {arrows.map((ar, i) => (
        <mesh key={i} geometry={ARROW} material={DIM_MAT} position={ar.p} quaternion={ar.q} />
      ))}
      <Label position={mid} center style={{ pointerEvents: 'none' }}>
        <div className="dim-tag">{text}</div>
      </Label>
    </group>
  )
}

/** Contorno resaltado del ojo oblongo. */
const OJO_MARCA = (() => {
  const obl = (r: number, p: THREE.Path) => {
    p.absarc(C1, 0, r, Math.PI / 2, (3 * Math.PI) / 2, false)
    p.absarc(C2, 0, r, -Math.PI / 2, Math.PI / 2, false)
    p.closePath()
    return p
  }
  const s = obl(R + 0.12, new THREE.Shape()) as THREE.Shape
  s.holes.push(obl(R + 0.05, new THREE.Path()))
  return new THREE.ShapeGeometry(s, 20).rotateX(-Math.PI / 2)
})()

/** Línea trazada con la punta: fina y apenas por encima de la cara (de arriba o del frente). */
function Raya({ a, b, color }: { a: P3; b: P3; color: string }) {
  const front = a[2] === b[2] && a[1] !== b[1]
  const d: P3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
  const len = Math.hypot(...d)
  const m: P3 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + (front ? 0 : 0.005), (a[2] + b[2]) / 2 + (front ? 0.005 : 0)]
  const rot: P3 = front ? [0, 0, Math.atan2(d[1], d[0])] : [-Math.PI / 2, 0, -Math.atan2(d[2], d[0])]
  return (
    <mesh position={m} rotation={rot}>
      <planeGeometry args={[len, 0.028]} />
      <meshBasicMaterial color={color} />
    </mesh>
  )
}

/** Acero trabajado: tono desparejo y rayas (cruzadas de lima, o largas de lija en la pieza terminada). */
const metal = (fina: boolean) =>
  canvasTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#dfe2e6'
    ctx.fillRect(0, 0, w, h)
    blotch(ctx, w, h, 16, 'rgba(96,104,116,0.07)', 150, 21)
    blotch(ctx, w, h, 14, 'rgba(255,255,255,0.12)', 130, 34)
    const r = rng(12)
    for (let i = 0; i < 900; i++) {
      ctx.strokeStyle = r() < 0.55 ? `rgba(52,58,68,${0.05 + r() * 0.2})` : `rgba(255,255,255,${0.08 + r() * 0.3})`
      ctx.lineWidth = 0.5 + r() * 0.9
      const x = r() * w
      const y = r() * h
      const l = fina ? 90 + r() * 260 : 40 + r() * 130
      const a = fina ? (r() - 0.5) * 0.05 : (i % 3 ? 0.75 : -0.6) + (r() - 0.5) * 0.12
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l)
      ctx.stroke()
    }
  })
const LIMADO = metal(false)
const LIJADO = metal(true)

export function MartilloModel({ etapa, cotas, caras }: MartilloParams) {
  const pena = useMemo(penaGeometry, [])
  const body = useMemo(() => bodyGeometry(etapa >= 4), [etapa])
  const bar = useMemo(() => bodyGeometry(false, 0, etapa === 0 ? LEN + 0.5 : LEN), [etapa])
  // cascarilla de laminación (barra en bruto): gris azulada con manchas de óxido
  const scale = useCanvasTexture(
    512,
    512,
    (ctx, w, h) => {
      ctx.fillStyle = '#4b5057'
      ctx.fillRect(0, 0, w, h)
      blotch(ctx, w, h, 40, 'rgba(40,46,58,0.45)', 90, 3)
      blotch(ctx, w, h, 26, 'rgba(132,78,44,0.32)', 60, 8)
      speckle(ctx, w, h, 26, 4)
    },
    [],
  )
  scale.wrapS = scale.wrapT = THREE.RepeatWrapping
  // sulfato de cobre: película rosada, pareja pero con la marca del pincel
  const copper = useCanvasTexture(
    512,
    512,
    (ctx, w, h) => {
      ctx.fillStyle = '#b4683f'
      ctx.fillRect(0, 0, w, h)
      blotch(ctx, w, h, 30, 'rgba(120,58,32,0.28)', 110, 5)
      blotch(ctx, w, h, 24, 'rgba(226,150,112,0.25)', 90, 9)
      for (let i = 0; i < 160; i++) {
        ctx.fillStyle = `rgba(${i % 2 ? '255,205,175' : '90,40,20'},0.05)`
        ctx.fillRect(0, (i * 53) % h, w, 1 + (i % 4))
      }
      speckle(ctx, w, h, 12, 2)
    },
    [],
  )
  copper.wrapS = copper.wrapT = THREE.RepeatWrapping
  const steel: THREE.MeshStandardMaterialParameters =
    etapa === 0
      ? { map: scale, metalness: 0.45, roughness: 0.78, normalMap: AC.fundicion.normalMap, normalScale: new THREE.Vector2(0.4, 0.4) }
      : etapa === 2
        ? { map: copper, metalness: 0.65, roughness: 0.48, normalMap: LIMA_N, normalScale: new THREE.Vector2(0.4, 0.4) }
        : etapa >= 5
          ? { color: '#cfd4d9', map: LIJADO, metalness: 0.88, roughness: 0.26, roughnessMap: USO_R }
          : { color: '#c4c9d0', map: LIMADO, metalness: 0.72, roughness: 0.5, roughnessMap: USO_R, normalMap: LIMA_N, normalScale: new THREE.Vector2(1, 1) }
  const rayado = etapa === 2 ? '#f7e3cf' : '#4a4e55'
  // cabo: óvalo que se ensancha en la empuñadura, con el espesor del ojo
  const cabo = useMemo(
    () =>
      latheGeometry([...perfilSuave([[0, -16.8], [0.8, -16.7], [1.12, -16.2], [1.28, -14.6], [1.22, -11.5], [1.04, -8], [0.9, -3.5], [0.93, -1.2], [0.96, 0]]), [0.96, 2.2], [0.9, 2.34], [0, 2.36]], 40, 0.4).scale(1, 1, 0.5),
    [],
  )
  const full = etapa < 4 // antes de cortar la peña la barra está entera
  return (
    <group position={[-LEN / 2, 0, 0]}>
      <Part id="cuerpo" labelAt={[LEN * 0.75, S + 0.5, 0]}>
        <mesh geometry={full ? bar : body} castShadow receiveShadow>
          <meshStandardMaterial key={etapa} {...steel} />
        </mesh>
        {etapa === 2 && (
          <>
            {/* líneas a 35, 45 y 55 mm y el eje a 11 mm, en la cara de arriba y en la del frente */}
            {[PENA, C1, C2].map((x) => (
              <Raya key={x} a={[x, S, -S / 2]} b={[x, S, S / 2]} color={rayado} />
            ))}
            <Raya a={[0, S, 0]} b={[LEN, S, 0]} color={rayado} />
            <Raya a={[PENA, 0, S / 2]} b={[PENA, S, S / 2]} color={rayado} />
            {/* diagonal de la peña */}
            <Raya a={[0, TIP, S / 2]} b={[PENA, S, S / 2]} color={rayado} />
            {/* oblongo trazado con compás */}
            {[C1, C2].map((x, i) => (
              <mesh key={x} position={[x, S + 0.006, 0]} rotation={[-Math.PI / 2, 0, i ? -Math.PI / 2 : Math.PI / 2]}>
                <ringGeometry args={[R - 0.025, R, 32, 1, 0, Math.PI]} />
                <meshBasicMaterial color={rayado} />
              </mesh>
            ))}
            {[-R, R].map((z) => (
              <Raya key={z} a={[C1, S, z]} b={[C2, S, z]} color={rayado} />
            ))}
            {/* puntos de granete */}
            {[C1, C2].map((x) => (
              <mesh key={x} position={[x, S + 0.012, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <circleGeometry args={[0.06, 16]} />
                <meshStandardMaterial color="#1b1b1d" metalness={0.8} roughness={0.4} />
              </mesh>
            ))}
          </>
        )}
        {etapa === 3 &&
          [C1, (C1 + C2) / 2, C2].map((x) => (
            <group key={x} position={[x, S, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <mesh position={[0, 0, 0.006]}>
                <circleGeometry args={[R * 0.96, 32]} />
                <meshStandardMaterial color="#0d0f12" />
              </mesh>
              {/* rebaba brillante del borde */}
              <mesh position={[0, 0, 0.004]}>
                <ringGeometry args={[R * 0.96, R * 1.05, 32]} />
                <meshStandardMaterial color="#e6e9ed" metalness={1} roughness={0.3} />
              </mesh>
            </group>
          ))}
      </Part>
      {etapa >= 4 && (
        <Part id="pena" offset={[-2, 0, 0]} labelAt={[1.2, S, 0]}>
          <mesh geometry={pena} castShadow receiveShadow>
            <meshStandardMaterial key={etapa} {...steel} />
          </mesh>
        </Part>
      )}
      {etapa >= 3 && (
        <Part id="ojo" offset={[0, 2.5, 0]} labelAt={[(C1 + C2) / 2, S + 0.9, 0]}>
          <mesh geometry={OJO_MARCA} position={[0, S + 0.02, 0]}>
            <meshBasicMaterial color="#36c2ff" transparent opacity={0.5} />
          </mesh>
        </Part>
      )}
      {etapa >= 5 && (
        <Part id="cabo" offset={[0, -3, 0]} labelAt={[(C1 + C2) / 2, -6, 0]}>
          <mesh geometry={cabo} position={[(C1 + C2) / 2, 0, 0]} castShadow receiveShadow>
            <meshPhysicalMaterial map={MADERA} roughness={0.45} clearcoat={0.8} clearcoatRoughness={0.2} />
          </mesh>
          {/* cuña de acero que abre la madera dentro del ojo */}
          <mesh position={[(C1 + C2) / 2, 2.36, 0]} material={AC.acero}>
            <boxGeometry args={[1.1, 0.04, 0.09]} />
          </mesh>
        </Part>
      )}
      {caras && (
        <>
          {[
            { n: 1, p: [LEN / 2, S / 2, S / 2 + 0.02] as [number, number, number] },
            { n: 6, p: [LEN / 2, S / 2, -S / 2 - 0.02] as [number, number, number] },
            { n: 3, p: [LEN / 2, S + 0.02, 0] as [number, number, number] },
            { n: 4, p: [LEN / 2, -0.02, 0] as [number, number, number] },
            { n: 2, p: [LEN + 0.02, S / 2, 0] as [number, number, number] },
            { n: 5, p: [-0.02, S / 2, 0] as [number, number, number] },
          ].map((c) => (
            <Label key={c.n} position={c.p} center style={{ pointerEvents: 'none' }}>
              <div className="face-tag">{c.n}</div>
            </Label>
          ))}
        </>
      )}
      {cotas && (
        <group>
          {/* largo total, abajo del frente */}
          <Dim a={[0, 0, S / 2]} b={[LEN, 0, S / 2]} la={[0, -0.9, S / 2]} lb={[LEN, -0.9, S / 2]} text="95" push={[0, -0.35, 0]} />
          {/* largo de la peña, arriba del frente */}
          <Dim a={[0, TIP, S / 2]} b={[PENA, S, S / 2]} la={[0, S + 0.9, S / 2]} lb={[PENA, S + 0.9, S / 2]} text="35" push={[0, 0.35, 0]} />
          {/* alto de la punta y lado de la barra */}
          <Dim a={[0, 0, S / 2]} b={[0, TIP, S / 2]} la={[-0.9, 0, S / 2]} lb={[-0.9, TIP, S / 2]} text="5" push={[-0.45, 0, 0]} />
          <Dim a={[LEN, 0, S / 2]} b={[LEN, S, S / 2]} la={[LEN + 0.9, 0, S / 2]} lb={[LEN + 0.9, S, S / 2]} text="□22" push={[0.55, 0, 0]} />
          {/* centros del ojo, medidos desde la punta, sobre la cara de arriba */}
          <Dim a={[0, TIP, -S / 2]} b={[C1, S, 0]} la={[0, S, -S / 2 - 0.9]} lb={[C1, S, -S / 2 - 0.9]} text="45" push={[0, 0, -0.35]} />
          <Dim a={[0, TIP, -S / 2]} b={[C2, S, 0]} la={[0, S, -S / 2 - 1.8]} lb={[C2, S, -S / 2 - 1.8]} text="55" push={[0, 0, -0.35]} />
          {/* ancho del ojo, llevado afuera por la derecha */}
          <Dim a={[C2, S, -R]} b={[C2, S, R]} la={[LEN + 1.9, S, -R]} lb={[LEN + 1.9, S, R]} text="10" push={[0.5, 0, 0]} />
        </group>
      )}
    </group>
  )
}
