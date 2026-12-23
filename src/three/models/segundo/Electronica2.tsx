import { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { Part } from '../../Part'
import { Caja } from '../../Caja'
import { USO_R } from '../../acabados'
import { tube } from '../../sdf'
import { Humo } from './Arco'
import { latheGeometry, useCanvasTexture } from '../../helpers'
import { useKeepRendering } from '../../keepRendering'
import { blotch, canvasTex, normalTex, rng, smoothNoise, speckle } from './soldaduraShared'
import { CM, Cable, type V3 } from '../compuShared'
import { EM } from '../electricShared'
import { COLORS, valueToBands } from '../../../lib/resistor'
import {  diagnosticarPunto, fuenteValores } from './Electronica2.data'
import type {  PuntoParams, Resultado, PcbParams, Etapa } from './Electronica2.data'
export { FUENTE_ETAPAS, FUENTE_PARTS, PCB_ETAPAS, PUNTO_PARTS, SOLDADOR_PARTS, diagnosticarPunto, fuenteValores, pcbParts } from './Electronica2.data'
export type { Estano, PuntoParams, Resultado, PcbParams, Etapa } from './Electronica2.data'

/* ------------------------------------------------------------------ */
/* Electrónica de 2do año: estación de soldado, punto de soldadura,     */
/* fabricación de un circuito impreso y fuente de alimentación lineal.  */
/* ------------------------------------------------------------------ */

const std = (p: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(p)
const SOLDER = std({ color: '#d3d7dc', metalness: 1, roughness: 0.2 })
const SOLDER_DULL = std({ color: '#9ea4ab', metalness: 0.7, roughness: 0.75, normalMap: normalTex(128, (x, y) => smoothNoise(3, 24)(x, y, 128), 3, [3, 3]) ?? undefined })
/** Placa de fibra de vidrio y epoxi: color miel verdoso con la trama tejida. */
const FIBRA = canvasTex(512, 512, (ctx, w, h) => {
  ctx.fillStyle = '#a89c62'
  ctx.fillRect(0, 0, w, h)
  for (let y = 0; y < h; y += 8)
    for (let x = 0; x < w; x += 8) {
      const par = (x / 8 + y / 8) % 2
      ctx.fillStyle = par ? 'rgba(226,216,160,0.16)' : 'rgba(84,78,38,0.14)'
      ctx.fillRect(x + (par ? 0 : 1), y + (par ? 1 : 0), par ? 8 : 6, par ? 6 : 8)
    }
  blotch(ctx, w, h, 24, 'rgba(92,84,40,0.12)', 120, 4)
  speckle(ctx, w, h, 10, 2)
}, [2, 2])
/** Canto cortado: capas de tela. */
const CANTO = canvasTex(256, 64, (ctx, w, h) => {
  ctx.fillStyle = '#a39763'
  ctx.fillRect(0, 0, w, h)
  for (let y = 0; y < h; y += 4) {
    ctx.fillStyle = y % 8 ? 'rgba(236,228,180,0.14)' : 'rgba(70,62,28,0.16)'
    ctx.fillRect(0, y, w, 2)
  }
  speckle(ctx, w, h, 40, 5)
})
const FR4 = std({ map: FIBRA, roughness: 0.42 })
const FR4_EDGE = std({ map: CANTO, roughness: 0.8 })
const COPPER = std({ color: '#c47a4e', metalness: 1, roughness: 0.4, roughnessMap: USO_R })
const TIN_LEAD = std({ color: '#c3c7cc', metalness: 1, roughness: 0.34, roughnessMap: USO_R })
const FLUX = new THREE.MeshPhysicalMaterial({ color: '#8a5312', roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.1, transparent: true, opacity: 0.42, depthWrite: false })

/* ================================================================== resistencia axial */

/** Resistencia de carbón con sus bandas, a lo largo de x, centrada en el origen (unidades: mm). */
function AxialResistor({ ohms, len = 6.3, d = 2.4 }: { ohms: number; len?: number; d?: number }) {
  const bands = valueToBands(ohms, 4, 5)
  const body = useMemo(
    () =>
      latheGeometry(
        [
          [0.01, -len / 2],
          [d * 0.42, -len / 2 + 0.1],
          [d * 0.5, -len / 2 + 0.6],
          [d * 0.43, -len / 2 + 1.4],
          [d * 0.43, len / 2 - 1.4],
          [d * 0.5, len / 2 - 0.6],
          [d * 0.42, len / 2 - 0.1],
          [0.01, len / 2],
        ],
        28,
        0.1,
      ).rotateZ(Math.PI / 2),
    [len, d],
  )
  const xs = [-len * 0.3, -len * 0.16, -len * 0.02, len * 0.3]
  return (
    <group>
      <mesh geometry={body} castShadow>
        <meshStandardMaterial color="#d9c29a" roughness={0.55} />
      </mesh>
      {bands.map((b, i) => (
        <mesh key={i} position={[xs[i], 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[d * (i === 0 || i === 3 ? 0.51 : 0.445), d * (i === 0 || i === 3 ? 0.51 : 0.445), 0.42, 24, 1, true]} />
          <meshStandardMaterial color={COLORS[b].hex} roughness={0.5} />
        </mesh>
      ))}
    </group>
  )
}

/* ================================================================== 1 · estación de soldado */

export interface SoldadorParams {
  encendido: boolean
  temperatura: number
}

function Spiral({ r0, r1, len, turns }: { r0: number; r1: number; len: number; turns: number }) {
  const geo = useMemo(() => {
    const pts: THREE.Vector3[] = []
    const n = turns * 24
    for (let i = 0; i <= n; i++) {
      const t = i / n
      const a = t * turns * Math.PI * 2
      const r = r0 + (r1 - r0) * t
      pts.push(new THREE.Vector3(t * len, Math.cos(a) * r, Math.sin(a) * r))
    }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n * 2, 0.09, 6, false)
  }, [r0, r1, len, turns])
  return <mesh geometry={geo} material={EM.steel} castShadow />
}

/** Soldador tipo lápiz: punta en el origen y el mango hacia +x (unidades: cm). */
function Iron({ hot }: { hot: number }) {
  const geo = useMemo(() => {
    const tip = latheGeometry(
      [
        [0.01, 0],
        [0.06, 0.15],
        [0.16, 0.9],
        [0.2, 1.8],
        [0.24, 2.6],
      ],
      24,
      0.05,
    ).rotateZ(-Math.PI / 2)
    const grip = latheGeometry(
      [
        [0.42, 0],
        [0.6, 0.4],
        [0.62, 1.2],
        [0.58, 2.2],
        [0.66, 4.2],
        [0.72, 6.6],
        [0.62, 8.2],
        [0.38, 8.8],
        [0.3, 10.6],
        [0.2, 11.2],
      ],
      32,
      0.08,
    ).rotateZ(-Math.PI / 2)
    return { tip, grip }
  }, [])
  // la punta caliente toma un tono algo más oscuro y dorado (óxido fino)
  const tipColor = new THREE.Color('#c9ccd1').lerp(new THREE.Color('#b08d57'), hot * 0.5)
  return (
    <group>
      <mesh geometry={geo.tip} castShadow>
        <meshStandardMaterial color={tipColor} metalness={1} roughness={0.25} />
      </mesh>
      {/* tubo de acero con la resistencia adentro y la tuerca que sujeta la punta */}
      <Part id="resistencia" offset={[0, 1.2, 0]} labelAt={[4.5, 0.7, 0]}>
        <mesh position={[5.0, 0, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.34, 0.36, 4.8, 24]} />
          <meshStandardMaterial color="#b7bcc3" metalness={0.95} roughness={0.32} emissive="#7a2a10" emissiveIntensity={hot * 0.12} />
        </mesh>
        <mesh position={[2.9, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={EM.nickel}>
          <cylinderGeometry args={[0.42, 0.42, 0.5, 6]} />
        </mesh>
      </Part>
      <Part id="mango" offset={[0, 1.6, 0]} labelAt={[12, 1.1, 0]}>
        <mesh geometry={geo.grip} position={[7.4, 0, 0]} castShadow>
          <meshPhysicalMaterial color="#1c3a7c" roughness={0.42} clearcoat={0.3} clearcoatRoughness={0.4} />
        </mesh>
        {[9.6, 10.2, 10.8, 11.4, 12.0].map((x) => (
          <mesh key={x} position={[x, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <torusGeometry args={[0.66, 0.06, 8, 28]} />
            <meshStandardMaterial color="#141414" roughness={0.85} />
          </mesh>
        ))}
      </Part>
    </group>
  )
}

function SpoolLabel() {
  return useCanvasTexture(
    512,
    512,
    (ctx, w, h) => {
      ctx.fillStyle = '#f0f0ea'
      ctx.fillRect(0, 0, w, h)
      ctx.fillStyle = '#1e3a8a'
      ctx.fillRect(0, 0, w, 132)
      ctx.textAlign = 'center'
      ctx.fillStyle = '#ffffff'
      ctx.font = 'bold 62px Arial'
      ctx.fillText('ESTAÑO', w / 2, 106)
      ctx.fillStyle = '#1b2433'
      ctx.font = 'bold 42px Arial'
      ctx.fillText('Sn60 Pb40', w / 2, 410)
      ctx.font = '32px Arial'
      ctx.fillText('1 mm · 100 g', w / 2, 452)
    },
    [],
  )
}

/** Esponja vegetal: poros de distinto tamaño y la marca oscura de limpiar la punta. */
const ESPONJA = canvasTex(512, 256, (ctx, w, h) => {
  ctx.fillStyle = '#d9a824'
  ctx.fillRect(0, 0, w, h)
  blotch(ctx, w, h, 20, 'rgba(150,100,10,0.22)', 70, 5)
  const r = rng(31)
  for (let i = 0; i < 900; i++) {
    const x = r() * w
    const y = r() * h
    const s = 0.8 + r() * r() * 5
    ctx.fillStyle = `rgba(104,68,8,${0.3 + r() * 0.4})`
    ctx.beginPath()
    ctx.ellipse(x, y, s, s * (0.6 + r() * 0.4), r() * 3, 0, 7)
    ctx.fill()
  }
  ctx.strokeStyle = 'rgba(46,32,14,0.5)'
  for (let i = 0; i < 9; i++) {
    ctx.lineWidth = 2 + r() * 5
    ctx.beginPath()
    const y = h * (0.3 + r() * 0.4)
    ctx.moveTo(w * (0.12 + r() * 0.1), y)
    ctx.lineTo(w * (0.3 + r() * 0.12), y + r() * 16 - 8)
    ctx.stroke()
  }
})

export function SoldadorModel({ encendido, temperatura }: SoldadorParams) {
  const actual = encendido ? temperatura : 25
  const hot = encendido ? Math.min(1, (temperatura - 150) / 300) : 0
  useKeepRendering(encendido, 6)
  const display = useCanvasTexture(
    256,
    96,
    (ctx, w, h) => {
      ctx.fillStyle = '#100607'
      ctx.fillRect(0, 0, w, h)
      ctx.fillStyle = encendido ? '#ff3b2e' : '#3a1414'
      ctx.font = 'bold 74px monospace'
      ctx.textAlign = 'right'
      ctx.fillText(encendido ? String(Math.round(actual)) : '---', w - 52, 76)
      ctx.font = 'bold 30px Arial'
      ctx.fillText('°C', w - 8, 40)
    },
    [encendido, actual],
  )
  const panel = useCanvasTexture(
    512,
    384,
    (ctx, w, h) => {
      ctx.fillStyle = '#202226'
      ctx.fillRect(0, 0, w, h)
      ctx.fillStyle = '#e5e7eb'
      ctx.font = 'bold 30px Arial'
      ctx.fillText('ESTACIÓN DE SOLDADO', 26, 46)
      ctx.font = '22px Arial'
      ctx.fillStyle = '#9ca3af'
      ctx.fillText('48 W · 200 – 480 °C', 26, 80)
      ctx.fillStyle = '#e5e7eb'
      ctx.textAlign = 'center'
      ;['200', '300', '400', '480'].forEach((t, i) => {
        const a = -Math.PI * 0.75 + (i / 3) * Math.PI * 1.5
        ctx.fillText(t, 380 + Math.sin(a) * 92, 262 - Math.cos(a) * 92 + 8)
      })
    },
    [],
  )
  const spoolLabel = SpoolLabel()
  // perilla: 200 °C a la izquierda, 480 °C a la derecha
  const knobA = -Math.PI * 0.75 + ((temperatura - 200) / 280) * Math.PI * 1.5
  // el soldador descansa dentro del espiral del soporte
  const SX = 3
  const ironPos: V3 = [SX - 0.6, 3.2, 0.2]
  const ironRot: V3 = [0, 0.15, 0.55]
  // punto del eje del soldador (x = distancia desde la punta) en coordenadas de la escena: ahí sale el cable del mango
  const onIron = (x: number): V3 => {
    const v = new THREE.Vector3(x, 0, 0).applyEuler(new THREE.Euler(...ironRot)).add(new THREE.Vector3(...ironPos))
    return [v.x, v.y, v.z]
  }
  const brazo = useMemo(() => {
    const e = new THREE.Vector3(1.2, 0.7, 0).applyEuler(new THREE.Euler(0, 0.15, 0.55)).add(new THREE.Vector3(2.4, 3.2, 0.2))
    return tube([[2.6, 1.3, -1.9], [2.6, 3.2, -1.9], [2.7, 4.5, -1.2], [e.x, e.y, e.z]], 0.13, 40, 10)
  }, [])
  // viruta: una sola cinta muy enrulada
  const viruta = useMemo(() => {
    const r = rng(8)
    const pts: V3[] = []
    for (let i = 0; i < 420; i++) {
      const a = i * 0.9 + r() * 0.8
      const b = Math.acos(1 - ((i * 0.618) % 1) * 1.15)
      const q = 0.72 + r() * 0.34
      pts.push([Math.sin(b) * Math.cos(a) * q, Math.cos(b) * q * 0.85, Math.sin(b) * Math.sin(a) * q])
    }
    return tube(pts, 0.035, 1500, 4)
  }, [])
  // estaño bobinado: se ven las vueltas del alambre
  const bobina = useMemo(() => {
    const p: [number, number][] = [[0.9, -1.2]]
    for (let i = 0; i <= 96; i++) p.push([2.26 + Math.abs(Math.sin((i / 96) * Math.PI * 24)) * 0.06, -1.2 + (i / 96) * 2.4])
    p.push([0.9, 1.2])
    return new THREE.LatheGeometry(p.map(([x, y]) => new THREE.Vector2(x, y)), 56)
  }, [])
  const spoolWire = useMemo(() => {
    const pts: THREE.Vector3[] = []
    for (let i = 0; i <= 60; i++) {
      const t = i / 60
      pts.push(new THREE.Vector3(12 - t * 3.5, 2.6 - t * 2.45 + Math.sin(t * Math.PI) * 1.2, 2.8 + t * 2.6))
    }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.05, 6, false)
  }, [])
  return (
    <group>
      {/* ---------------------------------------- estación */}
      <Part id="estacion" offset={[-3, 0, 0]} labelAt={[-7, 9.2, 0]}>
        <group position={[-7, 0, 0]}>
          <Caja args={[9, 8.2, 12]} radius={0.5} smoothness={3} position={[0, 4.1, 0]} material={CM.chassis} castShadow receiveShadow />
          <mesh position={[0, 4.1, 6.01]}>
            <planeGeometry args={[8.4, 7.6]} />
            <meshStandardMaterial map={panel} roughness={0.5} />
          </mesh>
          <mesh position={[-1.9, 5.0, 6.03]}>
            <planeGeometry args={[3.6, 1.35]} />
            <meshStandardMaterial color="#000" emissive="#ffffff" emissiveMap={display} emissiveIntensity={1} />
          </mesh>
          {/* perilla de temperatura */}
          <group position={[1.75, 3.2, 6.0]} rotation={[0, 0, -knobA]}>
            <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
              <cylinderGeometry args={[1.15, 1.25, 0.9, 32]} />
              <meshStandardMaterial color="#141416" roughness={0.45} />
            </mesh>
            <mesh position={[0, 0.8, 0.46]}>
              <boxGeometry args={[0.14, 0.5, 0.02]} />
              <meshStandardMaterial color="#f8fafc" />
            </mesh>
          </group>
          {/* llave de encendido, luz de calentamiento y zócalo del soldador */}
          <Caja args={[1.1, 0.7, 0.4]} radius={0.12} smoothness={2} position={[-2.9, 1.4, 6.05]}>
            <meshStandardMaterial color={encendido ? '#dc2626' : '#3f1212'} emissive="#dc2626" emissiveIntensity={encendido ? 0.6 : 0} roughness={0.4} />
          </Caja>
          <mesh position={[-0.7, 1.4, 6.05]}>
            <circleGeometry args={[0.16, 16]} />
            <meshStandardMaterial color="#000" emissive="#f59e0b" emissiveIntensity={encendido ? 2 : 0} />
          </mesh>
          <mesh position={[1.75, 1.0, 6.05]} rotation={[Math.PI / 2, 0, 0]} material={EM.nickel}>
            <cylinderGeometry args={[0.55, 0.55, 0.3, 24]} />
          </mesh>
          {[-1, 1].map((s) => (
            <mesh key={s} position={[s * 4.1, 0.2, 5.4]} material={CM.rubber}>
              <cylinderGeometry args={[0.4, 0.4, 0.4, 16]} />
            </mesh>
          ))}
        </group>
        {/* cable del soldador, del zócalo al mango */}
        <Cable r={0.16} pts={[[-5.25, 1.0, 6.3], [-4.6, 0.2, 8.4], [2, 0.2, 9.4], [13, 0.2, 7], [onIron(23.5)[0], 0.4, onIron(23.5)[2] + 1.2], onIron(21.2), onIron(19.2), onIron(18.5)]} />
      </Part>

      {/* ---------------------------------------- soporte con esponja */}
      <Part id="soporte" offset={[0, -1, 2]} labelAt={[SX - 1, 1.6, -3]}>
        <group position={[SX, 0, 0]}>
          <Caja args={[10, 1.4, 7]} radius={0.35} smoothness={3} position={[0, 0.7, 0]} material={CM.chassis} castShadow receiveShadow />
          {/* bandeja de la esponja */}
          <mesh position={[0.5, 1.45, 1.6]} material={CM.plasticGray}>
            <boxGeometry args={[6, 0.3, 3]} />
          </mesh>
        </group>
        {/* varilla que sube de la base y sigue en el espiral */}
        <mesh geometry={brazo} material={EM.steel} castShadow />
        <group position={ironPos} rotation={ironRot}>
          <group position={[1.2, 0, 0]}>
            <Spiral r0={0.7} r1={1.25} len={7.5} turns={9} />
          </group>
        </group>
      </Part>
      <Part id="esponja" offset={[0, 1, 2]} labelAt={[SX + 2, 3, 2]}>
        <Caja args={[5.6, 0.7, 2.6]} radius={0.2} smoothness={2} position={[SX + 0.5, 1.95, 1.6]} castShadow>
          <meshStandardMaterial map={ESPONJA ?? undefined} roughness={0.95} />
        </Caja>
        <mesh position={[SX + 0.5, 2.31, 1.6]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.3, 2.2]} />
          <meshStandardMaterial color="#b98a12" roughness={1} />
        </mesh>
        {/* viruta de bronce en su copa */}
        <mesh position={[SX + 3.8, 1.9, -1.8]} material={EM.steel}>
          <cylinderGeometry args={[1.2, 1.1, 1.2, 40]} />
        </mesh>
        <mesh position={[SX + 3.8, 2.15, -1.8]} geometry={viruta} castShadow>
          <meshStandardMaterial color="#c9a15a" metalness={0.95} roughness={0.35} />
        </mesh>
      </Part>

      {/* ---------------------------------------- soldador */}
      <group position={ironPos} rotation={ironRot}>
        <Part id="punta" offset={[-1.5, 0, 0]} labelAt={[0.3, 0.8, 0]}>
          <Iron hot={hot} />
        </Part>
      </group>

      {/* ---------------------------------------- carrete de estaño */}
      <Part id="esta" offset={[2, 0, 0]} labelAt={[12, 6, 2.8]}>
        <group position={[12, 2.8, 2.8]} rotation={[0, -0.4, 0]}>
          {[-1, 1].map((s) => (
            <mesh key={s} position={[0, 0, s * 1.3]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[2.8, 2.8, 0.2, 40]} />
              <meshStandardMaterial color="#d61f2c" roughness={0.45} />
            </mesh>
          ))}
          <mesh rotation={[Math.PI / 2, 0, 0]} geometry={bobina} material={TIN_LEAD} castShadow />
          {/* canto redondeado, etiqueta y agujero del eje */}
          {[-1, 1].map((s) => (
            <mesh key={s} position={[0, 0, s * 1.3]}>
              <torusGeometry args={[2.8, 0.11, 10, 56]} />
              <meshStandardMaterial color="#b81823" roughness={0.45} />
            </mesh>
          ))}
          <mesh position={[0, 0, 1.405]}>
            <ringGeometry args={[0.75, 2.35, 48]} />
            <meshStandardMaterial map={spoolLabel} roughness={0.6} />
          </mesh>
          <mesh position={[0, 0, 1.41]}>
            <circleGeometry args={[0.62, 32]} />
            <meshStandardMaterial color="#141414" roughness={0.9} />
          </mesh>
        </group>
        <mesh geometry={spoolWire} material={TIN_LEAD} />
      </Part>
    </group>
  )
}

/** Perfil (radio, alto) del estaño alrededor de la pata, en mm. */
function jointProfile(r: Resultado): [number, number][] {
  const P = 1.2 // radio del pad
  const L = 0.32 // radio de la pata
  if (r === 'buena' || r === 'puente' || r === 'levantada') {
    // cono cóncavo: r = L + (P - L)(1 - t)^2.2
    return Array.from({ length: 14 }, (_, i) => {
      const t = i / 13
      return [L + (P - L) * Math.pow(1 - t, 2.2) + 0.02, t * 1.5] as [number, number]
    })
  }
  if (r === 'poco')
    return Array.from({ length: 10 }, (_, i) => {
      const t = i / 9
      return [L + (0.62 - L) * Math.pow(1 - t, 2) + 0.01, t * 0.55] as [number, number]
    })
  if (r === 'exceso')
    return Array.from({ length: 18 }, (_, i) => {
      const t = i / 17
      const a = -Math.PI / 2 + t * Math.PI * 0.95
      return [Math.max(L + 0.01, Math.cos(a) * 1.55 + (t < 0.15 ? 0 : 0)), 1.05 + Math.sin(a) * 1.05] as [number, number]
    })
  // fría: bolita apoyada, que casi no toca el pad
  return Array.from({ length: 16 }, (_, i) => {
    const t = i / 15
    const a = -Math.PI / 2 + t * Math.PI * 0.9
    return [Math.max(L + 0.01, Math.cos(a) * 0.9), 0.95 + Math.sin(a) * 0.82] as [number, number]
  })
}

/** Mancha de flux: charquito irregular de resina. */
function charquito(r: number, seed: number) {
  const q = rng(seed)
  const f = [q() * 6, q() * 6, q() * 6]
  const sh = new THREE.Shape()
  for (let i = 0; i <= 72; i++) {
    const a = (i / 72) * Math.PI * 2
    const k = r * (1 + 0.1 * Math.sin(a * 2 + f[0]) + 0.07 * Math.sin(a * 3 + f[1]) + 0.04 * Math.sin(a * 5 + f[2]))
    if (i) sh.lineTo(Math.cos(a) * k, Math.sin(a) * k)
    else sh.moveTo(Math.cos(a) * k, Math.sin(a) * k)
  }
  return new THREE.ShapeGeometry(sh).rotateX(-Math.PI / 2)
}

/** Placa quemada: aureola marrón alrededor del pad. */
const QUEMADO = canvasTex(256, 256, (ctx, w, h) => {
  const g = ctx.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w / 2)
  g.addColorStop(0, 'rgba(26,14,6,0.95)')
  g.addColorStop(0.5, 'rgba(52,28,10,0.8)')
  g.addColorStop(0.8, 'rgba(92,56,20,0.35)')
  g.addColorStop(1, 'rgba(92,56,20,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, w, h)
})

const PITCH = 2.54
// pads: el de la izquierda es el que se suelda; el de la derecha es el vecino
const PADS2: V3[] = [
  [-PITCH / 2, 0, 0],
  [PITCH / 2, 0, 0],
]
const suave = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

export function PuntoModel(p: PuntoParams) {
  const d = diagnosticarPunto(p)
  // al tocar "Soldar" se ve la maniobra completa; si se mueve un control, se ve el resultado terminado
  const [soldando, setSoldando] = useState(false)
  const pasada = p.pasada ?? 0
  const previa = useRef(pasada)
  useEffect(() => {
    if (pasada !== previa.current) setSoldando(pasada > 0)
    previa.current = pasada
  }, [pasada])
  useEffect(() => setSoldando(false), [p.temperatura, p.tiempo, p.estano, p.puntaLimpia])

  const joint = useMemo(() => {
    const g = latheGeometry(jointProfile(d.r), 48, 0.05)
    if (d.r === 'fria') {
      // superficie arrugada: el estaño se enfrió antes de acomodarse
      const q = g.attributes.position as THREE.BufferAttribute
      const v = new THREE.Vector3()
      for (let i = 0; i < q.count; i++) {
        v.fromBufferAttribute(q, i)
        const k = 1 + 0.06 * Math.sin(v.x * 9 + v.y * 5) * Math.sin(v.z * 8 - v.y * 7) + 0.03 * Math.sin(v.x * 21 + v.z * 17)
        q.setXYZ(i, v.x * k, v.y, v.z * k)
      }
      g.computeVertexNormals()
    }
    return g
  }, [d.r])
  const goodJoint = useMemo(() => latheGeometry(jointProfile('buena'), 48, 0.05), [])
  const flux = useMemo(() => charquito(d.r === 'fria' ? 1.5 : 1.8, 3), [d.r])
  const flux2 = useMemo(() => charquito(1.6, 11), [])
  const padGeo = useMemo(() => latheGeometry([[0.42, 0], [1.2, 0], [1.21, 0.03], [1.17, 0.06], [0.42, 0.06]], 56, 0.02), [])
  const punta = useMemo(() => latheGeometry([[0.01, 0], [0.3, 0.12], [0.42, 0.5], [0.95, 5], [1.15, 9], [1.2, 13]], 32, 0.08).rotateZ(-Math.PI / 2), [])
  const burnt = d.r === 'levantada'
  const leadTop = d.r === 'exceso' ? 2.4 : 2.0

  const estano = useRef<THREE.Mesh>(null)
  const puente = useRef<THREE.Mesh>(null)
  const charco = useRef<THREE.Mesh>(null)
  const quemado = useRef<THREE.Mesh>(null)
  const pad0 = useRef<THREE.Group>(null)
  const soldador = useRef<THREE.Group>(null)
  const alambre = useRef<THREE.Group>(null)
  const humo = useRef<THREE.Group>(null)
  const t = useRef(9)
  const liquido = useMemo(() => new THREE.MeshStandardMaterial({ color: '#eef1f4', metalness: 1, roughness: 0.05 }), [])
  useEffect(() => () => liquido.dispose(), [liquido])
  const final = d.r === 'fria' ? SOLDER_DULL : SOLDER

  // calentar (más o menos, según el tiempo elegido) → estaño → retirar estaño → retirar soldador
  const cal = 0.8 + p.tiempo * 0.5
  const T1 = 0.8 + cal
  const T2 = T1 + (p.estano === 'poco' ? 0.8 : p.estano === 'justo' ? 1.5 : 2.4)
  const T3 = T2 + 0.6
  const FIN = T3 + 1.6
  const pintar = (x: number) => {
    const k = suave(T1, T2, x)
    if (estano.current) {
      estano.current.scale.set(0.35 + 0.65 * k, Math.max(0.001, k), 0.35 + 0.65 * k)
      estano.current.visible = k > 0
      estano.current.material = x < T3 + 0.7 ? liquido : final
    }
    if (puente.current) puente.current.scale.set(1.6 * suave(T2 - 0.7, T2, x), 0.42 * suave(T2 - 0.7, T2, x), 0.65)
    const m = suave(T1 - 0.2, T2, x)
    charco.current?.scale.set(Math.max(0.01, m), 1, Math.max(0.01, m))
    quemado.current?.scale.set(Math.max(0.01, suave(0.8, T3, x)), 1, Math.max(0.01, suave(0.8, T3, x)))
    if (pad0.current) {
      const l = burnt ? suave(T2, T3, x) : 0
      pad0.current.rotation.z = 0.25 * l
      pad0.current.position.y = 0.33 * l
    }
    // el soldador entra y sale por el mismo camino; el estaño viene del lado contrario
    const lejos = 1 - suave(0, 0.8, x) + suave(T3, FIN, x)
    soldador.current?.position.set(PADS2[0][0] - 0.62 - lejos * 9, 0.12 + lejos * 9, 0.25 + lejos * 3)
    const lejosE = 1 - suave(T1 - 0.6, T1, x) + suave(T2, T3, x)
    alambre.current?.position.set(PADS2[0][0] + 0.42 + lejosE * 3, 0.55 + k * 0.4 + lejosE * 6, 0.3 + lejosE * 5)
    if (humo.current) humo.current.visible = x > T1 && x < T3 + 0.9
  }
  useEffect(() => {
    t.current = soldando ? 0 : 99
    pintar(t.current)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [soldando, pasada, d.r, p.tiempo, p.estano])
  useKeepRendering(soldando)
  useFrame((_, dt) => {
    if (!soldando) return
    t.current += Math.min(dt, 0.05)
    pintar(t.current)
    if (t.current > FIN + 0.4) setSoldando(false)
  })

  return (
    <group scale={1.2}>
      <Part id="placa" offset={[0, -2.5, 0]} labelAt={[-4.5, 0.2, 3]}>
        <mesh position={[0, -0.8, 0]} material={[FR4_EDGE, FR4_EDGE, FR4, FR4, FR4_EDGE, FR4_EDGE]} castShadow receiveShadow>
          <boxGeometry args={[12, 1.6, 8]} />
        </mesh>
        {burnt && (
          <mesh ref={quemado} position={[PADS2[0][0], 0.008, 0]}>
            <primitive object={PLANO_QUEMADO} attach="geometry" />
            <meshStandardMaterial map={QUEMADO ?? undefined} transparent depthWrite={false} roughness={0.9} />
          </mesh>
        )}
      </Part>
      <Part id="pad" offset={[0, 0.6, 0]} labelAt={[PADS2[1][0] + 0.4, 0.4, 1.6]}>
        {PADS2.map((q, i) => (
          <group key={i} position={q}>
            <group ref={i ? undefined : pad0}>
              <mesh geometry={padGeo} material={COPPER} castShadow receiveShadow />
            </group>
          </group>
        ))}
        {/* pistas que salen de cada pad */}
        {PADS2.map((q, i) => (
          <Caja key={i} args={[0.6, 0.06, 3.2]} radius={0.02} position={[q[0], 0.028, i ? 2.4 : -2.4]} material={COPPER} receiveShadow />
        ))}
      </Part>
      <Part id="pata" offset={[0, 1.2, 0]} labelAt={[PADS2[0][0] - 0.2, leadTop + 0.5, 0]}>
        {PADS2.map((q, i) => (
          <mesh key={i} position={[q[0], leadTop / 2 - 1.2, 0]} material={TIN_LEAD} castShadow>
            <cylinderGeometry args={[0.3, 0.3, leadTop + 2.4, 24]} />
          </mesh>
        ))}
        {/* punta marcada por el alicate */}
        {PADS2.map((q, i) => (
          <mesh key={`c${i}`} position={[q[0], leadTop, 0]} rotation={[0, i * 1.1, 0]} material={TIN_LEAD}>
            <cylinderGeometry args={[0.06, 0.3, 0.16, 4]} />
          </mesh>
        ))}
      </Part>
      <Part id="estano" offset={[0, 2.2, 0]} labelAt={[PADS2[0][0] - 1.4, 1.6, 0]}>
        <mesh ref={estano} geometry={joint} position={[PADS2[0][0], burnt ? 0.36 : 0.05, 0]} material={final} castShadow />
        {/* el vecino ya estaba bien soldado */}
        <mesh geometry={goodJoint} position={[PADS2[1][0], 0.05, 0]} material={SOLDER} castShadow />
        {d.r === 'puente' && (
          <mesh ref={puente} position={[0, 0.35, 0]} scale={[1.6, 0.42, 0.65]} material={SOLDER}>
            <sphereGeometry args={[1, 32, 20]} />
          </mesh>
        )}
      </Part>
      <Part id="flux" offset={[0, 0.8, 1.5]} labelAt={[PADS2[0][0] + 0.2, 0.3, 1.9]}>
        <mesh ref={charco} geometry={flux} position={[PADS2[0][0], 0.065, 0.1]} material={FLUX} renderOrder={1} />
        <mesh geometry={flux2} position={[PADS2[1][0] + 0.1, 0.064, 0]} material={FLUX} renderOrder={1} />
      </Part>
      <Part id="componente" offset={[0, -2, 0]} labelAt={[0, -3.6, 2]}>
        {/* resistencia del otro lado de la placa, con sus patas dobladas */}
        <group position={[0, -2.9, 0]}>
          <AxialResistor ohms={220} len={6.3} d={2.4} />
          {[-1, 1].map((s) => (
            <mesh key={s} position={[s * 3.7, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={TIN_LEAD}>
              <cylinderGeometry args={[0.3, 0.3, 1.2, 10]} />
            </mesh>
          ))}
        </group>
      </Part>
      {soldando && (
        <group userData={{ noBounds: true }}>
          <group ref={soldador} position={[-20, 20, 0]}>
            <group rotation={[0, 0.3, Math.PI * 0.74]}>
              <mesh geometry={punta} castShadow>
                <meshStandardMaterial color={p.puntaLimpia ? '#cfd3d8' : '#3b332c'} metalness={p.puntaLimpia ? 1 : 0.3} roughness={p.puntaLimpia ? 0.22 : 0.85} />
              </mesh>
              <mesh position={[14.4, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={EM.nickel}>
                <cylinderGeometry args={[2, 2, 2.8, 6]} />
              </mesh>
              <mesh position={[27, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={EM.steel}>
                <cylinderGeometry args={[1.7, 1.7, 23, 32]} />
              </mesh>
            </group>
          </group>
          <group ref={alambre} position={[20, 20, 0]}>
            <mesh position={[3, 7.2, 4.8]} quaternion={INCLINADO} material={TIN_LEAD} castShadow>
              <cylinderGeometry args={[0.24, 0.24, 18.4, 16]} />
            </mesh>
          </group>
          <group ref={humo} position={[PADS2[0][0], 1.2, 0]} visible={false}>
            <Humo u={3.2} opacidad={p.temperatura > 400 ? 0.6 : 0.35} />
          </group>
        </group>
      )}
    </group>
  )
}
const PLANO_QUEMADO = new THREE.PlaneGeometry(6, 6).rotateX(-Math.PI / 2)
const INCLINADO = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(3, 7.2, 4.8).normalize())

// Diseño de la placa (mm, origen en el centro, 50 × 32 mm): LED intermitente con 555.
const BW = 50
const BH = 32
interface Pad {
  x: number
  y: number
  r: number
  sq?: boolean
}
const IC: Pad[] = Array.from({ length: 8 }, (_, i) => ({ x: -6 + (i < 4 ? i : 7 - i) * 2.54, y: i < 4 ? -3.81 : 3.81, r: 0.9, sq: i === 0 }))
const PADS: Pad[] = [
  ...IC,
  // R1, R2 (10,16 mm), C1, LED, R3, bornera
  { x: -19, y: -9, r: 1.1 },
  { x: -8.84, y: -9, r: 1.1 },
  { x: -19, y: 9, r: 1.1 },
  { x: -8.84, y: 9, r: 1.1 },
  { x: 6, y: 9.5, r: 1.1, sq: true },
  { x: 11.08, y: 9.5, r: 1.1 },
  { x: 8, y: -9.5, r: 1.1, sq: true },
  { x: 10.54, y: -9.5, r: 1.1 },
  { x: 14, y: 0, r: 1.1 },
  { x: 14, y: -5.08, r: 1.1 },
  { x: 20, y: 5, r: 1.4, sq: true },
  { x: 20, y: -0.08, r: 1.4 },
]
const TRACES: [number, number][][] = [
  [
    [-19, -9],
    [-19, 9],
  ],
  [
    [-8.84, -9],
    [-6, -9],
    [-6, -3.81],
  ],
  [
    [-8.84, 9],
    [-3.46, 9],
    [-3.46, 3.81],
  ],
  [
    [-0.92, 3.81],
    [-0.92, 6.5],
    [6, 6.5],
    [6, 9.5],
  ],
  [
    [1.62, -3.81],
    [4, -3.81],
    [4, -9.5],
    [8, -9.5],
  ],
  [
    [11.08, 9.5],
    [14, 9.5],
    [14, 0],
  ],
  [
    [10.54, -9.5],
    [14, -9.5],
    [14, -5.08],
  ],
  [
    [20, 5],
    [20, 12.5],
    [-19, 12.5],
    [-19, 9],
  ],
  [
    [20, -0.08],
    [20, -13],
    [-3.46, -13],
    [-3.46, -3.81],
  ],
]

function drawLayout(ctx: CanvasRenderingContext2D, w: number, _h: number, color: string, holes: boolean) {
  const s = w / BW
  const X = (x: number) => (x + BW / 2) * s
  const Y = (y: number) => (BH / 2 - y) * s
  ctx.strokeStyle = color
  ctx.fillStyle = color
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.lineWidth = 1.1 * s
  for (const t of TRACES) {
    ctx.beginPath()
    t.forEach(([x, y], i) => (i ? ctx.lineTo(X(x), Y(y)) : ctx.moveTo(X(x), Y(y))))
    ctx.stroke()
  }
  for (const p of PADS) {
    if (p.sq) ctx.fillRect(X(p.x) - p.r * s, Y(p.y) - p.r * s, p.r * 2 * s, p.r * 2 * s)
    else {
      ctx.beginPath()
      ctx.arc(X(p.x), Y(p.y), p.r * s, 0, Math.PI * 2)
      ctx.fill()
    }
  }
  if (holes) {
    ctx.fillStyle = '#111'
    for (const p of PADS) {
      ctx.beginPath()
      ctx.arc(X(p.x), Y(p.y), 0.42 * s, 0, Math.PI * 2)
      ctx.fill()
    }
  }
}

const COPPER_FULL = canvasTex(1000, 640, (ctx, w, h) => {
  const g = ctx.createLinearGradient(0, 0, w, h)
  g.addColorStop(0, '#cf8658')
  g.addColorStop(0.5, '#bd7347')
  g.addColorStop(1, '#ca8052')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, w, h)
  // óxido y marcas de los dedos
  blotch(ctx, w, h, 34, 'rgba(110,52,22,0.16)', 170, 6)
  blotch(ctx, w, h, 20, 'rgba(150,84,96,0.1)', 120, 9)
  // rayas del lijado con virulana
  for (let i = 0; i < 900; i++) {
    ctx.strokeStyle = `rgba(${i % 2 ? '255,230,210' : '120,60,30'},0.08)`
    ctx.beginPath()
    const x = (i * 97) % w
    const y = (i * 61) % h
    ctx.moveTo(x, y)
    ctx.lineTo(x + 30 + (i % 40), y + ((i % 7) - 3))
    ctx.stroke()
  }
})

export function PcbModel({ etapa }: PcbParams) {
  const layer = (color: string, holes: boolean) => canvasTex(1000, 640, (ctx, w, h) => drawLayout(ctx, w, h, color, holes))
  const tex = useMemo(
    () => ({
      toner: layer('#141414', false),
      copper: layer('#ffffff', false),
      copperHoles: layer('#ffffff', true),
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  )
  const S = 0.12 // mm → unidades
  const flip = etapa >= 4
  const spin = useRef<THREE.Group>(null)
  useKeepRendering(true, 30)
  useFrame((_, dt) => {
    if (!spin.current) return
    const target = flip ? Math.PI : 0
    spin.current.rotation.x += (target - spin.current.rotation.x) * Math.min(1, dt * 3)
  })
  const copperMap = etapa >= 3 ? tex.copperHoles : tex.copper
  return (
    <group scale={S} position={[0, 1.6 * S + 0.4, 0]}>
      <group ref={spin}>
        <Part id="sustrato" offset={[0, -8, 0]} labelAt={[-BW / 2 + 4, -1.6, BH / 2]}>
          <mesh position={[0, -0.8, 0]} material={[FR4_EDGE, FR4_EDGE, FR4, FR4, FR4_EDGE, FR4_EDGE]} castShadow receiveShadow>
            <boxGeometry args={[BW, 1.6, BH]} />
          </mesh>
        </Part>
        <Part id="cobre" offset={[0, 5, 0]} labelAt={[-BW / 2 + 8, 0.5, -BH / 2 + 3]}>
          {etapa < 2 ? (
            <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[BW, BH]} />
              <meshStandardMaterial map={COPPER_FULL ?? undefined} metalness={0.95} roughness={0.42} roughnessMap={USO_R} />
            </mesh>
          ) : (
            <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[BW, BH]} />
              <meshStandardMaterial color={etapa === 2 ? '#e0c0ae' : '#ffffff'} map={COPPER_FULL ?? undefined} alphaMap={copperMap ?? undefined} alphaTest={0.5} metalness={1} roughness={0.42} />
            </mesh>
          )}
        </Part>
        {(etapa === 1 || etapa === 2) && (
          <Part id="toner" offset={[0, 9, 0]} labelAt={[0, 0.6, 3]}>
            <mesh position={[0, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[BW, BH]} />
              <meshStandardMaterial color="#121212" roughness={0.7} alphaMap={tex.copper ?? undefined} alphaTest={0.5} />
            </mesh>
          </Part>
        )}
        {etapa >= 3 && (
          <Part id="agujeros" offset={[0, 0, 0]} labelAt={[IC[0].x, 0.5, -IC[0].y]}>
            {PADS.map((q, i) => (
              <mesh key={i} position={[q.x, -0.8, -q.y]}>
                <cylinderGeometry args={[0.43, 0.43, 1.66, 10, 1, true]} />
                <meshStandardMaterial color="#2a2616" side={THREE.BackSide} />
              </mesh>
            ))}
          </Part>
        )}
        {etapa >= 4 && (
          <Part id="componentes" offset={[0, -10, 0]} labelAt={[0, -9, 0]}>
            <Components />
          </Part>
        )}
      </group>
    </group>
  )
}

/** Componentes del LED intermitente, del lado sin cobre (y negativo, la placa se da vuelta), con las soldaduras del otro. */
function Components() {
  const below = -1.6
  const joint = useMemo(() => latheGeometry(jointProfile('buena'), 24, 0.05), [])
  const capLabel = useCanvasTexture(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#1b3f8f'
      ctx.fillRect(0, 0, w, h)
      ctx.fillStyle = '#c7ccd6'
      ctx.fillRect(w * 0.4, 0, w * 0.2, h)
      ctx.fillStyle = '#e8ebf0'
      ctx.font = 'bold 34px Arial'
      ctx.textAlign = 'center'
      ctx.fillText('10µF', w * 0.2, h / 2)
    },
    [],
  )
  const icLabel = useCanvasTexture(
    256,
    128,
    (ctx, w, h) => {
      ctx.fillStyle = '#141518'
      ctx.fillRect(0, 0, w, h)
      ctx.fillStyle = '#d6d9de'
      ctx.font = 'bold 44px Arial'
      ctx.textAlign = 'center'
      ctx.fillText('NE555P', w / 2, 70)
      ctx.beginPath()
      ctx.arc(26, h / 2, 10, 0, Math.PI * 2)
      ctx.fill()
    },
    [],
  )
  return (
    <group>
      {/* soldaduras del lado del cobre */}
      {PADS.map((q, i) => (
        <mesh key={i} geometry={joint} position={[q.x, 0.02, -q.y]} scale={[q.r / 1.2, 0.9, q.r / 1.2]} material={SOLDER} />
      ))}
      <group position={[0, below, 0]} rotation={[Math.PI, 0, 0]}>
        {/* 555 en encapsulado DIP-8 */}
        <group position={[-2.19, 1.7, 0]}>
          <Caja args={[9.8, 3.2, 6.4]} radius={0.3} smoothness={2} material={CM.chip} castShadow />
          <mesh position={[0, 1.61, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[9.4, 6]} />
            <meshStandardMaterial map={icLabel} roughness={0.45} />
          </mesh>
        </group>
        {/* resistencias */}
        {[
          [-13.92, 9, 10000],
          [-13.92, -9, 1000],
        ].map(([x, y, v]) => (
          <group key={v} position={[x, 1.4, y]}>
            <AxialResistor ohms={v} len={6.3} d={2.4} />
          </group>
        ))}
        <group position={[8.54, 1.4, 9.5]} rotation={[0, 0, 0]}>
          <AxialResistor ohms={330} len={3.6} d={1.6} />
        </group>
        {/* capacitor electrolítico */}
        <group position={[14, 6.5, -2.54]}>
          <mesh castShadow>
            <cylinderGeometry args={[2.5, 2.5, 11, 32]} />
            <meshStandardMaterial map={capLabel} roughness={0.35} />
          </mesh>
          <mesh position={[0, 5.51, 0]} rotation={[-Math.PI / 2, 0, 0]} material={EM.nickel}>
            <circleGeometry args={[2.3, 32]} />
          </mesh>
        </group>
        {/* LED rojo de 5 mm */}
        <group position={[9.27, 0, -9.5]}>
          <mesh position={[0, 4.5, 0]}>
            <cylinderGeometry args={[2.5, 2.5, 5, 24]} />
            <meshPhysicalMaterial color="#ff3b3b" transmission={0.4} thickness={2} roughness={0.15} emissive="#ff2a1a" emissiveIntensity={0.6} />
          </mesh>
          <mesh position={[0, 7, 0]}>
            <sphereGeometry args={[2.5, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshPhysicalMaterial color="#ff3b3b" transmission={0.4} thickness={2} roughness={0.15} emissive="#ff2a1a" emissiveIntensity={0.6} />
          </mesh>
        </group>
        {/* bornera de dos tornillos */}
        <group position={[20, 5, 2.46]}>
          <Caja args={[7.5, 10, 10]} radius={0.3} smoothness={2} castShadow>
            <meshStandardMaterial color="#1f7a3a" roughness={0.5} />
          </Caja>
          {[-2.54, 2.54].map((z) => (
            <mesh key={z} position={[0, 5.05, z]} rotation={[-Math.PI / 2, 0, 0]} material={EM.nickel}>
              <circleGeometry args={[1.5, 20]} />
            </mesh>
          ))}
        </group>
      </group>
    </group>
  )
}

export interface FuenteParams {
  etapa: Etapa
  /** corriente que toma la carga (mA) */
  carga: number
}

/** Placa de la fuente: máscara verde con las pistas anchas, los pads y la serigrafía de cada componente. */
const PLACA_FUENTE = (() => {
  const S = 80
  const tapa = canvasTex(19 * S, 7.5 * S, (ctx, w, h) => {
    const X = (x: number) => (x + 9.5) * S
    const Z = (z: number) => (z + 3.75) * S
    ctx.fillStyle = '#1b5230'
    ctx.fillRect(0, 0, w, h)
    blotch(ctx, w, h, 26, 'rgba(8,34,18,0.2)', 200, 5)
    const pista = (pts: [number, number][], g = 0.34) => {
      for (const [c, k] of [['#0f3a20', 6], ['#2f7a49', 0]] as [string, number][]) {
        ctx.strokeStyle = c
        ctx.lineWidth = g * S + k
        ctx.lineJoin = ctx.lineCap = 'round'
        ctx.beginPath()
        pts.forEach(([x, z], i) => (i ? ctx.lineTo(X(x), Z(z)) : ctx.moveTo(X(x), Z(z))))
        ctx.stroke()
      }
    }
    pista([[-8.6, 2.6], [-8.6, 1.6]])
    pista([[-6.2, 1.6], [-6.2, 3.4], [-8.6, 3.4]])
    pista([[-0.4, 1.0], [0.4, 1.8], [1.2, 1.4], [1.2, 0.82]])
    pista([[-0.4, 1.8], [-0.4, -2.2], [0.4, -2.4], [1.2, -1.22]])
    pista([[2.22, -0.2], [3.6, -0.2], [4.3, -0.2]])
    pista([[4.3, -0.2], [5.4, 0.2], [6.35, -0.6], [6.35, -1.35]])
    pista([[0.18, -0.2], [0.18, 2.7], [6.6, 2.7], [8.6, 2.7], [8.6, -0.9]], 0.5)
    pista([[4.3, -1.1], [4.3, 2.7]])
    pista([[6.6, -1.35], [6.6, 2.7]])
    pista([[6.85, -1.35], [6.85, -0.4], [7.6, -0.4], [8.6, -1.9]])
    pista([[7.6, -0.4], [8.2, 1.6]])
    for (const [x, z] of [[-8.6, 1.6], [-6.2, 1.6], [-8.6, 2.6], [-8.6, 3.4], [-0.4, 1.0], [-0.4, 1.8], [1.2, 0.82], [1.2, -1.22], [2.22, -0.2], [0.18, -0.2], [6.35, -1.35], [6.6, -1.35], [6.85, -1.35], [8.2, 1.6]]) {
      ctx.fillStyle = '#d5d9dd'
      ctx.beginPath()
      ctx.arc(X(x), Z(z), 0.2 * S, 0, 7)
      ctx.fill()
      ctx.fillStyle = '#16181a'
      ctx.beginPath()
      ctx.arc(X(x), Z(z), 0.07 * S, 0, 7)
      ctx.fill()
    }
    // agujeros de fijación
    for (const x of [-9, 9])
      for (const z of [-3.25, 3.25]) {
        ctx.fillStyle = '#c9a24d'
        ctx.beginPath()
        ctx.arc(X(x), Z(z), 0.3 * S, 0, 7)
        ctx.fill()
        ctx.fillStyle = '#0d0f10'
        ctx.beginPath()
        ctx.arc(X(x), Z(z), 0.18 * S, 0, 7)
        ctx.fill()
      }
    ctx.strokeStyle = ctx.fillStyle = '#e9edf0'
    ctx.lineWidth = 3
    ctx.strokeRect(X(-7.9), Z(-2.5), 6.2 * S, 3.8 * S)
    ctx.beginPath()
    ctx.arc(X(4.3), Z(-0.6), 0.95 * S, 0, 7)
    ctx.stroke()
    ctx.font = 'bold 30px Arial'
    for (const [q, x, z] of [['F1', -7.7, 2.9], ['220 V ~', -9.2, -0.4], ['T1', -7.8, -2.65], ['D1–D4', 0.6, 2.2], ['C1', 5.1, 0.6], ['IC1', 7.4, -2.6], ['LED1', 7.0, 2.1], ['12 V', 7.3, -3.0], ['FUENTE 12 V · 1 A', -4.6, 3.3]] as [string, number, number][]) ctx.fillText(q, X(x), Z(z))
  })
  const t = std({ map: tapa, roughness: 0.38 })
  return [FR4_EDGE, FR4_EDGE, t, FR4, FR4_EDGE, FR4_EDGE]
})()

/** Tapa del capacitor: aluminio con las ranuras de seguridad en cruz. */
const TAPA_CAP = canvasTex(256, 256, (ctx, w, h) => {
  ctx.fillStyle = '#c6cace'
  ctx.fillRect(0, 0, w, h)
  ctx.strokeStyle = '#6b7075'
  ctx.lineWidth = 7
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(w * 0.24, h / 2)
  ctx.lineTo(w * 0.76, h / 2)
  ctx.moveTo(w / 2, h * 0.24)
  ctx.lineTo(w / 2, h * 0.76)
  ctx.stroke()
})

/** Frente del osciloscopio: marco, rótulos y botones. */
const FRENTE_OSC = canvasTex(1024, 540, (ctx, w, h) => {
  ctx.fillStyle = '#2b2f36'
  ctx.fillRect(0, 0, w, h)
  ctx.fillStyle = '#121418'
  ctx.fillRect(26, 26, 650, 446)
  ctx.fillStyle = '#e6e9ed'
  ctx.font = 'bold 26px Arial'
  ctx.fillText('OSCILOSCOPIO DIGITAL · 50 MHz', 34, 512)
  ctx.font = '21px Arial'
  ctx.textAlign = 'center'
  for (const [q, x, y] of [['V/DIV', 761, 54], ['s/DIV', 875, 54], ['POS Y', 761, 186], ['NIVEL', 875, 186], ['CH1', 910, 400]] as [string, number, number][]) ctx.fillText(q, x, y)
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = i === 0 ? '#3aa35b' : '#565c66'
    ctx.fillRect(712 + i * 66, 300, 50, 26)
    ctx.fillStyle = 'rgba(255,255,255,0.18)'
    ctx.fillRect(712 + i * 66, 300, 50, 5)
  }
})

/** Pantalla del osciloscopio con la forma de onda de la etapa elegida. */
function useScope(etapa: Etapa, carga: number) {
  return useCanvasTexture(
    640,
    480,
    (ctx, w, h) => {
      ctx.fillStyle = '#061008'
      ctx.fillRect(0, 0, w, h)
      ctx.strokeStyle = 'rgba(120,200,140,0.22)'
      ctx.lineWidth = 1
      for (let i = 0; i <= 10; i++) {
        ctx.beginPath()
        ctx.moveTo((i * w) / 10, 0)
        ctx.lineTo((i * w) / 10, h)
        ctx.stroke()
      }
      for (let j = 0; j <= 8; j++) {
        ctx.beginPath()
        ctx.moveTo(0, (j * h) / 8)
        ctx.lineTo(w, (j * h) / 8)
        ctx.stroke()
      }
      const v = fuenteValores(carga)
      // escala: red 100 V/div, el resto 5 V/div; 5 ms/div (2,5 ciclos en pantalla)
      const vdiv = etapa === 'red' ? 100 : 5
      const mid = etapa === 'red' || etapa === 'secundario' ? h / 2 : h * 0.875
      const f = (t: number) => {
        const ph = t * 2 * Math.PI * 50
        if (etapa === 'red') return 311 * Math.sin(ph)
        if (etapa === 'secundario') return v.vp * Math.sin(ph)
        if (etapa === 'rectificada') return Math.max(0, Math.abs(v.vp * Math.sin(ph)) - 1.4)
        if (etapa === 'filtrada') {
          // diente de sierra: carga en el pico y descarga lineal
          const k = (t * 100) % 1
          return v.vrect - v.ripple * Math.min(1, k / 0.85) + (k > 0.85 ? v.ripple * ((k - 0.85) / 0.15) : 0)
        }
        return v.vout
      }
      ctx.strokeStyle = '#7dff9a'
      ctx.shadowColor = '#7dff9a'
      ctx.shadowBlur = 8
      ctx.lineWidth = 3
      ctx.beginPath()
      for (let x = 0; x <= w; x += 2) {
        const t = (x / w) * 0.05
        const y = mid - (f(t) / vdiv) * (h / 8)
        if (x === 0) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      }
      ctx.stroke()
      ctx.shadowBlur = 0
      ctx.fillStyle = '#b8ffc6'
      ctx.font = 'bold 22px monospace'
      ctx.fillText(`CH1 ${vdiv} V/div   5 ms/div`, 12, 26)
      const txt =
        etapa === 'red'
          ? '220 V ef · 311 V pico'
          : etapa === 'secundario'
            ? `12 V ef · ${v.vp.toFixed(1)} V pico`
            : etapa === 'rectificada'
              ? `pulsante · ${v.vrect.toFixed(1)} V pico · 100 Hz`
              : etapa === 'filtrada'
                ? `${v.vdc.toFixed(1)} V · ripple ${v.ripple.toFixed(2)} V`
                : v.regula
                  ? '12,0 V continua'
                  : `¡no regula! ${v.vout.toFixed(1)} V`
      ctx.fillText(txt.replace('.', ','), 12, h - 14)
    },
    [etapa, carga],
  )
}

/** Transformador de chapas EI con su carrete y los cables de primario y secundario. Base en y = 0. */
function Transformer() {
  const caras = useMemo(() => {
    const chapas = (vert: boolean) =>
      canvasTex(256, 256, (ctx, w, h) => {
        ctx.fillStyle = '#5a5e64'
        ctx.fillRect(0, 0, w, h)
        const r = rng(4)
        for (let k = 0; k < w; k += 5) {
          const g = 60 + r() * 60
          ctx.fillStyle = `rgb(${g},${g + 2},${g + 6})`
          if (vert) ctx.fillRect(k, 0, 3, h)
          else ctx.fillRect(0, k, w, 3)
        }
        blotch(ctx, w, h, 8, 'rgba(100,60,34,0.25)', 60, 3)
      })
    // frente: chapa E con la unión de la I y los cuatro remaches
    const frente = canvasTex(512, 400, (ctx, w, h) => {
      ctx.fillStyle = '#5d6167'
      ctx.fillRect(0, 0, w, h)
      blotch(ctx, w, h, 20, 'rgba(30,32,36,0.25)', 90, 5)
      speckle(ctx, w, h, 14, 6)
      ctx.strokeStyle = 'rgba(12,13,15,0.8)'
      ctx.lineWidth = 3
      ctx.beginPath()
      ctx.moveTo(0, h * 0.17)
      ctx.lineTo(w, h * 0.17)
      ctx.stroke()
      for (const x of [0.07, 0.93])
        for (const y of [0.09, 0.91]) {
          const g = ctx.createRadialGradient(x * w - 4, y * h - 4, 1, x * w, y * h, 17)
          g.addColorStop(0, '#e8ebee')
          g.addColorStop(0.7, '#8d9298')
          g.addColorStop(1, '#1f2124')
          ctx.fillStyle = g
          ctx.beginPath()
          ctx.arc(x * w, y * h, 17, 0, 7)
          ctx.fill()
        }
    })
    const cinta = canvasTex(512, 512, (ctx, w, h) => {
      ctx.fillStyle = '#d8b64a'
      ctx.fillRect(0, 0, w, h)
      for (let y = 0; y < h; y += 64) {
        ctx.fillStyle = 'rgba(120,86,14,0.35)'
        ctx.fillRect(0, y, w, 4)
        ctx.fillStyle = 'rgba(255,244,190,0.25)'
        ctx.fillRect(0, y + 4, w, 10)
      }
      ctx.fillStyle = '#f4f3ec'
      ctx.fillRect(60, 130, w - 120, 250)
      ctx.fillStyle = '#15181d'
      ctx.textAlign = 'center'
      ctx.font = 'bold 58px Arial'
      ctx.fillText('220 V', w / 2, 200)
      ctx.fillText('12 V 1 A', w / 2, 272)
      ctx.font = '34px Arial'
      ctx.fillText('50 Hz', w / 2, 334)
    })
    const m = (map: THREE.Texture | null, metalness = 0.6) => std({ map, metalness, roughness: 0.5 })
    const lado = m(chapas(true))
    const tapa = m(chapas(false))
    const f = m(frente)
    return { nucleo: [lado, lado, tapa, tapa, f, f], cinta: std({ map: cinta, roughness: 0.45 }) }
  }, [])
  return (
    <group>
      {/* paquete de chapas EI */}
      <mesh position={[0, 2.2, 0]} material={caras.nucleo} castShadow receiveShadow>
        <boxGeometry args={[5.6, 4.4, 3.2]} />
      </mesh>
      {/* carrete con el bobinado, encintado */}
      <Caja args={[2.8, 3.0, 4.6]} radius={0.3} smoothness={4} position={[0, 2.2, 0]} material={caras.cinta} castShadow />
      {[-1, 1].map((s) => (
        <Caja key={`t${s}`} args={[3.1, 0.14, 4.7]} radius={0.05} position={[0, 2.2 + s * 1.52, 0]} material={CM.plastic} castShadow />
      ))}
      {/* escuadras de montaje */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 3.3, 0.06, 0]} material={EM.steel}>
          <boxGeometry args={[1.4, 0.12, 3.2]} />
        </mesh>
      ))}
      {/* cables: primario negro (220 V), secundario rojo (12 V) */}
      {[-0.4, 0.4].map((z) => (
        <Cable key={`p${z}`} r={0.09} material={CM.rubber} pts={[[-1.2, 3.6, 2.2 + z * 0], [-1.6, 3.2, 3.0], [-3.8, 0.4, 3.6 + z]]} />
      ))}
      {[-0.4, 0.4].map((z) => (
        <Cable key={`s${z}`} r={0.09} material={CM.sataRed} pts={[[1.2, 3.6, 2.2], [1.6, 3.2, 3.0], [4.4, 0.6, 2.0 + z]]} />
      ))}
    </group>
  )
}

/** Diodo 1N4007 acostado sobre la placa, a lo largo de x. */
function Diode({ position, rotY = 0 }: { position: V3; rotY?: number }) {
  return (
    <group position={position} rotation={[0, rotY, 0]}>
      <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.14, 0.14, 0.52, 16]} />
        <meshStandardMaterial color="#141416" roughness={0.35} />
      </mesh>
      <mesh position={[0.2, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.142, 0.142, 0.06, 16]} />
        <meshStandardMaterial color="#c9ccd1" />
      </mesh>
      <mesh rotation={[0, 0, Math.PI / 2]} material={TIN_LEAD}>
        <cylinderGeometry args={[0.02, 0.02, 1.2, 8]} />
      </mesh>
      {/* patas dobladas hasta la placa y su soldadura */}
      {[-0.6, 0.6].map((x) => (
        <group key={x} position={[x, 0, 0]}>
          <mesh position={[0, -0.12, 0]} material={TIN_LEAD}>
            <cylinderGeometry args={[0.02, 0.02, 0.26, 8]} />
          </mesh>
          <mesh position={[0, -0.24, 0]} material={SOLDER}>
            <coneGeometry args={[0.09, 0.07, 16]} />
          </mesh>
        </group>
      ))}
    </group>
  )
}

export function FuenteModel({ etapa, carga }: FuenteParams) {
  const scope = useScope(etapa, carga)
  // dónde apoya la punta del osciloscopio en cada etapa
  const probeAt: Record<Etapa, V3> = {
    red: [-6.6, 0.55, 1.6],
    secundario: [-0.6, 0.55, 1.5],
    rectificada: [1.9, 0.6, 1.2],
    filtrada: [4.3, 2.9, 0.8],
    regulada: [8.2, 0.6, 1.6],
  }
  const tip = new THREE.Vector3(...probeAt[etapa])
  const probeTop = tip.clone().add(new THREE.Vector3(-0.6, 2.6, 1.4))
  const SCOPE: V3 = [-2, 0, -7.5]
  const lead = useMemo(
    () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([probeTop, probeTop.clone().add(new THREE.Vector3(0, 1.2, 0.6)), new THREE.Vector3(SCOPE[0] + 3.3, 1.5, SCOPE[2] + 3.4), new THREE.Vector3(SCOPE[0] + 3.3, 1.8, SCOPE[2] + 2.3)]), 40, 0.07, 8, false),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [etapa],
  )
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), probeTop.clone().sub(tip).normalize())
  const regLabel = useCanvasTexture(
    128,
    96,
    (ctx, w, h) => {
      ctx.fillStyle = '#141518'
      ctx.fillRect(0, 0, w, h)
      ctx.fillStyle = '#d6d9de'
      ctx.font = 'bold 30px Arial'
      ctx.textAlign = 'center'
      ctx.fillText('L7812', w / 2, 44)
      ctx.font = '18px Arial'
      ctx.fillText('CV', w / 2, 74)
    },
    [],
  )
  const capLabel = useCanvasTexture(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#121418'
      ctx.fillRect(0, 0, w, h)
      ctx.fillStyle = '#9ba3ad'
      ctx.fillRect(w * 0.4, 0, w * 0.2, h)
      ctx.fillStyle = '#e8ebf0'
      ctx.font = 'bold 30px Arial'
      ctx.textAlign = 'center'
      ctx.save()
      ctx.translate(w * 0.2, h / 2)
      ctx.rotate(-Math.PI / 2)
      ctx.fillText('2200µF 25V', 0, 10)
      ctx.restore()
    },
    [],
  )
  return (
    <group>
      {/* placa base de la fuente */}
      <mesh position={[0, 0.15, 0]} material={PLACA_FUENTE} castShadow receiveShadow>
        <boxGeometry args={[19, 0.3, 7.5]} />
      </mesh>
      <Part id="fusible" offset={[-1, 0, 2]} labelAt={[-7.5, 1.4, 1.6]}>
        <group position={[-7.4, 0.3, 1.6]}>
          {/* portafusible con fusible de vidrio */}
          <mesh position={[0, 0.3, 0]} material={CM.plastic}>
            <boxGeometry args={[2.4, 0.5, 0.9]} />
          </mesh>
          <mesh position={[0, 0.75, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.25, 0.25, 1.6, 16]} />
            <meshStandardMaterial color="#e6f0f5" roughness={0.06} metalness={0.1} transparent opacity={0.32} depthWrite={false} />
          </mesh>
          {[-0.85, 0.85].map((x) => (
            <mesh key={x} position={[x, 0.75, 0]} rotation={[0, 0, Math.PI / 2]} material={EM.nickel}>
              <cylinderGeometry args={[0.27, 0.27, 0.35, 16]} />
            </mesh>
          ))}
        </group>
        <Cable r={0.22} material={CM.rubber} pts={[[-9.5, 0.4, 0.4], [-11.5, 0.3, 1.5], [-12.5, 0.25, 4]]} />
      </Part>
      <Part id="transformador" offset={[-2, 2, -1]} labelAt={[-4.8, 5.2, 0]}>
        <group position={[-4.8, 0.3, -0.6]}>
          <Transformer />
        </group>
      </Part>
      <Part id="puente" offset={[0, 2, 1]} labelAt={[1.2, 1.3, 1.2]}>
        {/* cuatro diodos en rombo */}
        <Diode position={[0.6, 0.55, 0.4]} rotY={-0.785} />
        <Diode position={[1.8, 0.55, 0.4]} rotY={0.785} />
        <Diode position={[0.6, 0.55, -0.8]} rotY={0.785} />
        <Diode position={[1.8, 0.55, -0.8]} rotY={-0.785} />
      </Part>
      <Part id="capacitor" offset={[0, 3, 0]} labelAt={[4.3, 3.6, 0]}>
        <group position={[4.3, 1.75, -0.6]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.8, 0.8, 2.9, 36]} />
            <meshStandardMaterial map={capLabel} roughness={0.35} />
          </mesh>
          <mesh position={[0, 1.46, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.72, 40]} />
            <meshStandardMaterial map={TAPA_CAP ?? undefined} metalness={0.8} roughness={0.4} />
          </mesh>
          {[1.45, -1.45].map((y) => (
            <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.76, 0.05, 10, 40]} />
              <meshStandardMaterial color="#121418" roughness={0.35} />
            </mesh>
          ))}
        </group>
      </Part>
      <Part id="regulador" offset={[0, 3, -1.5]} labelAt={[6.6, 3.9, -1.6]}>
        <group position={[6.6, 0.3, -1.6]}>
          {/* TO-220: cuerpo negro con su lengüeta metálica atornillada al disipador */}
          <mesh position={[0, 1.55, 0.25]} material={CM.chip}>
            <boxGeometry args={[1.0, 0.9, 0.45]} />
          </mesh>
          <mesh position={[0, 1.55, 0.481]}>
            <planeGeometry args={[0.95, 0.7]} />
            <meshStandardMaterial map={regLabel} />
          </mesh>
          <mesh position={[0, 2.25, 0]} material={EM.nickel}>
            <boxGeometry args={[1.0, 0.6, 0.13]} />
          </mesh>
          {[-0.25, 0, 0.25].map((x) => (
            <mesh key={x} position={[x, 0.55, 0.25]} material={TIN_LEAD}>
              <boxGeometry args={[0.07, 1.1, 0.04]} />
            </mesh>
          ))}
          {/* disipador de aluminio con aletas */}
          <group position={[0, 1.7, -0.5]}>
            <mesh material={CM.aluDark}>
              <boxGeometry args={[2.4, 3, 0.15]} />
            </mesh>
            {Array.from({ length: 7 }, (_, i) => (
              <mesh key={i} position={[-1.05 + i * 0.35, 0, -0.45]} material={CM.aluDark}>
                <boxGeometry args={[0.1, 3, 0.9]} />
              </mesh>
            ))}
          </group>
        </group>
      </Part>
      <Part id="salida" offset={[1.5, 1, 0]} labelAt={[8.4, 2.2, 1.6]}>
        <group position={[8.2, 0.3, 1.6]}>
          <mesh position={[0, 0.7, 0]}>
            <cylinderGeometry args={[0.25, 0.25, 0.5, 20]} />
            <meshStandardMaterial color="#2aff5a" emissive="#22c55e" emissiveIntensity={1.6} transparent opacity={0.9} />
          </mesh>
          <mesh position={[0, 0.95, 0]}>
            <sphereGeometry args={[0.25, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial color="#2aff5a" emissive="#22c55e" emissiveIntensity={1.6} transparent opacity={0.9} />
          </mesh>
        </group>
        <group position={[8.6, 0.3, -1.4]}>
          <Caja args={[1.0, 1.0, 2.0]} radius={0.06} smoothness={2} position={[0, 0.5, 0]}>
            <meshStandardMaterial color="#1f7a3a" roughness={0.5} />
          </Caja>
          {[-0.5, 0.5].map((z, i) => (
            <mesh key={z} position={[0, 1.01, z]} rotation={[-Math.PI / 2, 0, 0]}>
              <circleGeometry args={[0.28, 20]} />
              <meshStandardMaterial color={i ? '#dc2626' : '#111'} />
            </mesh>
          ))}
        </group>
      </Part>
      {/* ---------------------------------------- osciloscopio y su punta */}
      <Part id="osciloscopio" offset={[0, 0, -3]} labelAt={[SCOPE[0] - 4, 6.4, SCOPE[2]]}>
        <group position={SCOPE}>
          <Caja args={[12, 6.4, 4.2]} radius={0.4} smoothness={3} position={[0, 3.2, 0]} material={CM.plasticGray} castShadow receiveShadow />
          <mesh position={[0, 3.2, 2.104]}>
            <planeGeometry args={[11.4, 6.0]} />
            <meshStandardMaterial map={FRENTE_OSC ?? undefined} roughness={0.5} />
          </mesh>
          <mesh position={[-1.8, 3.42, 2.115]}>
            <planeGeometry args={[6.9, 4.65]} />
            <meshStandardMaterial color="#000" emissive="#ffffff" emissiveMap={scope} emissiveIntensity={1} />
          </mesh>
          {/* perillas y conector BNC del canal 1 */}
          {[
            [3.6, 4.9],
            [4.9, 4.9],
            [3.6, 3.4],
            [4.9, 3.4],
          ].map(([x, y], i) => (
            <mesh key={i} position={[x, y, 2.2]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.45, 0.48, 0.4, 24]} />
              <meshStandardMaterial color="#1b1c1f" roughness={0.45} />
            </mesh>
          ))}
          <mesh position={[5.3, 1.8, 2.25]} rotation={[Math.PI / 2, 0, 0]} material={EM.nickel}>
            <cylinderGeometry args={[0.3, 0.3, 0.5, 16]} />
          </mesh>
        </group>
        <mesh geometry={lead}>
          <meshStandardMaterial color="#1d4ed8" roughness={0.5} />
        </mesh>
        <group position={tip} quaternion={q}>
          <mesh position={[0, 0.06, 0]} material={EM.nickel}>
            <cylinderGeometry args={[0.03, 0.01, 0.3, 8]} />
          </mesh>
          <mesh position={[0, 1.4, 0]}>
            <cylinderGeometry args={[0.18, 0.15, 2.4, 16]} />
            <meshStandardMaterial color="#1d4ed8" roughness={0.45} />
          </mesh>
          <mesh position={[0, 0.5, 0]}>
            <torusGeometry args={[0.24, 0.06, 8, 20]} />
            <meshStandardMaterial color="#1b1c1f" />
          </mesh>
        </group>
      </Part>
    </group>
  )
}
