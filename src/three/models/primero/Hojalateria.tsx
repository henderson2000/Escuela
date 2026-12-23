import { useMemo } from 'react'
import * as THREE from 'three'
import { Caja } from '../../Caja'
import { Part } from '../../Part'
import { canvasTex } from '../segundo/soldaduraShared'
import { AC, USO_R } from '../../acabados'
import { chapaGalvanizada } from './Plegado'
import { Bigornia, CenterPunch, Dividers, FlatSquare, Scriber, TinSnips, TinsmithHammer } from './herramientas'
export { ENGRAFADO_PARTS, HERRAMIENTAS_PARTS, PLEGADORA_PARTS } from './Hojalateria.data'

// Herramientas y máquinas de hojalatería. 1 unidad = 1 cm.


/** Veta del tablero de madera del banco. */
const BENCH = canvasTex(1024, 512, (ctx, w, h) => {
  ctx.fillStyle = '#a27b52'
  ctx.fillRect(0, 0, w, h)
  for (let i = 0; i < 120; i++) {
    const y = (i * 97) % h
    ctx.strokeStyle = i % 3 ? `rgba(95,62,34,${0.08 + (i % 5) * 0.03})` : `rgba(220,180,130,${0.08 + (i % 4) * 0.03})`
    ctx.lineWidth = 1 + (i % 4)
    ctx.beginPath()
    for (let x = 0; x <= w; x += 24) ctx.lineTo(x, y + Math.sin(x / 110 + i) * 5)
    ctx.stroke()
  }
})

export function HerramientasModel() {
  return (
    <group scale={0.75}>
      {/* tablero del banco */}
      <mesh position={[0, -1, 0]} receiveShadow castShadow>
        <boxGeometry args={[60, 2, 34]} />
        <meshStandardMaterial map={BENCH ?? undefined} roughness={0.75} />
      </mesh>
      <Part id="tijera" offset={[0, 4, 4]} labelAt={[-8, 2.5, 12]}>
        <group position={[-2, 0, 12]} rotation={[0, 0.05, 0]}>
          <TinSnips />
        </group>
      </Part>
      <Part id="martillo" offset={[0, 4, 0]} labelAt={[-20, 3.5, 1]}>
        <group position={[-20, 1.03, 1]} rotation={[0, Math.PI / 2, 0]}>
          <group rotation={[-Math.PI / 2 + 0.015, 0, 0]}>
            <TinsmithHammer len={30} />
          </group>
        </group>
      </Part>
      <Part id="bigornia" offset={[0, 6, -4]} labelAt={[16, 16, -9]}>
        <group position={[16, 0, -9]} rotation={[0, 0.25, 0]}>
          <Bigornia />
        </group>
      </Part>
      <Part id="compas" offset={[0, 4, 4]} labelAt={[20, 2, 1]}>
        <group position={[14, 0, 1]} rotation={[0, Math.PI / 2, 0]}>
          <Dividers />
        </group>
      </Part>
      <Part id="punta" offset={[0, 4, 4]} labelAt={[17, 1.5, 12]}>
        <group position={[16, 0.38, 12]} rotation={[0, -0.05, 0]}>
          <Scriber />
        </group>
      </Part>
      <Part id="granete" offset={[0, 4, -4]} labelAt={[-9, 1.5, -10]}>
        <group position={[-14, 0.5, -10]} rotation={[0, 0.15, 0]}>
          <CenterPunch />
        </group>
      </Part>
      <Part id="escuadra" offset={[0, 4, -4]} labelAt={[-20, 1.5, -14.5]}>
        <group position={[-29, 0, -16]}>
          <FlatSquare a={30} b={20} w={3} />
        </group>
      </Part>
    </group>
  )
}

/* ================================================================== plegadora manual */

export interface PlegadoraParams {
  angulo: number
}

/** Pieza larga de perfil constante: perfil (z, y) estirado a lo largo de x, centrado, con los cantos matados. */
function barra(perfil: [number, number][], largo: number, bisel = 0.08) {
  const s = new THREE.Shape(perfil.map(([z, y]) => new THREE.Vector2(-z, y)))
  return new THREE.ExtrudeGeometry(s, { depth: largo - bisel * 2, bevelEnabled: true, bevelSize: bisel, bevelThickness: bisel, bevelOffset: -bisel, bevelSegments: 3 }).rotateY(Math.PI / 2).translate(-largo / 2 + bisel, 0, 0)
}

const L = 40
const PINTURA = new THREE.MeshPhysicalMaterial({ color: '#1f5585', roughness: 0.48, roughnessMap: USO_R, clearcoat: 0.25, clearcoatRoughness: 0.4 })

export function PlegadoraModel({ angulo }: PlegadoraParams) {
  const a = (angulo * Math.PI) / 180
  const g = useMemo(
    () => ({
      // mesa: viga de fundición con la cara de arriba plana
      mesa: barra([[0, 5.55], [-9, 5.55], [-9, 4.6], [-6.5, 4.2], [-5.4, 2.6], [-1.6, 2.6], [-1.0, 4.2], [0, 4.7]], L + 1),
      // pisador: nariz a 45° para poder pasar los 90°
      nariz: barra([[-0.02, 5.66], [-0.1, 6.1], [-2.5, 8.4], [-3.4, 8.4], [-3.4, 5.66]], L, 0.05),
      lomo: barra([[-2.4, 8.3], [-2.4, 9.3], [-4.6, 9.3], [-4.6, 7.0], [-3.3, 7.0], [-3.3, 8.3]], L),
      aleta: barra([[0.06, -0.06], [4.2, -0.06], [4.2, -2.0], [3.4, -2.0], [3.0, -1.3], [0.06, -1.1]], L),
      // costado: pata de fundición con pie ancho y ventana
      pata: (() => {
        const s = new THREE.Shape()
        s.moveTo(-3.5, 0)
        s.lineTo(9.5, 0)
        s.lineTo(9.5, 0.9)
        s.quadraticCurveTo(7.4, 1.4, 6.6, 5.2)
        s.lineTo(6.2, 9.6)
        s.quadraticCurveTo(5.6, 10.6, 4.2, 10.4)
        s.lineTo(2.4, 9.2)
        s.quadraticCurveTo(0.6, 7.6, 0.6, 5.0)
        s.quadraticCurveTo(0, 1.6, -3.5, 0.9)
        const h = new THREE.Path()
        h.moveTo(1.9, 1.5)
        h.lineTo(5.4, 1.5)
        h.lineTo(4.8, 3.9)
        h.lineTo(2.3, 3.9)
        s.holes.push(h)
        return new THREE.ExtrudeGeometry(s, { depth: 1.6, bevelEnabled: true, bevelSize: 0.14, bevelThickness: 0.14, bevelSegments: 3, curveSegments: 14 }).rotateY(Math.PI / 2).translate(-0.8, 0, 0)
      })(),
    }),
    [],
  )
  const chapa = useMemo(() => new THREE.MeshStandardMaterial({ map: chapaGalvanizada([1.25, 0.45]), metalness: 0.82, roughness: 0.42 }), [])
  const chapa2 = useMemo(() => new THREE.MeshStandardMaterial({ map: chapaGalvanizada([1.25, 0.12]), metalness: 0.82, roughness: 0.42 }), [])
  return (
    <group>
      <Part id="bancada" offset={[0, -4, 0]} labelAt={[-18, 2, 4]}>
        <mesh geometry={g.mesa} material={AC.fundicion} castShadow receiveShadow />
        {[-L / 2 - 1.5, L / 2 + 1.5].map((x) => (
          <group key={x} position={[x, 0, 0]}>
            <mesh geometry={g.pata} material={AC.fundicion} castShadow receiveShadow />
            {/* bulones del pie y perno del eje de la aleta */}
            {[2.6, -8.6].map((z) => (
              <mesh key={z} position={[0, 1.15, z]} material={AC.acero} castShadow>
                <cylinderGeometry args={[0.5, 0.5, 0.45, 6]} />
              </mesh>
            ))}
          </group>
        ))}
        {/* larguero de atrás */}
        <mesh position={[0, 2.2, -7]} rotation={[0, 0, Math.PI / 2]} material={AC.acero} castShadow>
          <cylinderGeometry args={[0.5, 0.5, L + 3, 24]} />
        </mesh>
      </Part>
      <Part id="pisador" offset={[0, 5, 0]} labelAt={[0, 10.5, -2]}>
        <mesh geometry={g.nariz} material={AC.acero} castShadow receiveShadow />
        <mesh geometry={g.lomo} material={PINTURA} castShadow receiveShadow />
        {/* tornillos que sujetan la nariz y husillos de apriete en las puntas */}
        {[-15, -9, -3, 3, 9, 15].map((x) => (
          <mesh key={x} position={[x, 9.42, -3.5]} material={AC.pavonado} castShadow>
            <cylinderGeometry args={[0.42, 0.42, 0.3, 6]} />
          </mesh>
        ))}
        {[-1, 1].map((s) => (
          <group key={s} position={[s * (L / 2 - 1.4), 10.6, -3.5]}>
            <mesh material={AC.acero} castShadow>
              <cylinderGeometry args={[0.45, 0.45, 2.8, 24]} />
            </mesh>
            <mesh position={[0, 1.2, 0]} rotation={[0, 0.5 * s, Math.PI / 2]} material={AC.pulido} castShadow>
              <cylinderGeometry args={[0.2, 0.2, 5, 16]} />
            </mesh>
            {[-1, 1].map((k) => (
              <mesh key={k} position={[k * 2.5 * Math.cos(0.5), 1.2, -k * s * 2.5 * Math.sin(0.5)]} material={AC.goma} castShadow>
                <sphereGeometry args={[0.45, 20, 14]} />
              </mesh>
            ))}
          </group>
        ))}
      </Part>
      {/* aleta + manijas giran sobre el borde de la mesa (y = 5.6, z = 0) */}
      <group position={[0, 5.6, 0]} rotation={[-a, 0, 0]}>
        <Part id="aleta" offset={[0, 0, 3]} labelAt={[10, 0.6, 3]}>
          <mesh geometry={g.aleta} material={PINTURA} castShadow receiveShadow />
          <Caja args={[L - 0.2, 0.14, 2.2]} radius={0.04} position={[0, -0.07, 1.25]} material={AC.acero} receiveShadow />
          {/* muñones del eje */}
          {[-1, 1].map((s) => (
            <mesh key={s} position={[s * (L / 2 + 1.4), 0, 0]} rotation={[0, 0, Math.PI / 2]} material={AC.pulido} castShadow>
              <cylinderGeometry args={[0.55, 0.55, 3.2, 28]} />
            </mesh>
          ))}
        </Part>
        <Part id="manijas" offset={[0, 0, 5]} labelAt={[L / 2 + 2, 0, 9]}>
          {[-L / 2 + 2, L / 2 - 2].map((x) => (
            <group key={x} position={[x, -1.0, 4.0]}>
              <mesh position={[0, 0, 0.35]} rotation={[Math.PI / 2, 0, 0]} material={AC.acero} castShadow>
                <cylinderGeometry args={[0.8, 0.8, 0.7, 28]} />
              </mesh>
              <mesh position={[0, 0, 4]} rotation={[Math.PI / 2, 0, 0]} material={AC.pulido} castShadow>
                <cylinderGeometry args={[0.42, 0.42, 8, 24]} />
              </mesh>
              <mesh position={[0, 0, 8.4]} material={AC.goma} castShadow>
                <sphereGeometry args={[0.95, 28, 20]} />
              </mesh>
            </group>
          ))}
        </Part>
      </group>
      <Part id="chapa" offset={[0, 7, 0]} labelAt={[-10, 6.6, -6]}>
        {/* parte apretada bajo el pisador */}
        <mesh position={[0, 5.62, -6]} material={chapa} castShadow receiveShadow>
          <boxGeometry args={[L - 8, 0.08, 12]} />
        </mesh>
        {/* radio del pliegue */}
        <mesh position={[0, 5.62, 0]} rotation={[0, 0, Math.PI / 2]} material={chapa2}>
          <cylinderGeometry args={[0.04, 0.04, L - 8, 12]} />
        </mesh>
        {/* parte que se pliega con la aleta */}
        <group position={[0, 5.62, 0]} rotation={[-a, 0, 0]}>
          <mesh position={[0, 0, 1.5]} material={chapa2} castShadow receiveShadow>
            <boxGeometry args={[L - 8, 0.08, 3]} />
          </mesh>
        </group>
      </Part>
    </group>
  )
}

/* ================================================================== engrafado */

export interface EngrafadoParams {
  paso: number
}

const T = 0.08 // espesor de la chapa dibujado (cm)
const luz = (closed: number) => 0.6 - (0.6 - T) * closed // hueco que queda dentro del gancho

/** Perfil (x, y) de una chapa con el gancho doblado en redondo en la punta, en cm. */
function hookProfile(closed: number): THREE.Shape {
  const r = (luz(closed) + T) / 2
  const cx = -r - T / 2
  // línea media: chapa, media vuelta y labio
  const m: [number, number, number, number][] = [[-7, T / 2, 0, 1]]
  for (let i = 0; i <= 18; i++) {
    const a = -Math.PI / 2 + (i / 18) * Math.PI
    m.push([cx + Math.cos(a) * r, T / 2 + r + Math.sin(a) * r, -Math.cos(a), -Math.sin(a)])
  }
  m.push([-1.2, T / 2 + 2 * r, 0, -1])
  const s = new THREE.Shape()
  m.forEach(([x, y, nx, ny], i) => (i ? s.lineTo(x - (nx * T) / 2, y - (ny * T) / 2) : s.moveTo(x - (nx * T) / 2, y - (ny * T) / 2)))
  for (const [x, y, nx, ny] of [...m].reverse()) s.lineTo(x + (nx * T) / 2, y + (ny * T) / 2)
  s.closePath()
  return s
}

export function EngrafadoModel({ paso }: EngrafadoParams) {
  // paso: 0 ganchos separados · 1 enganchados · 2 aplastados (remachados)
  const near = Math.min(1, paso)
  const closed = Math.max(0, paso - 1)
  const g1 = useMemo(() => new THREE.ExtrudeGeometry(hookProfile(closed), { depth: 8, bevelEnabled: false }).translate(0, 0, -4), [closed])
  const chapa = useMemo(() => new THREE.MeshStandardMaterial({ map: chapaGalvanizada([1 / 11, 1 / 11]), metalness: 0.82, roughness: 0.42, side: THREE.DoubleSide }), [])
  const gap = 4 * (1 - near)
  // el labio de cada chapa entra en el gancho de la otra
  const alto = luz(closed) + 2 * T
  return (
    <group position={[0, 2, 0]}>
      <Part id="chapa1" offset={[-2.5, 0, 0]} labelAt={[-4, 1.2, 0]}>
        <mesh geometry={g1} material={chapa} position={[-gap / 2 + 0.78, 0, 0]} castShadow receiveShadow />
      </Part>
      <Part id="chapa2" offset={[2.5, 0, 0]} labelAt={[4, 1.2, 0]}>
        {/* la misma chapa girada 180°: el gancho queda enfrentado */}
        <mesh geometry={g1} material={chapa} position={[gap / 2 - 0.78, alto, 0]} rotation={[0, 0, Math.PI]} castShadow receiveShadow />
      </Part>
      {/* referencia: placa de apoyo de acero sobre un taco de madera */}
      <Caja args={[19, 0.5, 11]} radius={0.12} position={[0, -0.27, 0]} material={AC.fundicion} castShadow receiveShadow />
      <mesh position={[0, -1.26, 0]} castShadow receiveShadow>
        <boxGeometry args={[18, 1.48, 10]} />
        <meshStandardMaterial map={BENCH ?? undefined} roughness={0.75} />
      </mesh>
    </group>
  )
}
