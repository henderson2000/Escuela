import { useMemo } from 'react'
import * as THREE from 'three'
import { Caja } from '../../Caja'
import { Part } from '../../Part'
import { BallPeenHammer, CenterPunch, Scriber, SteelRule, SurfaceGauge, SurfacePlate, TrySquare } from './herramientas'
import { AC, FUNDICION_N, USO_R } from '../../acabados'
import { useCanvasTexture } from '../../helpers'
import { box, cone, sdfGeometry, smax, smin } from '../../sdf'
import { normalTex } from '../segundo/soldaduraShared'
export { INSTRUMENTOS_PARTS, MORSA_PARTS } from './Taller.data'

// Herramientas e instrumentos de banco. 1 unidad = 1 cm.

const STEEL = { color: '#b9bec5', metalness: 1, roughness: 0.32, roughnessMap: USO_R }
const DARK_STEEL = { color: '#474c54', metalness: 0.9, roughness: 0.45, roughnessMap: USO_R }
const CAST = { color: '#234f77', metalness: 0.25, roughness: 0.6, roughnessMap: USO_R, normalMap: FUNDICION_N, normalScale: new THREE.Vector2(0.45, 0.45) }
/** Filetes de la rosca trapecial del husillo. */
const ROSCA_N = normalTex(64, (_, y) => Math.min(1, Math.max(0, 1.6 - Math.abs(y - 32) / 12)) * 7, 0.9, [1, 34])

export function InstrumentosModel() {
  return (
    <group>
      <Part id="marmol" offset={[0, -3, 0]} labelAt={[-17, 0.5, 11.5]}>
        <SurfacePlate w={40} d={26} h={6} />
      </Part>
      <Part id="regla" offset={[0, 3, 6]} labelAt={[-10, 0.6, 10.5]}>
        <group position={[-3, 0, 10.5]}>
          <SteelRule length={30} />
        </group>
      </Part>
      <Part id="escuadra" offset={[0, 3, -6]} labelAt={[8, 1.5, -10.5]}>
        <group position={[-2, 0, -12]}>
          <TrySquare blade={20} stock={12} />
        </group>
      </Part>
      <Part id="gramil" offset={[-5, 3, -4]} labelAt={[-13, 24, -8.5]}>
        <group position={[-13, 0, -8.5]} rotation={[0, Math.PI, 0]}>
          <SurfaceGauge height={10} />
        </group>
      </Part>
      <Part id="punta" offset={[0, 3, 0]} labelAt={[12, 1.2, -4]}>
        <group position={[9.5, 0.38, -4]} rotation={[0, 0.1, 0]}>
          <Scriber />
        </group>
      </Part>
      <Part id="granete" offset={[4, 3, 0]} labelAt={[8, 1.5, -0.5]}>
        <group position={[2, 0.5, -0.5]} rotation={[0, 0.15, 0]}>
          <CenterPunch />
        </group>
      </Part>
      <Part id="martillo" offset={[0, 4, 4]} labelAt={[-15, 3.2, 4]}>
        {/* acostado: la cabeza apoya de costado y el mango baja apenas hasta la mesa */}
        <group position={[-15, 1.25, 4]} rotation={[0, 1.52, 0]}>
          <group rotation={[-Math.PI / 2 + 0.02, 0, 0]}>
            <BallPeenHammer len={30} />
          </group>
        </group>
      </Part>
    </group>
  )
}

/* ================================================================== morsa */

export interface MorsaParams {
  apertura: number
  pieza: boolean
}

function HexBolt({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh castShadow>
        <cylinderGeometry args={[0.62, 0.62, 0.5, 6]} />
        <meshStandardMaterial {...DARK_STEEL} />
      </mesh>
      <mesh position={[0, -0.32, 0]}>
        <cylinderGeometry args={[0.95, 0.95, 0.14, 24]} />
        <meshStandardMaterial {...DARK_STEEL} />
      </mesh>
    </group>
  )
}

export function MorsaModel({ apertura, pieza }: MorsaParams) {
  const open = 2.4 + (apertura / 100) * 8 // separación entre mordientes (cm)
  const jaws = useCanvasTexture(
    64,
    64,
    (ctx, w, h) => {
      ctx.fillStyle = '#d0d4d9'
      ctx.fillRect(0, 0, w, h)
      ctx.strokeStyle = '#7b8189'
      ctx.lineWidth = 3
      for (let k = -h; k < w + h; k += 8) {
        ctx.beginPath()
        ctx.moveTo(k, 0)
        ctx.lineTo(k + h, h)
        ctx.stroke()
        ctx.beginPath()
        ctx.moveTo(k + h, 0)
        ctx.lineTo(k, h)
        ctx.stroke()
      }
    },
    [],
  )
  jaws.wrapS = jaws.wrapT = THREE.RepeatWrapping
  jaws.repeat.set(4, 1)
  // cuerpo de fundición: columna con filetes, mordaza y yunque en una sola pieza
  const fixedGeo = useMemo(
    () =>
      sdfGeometry(
        (x, y, z) => {
          // garganta que une la base con la mordaza
          const t = Math.min(1, Math.max(0, (y - 4.2) / 6))
          let d = box(x, y - 7.6, z + 4.3, 3.4 + t * 1.2, 3.6, 2.75, 0.7)
          // mordaza
          d = smin(d, box(x, y - 10.4, z + 3.0, 5.5, 1.72, 1.4, 0.35), 1.6)
          // yunque de atrás, con su punta
          d = smin(d, box(x, y - 11.95, z + 6.6, 4.6 - Math.max(0, -z - 8) * 0.9, 0.95, 3.2, 0.25), 1.2)
          // tubo de la guía y caja de la tuerca
          d = smin(d, box(x, y - 7.9, z + 4.8, 3.3, 2.3, 3.6, 0.7), 0.9)
          // hueco por donde pasa la corredera
          return smax(d, -box(x, y - 8.5, z + 4, 2.36, 1.16, 7, 0.1), 0.12)
        },
        [-6, 3.8, -10.4],
        [6, 13.2, -1.3],
        0.24,
        0.16,
      ),
    [],
  )
  // mordaza móvil (coordenadas relativas a su posición)
  const movingGeo = useMemo(
    () =>
      sdfGeometry(
        (x, y, z) => {
          let d = box(x, y - 10.4, z - 0.6, 5.5, 1.72, 1.25, 0.35)
          d = smin(d, box(x, y - 7.7, z - 1.1, 3.2, 2.7, 1.75, 0.8), 1.8)
          // refuerzo del buje del husillo
          d = smin(d, cone(x, y, z, [0, 6.2, 0.6], [0, 6.2, 2.6], 1.9, 1.5), 0.9)
          return Math.max(d, z - 3.6)
        },
        [-6, 3.8, -0.9],
        [6, 12.6, 4],
        0.22,
        0.16,
      ),
    [],
  )

  const SCREW_Y = 6.2
  const SCREW_LEN = 18
  const slideLen = open + 5.35
  const turn = (apertura / 100) * Math.PI * 3

  return (
    <group>
      <Part id="base" offset={[0, -3, 0]} labelAt={[0, 1.6, 6.5]}>
        <Caja args={[15, 1.2, 11]} radius={0.3} position={[0, 0.6, 0]} castShadow receiveShadow>
          <meshStandardMaterial {...CAST} />
        </Caja>
        {[-6, 6].flatMap((x) => [-4, 4].map((z) => <HexBolt key={`${x}${z}`} position={[x, 1.55, z]} />))}
        {/* plato giratorio */}
        <mesh position={[0, 1.95, -3]} castShadow>
          <cylinderGeometry args={[5, 5.2, 1.5, 40]} />
          <meshStandardMaterial {...CAST} />
        </mesh>
        <mesh position={[0, 3.6, -3.4]} castShadow>
          <cylinderGeometry args={[4.2, 4.6, 1.8, 40]} />
          <meshStandardMaterial {...CAST} />
        </mesh>
        {/* traba del giro */}
        <group position={[5.1, 2, -3]}>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.28, 0.28, 2.4, 12]} />
            <meshStandardMaterial {...STEEL} />
          </mesh>
          <mesh position={[1.2, 0, 0]}>
            <sphereGeometry args={[0.5, 16, 12]} />
            <meshStandardMaterial color="#1d1f22" roughness={0.6} />
          </mesh>
        </group>
      </Part>
      <Part id="fija" offset={[0, 0, -4]} labelAt={[0, 13.6, -7]}>
        <mesh geometry={fixedGeo} castShadow receiveShadow>
          <meshStandardMaterial {...CAST} />
        </mesh>
        {/* cara del yunque, mecanizada */}
        <mesh position={[0, 12.915, -6.2]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[8.2, 4.6]} />
          <meshStandardMaterial {...STEEL} roughness={0.35} polygonOffset polygonOffsetFactor={-1} />
        </mesh>
      </Part>
      <Part id="movil" offset={[0, 0, 6]} labelAt={[0, 13, open + 2]}>
        <group position={[0, 0, open]}>
          <mesh geometry={movingGeo} castShadow receiveShadow>
            <meshStandardMaterial {...CAST} />
          </mesh>
          {/* guía (corredera) que entra en el cuerpo fijo */}
          <mesh position={[0, 8.5, -0.65 - slideLen / 2]} castShadow>
            <boxGeometry args={[4.6, 2.2, slideLen]} />
            <meshStandardMaterial {...STEEL} roughness={0.5} />
          </mesh>
        </group>
      </Part>
      <Part id="mordazas" offset={[0, 4, 0]} labelAt={[6.5, 12.5, 0]}>
        <mesh position={[0, 10.8, -1.3]} castShadow>
          <boxGeometry args={[11.6, 2.6, 0.6]} />
          <meshStandardMaterial map={jaws} {...STEEL} />
        </mesh>
        <mesh position={[0, 10.8, open - 0.95]} castShadow>
          <boxGeometry args={[11.6, 2.6, 0.6]} />
          <meshStandardMaterial map={jaws} {...STEEL} />
        </mesh>
        {/* tornillos de las bocas */}
        {[-3.6, 3.6].flatMap((x) => [
          <mesh key={`f${x}`} position={[x, 10.8, -0.99]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.38, 0.38, 0.04, 16]} />
            <meshStandardMaterial {...DARK_STEEL} />
          </mesh>,
          <mesh key={`m${x}`} position={[x, 10.8, open - 1.26]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.38, 0.38, 0.04, 16]} />
            <meshStandardMaterial {...DARK_STEEL} />
          </mesh>,
        ])}
      </Part>
      <Part id="tornillo" offset={[0, -2, 4]} labelAt={[0, 4.6, open + 1.2]}>
        <group position={[0, SCREW_Y, open]}>
          {/* el husillo es solidario a la mordaza móvil: atraviesa la tuerca del cuerpo y asoma por detrás */}
          <mesh position={[0, 0, 3.6 - SCREW_LEN / 2]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.75, 0.75, SCREW_LEN, 32]} />
            <meshStandardMaterial color="#a4a9b0" normalMap={ROSCA_N} metalness={1} roughness={0.35} />
          </mesh>
          {/* buje donde pasa la palanca */}
          <mesh position={[0, 0, 4.2]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[1.25, 1.25, 1.3, 28]} />
            <meshStandardMaterial {...STEEL} />
          </mesh>
        </group>
      </Part>
      <Part id="palanca" offset={[0, -2, 8]} labelAt={[6.5, SCREW_Y, open + 4.3]}>
        <group position={[0, SCREW_Y, open + 4.3]} rotation={[0, 0, turn]}>
          <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.4, 0.4, 12, 16]} />
            <meshStandardMaterial {...STEEL} />
          </mesh>
          {[-6.1, 6.1].map((x) => (
            <mesh key={x} position={[x, 0, 0]}>
              <sphereGeometry args={[0.75, 16, 12]} />
              <meshStandardMaterial {...STEEL} />
            </mesh>
          ))}
        </group>
      </Part>
      {pieza && open < 3.4 && (
        <Part id="pieza" offset={[0, 6, 0]} labelAt={[-8, 13.2, 0]}>
          <mesh position={[-1, 11.6, (open - 2.25) / 2]} castShadow>
            <boxGeometry args={[11, 2.2, 2.2]} />
            <primitive object={AC.limado} attach="material" />
          </mesh>
        </Part>
      )}
    </group>
  )
}
