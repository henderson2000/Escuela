import { useLayoutEffect, useMemo, useRef, type ReactNode } from 'react'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

/**
 * Junta todas las piezas de adentro en una malla por material. Un torno armado con cientos de piezas sueltas
 * obliga a la computadora a dibujarlas de a una; unido, son unas pocas órdenes de dibujo y se ve igual.
 * Sólo sirve para lo que no cambia de forma. Lo que se mueve va en su propio <Unido> dentro de un grupo que gira.
 */
export function Unido({ children, shadow = true }: { children: ReactNode; shadow?: boolean }) {
  const src = useRef<THREE.Group>(null)
  const out = useRef<THREE.Group>(null)
  const kids = useMemo(() => children, []) // eslint-disable-line react-hooks/exhaustive-deps

  useLayoutEffect(() => {
    const from = src.current
    const to = out.current
    if (!from || !to) return
    from.updateWorldMatrix(true, true)
    const inv = from.matrixWorld.clone().invert()
    const groups = new Map<THREE.Material, THREE.BufferGeometry[]>()
    const hidden: THREE.Mesh[] = []
    let sueltos = false
    const walk = (o: THREE.Object3D) => {
      if (o.userData.suelto) {
        sueltos = true
        return
      }
      const m = o as THREE.Mesh
      if (m.isMesh && !(m as unknown as THREE.InstancedMesh).isInstancedMesh && !Array.isArray(m.material)) {
        const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()
        for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k)
        if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2))
        g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld))
        groups.set(m.material, [...(groups.get(m.material) ?? []), g])
        hidden.push(m)
      }
      o.children.forEach(walk)
    }
    walk(from)
    const made: THREE.Mesh[] = []
    groups.forEach((gs, mat) => {
      const geo = mergeGeometries(gs)
      gs.forEach((g) => g.dispose())
      if (!geo) return
      const mesh = new THREE.Mesh(geo, mat)
      mesh.castShadow = shadow && !mat.transparent
      mesh.receiveShadow = !mat.transparent
      to.add(mesh)
      made.push(mesh)
    })
    // las piezas sueltas quedan (React las sigue manejando) pero no se dibujan
    hidden.forEach((m) => m.layers.disableAll())
    // si adentro no hay nada que se mueva, ni siquiera hace falta recorrerlas en cada cuadro
    if (!sueltos) {
      from.visible = false
      from.matrixWorldAutoUpdate = false
      from.children.forEach((c) => (c.matrixWorldAutoUpdate = false))
    }
    return () => {
      from.visible = true
      from.matrixWorldAutoUpdate = true
      from.children.forEach((c) => (c.matrixWorldAutoUpdate = true))
      hidden.forEach((m) => m.layers.set(0))
      made.forEach((m) => {
        to.remove(m)
        m.geometry.dispose()
      })
    }
  }, [shadow])

  return (
    <group>
      <group ref={src}>{kids}</group>
      <group ref={out} userData={{ suelto: true }} />
    </group>
  )
}
