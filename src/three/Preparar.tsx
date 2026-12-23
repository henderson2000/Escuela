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
  const clave = k ?? ''
  const hecho = useRef<string | null>(null)
  const get = useThree((s) => s.get)
  // se esconde antes del primer cuadro… (una sola vez por modelo: si React vuelve a correr esto porque una parte
  // se estaba descargando, no hay que esconderlo de nuevo)
  useLayoutEffect(() => {
    if (ref.current && hecho.current !== clave) ref.current.visible = false
  }, [clave])
  // …y se compila cuando las luces y los reflejos ya están puestos
  useEffect(() => {
    const g = ref.current
    if (!g) return
    const { gl, camera, scene, invalidate } = get()
    let vivo = true
    const mostrar = () => {
      if (!vivo) return
      vivo = false
      hecho.current = clave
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
  }, [clave, get])
  return <group ref={ref}>{children}</group>
}
