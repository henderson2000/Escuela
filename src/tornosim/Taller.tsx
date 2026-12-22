import { SafetyFrame, Sign, useConcrete, usePegboard, useWall } from '../lab/environments'

/** El taller donde está parado el torno (en milímetros, con el eje del husillo en y = 0). */
const PISO = -1080
const FONDO = -760

export function Taller() {
  const piso = useConcrete(6)
  const pared = useWall('#d5d7d6', '#66727e', 0.4)
  const tablero = usePegboard()
  return (
    <group>
      <mesh position={[350, PISO, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[9000, 9000]} />
        <meshStandardMaterial map={piso} roughness={0.42} envMapIntensity={0.55} />
      </mesh>
      <group position={[350, PISO, 0]} scale={1300}>
        <SafetyFrame half={1.05} width={0.07} />
      </group>
      <mesh position={[350, PISO + 1500, FONDO]}>
        <planeGeometry args={[9000, 3000]} />
        <meshStandardMaterial map={pared} roughness={0.92} envMapIntensity={0.3} />
      </mesh>
      <mesh position={[-1700, PISO + 1500, 0]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[9000, 3000]} />
        <meshStandardMaterial map={pared} roughness={0.92} envMapIntensity={0.3} />
      </mesh>
      <mesh position={[900, 620, FONDO + 6]}>
        <planeGeometry args={[1300, 650]} />
        <meshStandardMaterial map={tablero} roughness={0.85} />
      </mesh>
      <Sign position={[-350, 620, FONDO + 6]} w={640} text="SEGURIDAD" sub={'Usá anteojos\ny ropa ajustada'} color="#15803d" />
    </group>
  )
}
