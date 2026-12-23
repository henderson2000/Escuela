import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react'
import type { Group } from 'three'
import { useThree } from '@react-three/fiber'

/**
 * Prepara los materiales del modelo antes de mostrarlo. La placa de video tiene que "compilar" cada material:
 * si se hace al dibujar, van de a uno y la página se traba varios segundos en las compus lentas. Así se
 * compilan todos juntos, de fondo, y el modelo aparece cuando están listos.
 */
export function Preparar({ k, children }: { k?: string; children: ReactNode }) {
  const ref = useRef<Group>(null)
  const get = useThree((s) => s.get)
  // se esconde antes del primer cuadro…
  useLayoutEffect(() => {
    if (ref.current) ref.current.visible = false
  }, [k])
  // …y se compila cuando las luces y los reflejos ya están puestos
  useEffect(() => {
    const g = ref.current
    if (!g) return
    const { gl, camera, scene, invalidate } = get()
    let vivo = true
    const mostrar = () => {
      if (!vivo) return
      vivo = false
      g.visible = true
      invalidate(3)
    }
    g.visible = true
    // con la escena completa: las luces, la niebla y los reflejos también cambian el material
    const listo = gl.compileAsync(g, camera, scene)
    g.visible = false
    listo.then(mostrar, mostrar)
    // por si alguna placa nunca avisa
    const t = window.setTimeout(mostrar, 6000)
    return () => {
      window.clearTimeout(t)
      vivo = false
    }
  }, [k, get])
  return <group ref={ref}>{children}</group>
}
