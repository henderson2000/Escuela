import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { useKeepRendering } from '../../keepRendering'
import { GLOW, canvasTex, rng } from './soldaduraShared'

/** Bocanada de humo: varios manchones suaves, no un círculo perfecto. */
const HUMO = canvasTex(128, 128, (ctx, w, h) => {
  const r = rng(63)
  for (let i = 0; i < 26; i++) {
    const a = r() * 7
    const d = r() * 34
    const x = w / 2 + Math.cos(a) * d
    const y = h / 2 + Math.sin(a) * d
    const rad = 10 + r() * 18
    const g = ctx.createRadialGradient(x, y, 0, x, y, rad)
    g.addColorStop(0, `rgba(255,255,255,${0.1 + r() * 0.16})`)
    g.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, h)
  }
})

/** Charco de fusión: blanco en el centro, naranja en el borde. */
export const CHARCO = canvasTex(128, 128, (ctx, w, h) => {
  const g = ctx.createRadialGradient(w * 0.5, h / 2, 0, w * 0.5, h / 2, w / 2)
  g.addColorStop(0, '#fffdf0')
  g.addColorStop(0.35, '#ffeaa0')
  g.addColorStop(0.62, '#ff9d2e')
  g.addColorStop(0.85, 'rgba(214,58,8,0.85)')
  g.addColorStop(1, 'rgba(120,20,0,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, w, h)
})

const HOT = [new THREE.Color('#fff6d8'), new THREE.Color('#ffc24a'), new THREE.Color('#ff6a14'), new THREE.Color('#7a1a04')]
const N = 84
const GOTAS = 3

/**
 * Arco eléctrico: gotas que caen de la punta, charco de metal fundido, chispas que rebotan y se enfrían, humo
 * y la luz que parpadea. `u` = tamaño (1 = 10 cm); `gap` = largo del arco; `charco` = radio del charco.
 */
export function Arc({ power, u = 1, chispas = 1, gap = 0.03, charco = 0.055 }: { power: number; u?: number; chispas?: number; gap?: number; charco?: number }) {
  const core = useRef<THREE.Mesh>(null)
  const glow = useRef<THREE.Sprite>(null)
  const halo = useRef<THREE.Sprite>(null)
  const light = useRef<THREE.PointLight>(null)
  const warm = useRef<THREE.PointLight>(null)
  const sparks = useRef<THREE.InstancedMesh>(null)
  const smoke = useRef<THREE.Group>(null)
  const pool = useRef<THREE.Mesh>(null)
  const drops = useRef<THREE.Group>(null)
  const tmp = useMemo(() => ({ o: new THREE.Object3D(), p: new THREE.Vector3(), v: new THREE.Vector3(), c: new THREE.Color() }), [])
  const seeds = useMemo(() => {
    const r = rng(29)
    return Array.from({ length: N }, () => {
      const a = r() * Math.PI * 2
      const sp = 0.3 + r() * r() * 1.9
      return { vx: Math.cos(a) * sp * 1.2 + 0.25, vz: Math.sin(a) * sp, vy: 0.5 + r() * 1.9, life: 0.4 + r() * 0.75, off: r(), s: 0.6 + r() * 0.9 }
    })
  }, [])
  const count = Math.round(Math.min(1, 0.35 * chispas + 0.2) * N)
  useKeepRendering(true)
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    const f = 0.8 + Math.sin(t * 61) * 0.1 + Math.sin(t * 23.7) * 0.08 + Math.sin(t * 7.3) * 0.05
    core.current?.scale.setScalar(f)
    glow.current?.scale.setScalar(u * 0.95 * f * (0.7 + power * 0.5))
    halo.current?.scale.setScalar(u * 3.6 * (0.85 + 0.15 * f) * (0.6 + power * 0.4))
    if (light.current) light.current.intensity = 7 * power * f
    if (warm.current) warm.current.intensity = 1.6 * power * (0.9 + 0.1 * Math.sin(t * 13))
    pool.current?.scale.set(1.35 + Math.sin(t * 19) * 0.05, 1 + Math.sin(t * 15 + 1) * 0.05, 1)
    // gotitas de metal que pasan del electrodo al charco
    drops.current?.children.forEach((d, i) => {
      const k = (t * 5 + i / GOTAS) % 1
      d.position.y = -gap * u * k * k
      const s = Math.sin(Math.min(1, k * 1.6) * Math.PI * 0.5)
      d.scale.set(s, s * (1 + k * 0.7), s)
    })
    const m = sparks.current
    if (m) {
      const { o, p, v, c } = tmp
      const g = 4.2
      const floor = -gap
      for (let i = 0; i < count; i++) {
        const s = seeds[i]
        const age = (t / s.life + s.off) % 1
        const k = age * s.life
        const vx = s.vx * power
        const vz = s.vz * power
        const vy = s.vy * power
        // instante en que toca la chapa: ahí rebota con menos fuerza
        const hit = (vy + Math.sqrt(vy * vy + 2 * g * -floor)) / g
        if (k < hit) {
          p.set(vx * k, vy * k - 0.5 * g * k * k, vz * k)
          v.set(vx, vy - g * k, vz)
        } else {
          const q = k - hit
          const up = Math.max(0, (g * hit - vy) * 0.35)
          p.set(vx * hit + vx * 0.6 * q, Math.max(floor, floor + up * q - 0.5 * g * q * q), vz * hit + vz * 0.6 * q)
          v.set(vx * 0.6, up - g * q, vz * 0.6)
        }
        o.position.copy(p).multiplyScalar(u)
        o.lookAt(p.addScaledVector(v, 0.1).multiplyScalar(u))
        const w = (1 - age * 0.7) * s.s
        o.scale.set(w, w, Math.min(0.13, 0.015 + v.length() * 0.03) / 0.01)
        o.updateMatrix()
        m.setMatrixAt(i, o.matrix)
        const h = Math.min(2.999, age * 3)
        c.copy(HOT[Math.floor(h)]).lerp(HOT[Math.floor(h) + 1], h % 1)
        m.setColorAt(i, c)
      }
      m.count = count
      m.instanceMatrix.needsUpdate = true
      if (m.instanceColor) m.instanceColor.needsUpdate = true
    }
    smoke.current?.children.forEach((c, i) => {
      const k = (t * 0.28 + i / 8) % 1
      c.position.set((Math.sin(i * 2.1 + t * 0.6) * 0.16 + 0.25 * k) * u * k, (0.1 + k * 2.5) * u, Math.cos(i * 1.7) * 0.12 * u * k)
      c.scale.setScalar(u * (0.18 + k * 1.25))
      const mat = (c as THREE.Sprite).material as THREE.SpriteMaterial
      mat.opacity = 0.42 * Math.sin(Math.pow(k, 0.6) * Math.PI)
      mat.rotation = i + t * 0.25 * (i % 2 ? 1 : -1)
    })
  })
  return (
    <group userData={{ noBounds: true }}>
      <mesh ref={core}>
        <sphereGeometry args={[0.03 * u, 16, 12]} />
        <meshBasicMaterial color="#ffffff" toneMapped={false} />
      </mesh>
      <sprite ref={glow}>
        <spriteMaterial map={GLOW ?? undefined} color="#dff4ff" blending={THREE.AdditiveBlending} depthWrite={false} depthTest={false} toneMapped={false} />
      </sprite>
      <sprite ref={halo}>
        <spriteMaterial map={GLOW ?? undefined} color="#5fb4ff" opacity={0.3} blending={THREE.AdditiveBlending} depthWrite={false} depthTest={false} toneMapped={false} />
      </sprite>
      <pointLight ref={light} color="#d6efff" distance={60 * u} decay={1.2} position={[0, 0.9 * u, 0.2 * u]} />
      <pointLight ref={warm} color="#ff8a3d" distance={6 * u} decay={2} position={[0, 0.08 * u, 0]} />
      <group ref={drops}>
        {Array.from({ length: GOTAS }, (_, i) => (
          <mesh key={i}>
            <sphereGeometry args={[0.011 * u, 10, 8]} />
            <meshBasicMaterial color="#fff0b0" toneMapped={false} />
          </mesh>
        ))}
      </group>
      <instancedMesh ref={sparks} args={[undefined, undefined, N]} frustumCulled={false} userData={{ noBounds: true }}>
        <boxGeometry args={[0.0065 * u, 0.0065 * u, 0.01 * u]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
      <group ref={smoke}>
        {Array.from({ length: 8 }, (_, i) => (
          <sprite key={i}>
            <spriteMaterial map={HUMO ?? undefined} color="#aeb4bd" transparent opacity={0} depthWrite={false} />
          </sprite>
        ))}
      </group>
      {/* charco de fusión, alargado hacia atrás */}
      <mesh ref={pool} position={[-0.01 * u, -gap * u + 0.004 * u, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[charco * 2.3 * u, charco * 2.3 * u]} />
        <meshBasicMaterial map={CHARCO ?? undefined} transparent depthWrite={false} toneMapped={false} polygonOffset polygonOffsetFactor={-4} />
      </mesh>
    </group>
  )
}

/** Hilito de humo (flux que se quema). `u` = tamaño en unidades del modelo. */
export function Humo({ u = 1, opacidad = 0.4 }: { u?: number; opacidad?: number }) {
  const ref = useRef<THREE.Group>(null)
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    ref.current?.children.forEach((c, i) => {
      const k = (t * 0.3 + i / 7) % 1
      c.position.set(Math.sin(i * 2.1 + t + k * 3) * 0.18 * u * k, k * 2.2 * u, Math.cos(i * 1.7 + k * 2) * 0.14 * u * k)
      c.scale.setScalar(u * (0.12 + k * 0.7))
      const m = (c as THREE.Sprite).material as THREE.SpriteMaterial
      m.opacity = opacidad * Math.sin(Math.pow(k, 0.5) * Math.PI)
      m.rotation = i + t * 0.3
    })
  })
  return (
    <group ref={ref} userData={{ noBounds: true }}>
      {Array.from({ length: 7 }, (_, i) => (
        <sprite key={i}>
          <spriteMaterial map={HUMO ?? undefined} color="#d5dae0" transparent opacity={0} depthWrite={false} />
        </sprite>
      ))}
    </group>
  )
}
