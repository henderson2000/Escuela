import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { FEEDS, LatheSim, MATERIALS, MISSIONS, SPEEDS, STOCK_L, STOCK_R, TAIL_TOOLS, WHEELS, checkMission, type Check, type Axis, type Incident, type MaterialId, type Mission } from './engine'
import { TornoScene, type CamView } from './TornoScene'
import { BotonTuerca, PanelCharriot, PanelContrapunta, PanelRosca, PanelTorreta, useWatch } from './Paneles'
import { Guia } from './Guia'
import { Plano } from './Plano'
import { Volante } from './Volante'
import { SonidoTorno } from './sonido'
import './tornosim.css'

const fmt = (v: number, d = 2) => v.toFixed(d).replace('.', ',')
const BEST_KEY = 'torno-sim-notas' // nota por cota (la anterior se calculaba distinto)

/** preferencias que se recuerdan en esta computadora */
const leer = (k: string, def: boolean) => {
  try {
    return (localStorage.getItem(k) ?? (def ? '1' : '0')) === '1'
  } catch {
    return def
  }
}
const guardar = (k: string, v: boolean) => {
  try {
    localStorage.setItem(k, v ? '1' : '0')
  } catch {
    /* sin almacenamiento */
  }
}

function loadBest(): Record<string, number> {
  try {
    return JSON.parse(localStorage.getItem(BEST_KEY) ?? '{}') ?? {}
  } catch {
    return {}
  }
}

/** velocidad del volante (mm/s) según el modo elegido */
const JOG = { rapido: 25, normal: 4, fino: 0.4 }
type JogMode = keyof typeof JOG
/** divisiones del nonio por cada toque de la ruedita */
const NOTCH: Record<JogMode, number> = { fino: 1, normal: 5, rapido: 25 }

/** resumen de lo que muestra el tablero: si no cambia, no hace falta redibujarlo */
const digest = (s: LatheSim) =>
  [
    Math.round(s.rpm / 10), s.running, s.autoX, s.autoR, s.thrown, s.power, s.dir, s.speedIdx, s.emergency, s.feedIdx, s.timeScale, Math.round(s.heat),
    Math.round(s.wear), s.broken, s.material, s.running ? 0 : s.version, Math.round(s.recommendedRpm() / 5), s.safety.anteojos, s.safety.llave,
    s.safety.ajustada, s.safety.proteccion, s.incidents.length, s.incidents[s.incidents.length - 1]?.at,
    s.tool, s.nut, s.pitchIdx, s.compAngle, s.tailNear, s.tailTool, s.drillBroken, s.coolant, s.stockR, s.stockL,
  ].join()

/** carteles sobre el 3D */
function Hud({ sim }: { sim: LatheSim }) {
  useWatch(() => [Math.round(sim.rpm), sim.cutting, sim.depth.toFixed(2), sim.feedRev.toFixed(2), sim.autoX, sim.autoR, sim.nut, sim.drilling, sim.drillX.toFixed(1)].join(), 150)
  return (
    <div className="ts-hud">
      <span className={'ts-pill' + (sim.running ? ' on' : '')}>{sim.running ? `⟳ ${Math.round(sim.rpm)} rpm` : 'Husillo parado'}</span>
      {sim.cutting && <span className="ts-pill cut">Cortando · {fmt(sim.depth, 2)} mm · {fmt(sim.feedRev, 2)} mm/v</span>}
      {sim.drilling && <span className="ts-pill cut">Agujereando · {fmt(Math.max(0, sim.length() - sim.drillX), 1)} mm</span>}
      {sim.nut !== 'abierta' && <span className="ts-pill auto">{sim.nut === 'cerrada' ? `Media tuerca cerrada · paso ${fmt(sim.pitch, 1)}` : 'Media tuerca: esperando que coincida'}</span>}
      {sim.autoX !== 0 && <span className="ts-pill auto">Avance automático {sim.autoX < 0 ? '← plato' : '→'}</span>}
      {sim.autoR !== 0 && <span className="ts-pill auto">Avance transversal {sim.autoR < 0 ? '↓ centro' : '↑'}</span>}
    </div>
  )
}

export function TornoSim() {
  const sim = useMemo(() => new LatheSim(), [])
  const [, setTick] = useState(0)
  const [missionId, setMissionId] = useState<string>(MISSIONS[0].id)
  const [freeMat, setFreeMat] = useState<MaterialId>('acero')
  const [freeD, setFreeD] = useState(2 * STOCK_R)
  // en pantallas grandes los volantes van sobre la imagen: la cámara centra la pieza en la parte que queda libre
  const dock = useRef<HTMLDivElement>(null)
  const [tapa, setTapa] = useState(0)
  useLayoutEffect(() => {
    const el = dock.current
    if (!el) return
    const medir = () => setTapa(getComputedStyle(el).position === 'absolute' ? el.offsetHeight + 8 : 0)
    medir()
    const ro = new ResizeObserver(medir)
    ro.observe(el)
    window.addEventListener('resize', medir)
    return () => {
      ro.disconnect()
      window.removeEventListener('resize', medir)
    }
  }, [])
  const [view, setView] = useState<CamView>('operador')
  const [viewNonce, setViewNonce] = useState(0)
  const [jog, setJog] = useState<JogMode>('normal')
  const [showReal, setShowReal] = useState(false)
  const [measureAt, setMeasureAt] = useState(20)
  const [result, setResult] = useState<{ checks: Check[]; score: number } | null>(null)
  const [best, setBest] = useState(loadBest)
  const held = useRef<Record<Axis, number>>({ x: 0, r: 0, c: 0, q: 0 })
  const [toast, setToast] = useState<Incident | null>(null)

  const [sonidoOn, setSonidoOn] = useState(() => leer('torno-sim-sonido', true))
  const [vibraOn, setVibraOn] = useState(() => leer('torno-sim-vibracion', !window.matchMedia('(prefers-reduced-motion: reduce)').matches))
  /** práctica guiada: cambia el número cada vez que se empieza de nuevo */
  const [guia, setGuia] = useState(0)
  const sonido = useRef<SonidoTorno | null>(null)

  useEffect(() => {
    const s = new SonidoTorno(sim)
    s.on = leer('torno-sim-sonido', true)
    sonido.current = s
    const despertar = () => s.despertar()
    window.addEventListener('pointerdown', despertar)
    window.addEventListener('keydown', despertar)
    const id = window.setInterval(() => s.actualizar(), 50)
    return () => {
      window.clearInterval(id)
      window.removeEventListener('pointerdown', despertar)
      window.removeEventListener('keydown', despertar)
      s.cerrar()
    }
  }, [sim])
  const cambiarSonido = () => {
    const v = !sonidoOn
    setSonidoOn(v)
    guardar('torno-sim-sonido', v)
    if (sonido.current) {
      sonido.current.on = v
      sonido.current.despertar()
    }
  }

  const mission: Mission | null = MISSIONS.find((m) => m.id === missionId) ?? null

  const nueva = () => {
    if (mission) sim.resetPiece(mission.material, mission.stockD, mission.stockL)
    else sim.resetPiece(freeMat, freeD)
    setResult(null)
    setGuia((g) => (g ? g + 1 : 0))
  }
  useEffect(() => {
    setGuia(0)
    nueva()
  }, [missionId, freeMat, freeD]) // eslint-disable-line react-hooks/exhaustive-deps

  // los indicadores se actualizan 10 veces por segundo
  useEffect(() => {
    let last = ''
    let seen: Incident | undefined = sim.incidents[sim.incidents.length - 1]
    let hideAt = 0
    const id = window.setInterval(() => {
      const inc = sim.incidents[sim.incidents.length - 1]
      if (inc !== seen) {
        seen = inc
        hideAt = performance.now() + 7000
        setToast(inc ?? null)
      } else if (hideAt && performance.now() > hideAt) {
        hideAt = 0
        setToast(null)
      }
      const d = digest(sim)
      if (d !== last) {
        last = d
        setTick((t) => t + 1)
      }
    }, 100)
    return () => window.clearInterval(id)
  }, [sim])

  const applyJog = () => {
    sim.jogX = held.current.x * JOG[jog]
    sim.jogR = held.current.r * JOG[jog] * (jog === 'rapido' ? 0.6 : 0.5)
    sim.jogC = held.current.c * JOG[jog] * 0.5
    sim.jogQ = held.current.q * JOG[jog] * 0.5
  }
  useEffect(applyJog, [jog]) // eslint-disable-line react-hooks/exhaustive-deps

  const hold = (axis: Axis, d: number) => {
    held.current[axis] = d
    applyJog()
  }

  // teclado: flechas mueven los carros (Shift = rápido, Alt = fino), espacio para el husillo
  useEffect(() => {
    const keys = new Set<string>()
    const update = (e: KeyboardEvent) => {
      const mode: JogMode = e.shiftKey ? 'rapido' : e.altKey ? 'fino' : jog
      const x = (keys.has('arrowright') || keys.has('d') ? 1 : 0) - (keys.has('arrowleft') || keys.has('a') ? 1 : 0)
      const r = (keys.has('arrowdown') || keys.has('s') ? 1 : 0) - (keys.has('arrowup') || keys.has('w') ? 1 : 0)
      sim.jogX = x * JOG[mode]
      sim.jogR = r * JOG[mode] * 0.5
      const c = (keys.has('q') ? 1 : 0) - (keys.has('e') ? 1 : 0)
      sim.jogC = sim.tailNear ? 0 : c * JOG[mode] * 0.5
      sim.jogQ = sim.tailNear ? c * JOG[mode] * 0.5 : 0
    }
    const isField = (e: KeyboardEvent) => {
      const t = (e.target as HTMLElement)?.tagName
      return t === 'INPUT' || t === 'SELECT' || t === 'TEXTAREA'
    }
    const down = (e: KeyboardEvent) => {
      if (isField(e)) return
      const k = e.key.toLowerCase()
      if (['arrowleft', 'arrowright', 'arrowup', 'arrowdown', 'a', 'd', 'w', 's', 'q', 'e'].includes(k)) {
        e.preventDefault()
        keys.add(k)
        update(e)
      }
    }
    const up = (e: KeyboardEvent) => {
      keys.delete(e.key.toLowerCase())
      update(e)
    }
    const blur = () => {
      keys.clear()
      sim.jogX = 0
      sim.jogR = 0
      sim.jogC = 0
      sim.jogQ = 0
    }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', blur)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', blur)
    }
  }, [jog, sim])

  const roscando = sim.tool === 'roscar' && !sim.tailNear
  const dRec = sim.tailNear ? 2 * TAIL_TOOLS[sim.tailTool].r : Math.min(2 * Math.max(sim.rad, 2), 2 * sim.stockR)
  const rec = sim.recommendedRpm(dRec)
  const rpmSel = SPEEDS[sim.speedIdx]
  const L = sim.length()
  const last = sim.incidents.slice(-5).reverse()

  const deliver = () => {
    if (!mission) return
    if (sim.running) {
      sim.log('aviso', 'Pará el torno antes de sacar la pieza para medirla.')
      return
    }
    const r = checkMission(sim, mission)
    setResult(r)
    if (r.score > (best[mission.id] ?? -1)) {
      const nb = { ...best, [mission.id]: r.score }
      setBest(nb)
      try {
        localStorage.setItem(BEST_KEY, JSON.stringify(nb))
      } catch {
        /* sin almacenamiento */
      }
    }
  }

  return (
    <div className={'ts' + (guia ? ' con-guia' : '')}>
      <div className="ts-top">
        <h1 className="ts-title">⚙️ Simulador de torno paralelo</h1>
        <label className="field inline">
          <span className="field-label">Trabajo</span>
          <select className="input" value={missionId} onChange={(e) => setMissionId(e.target.value)}>
            {MISSIONS.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
                {best[m.id] !== undefined ? ` (mejor: ${best[m.id]})` : ''}
              </option>
            ))}
            <option value="libre">Práctica libre</option>
          </select>
        </label>
        {!mission && (
          <label className="field inline">
            <span className="field-label">Material</span>
            <select className="input" value={freeMat} onChange={(e) => setFreeMat(e.target.value as MaterialId)}>
              {(Object.keys(MATERIALS) as MaterialId[]).map((m) => (
                <option key={m} value={m}>
                  {MATERIALS[m].name}
                </option>
              ))}
            </select>
          </label>
        )}
        {!mission && (
          <label className="field inline">
            <span className="field-label">Barra</span>
            <select className="input" value={freeD} onChange={(e) => setFreeD(Number(e.target.value))}>
              <option value={40}>Ø40</option>
              <option value={25}>Ø25 (para roscar M20)</option>
            </select>
          </label>
        )}
        <button className="btn small ghost" data-guia="nueva" onClick={nueva}>
          ↺ Pieza nueva
        </button>
      </div>

      <div className="ts-main">
        <div className="ts-work">
        <div className="ts-vista" style={{ '--tapa': `${tapa}px` } as CSSProperties}>
        <div className="ts-camara">
        <button className="btn small ghost" onClick={cambiarSonido} aria-pressed={sonidoOn}>
          {sonidoOn ? '🔊 Sonido' : '🔇 Sin sonido'}
        </button>
        <div className="ts-views">
          {(['operador', 'arriba', 'detalle'] as CamView[]).map((v) => (
            <button key={v} className={'btn small ' + (view === v ? 'primary' : 'ghost')} onClick={() => (setView(v), setViewNonce((n) => n + 1))}>
              {v === 'operador' ? 'Vista operario' : v === 'arriba' ? 'Desde arriba' : 'Ver la cuchilla'}
            </button>
          ))}
        </div>
        </div>
        <div className="ts-stage">
          <TornoScene sim={sim} view={view} viewNonce={viewNonce} vibra={vibraOn} tapa={tapa} barra={mission ? (mission.stockD ?? 2 * STOCK_R) / 2 : freeD / 2} />
          <Hud sim={sim} />
          {sim.thrown && (
            <div className="ts-alert">
              <strong>¡La pieza salió despedida!</strong>
              <p>No estaba bien ajustada en el plato. En el taller esto lastima de verdad.</p>
              <button className="btn primary" onClick={nueva}>
                Empezar de nuevo
              </button>
            </div>
          )}
          {toast && !sim.thrown && (
            <p className={'ts-toast ' + toast.kind} role="status">
              {toast.text}
            </p>
          )}
        </div>

        <div className="ts-dock" ref={dock}>
          <div className="ts-tools">
            <button data-guia="arrancar" className={'btn small ' + (sim.dir === 0 ? 'ghost' : 'danger')} onClick={() => sim.setDir(sim.dir === 0 ? 1 : 0)}>
              {sim.dir === 0 ? '▶ Arrancar' : '■ Frenar'}
            </button>
            {roscando ? (
              <>
                <button className={'btn small ' + (sim.dir === -1 ? 'primary' : 'ghost')} onClick={() => sim.setDir(sim.dir === -1 ? 0 : -1)}>
                  ⟳ Marcha atrás
                </button>
                <BotonTuerca sim={sim} />
                <button className="btn small ghost" onClick={() => sim.turn('r', 2 * WHEELS.r.perTurn)} title="Dos vueltas justas: el nonio queda en el mismo número">
                  ▼ Salir 2 vueltas
                </button>
                <button className="btn small ghost" onClick={() => sim.turn('r', -2 * WHEELS.r.perTurn)} title="Dos vueltas justas: el nonio queda en el mismo número">
                  ▲ Entrar 2 vueltas
                </button>
              </>
            ) : sim.tailNear ? (
              <button className="btn small ghost" onClick={() => sim.turn('q', -sim.quill)}>
                ▶ Sacar la broca
              </button>
            ) : (
              <>
            <button className={'btn small ' + (sim.autoX === -1 ? 'primary' : 'ghost')} onClick={() => sim.setAuto('x', sim.autoX === -1 ? 0 : -1)} title="Avance automático hacia el plato">
              ← Cilindrar
            </button>
            <button data-guia="refrentar" className={'btn small ' + (sim.autoR === -1 ? 'primary' : 'ghost')} onClick={() => sim.setAuto('r', sim.autoR === -1 ? 0 : -1)} title="Avance automático hacia el centro">
              ↓ Refrentar
            </button>
            <button data-guia="desembragar" className="btn small ghost" disabled={sim.autoX === 0 && sim.autoR === 0} onClick={() => (sim.setAuto('x', 0), sim.setAuto('r', 0))}>
              Desembragar
            </button>
              </>
            )}
            <div className="ts-jogmode" data-guia="tiempo" title="Acelerar el tiempo de la simulación">
              <span className="ts-note">Tiempo</span>
              {[1, 5, 20].map((k) => (
                <button key={k} className={'btn small ' + (sim.timeScale === k ? 'primary' : 'ghost')} onClick={() => (sim.timeScale = k)}>
                  ×{k}
                </button>
              ))}
            </div>
            <div className="ts-jogmode" title="Velocidad de los botones, las flechas y la ruedita">
              <span className="ts-note">Mano</span>
              {(['fino', 'normal', 'rapido'] as JogMode[]).map((m) => (
                <button key={m} className={'btn small ' + (jog === m ? 'primary' : 'ghost')} onClick={() => setJog(m)}>
                  {m === 'fino' ? 'Fino' : m === 'normal' ? 'Normal' : 'Rápido'}
                </button>
              ))}
            </div>
          </div>
          <div className="ts-wheels">
            <Volante sim={sim} axis="x" title="Carro longitudinal" sub={showReal ? 'desde el plato' : 'nonio'} minus={<>◀<span> al plato</span></>} plus={<>▶<span> afuera</span></>} notchDivs={NOTCH[jog]} showReal={showReal} onHold={hold} />
            <Volante sim={sim} axis="r" title="Carro transversal" sub={showReal ? 'Ø de la punta' : 'nonio en Ø'} minus={<>▲<span> adentro</span></>} plus={<>▼<span> afuera</span></>} notchDivs={NOTCH[jog]} showReal={showReal} onHold={hold} />
            {sim.tailNear ? (
              <Volante key="q" sim={sim} axis="q" title="Contrapunta" sub={showReal ? 'recorrido' : 'nonio'} minus={<>◀<span> al plato</span></>} plus={<>▶<span> afuera</span></>} notchDivs={NOTCH[jog]} showReal={showReal} onHold={hold} />
            ) : (
              <Volante key="c" sim={sim} axis="c" title="Charriot" sub={showReal ? 'recorrido' : 'nonio'} minus={<>◀<span> al plato</span></>} plus={<>▶<span> afuera</span></>} notchDivs={NOTCH[jog]} showReal={showReal} onHold={hold} />
            )}
          </div>
        </div>
        </div>
          <div className="ts-dock-foot">
            <label className="ts-check small">
              <input type="checkbox" checked={vibraOn} onChange={(e) => (setVibraOn(e.target.checked), guardar('torno-sim-vibracion', e.target.checked))} /> Sentir la vibración en la imagen
            </label>
            <label className="ts-check small">
              <input type="checkbox" checked={showReal} onChange={(e) => setShowReal(e.target.checked)} /> Ayuda: mostrar medidas reales
            </label>
            <p className="ts-keys">Arrastrá un volante para girarlo · Flechas o WASD: carros · Q y E: charriot o contrapunta · Shift: rápido · Alt: fino · Ruedita: divisiones</p>
          </div>
      {/* tablero de mandos */}
      <div className="ts-panel">
        <section className="ts-box">
          <h4>Seguridad</h4>
          <Check guia="anteojos" label="Anteojos puestos" on={sim.safety.anteojos} onChange={(v) => sim.setSafety('anteojos', v)} />
          <Check guia="ajustada" label="Pieza ajustada en el plato" on={sim.safety.ajustada} onChange={(v) => sim.setSafety('ajustada', v)} />
          <Check guia="llave" label="Llave del plato puesta" on={sim.safety.llave} onChange={(v) => sim.setSafety('llave', v)} warn />
          <Check guia="proteccion" label="Protección del plato bajada" on={sim.safety.proteccion} onChange={(v) => sim.setSafety('proteccion', v)} />
        </section>

        <section className="ts-box">
          <h4>Motor</h4>
          <div className="ts-row">
            <button data-guia="general" className={'ts-switch' + (sim.power ? ' on' : '')} onClick={() => sim.setPower(!sim.power)}>
              <span className="knob" />
              {sim.power ? 'Llave general ON' : 'Llave general OFF'}
            </button>
          </div>
          <div className="ts-lever">
            <button className={'btn small ' + (sim.dir === 1 ? 'primary' : 'ghost')} onClick={() => sim.setDir(1)}>
              ⟲ Adelante
            </button>
            <button className={'btn small ' + (sim.dir === 0 ? 'primary' : 'ghost')} onClick={() => sim.setDir(0)}>
              ■ Parar
            </button>
            <button className={'btn small ' + (sim.dir === -1 ? 'primary' : 'ghost')} onClick={() => sim.setDir(-1)}>
              ⟳ Atrás
            </button>
          </div>
          <button data-guia="emergencia" className={'ts-emergency' + (sim.emergency ? ' on' : '')} onClick={() => sim.setEmergency(!sim.emergency)} title="Parada de emergencia">
            {sim.emergency ? 'SOLTAR' : 'STOP'}
          </button>
        </section>

        <section className="ts-box">
          <h4>Caja de velocidades (rpm)</h4>
          <div className="ts-speeds">
            {SPEEDS.map((s, i) => (
              <button key={s} data-guia={`vel-${s}`} className={'ts-speed' + (i === sim.speedIdx ? ' on' : '')} onClick={() => sim.setSpeed(i)}>
                {s}
              </button>
            ))}
          </div>
          {roscando ? (
            <p className="ts-note">
              Para roscar se trabaja <strong>entre 45 y 110 rpm</strong>: el carro avanza un paso por vuelta y hay que llegar a frenar.
              {rpmSel > 110 && <span className="ts-bad"> La elegida ({rpmSel}) es mucha.</span>}
            </p>
          ) : (
            <p className="ts-note">
              Para {sim.tailNear ? 'una broca de ' : ''}Ø{fmt(dRec, 0)} en {MATERIALS[sim.material].name.replace(/^./, (l) => l.toLowerCase())} (Vc {MATERIALS[sim.material].vc} m/min): n ≈ <strong>{Math.round(rec)} rpm</strong>
              {Math.abs(rpmSel / Math.min(rec, SPEEDS[SPEEDS.length - 1]) - 1) > 0.6 && <span className="ts-bad"> · la elegida ({rpmSel}) está lejos</span>}
            </p>
          )}
          <p className="ts-note">n = 1000 · Vc ÷ (π · D)</p>
        </section>

        <section className="ts-box">
          <h4>Avance automático</h4>
          <label className="field inline">
            <span className="field-label">Avance (mm/vuelta)</span>
            <select className="input" value={sim.feedIdx} onChange={(e) => (sim.feedIdx = Number(e.target.value))}>
              {FEEDS.map((f, i) => (
                <option key={f} value={i}>
                  {fmt(f, 2)}
                </option>
              ))}
            </select>
          </label>
          <p className="ts-note">Velocidad del carro = avance × rpm ÷ 60 = {fmt((FEEDS[sim.feedIdx] * sim.rpm) / 60, 1)} mm/s</p>
        </section>

        <PanelTorreta sim={sim} />
        <PanelCharriot sim={sim} />
        <PanelRosca sim={sim} />
        <PanelContrapunta sim={sim} />

        <section className="ts-box ts-log">
          <h4>Avisos</h4>
          {last.length === 0 ? (
            <p className="hint">Prepará la máquina: anteojos, pieza ajustada, llave afuera y protección bajada. Después encendé y arrancá.</p>
          ) : (
            <ul>
              {last.map((i) => (
                <li key={i.at + i.text} className={i.kind}>
                  {i.kind === 'peligro' ? '⚠ ' : i.kind === 'rotura' ? '✖ ' : 'ℹ '}
                  {i.text}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
        </div>

        <div className="ts-lado">
      {guia > 0 && <Guia key={guia} sim={sim} entregada={!!result} onSalir={() => setGuia(0)} />}
        <aside className="ts-side">
          {mission ? (
            <>
              <h3>{mission.name}</h3>
              <p className="ts-desc">
                {mission.desc} Material: <strong>{MATERIALS[mission.material].name}</strong>.
              </p>
              {mission.id === 'refrentado' && !guia && (
                <button className="btn ts-guiame" onClick={() => (nueva(), setGuia(1))}>
                  🎓 Guiame paso a paso
                </button>
              )}
              <Plano sim={sim} mission={mission} />
              <details className="ts-tips">
                <summary>Cómo hacerlo</summary>
                <ol>
                  {mission.tips.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ol>
              </details>
              <button className="btn primary" data-guia="entregar" onClick={deliver}>
                Entregar la pieza
              </button>
              {result && (
                <div className="ts-result">
                  <div className="ts-score">{result.score} / 100</div>
                  <p className="ts-desc">
                    {result.checks.filter((c) => c.dim && c.ok).length} de {result.checks.filter((c) => c.dim).length} medidas del plano están bien.
                  </p>
                  <table>
                    <tbody>
                      {result.checks.map((c) => (
                        <tr key={c.label} className={c.ok ? 'ok' : 'bad'}>
                          <td>{c.ok ? '✔' : '✘'}</td>
                          <td>
                            <strong>{c.label}</strong>
                            <br />
                            pedido {c.want} · medido {c.got}
                            {c.hint && <em>{c.hint}</em>}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          ) : (
            <>
              <h3>Práctica libre</h3>
              <p className="ts-desc">Barra de Ø{freeD} × {STOCK_L} mm. Probá refrentar, cilindrar, hacer escalones, conos, ranuras, roscas y agujeros.</p>
              <Plano sim={sim} mission={null} />
            </>
          )}

          <div className="ts-measure" data-guia="calibre">
            <h4>📏 Calibre</h4>
            {sim.running ? (
              <p className="hint">Para medir, pará el torno. Nunca se mide con la pieza girando.</p>
            ) : (
              <>
                <label className="field">
                  <span className="field-label">Medir a {fmt(measureAt, 1)} mm de la punta</span>
                  <input type="range" min={0.5} max={Math.max(1, L - 0.5)} step={0.5} value={Math.min(measureAt, Math.max(1, L - 0.5))} onChange={(e) => setMeasureAt(Number(e.target.value))} />
                </label>
                <div className="ts-measures">
                  <span>
                    Ø <strong>{fmt(Math.round(sim.diameterAt(L - measureAt) / 0.02) * 0.02, 2)}</strong> mm
                  </span>
                  <span>
                    Largo <strong>{fmt(Math.round(sim.largo() / 0.02) * 0.02, 2)}</strong> mm
                  </span>
                </div>
              </>
            )}
          </div>
        </aside>
        </div>
      </div>

    </div>
  )
}

function Check({ guia, label, on, onChange, warn }: { guia: string; label: string; on: boolean; onChange: (v: boolean) => void; warn?: boolean }) {
  return (
    <label data-guia={guia} className={'ts-check' + (warn && on ? ' warn' : '')}>
      <input type="checkbox" checked={on} onChange={(e) => onChange(e.target.checked)} />
      {label}
    </label>
  )
}
