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
  PalancaTorre,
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
  B,
  Broca,
  CylX,
  M,
  MandrilCuerpo,
  MandrilMordazas,
  MechaCentrar,
} from '../three/models/TornoAccesorios'
import { Unido } from '../three/Unido'
import { TAIL_TOOLS, TOOL_ORDER, type LatheSim, type TailTool, type ToolId } from './engine'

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
/** cuerpo de la contrapunta: dónde queda guardada (mm) y cuánto hay desde su frente hasta la punta de la broca */
const COLA_LEJOS = 540
const COLA_PUNTA = 170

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
    </Unido>
  )
}

/** Contrapunta: el cuerpo corre sobre la bancada y la caña sale con su volante, con el mandril y la broca. */
export function Cola({ sim }: { sim: LatheSim }) {
  const cuerpo = useRef<THREE.Group>(null)
  const cana = useRef<THREE.Group>(null)
  const tools = useRef<Partial<Record<TailTool, THREE.Group | null>>>({})
  const mandril = useRef<THREE.Group>(null)
  const x = useRef(COLA_LEJOS)
  useFrame((_, dt) => {
    const goal = sim.tailNear ? sim.tailX + COLA_PUNTA : COLA_LEJOS
    x.current += (goal - x.current) * Math.min(1, dt * 5)
    if (Math.abs(goal - x.current) < 0.05) x.current = goal
    if (cuerpo.current) cuerpo.current.position.x = x.current
    if (cana.current) cana.current.position.x = -sim.quill / K
    // la broca de centrar es más corta: la caña sale un poco más para que la punta quede en el mismo lugar
    if (mandril.current) mandril.current.position.x = sim.tailTool === 'centro' ? -6.3 : -2.5
    for (const t of Object.keys(TAIL_TOOLS) as TailTool[]) {
      const g = tools.current[t]
      if (g) g.visible = sim.tailTool === t
    }
  })
  return (
    <group ref={cuerpo} position={[COLA_LEJOS, 0, 0]}>
      <group position={[0, Y0, 0]} scale={K}>
        <Unido>
          <Contrapunta qe={0} empty={false} />
        </Unido>
        <group ref={cana}>
          <group ref={mandril} position={[-2.5, 18, 0]}>
            <Unido>
              <CylX x0={0} x1={14} r={3.05} m={M.steel} seg={40} />
              <group rotation={[0, Math.PI, 0]}>
                <MandrilCuerpo />
              </group>
            </Unido>
            {(Object.keys(TAIL_TOOLS) as TailTool[]).map((t) => (
              <group key={t} ref={(g) => void (tools.current[t] = g)} rotation={[0, Math.PI, 0]} visible={t === 'centro'}>
                <Unido>
                  <MandrilMordazas g={t === 'centro' ? 0.4 : TAIL_TOOLS[t].r / 10} />
                  {t === 'centro' ? <MechaCentrar x0={5.55} /> : <Broca x0={2} r={TAIL_TOOLS[t].r / 10} L={12.5} shank={6.2} />}
                </Unido>
              </group>
            ))}
          </group>
        </group>
      </group>
    </group>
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
export function Plato({ sim, barra }: { sim: LatheSim; /** radio de la barra que aprietan las mordazas (mm) */ barra: number }) {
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
        <Unido key={barra}>
          <group position={[X0 / K, 0, 0]}>
            <Husillo />
          </group>
          <group position={[CHUCK_X + X0 / K, 0, 0]}>
            <Chuck3 clampR={barra / 10} />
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

/** Filo de cada cuchilla: se pone al rojo cuando se calienta y negro si se rompe. */
function Filo({ sim, id, children }: { sim: LatheSim; id: ToolId; children: ReactNode }) {
  const ref = useRef<THREE.Group>(null)
  const base = id === 'cilindrar' ? '#d8ab3c' : '#c9ced4'
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color: base, metalness: 0.9, roughness: 0.28 }), [base])
  const hot = useMemo(() => new THREE.Color('#ff5a1f'), [])
  useEffect(() => {
    ref.current?.traverse((o) => {
      const m = o as THREE.Mesh
      if (m.isMesh) m.material = mat
    })
    return () => mat.dispose()
  }, [mat])
  useFrame(() => {
    const h = sim.tool === id ? sim.heat / 100 : 0
    const ok = sim.toolOk(id)
    mat.color.set(ok ? base : '#3b3b3b')
    if (ok) mat.color.lerp(hot, h * 0.8)
    mat.emissive.set('#ff3300').multiplyScalar(ok ? h * h * 0.9 : 0)
  })
  return (
    <group ref={ref} userData={{ suelto: true }}>
      {children}
    </group>
  )
}

/** Contorno del filo en planta (x hacia la pieza, z a lo ancho). La punta de trabajo está en (3.15, −1.15). */
const FILOS: Record<Exclude<ToolId, 'cilindrar'>, [number, number][]> = {
  tronzar: [
    [0.6, -1.12],
    [3.15, -1.15],
    [3.15, -0.85],
    [0.6, -0.88],
  ],
  roscar: [
    [1.2, -1.75],
    [2.15, -1.73],
    [3.15, -1.15],
    [2.15, -0.57],
    [1.2, -0.55],
  ],
  chaflan: [
    [1.2, -2.0],
    [2.35, -1.95],
    [3.15, -1.15],
    [2.35, -0.35],
    [1.2, -0.3],
  ],
}

/** Cuchilla de acero rápido o con pastilla: un vástago cuadrado y el filo afilado en la punta. */
function CuchillaForma({ sim, id }: { sim: LatheSim; id: Exclude<ToolId, 'cilindrar'> }) {
  const geo = useMemo(() => {
    const sh = new THREE.Shape(FILOS[id].map(([x, z]) => new THREE.Vector2(x, z)))
    const alto = id === 'tronzar' ? 1.5 : 0.5
    const g = new THREE.ExtrudeGeometry(sh, { depth: alto, bevelEnabled: false })
    g.rotateX(Math.PI / 2) // (x, z, alto) → el filo queda arriba, a la altura del eje
    g.translate(0, 2, 0)
    return g
  }, [id])
  useEffect(() => () => geo.dispose(), [geo])
  return (
    <group>
      <B p={[-3.5, 0.95, -0.4]} s={[id === 'tronzar' ? 9 : 10.6, 1.9, 2]} m={M.burnished} />
      <Filo sim={sim} id={id}>
        <mesh geometry={geo} castShadow />
      </Filo>
    </group>
  )
}

/** Los tres carros con la torre. La punta de la plaquita queda siempre en (sim.x, 0, sim.rad). */
export function Carros({ sim }: { sim: LatheSim }) {
  const saddle = useRef<THREE.Group>(null)
  const cross = useRef<THREE.Group>(null)
  const top = useRef<THREE.Group>(null)
  const base = useRef<THREE.Group>(null)
  const carrito = useRef<THREE.Group>(null)
  const torre = useRef<THREE.Group>(null)
  const Giro = useMemo(() => hacerGiro(sim), [sim])
  useFrame((_, dt) => {
    // el charriot se inclina, pero la torre sigue derecha: la punta queda donde dice el motor
    const a = (sim.compAngle * Math.PI) / 180
    if (base.current) base.current.rotation.y = a
    if (carrito.current) carrito.current.rotation.y = a
    if (torre.current) {
      const goal = (TOOL_ORDER.indexOf(sim.tool) * Math.PI) / 2
      torre.current.rotation.y += (goal - torre.current.rotation.y) * Math.min(1, dt * 7)
    }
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
            </Unido>
            <group ref={base}>
              <Unido>
                <CharriotBase />
              </Unido>
            </group>
          </group>
          <group ref={top}>
            <group position={[TIP.x, Y0, TIP.z]} scale={K}>
              <group ref={carrito}>
                <Unido>
                  <CharriotCarrito />
                </Unido>
              </group>
              <Unido>
                <PalancaTorre />
              </Unido>
              <group ref={torre}>
                <Unido>
                  <TorrePortaherramientas
                    cz={0}
                    tools={[
                      <>
                        <PortainsertoCuerpo />
                        <PortainsertoAsiento />
                        <PortainsertoTornillo />
                        <Filo sim={sim} id="cilindrar">
                          <PortainsertoInserto />
                        </Filo>
                      </>,
                      <CuchillaForma sim={sim} id="tronzar" />,
                      <CuchillaForma sim={sim} id="roscar" />,
                      <CuchillaForma sim={sim} id="chaflan" />,
                    ]}
                  />
                </Unido>
              </group>
            </group>
          </group>
        </group>
      </group>
    </GiroVolante.Provider>
  )
}
