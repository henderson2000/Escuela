import { useEffect, useMemo, useRef, useState } from 'react'
import { FEEDS, LatheSim, MATERIALS, MISSIONS as TODAS, SPEEDS, STOCK_L, STOCK_R, TAIL_TOOLS, WHEELS, checkMission, type Check, type Axis, type Incident, type MaterialId, type Mission } from './engine'
import { TornoScene, type CamView } from './TornoScene'
import { BotonTuerca, PanelCharriot, PanelContrapunta, PanelRosca, PanelTorreta, useWatch } from './Paneles'
import { Volante } from './Volante'
import './tornosim.css'

// los trabajos nuevos se habilitan con sus planos (etapa 3)
const MISSIONS = TODAS.slice(0, 3)
const fmt = (v: number, d = 2) => v.toFixed(d).replace('.', ',')
const BEST_KEY = 'torno-sim-mejores'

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
  const [view, setView] = useState<CamView>('operador')
  const [viewNonce, setViewNonce] = useState(0)
  const [jog, setJog] = useState<JogMode>('normal')
  const [showReal, setShowReal] = useState(false)
  const [measureAt, setMeasureAt] = useState(20)
  const [result, setResult] = useState<{ checks: Check[]; score: number } | null>(null)
  const [best, setBest] = useState(loadBest)
  const held = useRef<Record<Axis, number>>({ x: 0, r: 0, c: 0, q: 0 })
  const [toast, setToast] = useState<Incident | null>(null)

  const mission: Mission | null = MISSIONS.find((m) => m.id === missionId) ?? null

  const nueva = () => {
    if (mission) sim.resetPiece(mission.material, mission.stockD, mission.stockL)
    else sim.resetPiece(freeMat, freeD)
    setResult(null)
  }
  useEffect(nueva, [missionId, freeMat, freeD]) // eslint-disable-line react-hooks/exhaustive-deps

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
    <div className="ts">
      <div className="ts-top">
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
        <button className="btn small ghost" onClick={nueva}>
          ↺ Pieza nueva
        </button>
        <span className="grow" />
        <div className="ts-views">
          {(['operador', 'arriba', 'detalle'] as CamView[]).map((v) => (
            <button key={v} className={'btn small ' + (view === v ? 'primary' : 'ghost')} onClick={() => (setView(v), setViewNonce((n) => n + 1))}>
              {v === 'operador' ? 'Vista operario' : v === 'arriba' ? 'Desde arriba' : 'Ver la cuchilla'}
            </button>
          ))}
        </div>
      </div>

      <div className="ts-main">
        <div className="ts-work">
        <div className="ts-stage">
          <TornoScene sim={sim} view={view} viewNonce={viewNonce} barra={mission ? (mission.stockD ?? 2 * STOCK_R) / 2 : freeD / 2} />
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

        <div className="ts-dock">
          <div className="ts-tools">
            <button className={'btn small ' + (sim.dir === 0 ? 'ghost' : 'danger')} onClick={() => sim.setDir(sim.dir === 0 ? 1 : 0)}>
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
            <button className={'btn small ' + (sim.autoR === -1 ? 'primary' : 'ghost')} onClick={() => sim.setAuto('r', sim.autoR === -1 ? 0 : -1)} title="Avance automático hacia el centro">
              ↓ Refrentar
            </button>
            <button className="btn small ghost" disabled={sim.autoX === 0 && sim.autoR === 0} onClick={() => (sim.setAuto('x', 0), sim.setAuto('r', 0))}>
              Desembragar
            </button>
              </>
            )}
            <div className="ts-jogmode" title="Acelerar el tiempo de la simulación">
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
          <div className="ts-dock-foot">
            <label className="ts-check small">
              <input type="checkbox" checked={showReal} onChange={(e) => setShowReal(e.target.checked)} /> Ayuda: mostrar medidas reales
            </label>
            <p className="ts-keys">Arrastrá un volante para girarlo · Flechas o WASD: carros · Q y E: charriot o contrapunta · Shift: rápido · Alt: fino · Ruedita: divisiones</p>
          </div>
        </div>
        </div>

        <aside className="ts-side">
          {mission ? (
            <>
              <h3>{mission.name}</h3>
              <p className="ts-desc">
                {mission.desc} Material: <strong>{MATERIALS[mission.material].name}</strong>.
              </p>
              <Plano sim={sim} mission={mission} />
              <details className="ts-tips">
                <summary>Cómo hacerlo</summary>
                <ol>
                  {mission.tips.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ol>
              </details>
              <button className="btn primary" onClick={deliver}>
                Entregar la pieza
              </button>
              {result && (
                <div className="ts-result">
                  <div className="ts-score">{result.score} / 100</div>
                  <table>
                    <tbody>
                      {result.checks.map((c) => (
                        <tr key={c.label} className={c.ok ? 'ok' : 'bad'}>
                          <td>{c.ok ? '✔' : '✘'}</td>
                          <td>
                            <strong>{c.label}</strong>
                            <br />
                            pedido {c.want} · medido {c.got}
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

          <div className="ts-measure">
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
                    Largo <strong>{fmt(Math.round(L / 0.02) * 0.02, 2)}</strong> mm
                  </span>
                </div>
              </>
            )}
          </div>
        </aside>
      </div>

      {/* tablero de mandos */}
      <div className="ts-panel">
        <section className="ts-box">
          <h4>Seguridad</h4>
          <Check label="Anteojos puestos" on={sim.safety.anteojos} onChange={(v) => sim.setSafety('anteojos', v)} />
          <Check label="Pieza ajustada en el plato" on={sim.safety.ajustada} onChange={(v) => sim.setSafety('ajustada', v)} />
          <Check label="Llave del plato puesta" on={sim.safety.llave} onChange={(v) => sim.setSafety('llave', v)} warn />
          <Check label="Protección del plato bajada" on={sim.safety.proteccion} onChange={(v) => sim.setSafety('proteccion', v)} />
        </section>

        <section className="ts-box">
          <h4>Motor</h4>
          <div className="ts-row">
            <button className={'ts-switch' + (sim.power ? ' on' : '')} onClick={() => sim.setPower(!sim.power)}>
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
          <button className={'ts-emergency' + (sim.emergency ? ' on' : '')} onClick={() => sim.setEmergency(!sim.emergency)} title="Parada de emergencia">
            {sim.emergency ? 'SOLTAR' : 'STOP'}
          </button>
        </section>

        <section className="ts-box">
          <h4>Caja de velocidades (rpm)</h4>
          <div className="ts-speeds">
            {SPEEDS.map((s, i) => (
              <button key={s} className={'ts-speed' + (i === sim.speedIdx ? ' on' : '')} onClick={() => sim.setSpeed(i)}>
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
  )
}

function Check({ label, on, onChange, warn }: { label: string; on: boolean; onChange: (v: boolean) => void; warn?: boolean }) {
  return (
    <label className={'ts-check' + (warn && on ? ' warn' : '')}>
      <input type="checkbox" checked={on} onChange={(e) => onChange(e.target.checked)} />
      {label}
    </label>
  )
}

/** Plano de la pieza como una hoja de dibujo técnico: vista con cotas y tolerancias, eje, rugosidad y rótulo. */
function Plano({ sim, mission }: { sim: LatheSim; mission: Mission | null }) {
  useWatch(() => [sim.version, sim.x.toFixed(1), sim.rad.toFixed(1)].join(), 200)
  const W = 420
  const H = 256
  const k = 3.5 // px por mm
  const x0 = 46
  const cy = 88
  const X = (x: number) => x0 + x * k
  const Y = (r: number) => cy - r * k
  const n1 = (v: number) => String(v).replace('.', ',')
  // pieza como está ahora
  let d = `M ${X(0)} ${cy}`
  for (let x = 0; x <= STOCK_L; x += 0.5) d += ` L ${X(x)} ${Y(sim.diameterAt(x) / 2)}`
  d += ` L ${X(STOCK_L)} ${cy} Z`
  const dm = d.replace(/L ([\d.]+) ([\d.-]+)/g, (_, a, b) => `L ${a} ${2 * cy - Number(b)}`)
  // tramos pedidos, desde el plato hacia la punta
  const tramos: { x0: number; x1: number; d: number; paso: boolean }[] = []
  if (mission) {
    let end = mission.length
    for (const s of mission.steps) {
      tramos.unshift({ x0: end - s.len, x1: end, d: s.d, paso: true })
      end -= s.len
    }
    if (end > 0) tramos.unshift({ x0: 0, x1: end, d: 2 * STOCK_R, paso: false })
  }
  let perfil = ''
  if (tramos.length) {
    perfil = `M ${X(0)} ${Y(tramos[0].d / 2)}`
    for (const t of tramos) perfil += ` L ${X(t.x0)} ${Y(t.d / 2)} L ${X(t.x1)} ${Y(t.d / 2)}`
    for (const t of [...tramos].reverse()) perfil += ` L ${X(t.x1)} ${Y(-t.d / 2)} L ${X(t.x0)} ${Y(-t.d / 2)}`
    perfil += ' Z'
  }
  const abajo = Y(-STOCK_R)
  const cotaH = (xa: number, xb: number, y: number, txt: string, key: string) => (
    <g key={key} className="ts-cota">
      <path d={`M ${X(xa)} ${abajo + 3} V ${y + 4} M ${X(xb)} ${abajo + 3} V ${y + 4} M ${X(xa)} ${y} H ${X(xb)}`} />
      <path className="flecha" d={`M ${X(xa)} ${y} l 8 -2.4 v 4.8 Z M ${X(xb)} ${y} l -8 -2.4 v 4.8 Z`} />
      <text x={(X(xa) + X(xb)) / 2} y={y - 3.5} textAnchor="middle">
        {txt}
      </text>
    </g>
  )
  return (
    <svg className="ts-plano" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={mission ? `Plano: ${mission.desc}` : 'Dibujo de la pieza'}>
      <defs>
        <pattern id="ts-rayado" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <path d="M 0 0 V 5" stroke="#7b8894" strokeWidth="1" />
        </pattern>
      </defs>
      <rect x="6" y="6" width={W - 12} height={H - 12} className="marco" />
      {/* mordazas del plato */}
      <rect x={16} y={cy - STOCK_R * k - 9} width={x0 - 16} height={9} fill="url(#ts-rayado)" stroke="#7b8894" />
      <rect x={16} y={cy + STOCK_R * k} width={x0 - 16} height={9} fill="url(#ts-rayado)" stroke="#7b8894" />
      <path d={d} className="hecho" />
      <path d={dm} className="hecho" />
      {perfil && <path d={perfil} className="contorno" />}
      {tramos.slice(1).map((t) => (
        <path key={t.x0} d={`M ${X(t.x0)} ${Y(Math.max(t.d, tramos[tramos.indexOf(t) - 1].d) / 2)} V ${Y(-Math.max(t.d, tramos[tramos.indexOf(t) - 1].d) / 2)}`} className="contorno" />
      ))}
      <line x1={12} y1={cy} x2={W - 14} y2={cy} className="eje" />
      {/* diámetros */}
      {tramos.map((t) => {
        const x = t.x0 + (t.x1 - t.x0) * 0.62
        return (
          <g key={t.x0} className="ts-cota">
            <path d={`M ${X(x)} ${Y(t.d / 2)} V ${Y(-t.d / 2)}`} />
            <path className="flecha" d={`M ${X(x)} ${Y(t.d / 2)} l -2.4 8 h 4.8 Z M ${X(x)} ${Y(-t.d / 2)} l -2.4 -8 h 4.8 Z`} />
            <text transform={`translate(${X(x) - 4} ${cy + (t.paso ? 0 : 0)}) rotate(-90)`} textAnchor="middle" className="fondo">
              {t.paso ? `Ø${t.d} ±${n1(mission!.tolD)}` : `Ø${t.d}`}
            </text>
          </g>
        )
      })}
      {mission && tramos.filter((t) => t.paso).map((t) => cotaH(t.x0, t.x1, abajo + 17, n1(t.x1 - t.x0), `l${t.x0}`))}
      {mission && cotaH(0, mission.length, abajo + 34, `${n1(mission.length)} ±${n1(mission.tolL)}`, 'total')}
      {/* rugosidad general */}
      {mission && (
        <g className="ts-cota">
          <path d={`M ${W - 52} 24 l 5 9 l 9 -17 h 20`} />
          <text x={W - 36} y={27}>
            3,2
          </text>
        </g>
      )}
      {/* posición de la cuchilla */}
      {sim.x <= STOCK_L + 14 && sim.rad < STOCK_R + 4 && <path d={`M ${X(sim.x)} ${2 * cy - Y(sim.rad)} l 3 13 h 9 v -9 Z`} className="cuchilla" />}
      {/* rótulo */}
      <g className="rotulo">
        <path d={`M 6 ${H - 42} H ${W - 6} M 6 ${H - 24} H ${W - 6} M 150 ${H - 42} V ${H - 6} M 268 ${H - 42} V ${H - 6} M 340 ${H - 42} V ${H - 6}`} />
        <text x="12" y={H - 29} className="fuerte">
          ITS VILLADA
        </text>
        <text x="12" y={H - 11}>
          Taller de Torno
        </text>
        <text x="156" y={H - 29} className="fuerte">
          {mission ? mission.name.replace(/^\d+ · /, '') : 'Trabajo libre'}
        </text>
        <text x="156" y={H - 11}>
          {MATERIALS[sim.material].name}
        </text>
        <text x="274" y={H - 29}>
          Esc. 1:1
        </text>
        <text x="274" y={H - 11}>
          Cotas mm
        </text>
        <text x="346" y={H - 29}>
          Plano
        </text>
        <text x="346" y={H - 11} className="fuerte">
          {mission ? `T-0${MISSIONS.indexOf(mission) + 1}` : '—'}
        </text>
      </g>
    </svg>
  )
}
