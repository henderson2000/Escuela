import { useEffect, useMemo } from 'react'
import type { ReactNode } from 'react'
import type * as THREE from 'three'
import type { ThreeElements } from '@react-three/fiber'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

/**
 * Caja con los cantos redondeados y la textura estirada una sola vez por cara (la `RoundedBox` de drei la
 * repite en cada unidad y en las piezas en centímetros se ve una cuadrícula).
 */
export function Caja({ args, radius = 0.05, smoothness = 3, children, ...rest }: Omit<ThreeElements['mesh'], 'args'> & { args: [number, number, number]; radius?: number; smoothness?: number; children?: ReactNode }) {
  const [w, h, d] = args
  const geo = useMemo(() => new RoundedBoxGeometry(w, h, d, smoothness, Math.min(radius, w / 2.01, h / 2.01, d / 2.01)) as THREE.BufferGeometry, [w, h, d, radius, smoothness])
  useEffect(() => () => geo.dispose(), [geo])
  return (
    <mesh {...rest} geometry={geo}>
      {children}
    </mesh>
  )
}
