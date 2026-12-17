import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  AREA_MAX,
  AREA_NAME,
  COIL_AREAS,
  COIL_DESC,
  COIL_NAMES,
  COLS,
  CONTACT_NAMES,
  DEVICE_NAMES,
  LadderSim,
  MAX_ROWS,
  OUTPUT_NAMES,
  SCAN_MS,
  addrText,
  duplicateCoils,
  emptyRung,
  fmtMs,
  isBox,
  isMomentary,
  sanitizeProgram,
  type Addr,
  type Area,
  type Cell,
  type CoilKind,
  type ContactKind,
  type InputDevice,
  type LadderProgram,
  type OutputKind,
  type Rung,
} from './engine'
import './ladder.css'

/* ------------------------------------------------------------------ herramientas */

type Tool =
  | { t: 'select' }
  | { t: 'contact'; kind: ContactKind }
  | { t: 'wire' }
  | { t: 'link' }
  | { t: 'coil'; kind: CoilKind }
  | { t: 'erase' }

const TOOLS: { group: string; items: { tool: Tool; label: string; sym: string; key?: string }[] }[] = [
  {
    group: 'Editar',
    items: [
      { tool: { t: 'select' }, label: 'Elegir', sym: '↖', key: 'Esc' },
      { tool: { t: 'wire' }, label: 'Línea', sym: '──', key: 'L' },
      { tool: { t: 'link' }, label: 'Paralelo', sym: '┃', key: 'P' },
      { tool: { t: 'erase' }, label: 'Borrar', sym: '✕', key: 'Supr' },
    ],
  },
  {
    group: 'Contactos',
    items: [
      { tool: { t: 'contact', kind: 'NA' }, label: 'NA', sym: '┤ ├', key: 'A' },
      { tool: { t: 'contact', kind: 'NC' }, label: 'NC', sym: '┤/├', key: 'C' },
      { tool: { t: 'contact', kind: 'P' }, label: 'Flanco ↑', sym: '┤P├' },
      { tool: { t: 'contact', kind: 'N' }, label: 'Flanco ↓', sym: '┤N├' },
    ],
  },
  {
    group: 'Bobinas',
    items: [
      { tool: { t: 'coil', kind: 'COIL' }, label: 'Bobina', sym: '( )', key: 'B' },
      { tool: { t: 'coil', kind: 'NCOIL' }, label: 'Negada', sym: '(/)' },
      { tool: { t: 'coil', kind: 'SET' }, label: 'Set', sym: '(S)', key: 'S' },
      { tool: { t: 'coil', kind: 'RST' }, label: 'Reset', sym: '(R)', key: 'R' },
    ],
  },
  {
    group: 'Tiempos y cuentas',
    items: [
      { tool: { t: 'coil', kind: 'TON' }, label: 'TON', sym: 'TON' },
      { tool: { t: 'coil', kind: 'TOF' }, label: 'TOF', sym: 'TOF' },
      { tool: { t: 'coil', kind: 'TP' }, label: 'Impulso', sym: 'TP' },
      { tool: { t: 'coil', kind: 'CTU' }, label: 'Cont. +', sym: 'CTU' },
      { tool: { t: 'coil', kind: 'CTD' }, label: 'Cont. −', sym: 'CTD' },
    ],
  },
]

const sameTool = (a: Tool, b: Tool) => a.t === b.t && ('kind' in a ? (b as typeof a).kind === a.kind : true)

type Sel = { rung: number; row: number; col: number } | null // col === COLS → bobina

/* ------------------------------------------------------------------ medidas del dibujo */

const CW = 92 // ancho de celda
const CH = 70 // alto de fila
const RAIL = 14
const COILW = 124
const W = RAIL + COLS * CW + COILW + RAIL
const ON = '#2fd27a'
const IDLE = '#8aa0bd'

/* ------------------------------------------------------------------ almacenamiento */

function load(key: string | undefined): LadderProgram | null {
  if (!key) return null
  try {
    const raw = localStorage.getItem(key)
    return raw ? sanitizeProgram(JSON.parse(raw)) : null
  } catch {
    return null
  }
}
function save(key: string | undefined, p: LadderProgram) {
  if (!key) return
  try {
    localStorage.setItem(key, JSON.stringify(p))
  } catch {
    /* sin almacenamiento */
  }
}

const clone = (p: LadderProgram): LadderProgram => JSON.parse(JSON.stringify(p))

/* ------------------------------------------------------------------ editor */

export function LadderEditor({ initial, storageKey }: { initial: LadderProgram; storageKey?: string }) {
  const [prog, setProg] = useState<LadderProgram>(() => load(storageKey) ?? clone(initial))
  const [tool, setTool] = useState<Tool>({ t: 'select' })
  const [sel, setSel] = useState<Sel>(null)
  const [running, setRunning] = useState(false)
  const [speed, setSpeed] = useState(1)
  const [, setFrame] = useState(0)
  const history = useRef<LadderProgram[]>([])
  const future = useRef<LadderProgram[]>([])
  const lastAddr = useRef<Record<string, Addr>>({})

  const sim = useMemo(() => new LadderSim(prog), []) // eslint-disable-line react-hooks/exhaustive-deps
  sim.setProgram(prog)

  useEffect(() => save(storageKey, prog), [prog, storageKey])

  /** aplica un cambio guardando la versión anterior para deshacer */
  const change = useCallback((fn: (p: LadderProgram) => void) => {
    setProg((old) => {
      const next = clone(old)
      fn(next)
      history.current.push(old)
      if (history.current.length > 80) history.current.shift()
      future.current = []
      return next
    })
  }, [])

  const undo = () => {
    const prev = history.current.pop()
    if (!prev) return
    future.current.push(prog)
    setProg(prev)
  }
  const redo = () => {
    const next = future.current.pop()
    if (!next) return
    history.current.push(prog)
    setProg(next)
  }

  /* ---- bucle de simulación */
  useEffect(() => {
    if (!running) return
    let raf = 0
    let last = performance.now()
    let acc = 0
    let paint = 0
    const tick = (now: number) => {
      const dt = Math.min(200, now - last)
      last = now
      acc += dt * speed
      while (acc >= SCAN_MS) {
        sim.scan()
        acc -= SCAN_MS
      }
      paint += dt
      if (paint > 33) {
        paint = 0
        setFrame((f) => f + 1)
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [running, speed, sim])

  const toggleRun = () => {
    if (!running) {
      sim.reset()
      sim.run(SCAN_MS * 2)
    }
    setRunning((r) => !r)
  }

  /* ---- atajos de teclado */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault()
        if (e.shiftKey) redo()
        else undo()
        return
      }
      if (e.ctrlKey || e.metaKey || e.altKey) return
      const k = e.key.toLowerCase()
      const map: Record<string, Tool> = {
        escape: { t: 'select' },
        l: { t: 'wire' },
        p: { t: 'link' },
        a: { t: 'contact', kind: 'NA' },
        c: { t: 'contact', kind: 'NC' },
        b: { t: 'coil', kind: 'COIL' },
        s: { t: 'coil', kind: 'SET' },
        r: { t: 'coil', kind: 'RST' },
      }
      if (k === 'delete' || k === 'backspace') {
        if (sel) {
          e.preventDefault()
          eraseAt(sel.rung, sel.row, sel.col)
        }
        return
      }
      if (map[k]) setTool(map[k])
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  /* ---- acciones sobre la grilla */

  const defaultAddr = (areas: Area[], key: string): Addr => {
    const prev = lastAddr.current[key]
    if (prev && areas.includes(prev.area)) return { ...prev }
    return { area: areas[0], n: 1 }
  }

  const eraseAt = (ri: number, row: number, col: number) =>
    change((p) => {
      const r = p.rungs[ri]
      if (col === COLS) r.coils[row] = null
      else r.cells[row][col] = { t: 'empty' }
    })

  const clickCell = (ri: number, row: number, col: number) => {
    if (tool.t === 'select') return setSel({ rung: ri, row, col })
    if (tool.t === 'erase') return eraseAt(ri, row, col)
    if (col === COLS) {
      if (tool.t !== 'coil') return setSel({ rung: ri, row, col })
      const areas = COIL_AREAS[tool.kind]
      const a = defaultAddr(areas, isBox(tool.kind) ? tool.kind : 'coil')
      change((p) => {
        const r = p.rungs[ri]
        const old = r.coils[row]
        r.coils[row] = {
          kind: tool.kind,
          addr: old && areas.includes(old.addr.area) ? old.addr : a,
          preset: tool.kind === 'CTU' || tool.kind === 'CTD' ? (old?.preset ?? 5) : isBox(tool.kind) ? (old?.preset ?? 3000) : undefined,
        }
        // si la fila está vacía, se completa con línea hasta la bobina
        if (r.cells[row].every((c) => c.t === 'empty')) r.cells[row] = r.cells[row].map(() => ({ t: 'wire' }) as Cell)
      })
      setSel({ rung: ri, row, col })
      return
    }
    if (tool.t === 'wire') return change((p) => void (p.rungs[ri].cells[row][col] = { t: 'wire' }))
    if (tool.t === 'contact') {
      const a = defaultAddr(['I', 'Q', 'M', 'T', 'C'], 'contact')
      change((p) => {
        const old = p.rungs[ri].cells[row][col]
        p.rungs[ri].cells[row][col] = { t: 'contact', kind: tool.kind, addr: old.t === 'contact' ? old.addr : a }
      })
      setSel({ rung: ri, row, col })
      return
    }
    if (tool.t === 'link') return toggleLink(ri, row, col)
  }

  const toggleLink = (ri: number, row: number, edge: number) =>
    change((p) => {
      const r = p.rungs[ri]
      if (row >= r.rows - 1) return
      r.links[row][edge] = !r.links[row][edge]
    })

  const setAddr = (a: Addr) => {
    if (!sel) return
    change((p) => {
      const r = p.rungs[sel.rung]
      if (sel.col === COLS) {
        const c = r.coils[sel.row]
        if (c) c.addr = a
        if (c) lastAddr.current[isBox(c.kind) ? c.kind : 'coil'] = a
      } else {
        const c = r.cells[sel.row][sel.col]
        if (c.t === 'contact') c.addr = a
        lastAddr.current.contact = a
      }
    })
  }

  const addRung = (at?: number) => {
    change((p) => p.rungs.splice(at ?? p.rungs.length, 0, emptyRung()))
  }
  const removeRung = (i: number) => {
    change((p) => {
      p.rungs.splice(i, 1)
      if (p.rungs.length === 0) p.rungs.push(emptyRung())
    })
    setSel(null)
  }
  const moveRung = (i: number, d: number) =>
    change((p) => {
      const j = i + d
      if (j < 0 || j >= p.rungs.length) return
      ;[p.rungs[i], p.rungs[j]] = [p.rungs[j], p.rungs[i]]
    })
  const setRows = (i: number, rows: number) =>
    change((p) => {
      const r = p.rungs[i]
      r.rows = Math.max(1, Math.min(MAX_ROWS, rows))
      for (let y = r.rows; y < MAX_ROWS; y++) {
        r.cells[y] = r.cells[y].map(() => ({ t: 'empty' }) as Cell)
        r.coils[y] = null
        r.links[y] = r.links[y].map(() => false)
      }
      r.links[r.rows - 1] = r.links[r.rows - 1].map(() => false)
    })

  const clearAll = () => {
    change((p) => {
      p.rungs = [emptyRung()]
    })
    setSel(null)
  }

  /* ---- entradas y salidas */
  const usedIO = useMemo(() => {
    const I = new Set<number>()
    const Q = new Set<number>()
    for (const r of prog.rungs)
      for (let y = 0; y < r.rows; y++) {
        for (const c of r.cells[y]) if (c.t === 'contact') (c.addr.area === 'I' ? I : c.addr.area === 'Q' ? Q : null)?.add(c.addr.n)
        const co = r.coils[y]
        if (co?.addr.area === 'Q') Q.add(co.addr.n)
      }
    Object.keys(prog.io.I).forEach((k) => I.add(Number(k)))
    Object.keys(prog.io.Q).forEach((k) => Q.add(Number(k)))
    return { I: [...I].sort((a, b) => a - b), Q: [...Q].sort((a, b) => a - b) }
  }, [prog])

  const press = (n: number, down: boolean) => {
    sim.actuated[n] = down
    setFrame((f) => f + 1)
  }

  const dupes = duplicateCoils(prog)
  const selected = sel ? getSelected(prog, sel) : null

  return (
    <div className="ld-editor">
      <div className="ld-toolbar">
        <button className={'btn small ' + (running ? 'danger' : 'primary')} onClick={toggleRun}>
          {running ? '■ Detener' : '▶ Simular'}
        </button>
        {running && (
          <>
            <span className="ld-time">{fmtMs(sim.time)}</span>
            <label className="ld-speed">
              Velocidad
              <select value={speed} onChange={(e) => setSpeed(Number(e.target.value))}>
                <option value={1}>×1</option>
                <option value={10}>×10</option>
                <option value={60}>×60</option>
              </select>
            </label>
          </>
        )}
        <span className="grow" />
        <button className="btn small ghost" onClick={undo} disabled={!history.current.length} title="Deshacer (Ctrl+Z)">
          ↶ Deshacer
        </button>
        <button className="btn small ghost" onClick={redo} disabled={!future.current.length} title="Rehacer (Ctrl+Shift+Z)">
          ↷
        </button>
        <button className="btn small ghost" onClick={() => addRung()}>
          + Segmento
        </button>
        <button className="btn small ghost" onClick={clearAll}>
          Vaciar
        </button>
      </div>

      <div className="ld-body">
        <aside className="ld-palette" aria-label="Elementos">
          {TOOLS.map((g) => (
            <div key={g.group} className="ld-pal-group">
              <div className="ld-pal-title">{g.group}</div>
              {g.items.map((it) => (
                <button
                  key={it.label}
                  className={'ld-pal-btn' + (sameTool(tool, it.tool) ? ' on' : '')}
                  onClick={() => setTool(it.tool)}
                  title={it.key ? `${it.label} (tecla ${it.key})` : it.label}
                >
                  <span className="ld-sym">{it.sym}</span>
                  <span>{it.label}</span>
                </button>
              ))}
            </div>
          ))}
        </aside>

        <div className="ld-canvas">
          <p className="ld-help">{toolHelp(tool)}</p>
          {prog.rungs.map((r, ri) => (
            <div key={r.id} className="ld-rung">
              <div className="ld-rung-head">
                <strong>Segmento {ri + 1}</strong>
                <input
                  className="ld-comment"
                  value={r.comment ?? ''}
                  placeholder="Comentario (qué hace este segmento)"
                  onChange={(e) => {
                    const v = e.target.value
                    setProg((p) => {
                      const n = clone(p)
                      n.rungs[ri].comment = v
                      return n
                    })
                  }}
                />
                <span className="ld-rung-tools">
                  <button className="btn small ghost" onClick={() => setRows(ri, r.rows + 1)} disabled={r.rows >= MAX_ROWS} title="Agregar una fila (para paralelos)">
                    + fila
                  </button>
                  <button className="btn small ghost" onClick={() => setRows(ri, r.rows - 1)} disabled={r.rows <= 1} title="Quitar la última fila">
                    − fila
                  </button>
                  <button className="btn small ghost" onClick={() => moveRung(ri, -1)} disabled={ri === 0} title="Subir">
                    ↑
                  </button>
                  <button className="btn small ghost" onClick={() => moveRung(ri, 1)} disabled={ri === prog.rungs.length - 1} title="Bajar">
                    ↓
                  </button>
                  <button className="btn small ghost" onClick={() => addRung(ri + 1)} title="Insertar un segmento debajo">
                    +
                  </button>
                  <button className="btn small ghost" onClick={() => removeRung(ri)} title="Borrar el segmento">
                    🗑
                  </button>
                </span>
              </div>
              <div className="ld-scroll">
                <RungView
                  rung={r}
                  ri={ri}
                  prog={prog}
                  sim={running ? sim : null}
                  sel={sel}
                  tool={tool}
                  onCell={clickCell}
                  onLink={toggleLink}
                />
              </div>
            </div>
          ))}
          <button className="btn ghost ld-add" onClick={() => addRung()}>
            + Agregar segmento
          </button>
        </div>

        <aside className="ld-side">
          {selected ? (
            <Properties
              sel={selected}
              onAddr={setAddr}
              onPreset={(v) =>
                change((p) => {
                  const c = sel && p.rungs[sel.rung].coils[sel.row]
                  if (c) c.preset = v
                })
              }
              onErase={() => sel && eraseAt(sel.rung, sel.row, sel.col)}
            />
          ) : (
            <p className="hint">Tocá un contacto o una bobina con la herramienta «Elegir» para cambiar su dirección.</p>
          )}
          {dupes.length > 0 && (
            <p className="ld-warn">
              ⚠ La bobina {dupes.join(', ')} está en más de un segmento. Vale la última: usá Set y Reset o juntá las condiciones en un solo segmento.
            </p>
          )}
        </aside>
      </div>

      <div className="ld-io">
        <div className="ld-io-col">
          <h3>Entradas</h3>
          <p className="hint">{running ? 'Mantené apretados los pulsadores; los interruptores quedan en la posición.' : 'Con ▶ Simular los podés accionar.'}</p>
          <div className="ld-io-grid">
            {(usedIO.I.length ? usedIO.I : [1, 2, 3]).map((n) => (
              <InputCtl
                key={n}
                n={n}
                conf={prog.io.I[n] ?? { dev: 'NA', label: '' }}
                running={running}
                actuated={!!sim.actuated[n]}
                signal={running && sim.inputSignal(n)}
                onPress={press}
                onConf={(c) => change((p) => void (p.io.I[n] = c))}
              />
            ))}
          </div>
          <AddIO kind="I" used={usedIO.I} onAdd={(n) => change((p) => void (p.io.I[n] = { dev: 'NA', label: '' }))} />
        </div>
        <div className="ld-io-col">
          <h3>Salidas</h3>
          <div className="ld-io-grid">
            {(usedIO.Q.length ? usedIO.Q : [1]).map((n) => (
              <OutputView
                key={n}
                n={n}
                conf={prog.io.Q[n] ?? { kind: 'lampara', label: '' }}
                on={running && sim.output(n)}
                onConf={(c) => change((p) => void (p.io.Q[n] = c))}
              />
            ))}
          </div>
          <AddIO kind="Q" used={usedIO.Q} onAdd={(n) => change((p) => void (p.io.Q[n] = { kind: 'lampara', label: '' }))} />
        </div>
        {running && <MemoryView prog={prog} sim={sim} />}
      </div>
    </div>
  )
}

function toolHelp(t: Tool) {
  switch (t.t) {
    case 'select':
      return 'Elegí un elemento de la izquierda y tocá un casillero para ponerlo. Con «Elegir» tocás un elemento para ver y cambiar su dirección.'
    case 'contact':
      return `${CONTACT_NAMES[t.kind]}: tocá un casillero de las columnas de contactos.`
    case 'wire':
      return 'Línea: une un contacto con el siguiente. Tocá los casilleros vacíos que tengan que conducir.'
    case 'link':
      return 'Paralelo: tocá la unión vertical (entre dos filas, en el borde de un casillero) para abrir o cerrar una rama en paralelo.'
    case 'coil':
      return `${COIL_NAMES[t.kind]}: tocá la columna de la derecha. ${COIL_DESC[t.kind]}`
    case 'erase':
      return 'Borrar: tocá el elemento que querés quitar. Para sacar un paralelo, usá la herramienta «Paralelo».'
  }
}

type Selected =
  | { what: 'contact'; cell: Extract<Cell, { t: 'contact' }> }
  | { what: 'coil'; coil: NonNullable<Rung['coils'][number]> }
  | { what: 'none' }

function getSelected(p: LadderProgram, s: NonNullable<Sel>): Selected | null {
  const r = p.rungs[s.rung]
  if (!r) return null
  if (s.col === COLS) {
    const c = r.coils[s.row]
    return c ? { what: 'coil', coil: c } : { what: 'none' }
  }
  const c = r.cells[s.row]?.[s.col]
  return c?.t === 'contact' ? { what: 'contact', cell: c } : { what: 'none' }
}

/* ------------------------------------------------------------------ dibujo de un segmento */

function RungView({
  rung,
  ri,
  prog,
  sim,
  sel,
  tool,
  onCell,
  onLink,
}: {
  rung: Rung
  ri: number
  prog: LadderProgram
  sim: LadderSim | null
  sel: Sel
  tool: Tool
  onCell: (ri: number, row: number, col: number) => void
  onLink: (ri: number, row: number, edge: number) => void
}) {
  const H = rung.rows * CH + 8
  const flow = sim?.flows[rung.id]
  const pw = (y: number, c: number) => !!flow?.power[y]?.[c]
  const label = (a: Addr) => (a.area === 'I' ? prog.io.I[a.n]?.label : a.area === 'Q' ? prog.io.Q[a.n]?.label : '') || ''
  const cx = (c: number) => RAIL + c * CW
  const cy = (y: number) => 4 + y * CH + CH / 2
  const linkMode = tool.t === 'link'
  const coilX = cx(COLS)

  return (
    <svg className="ld-svg" viewBox={`0 0 ${W} ${H}`} width={W} height={H} role="img" aria-label={`Segmento ${ri + 1}`}>
      {/* barras laterales */}
      <rect x={0} y={0} width={5} height={H} fill={sim ? ON : IDLE} />
      <rect x={W - 5} y={0} width={5} height={H} fill={IDLE} />

      {Array.from({ length: rung.rows }, (_, y) => (
        <g key={y}>
          {Array.from({ length: COLS }, (_, c) => {
            const cell = rung.cells[y][c]
            const x = cx(c)
            const isSel = sel?.rung === ri && sel.row === y && sel.col === c
            const inP = pw(y, c)
            const closed = !!flow?.closed[y]?.[c]
            const outP = inP && closed
            return (
              <g key={c} className="ld-cell" onClick={() => onCell(ri, y, c)}>
                <rect x={x} y={cy(y) - CH / 2} width={CW} height={CH} className={'ld-hit' + (isSel ? ' sel' : '')} />
                {cell.t === 'wire' && <line x1={x} y1={cy(y)} x2={x + CW} y2={cy(y)} stroke={inP ? ON : IDLE} strokeWidth={3} />}
                {cell.t === 'contact' && (
                  <ContactSym x={x} y={cy(y)} kind={cell.kind} inP={!!sim && inP} outP={!!sim && outP} closed={!!sim && closed} addr={cell.addr} label={label(cell.addr)} />
                )}
                {cell.t === 'empty' && <circle cx={x + CW / 2} cy={cy(y)} r={2} fill="#33415a" />}
              </g>
            )
          })}

          {/* bobina */}
          <g className="ld-cell" onClick={() => onCell(ri, y, COLS)}>
            <rect x={coilX} y={cy(y) - CH / 2} width={COILW} height={CH} className={'ld-hit' + (sel?.rung === ri && sel.row === y && sel.col === COLS ? ' sel' : '')} />
            {rung.coils[y] ? (
              <CoilSym x={coilX} y={cy(y)} coil={rung.coils[y]!} p={!!sim && pw(y, COLS)} sim={sim} label={label(rung.coils[y]!.addr)} />
            ) : (
              <text x={coilX + COILW / 2} y={cy(y) + 4} textAnchor="middle" className="ld-ghost">
                bobina
              </text>
            )}
          </g>
        </g>
      ))}

      {/* puentes verticales (paralelos) */}
      {Array.from({ length: rung.rows - 1 }, (_, y) =>
        Array.from({ length: COLS }, (_, e) => {
          const x = cx(e + 1)
          const on = rung.links[y][e]
          if (!on && !linkMode) return null
          return (
            <g key={`${y}-${e}`} className={'ld-link' + (on ? ' on' : '')} onClick={() => onLink(ri, y, e)}>
              <rect x={x - 9} y={cy(y)} width={18} height={CH} className="ld-link-hit" />
              <line x1={x} y1={cy(y)} x2={x} y2={cy(y + 1)} stroke={on ? (pw(y, e + 1) ? ON : IDLE) : '#36c2ff55'} strokeWidth={on ? 3 : 2} strokeDasharray={on ? undefined : '4 4'} />
            </g>
          )
        }),
      )}
    </svg>
  )
}

function ContactSym({
  x,
  y,
  kind,
  inP,
  outP,
  closed,
  addr,
  label,
}: {
  x: number
  y: number
  kind: ContactKind
  inP: boolean
  outP: boolean
  closed: boolean
  addr: Addr
  label: string
}) {
  const m = x + CW / 2
  const g = 9
  return (
    <g>
      <line x1={x} y1={y} x2={m - g} y2={y} stroke={inP ? ON : IDLE} strokeWidth={3} />
      <line x1={m + g} y1={y} x2={x + CW} y2={y} stroke={outP ? ON : IDLE} strokeWidth={3} />
      <line x1={m - g} y1={y - 14} x2={m - g} y2={y + 14} stroke={closed ? ON : '#dbe4f0'} strokeWidth={3} />
      <line x1={m + g} y1={y - 14} x2={m + g} y2={y + 14} stroke={closed ? ON : '#dbe4f0'} strokeWidth={3} />
      {closed && <rect x={m - g + 2} y={y - 12} width={2 * g - 4} height={24} fill={ON} opacity={0.35} />}
      {kind === 'NC' && <line x1={m - g - 4} y1={y + 14} x2={m + g + 4} y2={y - 14} stroke={closed ? ON : '#dbe4f0'} strokeWidth={2.5} />}
      {(kind === 'P' || kind === 'N') && (
        <text x={m} y={y + 5} textAnchor="middle" className="ld-k">
          {kind}
        </text>
      )}
      <text x={m} y={y - 20} textAnchor="middle" className="ld-addr">
        {addrText(addr)}
      </text>
      {label && (
        <text x={m} y={y + 30} textAnchor="middle" className="ld-label">
          {label.length > 13 ? label.slice(0, 12) + '…' : label}
        </text>
      )}
    </g>
  )
}

function CoilSym({ x, y, coil, p, sim, label }: { x: number; y: number; coil: NonNullable<Rung['coils'][number]>; p: boolean; sim: LadderSim | null; label: string }) {
  const end = x + COILW
  if (isBox(coil.kind)) {
    const bx = x + 18
    const bw = COILW - 30
    const isT = coil.addr.area === 'T'
    const done = sim ? sim.read(coil.addr) : false
    const val = sim ? (isT ? fmtMs(sim.timerValue(coil.addr.n)) : String(sim.counterValue(coil.addr.n))) : null
    return (
      <g>
        <line x1={x} y1={y} x2={bx} y2={y} stroke={p ? ON : IDLE} strokeWidth={3} />
        <line x1={bx + bw} y1={y} x2={end} y2={y} stroke={IDLE} strokeWidth={3} />
        <rect x={bx} y={y - 28} width={bw} height={56} rx={6} fill={done ? '#123d2a' : '#0f1726'} stroke={done ? ON : '#dbe4f0'} strokeWidth={2} />
        <text x={bx + bw / 2} y={y - 12} textAnchor="middle" className="ld-box-t">
          {coil.kind} {addrText(coil.addr)}
        </text>
        <text x={bx + bw / 2} y={y + 4} textAnchor="middle" className="ld-box-p">
          {isT ? `T = ${fmtMs(coil.preset ?? 0)}` : `PV = ${coil.preset ?? 0}`}
        </text>
        {val !== null && (
          <text x={bx + bw / 2} y={y + 20} textAnchor="middle" className="ld-box-v">
            {isT ? val : `cuenta ${val}`}
          </text>
        )}
      </g>
    )
  }
  const m = x + COILW / 2
  const letter = coil.kind === 'SET' ? 'S' : coil.kind === 'RST' ? 'R' : coil.kind === 'NCOIL' ? '/' : ''
  const active = sim ? sim.read(coil.addr) : false
  return (
    <g>
      <line x1={x} y1={y} x2={m - 16} y2={y} stroke={p ? ON : IDLE} strokeWidth={3} />
      <line x1={m + 16} y1={y} x2={end} y2={y} stroke={IDLE} strokeWidth={3} />
      <path d={`M ${m - 8} ${y - 15} A 18 18 0 0 0 ${m - 8} ${y + 15}`} fill="none" stroke={active ? ON : '#dbe4f0'} strokeWidth={3} />
      <path d={`M ${m + 8} ${y - 15} A 18 18 0 0 1 ${m + 8} ${y + 15}`} fill="none" stroke={active ? ON : '#dbe4f0'} strokeWidth={3} />
      {active && <circle cx={m} cy={y} r={9} fill={ON} opacity={0.35} />}
      {letter && (
        <text x={m} y={y + 5} textAnchor="middle" className="ld-k">
          {letter}
        </text>
      )}
      <text x={m} y={y - 22} textAnchor="middle" className="ld-addr">
        {addrText(coil.addr)}
      </text>
      {label && (
        <text x={m} y={y + 32} textAnchor="middle" className="ld-label">
          {label.length > 15 ? label.slice(0, 14) + '…' : label}
        </text>
      )}
    </g>
  )
}

/* ------------------------------------------------------------------ panel de propiedades */

function Properties({ sel, onAddr, onPreset, onErase }: { sel: Selected; onAddr: (a: Addr) => void; onPreset: (v: number) => void; onErase: () => void }) {
  if (sel.what === 'none') return <p className="hint">Ese casillero está vacío. Elegí un elemento de la izquierda y tocalo para ponerlo.</p>
  const addr = sel.what === 'contact' ? sel.cell.addr : sel.coil.addr
  const areas: Area[] = sel.what === 'contact' ? ['I', 'Q', 'M', 'T', 'C'] : COIL_AREAS[sel.coil.kind]
  const title = sel.what === 'contact' ? CONTACT_NAMES[sel.cell.kind] : COIL_NAMES[sel.coil.kind]
  const box = sel.what === 'coil' && isBox(sel.coil.kind)
  const isTimer = box && sel.what === 'coil' && sel.coil.addr.area === 'T'
  return (
    <div className="ld-props">
      <h3>{title}</h3>
      {sel.what === 'coil' && <p className="hint">{COIL_DESC[sel.coil.kind]}</p>}
      {sel.what === 'contact' && (
        <p className="hint">
          {sel.cell.kind === 'NA'
            ? 'Conduce cuando la dirección está en 1.'
            : sel.cell.kind === 'NC'
              ? 'Conduce cuando la dirección está en 0.'
              : sel.cell.kind === 'P'
                ? 'Conduce un solo ciclo, cuando la dirección pasa de 0 a 1.'
                : 'Conduce un solo ciclo, cuando la dirección pasa de 1 a 0.'}
        </p>
      )}
      <div className="row wrap">
        <label className="field inline">
          <span className="field-label">Tipo</span>
          <select className="input" value={addr.area} onChange={(e) => onAddr({ area: e.target.value as Area, n: 1 })}>
            {areas.map((a) => (
              <option key={a} value={a}>
                {a} · {AREA_NAME[a]}
              </option>
            ))}
          </select>
        </label>
        <label className="field inline">
          <span className="field-label">Número</span>
          <select className="input" value={addr.n} onChange={(e) => onAddr({ area: addr.area, n: Number(e.target.value) })}>
            {Array.from({ length: AREA_MAX[addr.area] }, (_, i) => i + 1).map((n) => (
              <option key={n} value={n}>
                {addr.area}
                {n}
              </option>
            ))}
          </select>
        </label>
      </div>
      {box && sel.what === 'coil' && (
        <label className="field">
          <span className="field-label">{isTimer ? 'Tiempo (segundos)' : 'Preselección (cuenta)'}</span>
          <input
            className="input num"
            type="number"
            min={isTimer ? 0.1 : 0}
            step={isTimer ? 0.1 : 1}
            value={isTimer ? (sel.coil.preset ?? 0) / 1000 : (sel.coil.preset ?? 0)}
            onChange={(e) => {
              const v = Number(e.target.value)
              if (Number.isFinite(v)) onPreset(isTimer ? Math.round(v * 1000) : Math.round(v))
            }}
          />
        </label>
      )}
      <button className="btn small danger" onClick={onErase}>
        Borrar
      </button>
    </div>
  )
}

/* ------------------------------------------------------------------ entradas, salidas y memoria */

function InputCtl({
  n,
  conf,
  running,
  actuated,
  signal,
  onPress,
  onConf,
}: {
  n: number
  conf: { dev: InputDevice; label: string }
  running: boolean
  actuated: boolean
  signal: boolean
  onPress: (n: number, down: boolean) => void
  onConf: (c: { dev: InputDevice; label: string }) => void
}) {
  const mom = isMomentary(conf.dev)
  const handlers = mom
    ? {
        onPointerDown: (e: React.PointerEvent) => {
          try {
            ;(e.target as HTMLElement).setPointerCapture?.(e.pointerId)
          } catch {
            /* sin captura */
          }
          onPress(n, true)
        },
        onPointerUp: () => onPress(n, false),
        onPointerCancel: () => onPress(n, false),
        onKeyDown: (e: React.KeyboardEvent) => (e.key === ' ' || e.key === 'Enter') && onPress(n, true),
        onKeyUp: () => onPress(n, false),
      }
    : { onClick: () => onPress(n, !actuated) }
  return (
    <div className={'ld-in' + (signal ? ' sig' : '')}>
      <div className="ld-in-top">
        <strong>I{n}</strong>
        <span className={'ld-led' + (signal ? ' on' : '')} title={signal ? 'Señal 1' : 'Señal 0'} />
        <span className="ld-sig">{running ? (signal ? '1' : '0') : ''}</span>
      </div>
      <button className={'btn small ld-push' + (actuated ? ' pressed' : '') + (conf.dev === 'NC' || conf.dev === 'INT_NC' ? ' nc' : '')} disabled={!running} {...handlers}>
        {conf.dev === 'INT' || conf.dev === 'INT_NC' ? (actuated ? 'Accionado' : 'Reposo') : actuated ? 'Apretado' : 'Apretar'}
      </button>
      <input className="input ld-in-label" value={conf.label} placeholder="Nombre" onChange={(e) => onConf({ ...conf, label: e.target.value })} />
      <select className="input ld-in-dev" value={conf.dev} onChange={(e) => onConf({ ...conf, dev: e.target.value as InputDevice })}>
        {(Object.keys(DEVICE_NAMES) as InputDevice[]).map((d) => (
          <option key={d} value={d}>
            {DEVICE_NAMES[d]}
          </option>
        ))}
      </select>
    </div>
  )
}

function OutputView({
  n,
  conf,
  on,
  onConf,
}: {
  n: number
  conf: { kind: OutputKind; label: string; color?: string }
  on: boolean
  onConf: (c: { kind: OutputKind; label: string; color?: string }) => void
}) {
  const color = conf.color ?? (conf.kind === 'lampara' ? '#ffd84d' : '#2fd27a')
  return (
    <div className={'ld-out' + (on ? ' on' : '')}>
      <div className="ld-in-top">
        <strong>Q{n}</strong>
        <span className="ld-sig">{on ? 'ACTIVADA' : 'apagada'}</span>
      </div>
      <OutputIcon kind={conf.kind} on={on} color={color} />
      <input className="input ld-in-label" value={conf.label} placeholder="Nombre" onChange={(e) => onConf({ ...conf, label: e.target.value })} />
      <select className="input ld-in-dev" value={conf.kind} onChange={(e) => onConf({ ...conf, kind: e.target.value as OutputKind })}>
        {(Object.keys(OUTPUT_NAMES) as OutputKind[]).map((d) => (
          <option key={d} value={d}>
            {OUTPUT_NAMES[d]}
          </option>
        ))}
      </select>
    </div>
  )
}

function OutputIcon({ kind, on, color }: { kind: OutputKind; on: boolean; color: string }) {
  if (kind === 'lampara')
    return (
      <svg viewBox="0 0 60 60" className="ld-icon">
        {on && <circle cx={30} cy={30} r={26} fill={color} opacity={0.25} />}
        <circle cx={30} cy={30} r={16} fill={on ? color : '#1e293b'} stroke="#94a3b8" strokeWidth={2} />
        <path d="M19 19 L41 41 M41 19 L19 41" stroke={on ? '#00000055' : '#475569'} strokeWidth={2} />
      </svg>
    )
  if (kind === 'motor')
    return (
      <svg viewBox="0 0 60 60" className="ld-icon">
        <circle cx={30} cy={30} r={20} fill="#1e293b" stroke={on ? color : '#94a3b8'} strokeWidth={3} />
        <text x={30} y={36} textAnchor="middle" fill={on ? color : '#94a3b8'} fontSize={16} fontWeight={700}>
          M
        </text>
        <g className={on ? 'ld-spin' : ''} style={{ transformOrigin: '30px 30px' }}>
          <path d="M30 6 L34 12 L26 12 Z" fill={on ? color : '#475569'} />
        </g>
      </svg>
    )
  if (kind === 'sirena')
    return (
      <svg viewBox="0 0 60 60" className="ld-icon">
        <path d="M14 24 h10 l12 -10 v32 l-12 -10 h-10 z" fill={on ? color : '#1e293b'} stroke="#94a3b8" strokeWidth={2} />
        {on && <path d="M42 20 q8 10 0 20 M47 15 q13 15 0 30" stroke={color} strokeWidth={3} fill="none" />}
      </svg>
    )
  return (
    <svg viewBox="0 0 60 60" className="ld-icon">
      <rect x={14} y={14} width={32} height={32} rx={4} fill={on ? '#123d2a' : '#1e293b'} stroke={on ? color : '#94a3b8'} strokeWidth={3} />
      <text x={30} y={35} textAnchor="middle" fill={on ? color : '#94a3b8'} fontSize={11} fontWeight={700}>
        {kind === 'valvula' ? 'YV' : 'KM'}
      </text>
    </svg>
  )
}

function AddIO({ kind, used, onAdd }: { kind: 'I' | 'Q'; used: number[]; onAdd: (n: number) => void }) {
  const free = Array.from({ length: 8 }, (_, i) => i + 1).filter((n) => !used.includes(n))
  if (!free.length) return null
  return (
    <select className="input ld-add-io" value="" onChange={(e) => onAdd(Number(e.target.value))}>
      <option value="">+ Agregar {kind === 'I' ? 'entrada' : 'salida'}…</option>
      {free.map((n) => (
        <option key={n} value={n}>
          {kind}
          {n}
        </option>
      ))}
    </select>
  )
}

function MemoryView({ prog, sim }: { prog: LadderProgram; sim: LadderSim }) {
  const M = new Set<number>()
  const T = new Set<number>()
  const C = new Set<number>()
  for (const r of prog.rungs)
    for (let y = 0; y < r.rows; y++) {
      const all: Addr[] = r.cells[y].flatMap((c) => (c.t === 'contact' ? [c.addr] : []))
      if (r.coils[y]) all.push(r.coils[y]!.addr)
      for (const a of all) (a.area === 'M' ? M : a.area === 'T' ? T : a.area === 'C' ? C : null)?.add(a.n)
    }
  if (!M.size && !T.size && !C.size) return null
  return (
    <div className="ld-io-col">
      <h3>Memoria</h3>
      <div className="ld-mem">
        {[...M].sort((a, b) => a - b).map((n) => (
          <span key={'m' + n} className={'ld-chip' + (sim.read({ area: 'M', n }) ? ' on' : '')}>
            M{n}
          </span>
        ))}
        {[...T].sort((a, b) => a - b).map((n) => (
          <span key={'t' + n} className={'ld-chip' + (sim.read({ area: 'T', n }) ? ' on' : '')}>
            T{n} · {fmtMs(sim.timerValue(n))}
          </span>
        ))}
        {[...C].sort((a, b) => a - b).map((n) => (
          <span key={'c' + n} className={'ld-chip' + (sim.read({ area: 'C', n }) ? ' on' : '')}>
            C{n} · {sim.counterValue(n)}
          </span>
        ))}
      </div>
    </div>
  )
}
