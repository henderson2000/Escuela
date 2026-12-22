import { useEffect, useMemo, useRef, type ReactNode } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import {
  Bancada,
  Bandeja,
  BarraAvances,
  BarraMando,
  Cabezal,
  CarroLongitudinal,
  CartelesSeguridad,
  CharriotBase,
  CharriotCarrito,
  CharriotPlataforma,
  Contrapunta,
  Delantal,
  GiroVolante,
  Husillo,
  LamparaTrabajo,
  ManagueraArticulada,
  Mando,
  MesaTransversal,
  Norton,
  Pedestal,
  Proteccion,
  ProtectorTrasero,
  TapaLira,
  TornilloPatron,
  TorrePortaherramientas,
  VisorCuerpo,
  VolanteTransversal,
  drawDro,
  type EjeVolante,
} from '../three/models/Torno'
import { CHUCK_X } from '../three/models/Torno.data'
import {
  Chuck3,
  ChuckKey,
  PortainsertoAsiento,
  PortainsertoCuerpo,
  PortainsertoInserto,
  PortainsertoTornillo,
  PuntoGiratorioCuerpo,
  PuntoGiratorioPunta,
} from '../three/models/TornoAccesorios'
import { Unido } from '../three/Unido'
import type { LatheSim } from './engine'

/*
 * El torno del simulador es el mismo modelo del taller 3D. Allá 1 unidad = 10 mm y el eje del husillo está en
 * y = 18; acá se trabaja en milímetros, con el eje en y = 0 y x = 0 en la cara de las mordazas.
 */
const K = 10
const X0 = 350
const Y0 = -180
/** corrimiento del charriot con el que arranca la máquina: ahí la torre queda centrada sobre el carro */
const REST = 20
/** centro de la torre respecto de la punta de la cuchilla (mm) */
const TIP = { x: 44, z: 120 }
const TAIL_X = 19

/** Todo lo que está quieto, en las coordenadas del modelo. */
function Quieto() {
  return (
    <Unido>
      <Bancada />
      <Pedestal x0={-92} x1={-56} open={false} />
      <Pedestal x0={58} x1={90} open={false} />
      <Bandeja />
      <CartelesSeguridad />
      <ProtectorTrasero />
      <Cabezal rpmIdx={7} />
      <Mando on={false} />
      <Norton />
      <TapaLira open={false} />
      <BarraMando />
      <LamparaTrabajo on={false} />
      <group position={[TAIL_X, 0, 0]}>
        <Contrapunta qe={4} empty={false} />
        <group position={[-14.2, 18, 0]} rotation={[0, Math.PI, 0]}>
          <PuntoGiratorioCuerpo />
          <PuntoGiratorioPunta />
        </group>
      </group>
    </Unido>
  )
}

/** Visor digital: muestra las mismas medidas que el panel del simulador. */
function Visor({ sim }: { sim: LatheSim }) {
  const { tex, ctx } = useMemo(() => {
    const c = document.createElement('canvas')
    c.width = 512
    c.height = 256
    const ctx = c.getContext('2d')!
    const tex = new THREE.CanvasTexture(c)
    tex.colorSpace = THREE.SRGBColorSpace
    return { tex, ctx }
  }, [])
  useEffect(() => () => tex.dispose(), [tex])
  const last = useRef({ key: '', t: 0 })
  useFrame((_, dt) => {
    last.current.t += dt
    if (last.current.t < 0.1) return
    last.current.t = 0
    const x = 2 * sim.rad
    const rpm = Math.round(sim.rpm / 5) * 5
    const key = `${x.toFixed(2)}|${sim.x.toFixed(2)}|${rpm}`
    if (key === last.current.key) return
    last.current.key = key
    drawDro(ctx, 512, 256, x, sim.x, rpm)
    tex.needsUpdate = true
  })
  return (
    <>
      <Unido>
        <VisorCuerpo screen={null} />
      </Unido>
      <group position={[4, 58, -12]} rotation={[0.12, 0, 0]}>
        <mesh position={[-3.4, 0, 2.56]}>
          <planeGeometry args={[21, 14]} />
          <meshStandardMaterial map={tex} emissiveMap={tex} emissive="#ffffff" emissiveIntensity={0.7} roughness={0.2} />
        </mesh>
      </group>
    </>
  )
}

/** El tornillo patrón y la barra de avances giran con el husillo. */
function Barras({ sim }: { sim: LatheSim }) {
  const a = useRef<THREE.Group>(null)
  const b = useRef<THREE.Group>(null)
  useFrame(() => {
    if (a.current) a.current.rotation.x = sim.angle * 0.2
    if (b.current) b.current.rotation.x = sim.angle * 0.25
  })
  // cada barra se dibuja centrada en su eje para poder girarla
  return (
    <>
      <group position={[0, -9, 22.3]}>
        <group ref={a}>
          <group position={[0, 9, -22.3]}>
            <TornilloPatron speed={0} />
          </group>
        </group>
      </group>
      <group position={[0, -15, 22.3]}>
        <group ref={b}>
          <group position={[0, 15, -22.3]}>
            <BarraAvances speed={0} />
          </group>
        </group>
      </group>
    </>
  )
}

export function Maquina({ sim }: { sim: LatheSim }) {
  const luz = useRef<THREE.PointLight>(null)
  useFrame(() => {
    if (luz.current) luz.current.intensity = sim.running ? 9 : 5
  })
  return (
    <group position={[X0, Y0, 0]} scale={K}>
      <Quieto />
      <Barras sim={sim} />
      <Visor sim={sim} />
      {/* luz de la lámpara de trabajo sobre la zona de corte */}
      <pointLight ref={luz} position={[-33, 46, 6]} color="#ffeccb" intensity={5} distance={12} decay={2} />
    </group>
  )
}

/** Plato, mordazas, llave olvidada y protección. */
export function Plato({ sim }: { sim: LatheSim }) {
  const g = useRef<THREE.Group>(null)
  const key = useRef<THREE.Group>(null)
  const guard = useRef<THREE.Group>(null)
  useFrame(() => {
    if (g.current) g.current.rotation.x = sim.angle
    if (key.current) key.current.visible = sim.safety.llave
    if (guard.current) {
      const target = sim.safety.proteccion ? 0 : -1.75
      guard.current.rotation.x += (target - guard.current.rotation.x) * 0.15
    }
  })
  return (
    <group>
      <group ref={g} scale={K}>
        <Unido>
          <group position={[X0 / K, 0, 0]}>
            <Husillo />
          </group>
          <group position={[CHUCK_X + X0 / K, 0, 0]}>
            <Chuck3 clampR={2} />
          </group>
        </Unido>
        <group ref={key} position={[CHUCK_X + X0 / K + 3.2, 0, 0]} rotation={[Math.PI / 3, 0, 0]}>
          <Unido>
            <ChuckKey base={7.3} />
          </Unido>
        </group>
      </group>
      <group ref={guard} rotation={[-1.75, 0, 0]}>
        <group position={[X0 - 12, Y0, 0]} scale={K}>
          <Proteccion />
        </group>
      </group>
    </group>
  )
}

/** Cada volante de la máquina gira con el carro que mueve. */
function hacerGiro(sim: LatheSim) {
  return function Giro({ eje, children }: { eje: EjeVolante; children: ReactNode }) {
    const g = useRef<THREE.Group>(null)
    useFrame(() => {
      if (g.current) g.current.rotation.z = (eje === 'r' ? 1 : -1) * sim.turns(eje) * 2 * Math.PI
    })
    return (
      <group ref={g} userData={{ suelto: true }}>
        <Unido>{children}</Unido>
      </group>
    )
  }
}

/** Plaquita de metal duro: se pone al rojo cuando se calienta. */
function Plaquita({ sim }: { sim: LatheSim }) {
  const ref = useRef<THREE.Group>(null)
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#d8ab3c', metalness: 0.9, roughness: 0.28 }), [])
  const hot = useMemo(() => new THREE.Color('#ff5a1f'), [])
  useEffect(() => {
    ref.current?.traverse((o) => {
      const m = o as THREE.Mesh
      if (m.isMesh) m.material = mat
    })
    return () => mat.dispose()
  }, [mat])
  useFrame(() => {
    const h = sim.heat / 100
    mat.color.set(sim.broken ? '#3b3b3b' : '#d8ab3c')
    if (!sim.broken) mat.color.lerp(hot, h * 0.8)
    mat.emissive.set('#ff3300').multiplyScalar(sim.broken ? 0 : h * h * 0.9)
  })
  return (
    <group ref={ref} userData={{ suelto: true }}>
      <PortainsertoInserto />
    </group>
  )
}

/** Los tres carros con la torre. La punta de la plaquita queda siempre en (sim.x, 0, sim.rad). */
export function Carros({ sim }: { sim: LatheSim }) {
  const saddle = useRef<THREE.Group>(null)
  const cross = useRef<THREE.Group>(null)
  const top = useRef<THREE.Group>(null)
  const Giro = useMemo(() => hacerGiro(sim), [sim])
  useFrame(() => {
    if (saddle.current) saddle.current.position.x = sim.carX - REST
    if (cross.current) cross.current.position.z = sim.crossR
    if (top.current) top.current.position.set(sim.x - (sim.carX - REST), 0, sim.rad - sim.crossR)
  })
  return (
    <GiroVolante.Provider value={Giro}>
      <group ref={saddle}>
        <group position={[TIP.x, Y0, 0]} scale={K}>
          <Unido>
            <CarroLongitudinal />
            <VolanteTransversal />
            <Delantal avance="neutro" tuerca={false} on={false} />
            <ManagueraArticulada atras />
          </Unido>
        </group>
        <group ref={cross}>
          <group position={[TIP.x, Y0, TIP.z]} scale={K}>
            <Unido>
              <MesaTransversal />
              <CharriotPlataforma />
              <CharriotBase />
            </Unido>
          </group>
          <group ref={top}>
            <group position={[TIP.x, Y0, TIP.z]} scale={K}>
              <Unido>
                <CharriotCarrito />
                <TorrePortaherramientas
                  cz={0}
                  tool={
                    <>
                      <PortainsertoCuerpo />
                      <PortainsertoAsiento />
                      <PortainsertoTornillo />
                      <Plaquita sim={sim} />
                    </>
                  }
                />
              </Unido>
            </group>
          </group>
        </group>
      </group>
    </GiroVolante.Provider>
  )
}
