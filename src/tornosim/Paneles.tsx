import { useEffect, useRef, useState } from 'react'
import { COMP_MAX, LEAD, PITCHES, TAIL_TOOLS, TOOLS, TOOL_ORDER, threadDepth, type LatheSim, type TailTool, type ToolId } from './engine'

const fmt = (v: number, d = 2) => v.toFixed(d).replace('.', ',')

/** redibuja sólo este componente cuando cambia lo que muestra */
export function useWatch(key: () => string, ms: number) {
  const [, set] = useState('')
  const k = useRef(key)
  k.current = key
  useEffect(() => {
    const id = window.setInterval(() => set(k.current()), ms)
    return () => window.clearInterval(id)
  }, [ms])
}

export function Meter({ label, value, bad, hot }: { label: string; value: number; bad?: boolean; hot?: boolean }) {
  return (
    <div className="ts-meter">
      <span>{label}</span>
      <div className="bar">
        <div className={'fill' + (bad ? ' bad' : '') + (hot ? ' hot' : '')} style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
      </div>
    </div>
  )
}

/** silueta de cada cuchilla, vista desde arriba con la punta hacia la pieza */
const SILUETA: Record<ToolId, string> = {
  cilindrar: 'M6 4 L20 12 L20 34 H8 V14 Z',
  tronzar: 'M6 3 H11 V16 L20 20 V34 H6 Z',
  roscar: 'M13 3 L18 13 L20 17 V34 H6 V17 L8 13 Z',
  chaflan: 'M13 5 L21 13 V34 H5 V13 Z',
}

export function PanelTorreta({ sim }: { sim: LatheSim }) {
  return (
    <section className="ts-box" data-guia="torreta">
      <h4>Torreta y herramienta</h4>
      <div className="ts-torre">
        {TOOL_ORDER.map((t) => (
          <button key={t} className={'ts-tool' + (sim.tool === t ? ' on' : '')} aria-pressed={sim.tool === t} onClick={() => sim.setTool(t)} title={TOOLS[t].name}>
            <svg viewBox="0 0 26 36" aria-hidden="true">
              <path d={SILUETA[t]} />
            </svg>
            {TOOLS[t].short}
            {!sim.toolOk(t) && <span className="ts-bad">✖</span>}
          </button>
        ))}
      </div>
      <p className="ts-note">{TOOLS[sim.tool].use}</p>
      <Meter label="Filo" value={100 - sim.wear} bad={sim.wear > 70} />
      <Meter label="Temperatura" value={sim.heat} bad={sim.heat > 60} hot />
      <button className={'ts-switch' + (sim.coolant ? ' on' : '')} aria-pressed={sim.coolant} data-guia="refrigerante" onClick={() => (sim.coolant = !sim.coolant)}>
        <span className="knob" />
        {sim.coolant ? 'Refrigerante abierto' : 'Refrigerante cerrado'}
      </button>
      {sim.broken && <p className="ts-bad">La cuchilla está rota.</p>}
      <button className="btn small" data-guia="cambiar" onClick={() => sim.changeTool()}>
        🔧 Cambiar cuchilla
      </button>
    </section>
  )
}

export function PanelCharriot({ sim }: { sim: LatheSim }) {
  useWatch(() => `${sim.compAngle}|${sim.comp.toFixed(1)}`, 200)
  const a = sim.compAngle
  return (
    <section className="ts-box" data-guia="charriot">
      <h4>Charriot inclinable (conos)</h4>
      <div className="ts-angulo">
        <button className="btn small ghost" aria-label="Medio grado menos" onClick={() => sim.setAngle(a - 0.5)}>
          −
        </button>
        <output>{fmt(a, 1)}°</output>
        <button className="btn small ghost" aria-label="Medio grado más" onClick={() => sim.setAngle(a + 0.5)}>
          +
        </button>
        <button className="btn small ghost" onClick={() => sim.setAngle(0)}>
          0°
        </button>
      </div>
      <input type="range" min={-45} max={45} step={0.5} value={a} aria-label="Inclinación del charriot en grados" onChange={(e) => sim.setAngle(Number(e.target.value))} />
      <p className="ts-note">
        Recorrido usado: {fmt(sim.comp, 1)} de {COMP_MAX} mm. Con grados positivos el cono es más fino en la punta.
      </p>
      <p className="ts-note">tan(ángulo) = (D − d) ÷ 2 ÷ largo</p>
    </section>
  )
}

export function BotonTuerca({ sim }: { sim: LatheSim }) {
  const on = sim.nut !== 'abierta'
  return (
    <button className={'btn small ' + (on ? 'primary' : 'ghost')} data-guia="tuerca" aria-pressed={on} onClick={() => sim.setNut(!on)}>
      {sim.nut === 'abierta' ? 'Cerrar media tuerca' : sim.nut === 'esperando' ? 'Esperando el filete…' : 'Abrir media tuerca'}
    </button>
  )
}

export function PanelRosca({ sim }: { sim: LatheSim }) {
  const justo = Math.abs(LEAD / sim.pitch - Math.round(LEAD / sim.pitch)) < 1e-6
  return (
    <section className="ts-box" data-guia="norton">
      <h4>Roscado (caja Norton)</h4>
      <div className="ts-pasos">
        {PITCHES.map((p, i) => (
          <button key={p} className={'ts-speed' + (i === sim.pitchIdx ? ' on' : '')} onClick={() => sim.setPitch(i)}>
            {fmt(p, p % 1 ? 1 : 0)}
          </button>
        ))}
      </div>
      <p className="ts-note">
        Paso {fmt(sim.pitch, 1)} mm: el carro avanza eso en cada vuelta. Profundidad final del filete: <strong>{fmt(threadDepth(sim.pitch))} mm</strong>.
      </p>
      <BotonTuerca sim={sim} />
      <p className="ts-note">
        {justo
          ? `${fmt(sim.pitch, 1)} entra justo en los ${LEAD} mm del tornillo patrón: podés abrir la media tuerca entre pasadas.`
          : `${fmt(sim.pitch, 1)} no entra justo en los ${LEAD} mm del tornillo patrón: no abras la media tuerca, volvé con marcha atrás.`}
      </p>
    </section>
  )
}

export function PanelContrapunta({ sim }: { sim: LatheSim }) {
  useWatch(() => `${sim.tailNear}|${sim.quill.toFixed(1)}|${sim.packed.toFixed(0)}`, 200)
  const r = TAIL_TOOLS[sim.tailTool].r
  const prof = Math.max(0, sim.length() - sim.drillX)
  return (
    <section className="ts-box" data-guia="contrapunta">
      <h4>Contrapunta (agujeros)</h4>
      <button className={'btn small ' + (sim.tailNear ? 'primary' : 'ghost')} onClick={() => sim.setTail(!sim.tailNear)}>
        {sim.tailNear ? 'Retirar la contrapunta' : 'Acercar la contrapunta'}
      </button>
      <label className="field inline">
        <span className="field-label">En el mandril</span>
        <select className="input" value={sim.tailTool} onChange={(e) => sim.setTailTool(e.target.value as TailTool)}>
          {(Object.keys(TAIL_TOOLS) as TailTool[]).map((t) => (
            <option key={t} value={t}>
              {TAIL_TOOLS[t].name}
            </option>
          ))}
        </select>
      </label>
      {sim.tailNear ? (
        <>
          <p className="ts-note">
            Profundidad de la punta: <strong>{fmt(prof, 1)} mm</strong>. La broca avanza con su volante.
          </p>
          <Meter label="Viruta" value={(sim.packed / (12 * r)) * 100} bad={sim.packed > 6 * r} />
        </>
      ) : (
        <p className="ts-note">Primero la broca de centrar, después la broca del diámetro que pide el plano. Al acercarla, el carro se corre solo hacia el plato.</p>
      )}
      {sim.drillBroken && (
        <>
          <p className="ts-bad">La broca está rota.</p>
          <button className="btn small" onClick={() => sim.setTailTool(sim.tailTool)}>
            🔧 Poner una nueva
          </button>
        </>
      )}
    </section>
  )
}
