import { useState } from 'react'
import { LadderEditor } from '../ladder/LadderEditor'
import { LADDER_EXAMPLES } from '../ladder/examples'

const KEY = 'kop-simulador-libre'

export function KopPage() {
  const [version, setVersion] = useState(0)
  const [initial, setInitial] = useState(() => LADDER_EXAMPLES[0].build())
  const [chosen, setChosen] = useState('')

  const load = (id: string) => {
    const ex = LADDER_EXAMPLES.find((e) => e.id === id)
    if (!ex) return
    try {
      localStorage.removeItem(KEY)
    } catch {
      /* sin almacenamiento */
    }
    setChosen(id)
    setInitial(ex.build())
    setVersion((v) => v + 1)
  }
  const desc = LADDER_EXAMPLES.find((e) => e.id === chosen)?.desc

  return (
    <div className="page wide">
      <h1>⚡ PLC · Programación por contactos (KOP)</h1>
      <p className="lead">
        El esquema de contactos (Ladder) se lee como un tablero de contactores: a la izquierda la fase, a la derecha el neutro. La corriente pasa
        por los contactos cerrados y activa las bobinas. Armá tu programa, tocá ▶ Simular y accioná las entradas.
      </p>
      <div className="row wrap">
        <label className="field inline">
          <span className="field-label">Cargar un ejemplo</span>
          <select className="input" value={chosen} onChange={(e) => load(e.target.value)}>
            <option value="" disabled>
              Elegí…
            </option>
            {LADDER_EXAMPLES.map((e) => (
              <option key={e.id} value={e.id}>
                {e.name}
              </option>
            ))}
          </select>
        </label>
        {desc && <p className="hint">{desc}</p>}
      </div>
      <LadderEditor key={version} initial={initial} storageKey={KEY} />
      <details className="sim-help">
        <summary>¿Cómo se usa?</summary>
        <ul>
          <li>
            <strong>Contactos</strong> (NA y NC) en las columnas de la izquierda, <strong>bobinas</strong> en la columna de la derecha. Con la
            herramienta «Elegir» tocás un elemento para cambiar su dirección: I (entrada), Q (salida), M (marca), T (temporizador), C (contador).
          </li>
          <li>
            Para un <strong>paralelo</strong> (como el enclavamiento): «+ fila», poné el contacto en la fila de abajo y con «Paralelo» tocá las
            uniones verticales a cada lado.
          </li>
          <li>
            Un pulsador de parada <strong>NC</strong> manda señal mientras nadie lo toca: en el programa se usa con contacto <strong>NA</strong>.
          </li>
          <li>Los segmentos se resuelven de arriba hacia abajo, en cada ciclo, como en un PLC real.</li>
          <li>Atajos: A contacto NA · C contacto NC · B bobina · S Set · R Reset · L línea · P paralelo · Supr borrar · Ctrl+Z deshacer.</li>
        </ul>
      </details>
    </div>
  )
}
