import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { Part } from '../../Part'
import { Caja } from '../../Caja'
import { useKeepRendering } from '../../keepRendering'
import { Arc } from './Arco'
import { useCanvasTexture } from '../../helpers'
import { BEAD_NZ, BEAD_TEX, HOT_GRAD, MILL_TEX, beadGeometry, blotch, canvasTex, drawPlate, normalTex, drawHeatTint, rng, smoothNoise, speckle } from './soldaduraShared'
import {  recomendada, diagnosticar } from './Soldadura.data'
import type { CordonParams, Diagnostico, UnionParams } from './Soldadura.data'
export { CORDON_PARTS, ELECTRODO_PARTS, EPP_PARTS, EQUIPO_PARTS, UNION_PARTS, designacion, diagnosticar, filtroDin, recomendada } from './Soldadura.data'
export type { CordonParams, Diagnostico, Union, Posicion, UnionParams } from './Soldadura.data'

const std = (color: string, metalness: number, roughness: number, extra: THREE.MeshPhysicalMaterialParameters = {}) =>
  new THREE.MeshPhysicalMaterial({ color, metalness, roughness, ...extra })

// granulado del revestimiento del electrodo (polvo prensado)
const nG = smoothNoise(12, 61)
const GRAIN = normalTex(256, (x, y) => nG(x, y, 256) * 0.5 + (((x * 7919 + y * 6271) % 31) / 31) * 0.5, 1.6, [2, 8])

/** Materiales de los modelos de soldadura. */
const MS = {
  core: std('#cfd3d8', 0.95, 0.25),
  flux: std('#cdbf9f', 0, 0.92, { normalMap: GRAIN ?? undefined }),
  fluxCut: std('#bfb294', 0, 0.95, { side: THREE.DoubleSide }),
  mill: std('#e3e6ea', 0.6, 0.55, { map: MILL_TEX ?? undefined }),
  mill2: std('#f1f3f5', 0.6, 0.52, { map: MILL_TEX ?? undefined }),
  bead: std('#d9dcdf', 0.8, 0.42, { map: BEAD_TEX ?? undefined }),
  iman: std('#a3161c', 0.15, 0.45),
  poste: std('#3a3f46', 0.6, 0.5),
  slag: std('#2d2a27', 0.1, 0.22, { clearcoat: 0.9, clearcoatRoughness: 0.15 }),
}

export { EquipoModel, type EquipoParams } from './SoldaduraEquipo'

/* ================================================================== electrodo */

export interface ElectrodoParams {
  diametro: number
  corte: boolean
}

export function ElectrodoModel({ diametro, corte }: ElectrodoParams) {
  const k = diametro / 3.25 // escala visual
  const L = 9
  const rA = 0.22 * k
  const rR = rA * 1.6
  const bare = 0.75
  const coatLen = L - bare
  const label = useCanvasTexture(
    256,
    2048,
    (ctx, w, h) => {
      // u = alrededor del electrodo, v = a lo largo: el texto se escribe "parado" para que quede a lo largo
      // revestimiento rutílico: polvo prensado gris beige, con grano
      ctx.fillStyle = '#d4c8a8'
      ctx.fillRect(0, 0, w, h)
      speckle(ctx, w, h, 30, 5)
      blotch(ctx, w, h, 30, 'rgba(150,135,105,0.25)', 30, 7)
      // impresión de la norma y el diámetro, como en los electrodos de verdad
      ctx.fillStyle = '#23407a'
      ctx.font = 'bold 64px system-ui, sans-serif'
      ctx.textBaseline = 'middle'
      ctx.textAlign = 'center'
      ctx.save()
      ctx.translate(w * 0.5, h * 0.2)
      ctx.rotate(-Math.PI / 2)
      ctx.fillText(`E6013  ·  ${String(diametro).replace('.', ',')} mm`, 0, 0)
      ctx.restore()
    },
    [diametro],
  )
  const theta0 = corte ? Math.PI * 0.5 : 0
  const thetaL = corte ? Math.PI * 1.5 : Math.PI * 2
  return (
    <group rotation={[0, 0, Math.PI / 2]} position={[0, 0.6, 0]}>
      <Part id="alma" offset={[0, 0, 1.2]} labelAt={[rA, 1.5, 0.4]}>
        <mesh castShadow material={MS.core}>
          <cylinderGeometry args={[rA, rA, L - 0.04, 32]} />
        </mesh>
        {/* chaflán del extremo de agarre */}
        <mesh position={[0, L / 2 - 0.01, 0]} material={MS.core}>
          <cylinderGeometry args={[rA * 0.9, rA, 0.04, 32]} />
        </mesh>
      </Part>
      <Part id="revestimiento" offset={[0, 0, -1.2]} labelAt={[rR, -1, 0.5]}>
        <group position={[0, -bare / 2, 0]}>
          <mesh castShadow>
            <cylinderGeometry args={[rR, rR, coatLen - 0.12, 48, 1, true, theta0, thetaL]} />
            <meshStandardMaterial map={label} roughness={0.92} normalMap={GRAIN ?? undefined} normalScale={new THREE.Vector2(0.6, 0.6)} side={THREE.DoubleSide} />
          </mesh>
          {/* hombro del lado del agarre */}
          <mesh position={[0, coatLen / 2 - 0.03, 0]} material={MS.flux}>
            <cylinderGeometry args={[rA * 1.02, rR, 0.12, 48, 1, false, theta0, thetaL]} />
          </mesh>
          {corte && (
            // caras del corte: se ve el espesor del revestimiento alrededor del alma
            <>
              {[theta0, theta0 + thetaL].map((t) => (
                <mesh key={t} position={[Math.sin(t) * (rA + rR) * 0.5, 0, Math.cos(t) * (rA + rR) * 0.5]} rotation={[0, t + Math.PI / 2, 0]} material={MS.fluxCut}>
                  <planeGeometry args={[rR - rA, coatLen - 0.12]} />
                </mesh>
              ))}
            </>
          )}
        </group>
        {/* punta de encendido: bisel del revestimiento y tinta de grafito que ayuda a encender el arco */}
        <mesh position={[0, -L / 2 + 0.09, 0]} material={MS.flux}>
          <cylinderGeometry args={[rR, rR * 0.82, 0.12, 48]} />
        </mesh>
        <mesh position={[0, -L / 2 + 0.24, 0]}>
          <cylinderGeometry args={[rR * 1.005, rR * 1.005, 0.18, 48, 1, true]} />
          <meshStandardMaterial color="#2a2a2c" roughness={0.6} />
        </mesh>
      </Part>
      <Part id="agarre" offset={[0, 1.2, 0]} labelAt={[0, L / 2 - 0.4, 0.6]}>
        {/* funda invisible: hace que el extremo desnudo se pueda tocar para ver qué es */}
        <mesh position={[0, L / 2 - bare / 2, 0]}>
          <cylinderGeometry args={[rA * 1.4, rA * 1.4, bare, 16, 1, true]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      </Part>
      <Part id="punta" offset={[0, -1.2, 0]} labelAt={[0, -L / 2, 0.6]}>
        <mesh position={[0, -L / 2 + 0.02, 0]} material={MS.core}>
          <cylinderGeometry args={[rA, rA * 0.96, 0.04, 32]} />
        </mesh>
      </Part>
    </group>
  )
}

/** Cordón con sus escamas: el paso entre ondas crece con la velocidad de avance. */
function useBeadGeo(d: Diagnostico, L: number, velocidad: number, scale = 1, pitch?: number) {
  return useMemo(
    () =>
      beadGeometry({
        len: L,
        width: d.ancho * 0.1 * scale,
        height: d.alto * 0.1 * scale,
        pitch: pitch ?? 0.11 * Math.max(0.6, velocidad),
        irregular: d.irregular,
      }),
    [d.ancho, d.alto, d.irregular, L, velocidad, scale, pitch],
  )
}

const L = 6 // largo del cordón
const T = 0.6 // espesor de chapa
const W = 1.6 // ancho de cada chapa
const PXU = 120

/** Marca de mordedura: canaleta irregular y oscura al borde del cordón. */
const MORDEDURA = canvasTex(1024, 32, (ctx, w, h) => {
  const r = rng(55)
  let k = 0.5
  for (let x = 0; x < w; x += 2) {
    k += (r() - 0.5) * 0.28
    k = Math.min(1, Math.max(0.12, k))
    const g = ctx.createLinearGradient(0, h / 2 - (h / 2) * k, 0, h / 2 + (h / 2) * k)
    g.addColorStop(0, 'rgba(10,11,14,0)')
    g.addColorStop(0.5, 'rgba(10,11,14,0.95)')
    g.addColorStop(1, 'rgba(10,11,14,0)')
    ctx.fillStyle = g
    ctx.fillRect(x, 0, 2, h)
  }
})

export function CordonModel(p: CordonParams) {
  const d = diagnosticar(p)
  // al tocar "Soldar" el electrodo recorre la junta; si se mueve un control, se ve el resultado terminado
  const [soldando, setSoldando] = useState(false)
  const pasada = p.pasada ?? 0
  const previa = useRef(pasada)
  useEffect(() => {
    if (pasada !== previa.current) setSoldando(pasada > 0)
    previa.current = pasada
  }, [pasada])
  useEffect(() => setSoldando(false), [p.diametro, p.corriente, p.arco, p.velocidad, p.angulo, p.escoria])

  const spatter = useMemo(() => {
    const rnd = rng(7)
    return Array.from({ length: Math.min(80, Math.round(d.salpicaduras)) }, () => {
      const side = rnd() < 0.5 ? -1 : 1
      return [-L / 2 + rnd() * L, 0.02, side * (d.ancho * 0.05 + 0.05 + rnd() * 0.9)] as [number, number, number]
    }).sort((a, b) => a[0] - b[0])
  }, [d.salpicaduras, d.ancho])
  const penW = Math.min(1.2, d.ancho * 0.06)
  const penD = Math.min(T, d.penetracion * 0.1)
  // la zona afectada por el calor crece con la intensidad y con un avance lento
  const heat = Math.min(1.4, d.ancho * 0.1 * (0.9 + (p.corriente / recomendada(p.diametro)[1]) * 0.5))
  const base = useMemo(() => canvasTex(L * PXU, W * 2 * PXU, (ctx, w, h) => drawPlate(ctx, w, h, { yc: h / 2, ground: 0.45 * PXU, gap: [0, w], seed: 41 })), [])
  const tint = useMemo(() => canvasTex(L * PXU, W * 2 * PXU, (ctx, w, h) => drawHeatTint(ctx, 0, w, h / 2, heat * PXU)), [heat])
  const bead = useBeadGeo(d, L, p.velocidad)
  const slag = useBeadGeo(d, L, p.velocidad, 1.12, 0.5)
  const tintGeo = useMemo(() => new THREE.PlaneGeometry(L, W * 2, 200, 1), [])
  // brillo del metal caliente detrás del arco: la textura se corre junto con el frente
  const hot = useMemo(() => {
    const t = HOT_GRAD?.clone() ?? null
    if (t) {
      t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping
      t.repeat.set(L / 1.5, 1)
      t.needsUpdate = true
    }
    const m = MS.bead.clone()
    m.emissive = new THREE.Color('#ffffff')
    m.emissiveMap = t
    m.emissiveIntensity = 0
    return { t, m }
  }, [])
  useEffect(
    () => () => {
      hot.t?.dispose()
      hot.m.dispose()
    },
    [hot],
  )
  const pistola = useRef<THREE.Group>(null)
  const varilla = useRef<THREE.Group>(null)
  const gotas = useRef<THREE.InstancedMesh>(null)
  const x = useRef(1.4) // avance: 0 a 1 suelda; después de 1 se enfría

  const pintar = (t: number) => {
    const k = Math.min(1, t)
    bead.setDrawRange(0, k >= 1 ? Infinity : Math.floor(((bead.index!.count / 6 / BEAD_NZ) | 0) * k) * BEAD_NZ * 6)
    slag.setDrawRange(0, t >= 1.35 ? Infinity : Math.max(0, Math.floor(((slag.index!.count / 6 / BEAD_NZ) | 0) * (k - 0.16))) * BEAD_NZ * 6)
    tintGeo.setDrawRange(0, k >= 1 ? Infinity : Math.floor(200 * k) * 6)
    if (gotas.current) gotas.current.count = k >= 1 ? spatter.length : spatter.filter((q) => q[0] < -L / 2 + L * k).length
    if (hot.t) hot.t.offset.x = 1 - k * hot.t.repeat.x
    hot.m.emissiveIntensity = t >= 1.4 ? 0 : 1.5 * Math.max(0, 1 - Math.max(0, t - 1) / 0.4)
    if (pistola.current) {
      pistola.current.visible = t < 1
      pistola.current.position.x = -L / 2 + 0.05 + (L - 0.1) * k
    }
    // el electrodo se va consumiendo
    if (varilla.current) varilla.current.position.y = -1.6 * k
  }
  useLayoutEffect(() => {
    x.current = soldando ? 0 : 1.4
    pintar(x.current)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [soldando, pasada, bead, slag, spatter])
  useKeepRendering(soldando)
  useFrame((_, dt) => {
    if (!soldando) return
    // la velocidad que se eligió también se nota acá
    x.current += (Math.min(dt, 0.05) / 9) * (x.current < 1 ? p.velocidad : 1)
    pintar(x.current)
    if (x.current >= 1.4) setSoldando(false)
  })

  const rc = p.diametro * 0.05
  const gap = Math.max(0.08, p.arco * p.diametro * 0.1)
  return (
    <group position={[0, 0, 0]}>
      <Part id="pieza" offset={[0, -1, 0]} labelAt={[-2.6, 0, -1.4]}>
        {[-1, 1].map((s) => (
          <mesh key={s} position={[0, -T / 2, s * (W / 2 + 0.005)]} material={MS.mill} castShadow receiveShadow>
            <boxGeometry args={[L, T, W - 0.01]} />
          </mesh>
        ))}
        <mesh position={[0, 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[L, W * 2]} />
          <meshStandardMaterial map={base ?? undefined} metalness={0.55} roughness={0.5} />
        </mesh>
        <mesh geometry={tintGeo} position={[0, 0.004, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <meshStandardMaterial map={tint ?? undefined} transparent metalness={0.4} roughness={0.5} polygonOffset polygonOffsetFactor={-2} depthWrite={false} />
        </mesh>
      </Part>
      {!soldando && (
        <Part id="penetracion" offset={[1.5, -0.5, 0]} labelAt={[L / 2 + 0.1, -0.3, 0.6]}>
          {/* corte del frente, pulido y atacado con ácido: zona afectada por el calor y metal fundido */}
          <mesh position={[L / 2 + 0.004, 0, 0]} rotation={[0, Math.PI / 2, 0]} scale={[penW * 1.45, Math.min(T, penD * 1.5), 1]}>
            <circleGeometry args={[1, 48, Math.PI, Math.PI]} />
            <meshStandardMaterial color="#6b625c" metalness={0.4} roughness={0.5} side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[L / 2 + 0.007, 0, 0]} rotation={[0, Math.PI / 2, 0]} scale={[penW, penD, 1]}>
            <circleGeometry args={[1, 48, Math.PI, Math.PI]} />
            <meshStandardMaterial color="#d2d7dc" metalness={0.45} roughness={0.35} emissive="#7a4a20" emissiveIntensity={0.2} side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[L / 2 + 0.01, 0, 0]} rotation={[0, Math.PI / 2, 0]} scale={[penW, penD, 1]}>
            <ringGeometry args={[0.96, 1.03, 48, 1, Math.PI, Math.PI]} />
            <meshBasicMaterial color="#3b2a1a" side={THREE.DoubleSide} />
          </mesh>
        </Part>
      )}
      <Part id="cordon" offset={[0, 1.2, 0]} labelAt={[-1, 0.5, 0.4]}>
        <mesh geometry={bead} position={[-L / 2, 0, 0]} material={soldando ? hot.m : MS.bead} castShadow frustumCulled={false} />
      </Part>
      {p.escoria && (
        <Part id="escoria" offset={[0, 2.2, 0]} labelAt={[1.5, 0.6, 0.3]}>
          <mesh geometry={slag} position={[-L / 2, 0.012, 0]} scale={[1, 1.15, 1]} material={MS.slag} frustumCulled={false} />
        </Part>
      )}
      <Part id="salpicaduras" offset={[0, 0.8, 0]} labelAt={[0, 0.3, 1.4]}>
        <Spatter points={spatter} meshRef={gotas} />
      </Part>
      {d.mordeduras &&
        !soldando &&
        [-1, 1].map((s) => (
          <mesh key={s} position={[0, 0.008, s * (d.ancho * 0.05 + 0.025)]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[L, 0.13]} />
            <meshStandardMaterial map={MORDEDURA ?? undefined} transparent depthWrite={false} roughness={0.9} polygonOffset polygonOffsetFactor={-3} />
          </mesh>
        ))}
      {soldando && (
        <group ref={pistola} position={[-L / 2, 0, 0]} userData={{ noBounds: true }}>
          <group position={[0, d.alto * 0.07 + gap, 0]}>
            <Arc power={0.5 + p.corriente / 130} u={2.4} chispas={0.5 + d.salpicaduras / 12} gap={gap / 2.4} charco={(d.ancho * 0.05) / 2.4} />
            {/* el electrodo se inclina hacia donde avanza, con el ángulo elegido */}
            <group rotation={[0, 0, (-(90 - p.angulo) * Math.PI) / 180]}>
              <group ref={varilla}>
                <Clip rc={rc} />
              </group>
              <mesh position={[0, 0.12, 0]}>
                <cylinderGeometry args={[rc * 1.62, rc * 1.45, 0.24, 24]} />
                <meshBasicMaterial color="#ff9a3c" toneMapped={false} />
              </mesh>
            </group>
          </group>
        </group>
      )}
    </group>
  )
}

/** Varilla del electrodo y pinza. Lo que ya se consumió queda escondido debajo de la punta encendida. */
function Clip({ rc }: { rc: number }) {
  const largo = 4.4
  const plano = useMemo(() => new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), [])
  const ref = useRef<THREE.Group>(null)
  const gl = useThree((st) => st.gl)
  useLayoutEffect(() => {
    const antes = gl.localClippingEnabled
    gl.localClippingEnabled = true
    return () => {
      gl.localClippingEnabled = antes
    }
  }, [gl])
  const mats = useMemo(() => {
    const f = MS.flux.clone()
    f.clippingPlanes = [plano]
    return f
  }, [plano])
  useEffect(() => () => mats.dispose(), [mats])
  useFrame(() => {
    const g = ref.current?.parent?.parent
    if (!g) return
    // plano que pasa por la punta, perpendicular al electrodo
    g.updateWorldMatrix(true, false)
    const o = new THREE.Vector3().setFromMatrixPosition(g.matrixWorld)
    const n = new THREE.Vector3(0, 1, 0).transformDirection(g.matrixWorld)
    plano.setFromNormalAndCoplanarPoint(n, o)
  })
  return (
    <group ref={ref}>
      <mesh position={[0, largo / 2, 0]} material={mats}>
        <cylinderGeometry args={[rc * 1.6, rc * 1.6, largo, 28]} />
      </mesh>
      <mesh position={[0, largo + 0.2, 0]} material={MS.core}>
        <cylinderGeometry args={[rc, rc, 0.5, 20]} />
      </mesh>
      {/* mandíbulas y mango de la pinza */}
      <group position={[0, largo + 0.35, 0]}>
        {[-1, 1].map((s) => (
          <Caja key={s} args={[0.95, 0.5, 0.2]} radius={0.06} position={[0.2, 0, s * (rc + 0.1)]} material={MS.poste} />
        ))}
        <mesh position={[1.65, 0.12, 0]} rotation={[0, 0, Math.PI / 2 + 0.08]} material={MS.poste}>
          <capsuleGeometry args={[0.24, 1.7, 8, 24]} />
        </mesh>
        <mesh position={[0.72, 0.05, 0]} rotation={[0, 0, Math.PI / 2 + 0.08]} material={MS.iman}>
          <cylinderGeometry args={[0.27, 0.27, 0.14, 24]} />
        </mesh>
      </group>
    </group>
  )
}

/** Salpicaduras: todas en una sola malla (una sola llamada de dibujo). */
function Spatter({ points, meshRef: ref }: { points: [number, number, number][]; meshRef: React.RefObject<THREE.InstancedMesh | null> }) {
  const invalidate = useThree((st) => st.invalidate)
  useLayoutEffect(() => {
    const mesh = ref.current
    if (!mesh) return
    const m = new THREE.Matrix4()
    points.forEach((q, i) => {
      const r = 1 + (i % 3) * 0.35
      m.makeScale(r, r * 0.55, r).setPosition(q[0], q[1] - 0.01, q[2])
      mesh.setMatrixAt(i, m)
    })
    mesh.count = points.length
    mesh.instanceMatrix.needsUpdate = true
    invalidate()
  }, [points, invalidate, ref])
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, 80]}>
      <sphereGeometry args={[0.035, 10, 8]} />
      <meshStandardMaterial color="#7d838b" metalness={0.75} roughness={0.4} />
    </instancedMesh>
  )
}

export { EppModel, type EppParams } from './Epp'

/* ================================================================== uniones y posiciones */

const TINTE = canvasTex(1024, 256, (ctx, w, h) => drawHeatTint(ctx, 0, w, h / 2, h / 2))

/** Piso pintado: cemento con la franja de seguridad y la palabra, para ubicar la posición. */
const PISO = canvasTex(1024, 768, (ctx, w, h) => {
  ctx.fillStyle = '#6d7277'
  ctx.fillRect(0, 0, w, h)
  blotch(ctx, w, h, 40, 'rgba(40,44,50,0.16)', 170, 3)
  blotch(ctx, w, h, 30, 'rgba(200,204,208,0.1)', 150, 6)
  speckle(ctx, w, h, 16, 5)
  ctx.save()
  ctx.beginPath()
  ctx.rect(0, 0, w, h)
  ctx.rect(26, 26, w - 52, h - 52)
  ctx.clip('evenodd')
  ctx.fillStyle = '#d9ab16'
  ctx.fillRect(0, 0, w, h)
  ctx.fillStyle = '#1a1b1d'
  for (let x = -h; x < w + h; x += 56) {
    ctx.beginPath()
    ctx.moveTo(x, h)
    ctx.lineTo(x + 28, h)
    ctx.lineTo(x + 28 + h, 0)
    ctx.lineTo(x + h, 0)
    ctx.fill()
  }
  ctx.restore()
  ctx.fillStyle = 'rgba(236,239,242,0.72)'
  ctx.font = '800 96px Arial, sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText('PISO', w / 2, h - 70)
})

/** Brazo con imán que sostiene la unión desde atrás, según la posición. */
function Posicionador({ posicion, rot, z, t }: { posicion: UnionParams['posicion']; rot: [number, number, number]; z: number; t: number }) {
  const g = useMemo(() => {
    const e = new THREE.Euler(...rot)
    const toma = new THREE.Vector3(0, -t / 2, z).applyEuler(e)
    const n = new THREE.Vector3(0, -1, 0).applyEuler(e)
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), n)
    const a = toma.clone().addScaledVector(n, 0.3)
    const suelo = -2.6
    const pts: THREE.Vector3[] = [a]
    if (posicion === 'plana') pts.push(new THREE.Vector3(a.x, suelo, a.z))
    else if (posicion === 'sobrecabeza') {
      const y = a.y + 0.75
      pts.push(new THREE.Vector3(a.x, y, a.z), new THREE.Vector3(-3.3, y, a.z), new THREE.Vector3(-3.3, suelo, a.z))
    } else pts.push(new THREE.Vector3(a.x, a.y, a.z - 1), new THREE.Vector3(a.x, suelo, a.z - 1))
    const tramos = pts.slice(1).map((b, i) => {
      const d = b.clone().sub(pts[i])
      return { p: pts[i].clone().add(b).multiplyScalar(0.5), q: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()), l: d.length() }
    })
    return { toma: toma.addScaledVector(n, 0.15), q, tramos, codos: pts.slice(1, -1), pie: pts[pts.length - 1] }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [posicion, z, t])
  return (
    <>
      <mesh position={g.toma} quaternion={g.q} material={MS.iman} castShadow>
        <cylinderGeometry args={[0.42, 0.48, 0.3, 36]} />
      </mesh>
      {g.tramos.map((s, i) => (
        <mesh key={i} position={s.p} quaternion={s.q} material={MS.poste} castShadow>
          <cylinderGeometry args={[0.13, 0.13, s.l, 24]} />
        </mesh>
      ))}
      {g.codos.map((c, i) => (
        <mesh key={i} position={c} material={MS.poste} castShadow>
          <sphereGeometry args={[0.2, 24, 16]} />
        </mesh>
      ))}
      <mesh position={[g.pie.x, g.pie.y + 0.06, g.pie.z]} material={MS.poste} castShadow>
        <cylinderGeometry args={[0.42, 0.5, 0.12, 36]} />
      </mesh>
    </>
  )
}

export function UnionModel({ union, posicion }: UnionParams) {
  // la unión se arma "plana" y después se gira según la posición
  const rot: [number, number, number] =
    posicion === 'plana' ? [0, 0, 0] : posicion === 'horizontal' ? [Math.PI / 2, 0, 0] : posicion === 'vertical' ? [Math.PI / 2, 0, Math.PI / 2] : [Math.PI, 0, 0]
  const t = 0.3
  const W = 2
  const LU = 5
  let p1: { pos: [number, number, number]; size: [number, number, number] }
  let p2: { pos: [number, number, number]; size: [number, number, number] }
  // cordón: punto medio de su base, inclinación (0 = plano, ±45° = en el rincón) y tamaño
  let bead: { pos: [number, number, number]; tilt: number; w: number; h: number }
  const fw = 0.5
  const a = fw / Math.SQRT2
  if (union === 'tope') {
    p1 = { pos: [0, 0, -W / 2 - 0.03], size: [LU, t, W] }
    p2 = { pos: [0, 0, W / 2 + 0.03], size: [LU, t, W] }
    bead = { pos: [0, t / 2, 0], tilt: 0, w: 0.42, h: 0.1 }
  } else if (union === 'solapada') {
    p1 = { pos: [0, 0, -W / 2 + 0.5], size: [LU, t, W] }
    p2 = { pos: [0, t, W / 2 - 0.5], size: [LU, t, W] }
    // rincón entre la cara de arriba de la pieza 1 y el canto de la pieza 2
    bead = { pos: [0, t / 2 + a / 2, -0.5 - a / 2], tilt: -Math.PI / 4, w: fw, h: 0.16 }
  } else if (union === 't') {
    p1 = { pos: [0, 0, 0], size: [LU, t, W * 1.6] }
    p2 = { pos: [0, W / 2 + t / 2, 0], size: [LU, W, t] }
    bead = { pos: [0, t / 2 + a / 2, t / 2 + a / 2], tilt: Math.PI / 4, w: fw, h: 0.16 }
  } else {
    p1 = { pos: [0, 0, -W / 2 + t / 2], size: [LU, t, W] }
    p2 = { pos: [0, W / 2 - t / 2, -W + t], size: [LU, W, t] }
    bead = { pos: [0, t / 2 + a / 2, -W + t * 1.5 + a / 2], tilt: Math.PI / 4, w: fw, h: 0.16 }
  }
  const geo = useMemo(() => beadGeometry({ len: LU - 0.4, width: bead.w, height: bead.h, pitch: 0.09, irregular: 0.15 }), [bead.w, bead.h])
  const tintes = useMemo(() => {
    const H = 0.55
    // media franja: del cordón (v = 0,5) hacia afuera
    const franja = (h: number) => {
      const g = new THREE.PlaneGeometry(LU - 0.4, h).translate(0, h / 2, 0)
      const uv = g.attributes.uv as THREE.BufferAttribute
      for (let i = 0; i < 4; i++) uv.setY(i, 0.5 + uv.getY(i) * 0.5 * (h / H))
      return g
    }
    type Q = { pos: [number, number, number]; rot: [number, number, number]; geo: THREE.BufferGeometry }
    const e = 0.003
    const sobre = (z: number, s: 1 | -1, h = H): Q => ({ pos: [0, t / 2 + e, z], rot: s < 0 ? [-Math.PI / 2, 0, 0] : [-Math.PI / 2, 0, Math.PI], geo: franja(h) })
    const pared = (z: number, s: 1 | -1, h = H): Q => ({ pos: [0, t / 2, z + s * e], rot: s > 0 ? [0, 0, 0] : [0, Math.PI, 0], geo: franja(h) })
    if (union === 'tope') return [sobre(0, 1), sobre(0, -1)]
    if (union === 'solapada') return [sobre(-0.5, -1), pared(-0.5, -1, t - 0.02)]
    if (union === 't') return [sobre(t / 2, 1), pared(t / 2, 1)]
    return [sobre(-W + t * 1.5, 1), pared(-W + t * 1.5, 1)]
  }, [union])
  return (
    <group position={[0, 1.2, 0]}>
      <Part id="piso" offset={[0, -1, 0]} labelAt={[-3, -2.2, 2]}>
        {/* placa de apoyo con la palabra PISO: muestra dónde es "abajo" */}
        <Caja args={[8, 0.24, 6]} radius={0.06} position={[0, -2.72, 0]} material={MS.poste} castShadow receiveShadow />
        <mesh position={[0, -2.597, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[7.8, 5.8]} />
          <meshStandardMaterial map={PISO ?? undefined} roughness={0.75} metalness={0.15} />
        </mesh>
        <Posicionador posicion={posicion} rot={rot} z={p1.pos[2]} t={t} />
      </Part>
      <group rotation={rot}>
        <Part id="pieza1" offset={[0, -0.8, -0.8]} labelAt={[-2, 0.3, p1.pos[2]]}>
          <Caja args={p1.size} radius={0.025} position={p1.pos} material={MS.mill} castShadow receiveShadow />
        </Part>
        <Part id="pieza2" offset={[0, 0.8, 0.8]} labelAt={[2, p2.pos[1] + 0.3, p2.pos[2]]}>
          <Caja args={p2.size} radius={0.025} position={p2.pos} material={MS.mill2} castShadow receiveShadow />
        </Part>
        <Part id="cordon" offset={[0, 1.2, 0]} labelAt={[0, bead.pos[1] + 0.4, bead.pos[2]]}>
          {/* colores del calor en las dos caras, a cada lado del cordón */}
          {tintes.map((q, i) => (
            <mesh key={i} position={q.pos} rotation={q.rot} geometry={q.geo}>
              <meshStandardMaterial map={TINTE ?? undefined} transparent depthWrite={false} metalness={0.4} roughness={0.5} polygonOffset polygonOffsetFactor={-2} />
            </mesh>
          ))}
          <group position={bead.pos} rotation={[bead.tilt, 0, 0]}>
            <mesh geometry={geo} position={[-(LU - 0.4) / 2, 0, 0]} material={MS.bead} castShadow />
          </group>
        </Part>
      </group>
    </group>
  )
}
