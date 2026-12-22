import { useEffect, useRef, useState } from 'react'
import type { LatheSim } from './engine'
import { PASOS, problema } from './pasosGuia'

const buscar = (donde: string) => document.querySelector<HTMLElement>(`[data-guia="${donde}"]`)

/** Tarjeta (al costado en la compu, fija abajo en el celular) con el paso y una flecha que señala el mando. No hay botón de "siguiente": avanza al hacerlo. */
export function Guia({ sim, entregada, onSalir }: { sim: LatheSim; entregada: boolean; onSalir: () => void }) {
  const [paso, setPaso] = useState(0)
  const [medida, setMedida] = useState('')
  const [, redibujar] = useState('')
  const flecha = useRef<HTMLDivElement>(null)
  const marco = useRef<HTMLDivElement>(null)
  const caja = useRef<HTMLDivElement>(null)

  const num = medida.trim() ? Number(medida.replace(',', '.')) : NaN
  const ctx = { medida: Number.isFinite(num) ? num : null, entregada }
  const vivo = useRef(ctx)
  vivo.current = ctx

  useEffect(() => {
    const id = window.setInterval(() => {
      setPaso((i) => (i < PASOS.length && !problema(sim, i) && PASOS[i].ok(sim, vivo.current) ? i + 1 : i))
      redibujar(`${sim.x.toFixed(1)}|${sim.rad.toFixed(1)}|${sim.autoR}|${sim.dir}|${sim.emergency}|${sim.broken}|${sim.version}|${sim.tool}|${sim.nut}|${sim.tailNear}`)
    }, 120)
    return () => window.clearInterval(id)
  }, [sim])

  const fin = paso >= PASOS.length
  const p = fin ? null : PASOS[paso]
  const mal = p ? problema(sim, paso) : null
  const donde = mal?.donde ?? p?.donde(sim) ?? ''

  const mostrar = (suave = true) => {
    const el = donde ? buscar(donde) : null
    if (!el) return
    // en el celular el torno queda fijo arriba y esta tarjeta abajo: el mando tiene que caer en el medio
    const r = el.getBoundingClientRect()
    const escena = document.querySelector('.ts-stage')
    const c = caja.current
    if (!c) return
    const alPie = getComputedStyle(c).position === 'fixed'
    // los volantes van sobre la escena: se muestra entera, así se ve lo que hace la cuchilla
    const vista = el.closest('.ts-vista')
    if (!alPie && vista) {
      const v = vista.getBoundingClientRect()
      if (v.top < 60 || v.bottom > window.innerHeight) window.scrollBy({ top: v.top - 66, behavior: suave ? 'smooth' : 'auto' })
      return
    }
    // al costado, la tarjeta puede quedar encima de lo que está en su misma columna
    const debajo = !alPie && !!c.parentElement?.contains(el)
    const fijo = debajo ? 66 + c.offsetHeight : escena && getComputedStyle(escena).position === 'sticky' ? escena.getBoundingClientRect().height : 70
    const abajo = window.innerHeight - (alPie ? c.offsetHeight : 0) - 12
    if (r.top < fijo + 40 || r.bottom > abajo) {
      const centro = (fijo + 40 + abajo) / 2
      window.scrollBy({ top: r.top + Math.min(r.height, abajo - fijo) / 2 - centro, behavior: suave ? 'smooth' : 'auto' })
    }
  }
  useEffect(() => {
    mostrar()
  }, [donde]) // eslint-disable-line react-hooks/exhaustive-deps

  // la flecha acompaña al mando aunque se mueva la página
  useEffect(() => {
    let id = 0
    const cuadro = () => {
      id = requestAnimationFrame(cuadro)
      const el = donde ? buscar(donde) : null
      const f = flecha.current
      const m = marco.current
      if (!f || !m) return
      f.style.display = m.style.display = el ? '' : 'none'
      if (!el) return
      const r = el.getBoundingClientRect()
      m.style.transform = `translate(${r.left - 5}px, ${r.top - 5}px)`
      m.style.width = `${r.width + 10}px`
      m.style.height = `${r.height + 10}px`
      f.style.transform = `translate(${Math.max(20, Math.min(window.innerWidth - 20, r.left + r.width / 2))}px, ${r.top - 6}px)`
    }
    cuadro()
    return () => cancelAnimationFrame(id)
  }, [donde])

  return (
    <>
      {!fin && (
        <>
          <div ref={marco} className="ts-guia-marco" aria-hidden="true" />
          <div ref={flecha} className="ts-guia-flecha" aria-hidden="true">
            <svg viewBox="0 0 34 44">
              <path d="M12 2H22V22H32L17 42L2 22H12Z" />
            </svg>
          </div>
        </>
      )}
      <div ref={caja} className={'ts-guia' + (mal ? ' mal' : '')} role="status">
        <div className="ts-guia-cab">
          <strong>{fin ? '¡Terminaste tu primera pieza!' : mal ? 'Antes de seguir' : p!.titulo}</strong>
          <span>{fin ? '' : `${paso + 1} de ${PASOS.length}`}</span>
          <button className="btn small ghost" onClick={onSalir}>
            {fin ? 'Cerrar' : 'Salir'}
          </button>
        </div>
        <p>{fin ? 'Mirá la nota en el panel del plano. Ahora probá el cilindrado sin ayuda.' : (mal?.texto ?? p!.texto)}</p>
        {!fin && !mal && p!.dato && <p className="ts-guia-dato">{p!.dato(sim)}</p>}
        {!fin && !mal && p!.titulo === 'Medí' && (
          <label className="ts-guia-dato">
            Largo medido{' '}
            <input className="input" inputMode="decimal" value={medida} onChange={(e) => setMedida(e.target.value)} placeholder="mm" /> mm
            {ctx.medida !== null && Math.abs(ctx.medida - sim.largo()) > 0.1 && ' Volvé a mirar el calibre.'}
          </label>
        )}
        {!fin && (
          <div className="ts-guia-barra">
            <i style={{ width: `${(paso / PASOS.length) * 100}%` }} />
          </div>
        )}
      </div>
    </>
  )
}
