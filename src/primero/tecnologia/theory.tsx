// Teoría de Educación Tecnológica, 1er año (apunte del taller y programa de examen).
import { useState } from 'react'
import { Link } from 'react-router-dom'
import type { Topic } from '../../data/theory'
import { Field, Formula, Readout, Segmented, Slider } from '../../components/ui'
import { useSub } from '../../lib/nav'
import './t1.css'

const fmt = (n: number, d = 2) => Number(n.toFixed(d)).toString().replace('.', ',')

/* ------------------------------------------------------------------ pulgadas */

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a)
/** 6,75 → 6 3/4" (al 1/128 más cercano) */
export function toFraction(inches: number, den = 128) {
  let whole = Math.floor(inches)
  let num = Math.round((inches - whole) * den)
  if (num === den) {
    whole += 1
    num = 0
  }
  if (num === 0) return `${whole}"`
  const g = gcd(num, den)
  return `${whole ? `${whole} ` : ''}${num / g}/${den / g}"`
}

function PulgadasDemo() {
  const [mode, setMode] = useState<'mm' | 'in'>('mm')
  const [mm, setMm] = useState(38.1)
  const [whole, setWhole] = useState(6)
  const [num, setNum] = useState(3)
  const [den, setDen] = useState(4)
  const inFromFrac = whole + num / den
  return (
    <div className="calc">
      <Segmented<'mm' | 'in'>
        value={mode}
        onChange={setMode}
        options={[
          { value: 'mm', label: 'mm → pulgadas' },
          { value: 'in', label: 'pulgadas → mm' },
        ]}
      />
      {mode === 'mm' ? (
        <>
          <Field label="Medida en mm">
            <input className="input" type="number" step="0.01" min={0} value={mm} onChange={(e) => setMm(Math.max(0, Number(e.target.value)))} />
          </Field>
          <Formula>
            {fmt(mm)} mm ÷ 25,4 = {fmt(mm / 25.4, 4)}"
          </Formula>
          <div className="readouts">
            <Readout label="Fracción (al 1/128)" value={toFraction(mm / 25.4)} />
            <Readout label="Milésimas de pulgada" value={`.${String(Math.round((mm / 25.4) * 1000) % 1000).padStart(3, '0')} (${fmt(mm / 25.4, 3)}")`} />
          </div>
        </>
      ) : (
        <>
          <div className="row">
            <Field label="Enteros">
              <input className="input" type="number" min={0} value={whole} onChange={(e) => setWhole(Math.max(0, Math.round(Number(e.target.value))))} />
            </Field>
            <Field label="Numerador">
              <input className="input" type="number" min={0} value={num} onChange={(e) => setNum(Math.max(0, Math.round(Number(e.target.value))))} />
            </Field>
            <Field label="Denominador">
              <select className="input" value={den} onChange={(e) => setDen(Number(e.target.value))}>
                {[2, 4, 8, 16, 32, 64, 128].map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <Formula>
            ({whole} + {num}/{den}) × 25,4 = {fmt(inFromFrac, 4)} × 25,4 = <b>{fmt(inFromFrac * 25.4, 3)} mm</b>
          </Formula>
        </>
      )}
      <p className="hint">1 pulgada = 25,4 mm. Para pasar de mm a pulgadas se divide; de pulgadas a mm, se multiplica.</p>
    </div>
  )
}

/* ------------------------------------------------------------------ taladrado: rpm */

export const VC: { id: string; name: string; vc: number; refr: string }[] = [
  { id: 'dulce', name: 'Acero dulce', vc: 25, refr: 'Taladrina (20 % de aceite en agua)' },
  { id: 'duro', name: 'Acero duro', vc: 15, refr: 'Taladrina 50 % aceite y 50 % agua' },
  { id: 'fundicion', name: 'Fundición', vc: 20, refr: 'En seco o con aire' },
  { id: 'laton', name: 'Latón / bronce', vc: 40, refr: 'En seco o con aire' },
  { id: 'aluminio', name: 'Aluminio', vc: 60, refr: 'Querosén o agua de sosa' },
]
export const RPM_TALADRO = [280, 450, 710, 1120, 1800, 2800]
export const rpmOf = (vc: number, d: number) => (1000 * vc) / (Math.PI * d)
export const rpmChosen = (n: number) => [...RPM_TALADRO].reverse().find((r) => r <= n) ?? RPM_TALADRO[0]

function RpmDemo() {
  const [mat, setMat] = useState('dulce')
  const [d, setD] = useState(8)
  const m = VC.find((x) => x.id === mat)!
  const n = rpmOf(m.vc, d)
  const pick = rpmChosen(n)
  return (
    <div className="calc">
      <Field label="Material">
        <select className="input" value={mat} onChange={(e) => setMat(e.target.value)}>
          {VC.map((v) => (
            <option key={v.id} value={v.id}>
              {v.name} (Vc ≈ {v.vc} m/min)
            </option>
          ))}
        </select>
      </Field>
      <Slider label="Diámetro de la mecha" value={d} min={2} max={25} step={0.5} onChange={setD} format={(x) => `${fmt(x, 1)} mm`} />
      <Formula>
        n = 1000 · Vc ÷ (π · d) = 1000 · {m.vc} ÷ (3,14 · {fmt(d, 1)}) = <b>{Math.round(n)} rpm</b>
      </Formula>
      <div className="t1-rpm">
        {RPM_TALADRO.map((r) => (
          <span key={r} className={r === pick ? 'on' : r > n ? 'over' : ''}>
            {r}
          </span>
        ))}
      </div>
      <div className="readouts">
        <Readout label="Velocidad a elegir" value={`${pick} rpm`} />
        <Readout label="Refrigerante" value={m.refr} />
      </div>
      <p className="hint">
        Si la máquina no tiene la velocidad exacta, se elige la <b>inmediata inferior</b>. Cuanto más grande la mecha, menos vueltas. Los
        valores de Vc son orientativos, para mechas de acero rápido.
      </p>
    </div>
  )
}

/* ------------------------------------------------------------------ aserrado: dientes en contacto */

function SierraDemo() {
  const [tpi, setTpi] = useState(18)
  const [esp, setEsp] = useState(3)
  const paso = 25.4 / tpi
  const contacto = esp / paso
  const ok = contacto >= 3
  const k = 9 // px por mm
  const W = 300
  const teeth = Math.ceil(W / (paso * k)) + 1
  return (
    <div className="calc">
      <Field label="Dientes por pulgada (dpp)">
        <Segmented<number> value={tpi} onChange={setTpi} options={[14, 16, 18, 24, 32].map((v) => ({ value: v, label: `${v}` }))} />
      </Field>
      <Slider label="Espesor del material que se corta" value={esp} min={0.5} max={20} step={0.5} onChange={setEsp} format={(x) => `${fmt(x, 1)} mm`} />
      <svg viewBox={`0 0 ${W} 110`} className="t1-svg" role="img" aria-label="Dientes de la hoja sobre la pieza">
        <rect x={W / 2 - (esp * k) / 2} y={44} width={esp * k} height={60} className={`piece ${ok ? '' : 'bad'}`} />
        <path
          d={`M0 14 ${Array.from({ length: teeth }, (_, i) => `L${i * paso * k + paso * k * 0.75} 44 L${(i + 1) * paso * k} 14`).join(' ')} L${W} 0 L0 0Z`}
          className="blade"
        />
      </svg>
      <div className="readouts">
        <Readout label="Paso" value={`25,4 ÷ ${tpi} = ${fmt(paso)} mm`} />
        <Readout label="Dientes en contacto" value={fmt(contacto, 1)} />
      </div>
      <p className={`feedback ${ok ? 'ok' : 'bad'}`}>
        {ok ? 'Bien: hay por lo menos 3 dientes apoyados.' : 'Con menos de 3 dientes en contacto los dientes se enganchan y se rompen: usá una hoja de dientes más finos.'}
      </p>
    </div>
  )
}

/* ------------------------------------------------------------------ materiales: % de carbono */

function CarbonoDemo() {
  const [c, setC] = useState(0.8)
  const tipo = c < 0.03 ? 'Hierro (casi puro)' : c <= 1.76 ? 'Acero' : 'Fundición'
  const info =
    c < 0.03
      ? 'Prácticamente sin carbono: muy blando, poco usado solo.'
      : c <= 1.76
        ? 'Forjable: se puede deformar en caliente. Cuanto más carbono, más duro y menos dúctil.'
        : 'No forjable: se cuela (se vierte fundido en moldes). Es duro pero frágil.'
  return (
    <div className="calc">
      <Slider label="Carbono" value={c} min={0} max={6.67} step={0.01} onChange={setC} format={(x) => `${fmt(x)} %`} />
      <div className="t1-carbon">
        <span style={{ width: `${(0.03 / 6.67) * 100}%` }} className="fe" />
        <span style={{ width: `${((1.76 - 0.03) / 6.67) * 100}%` }} className="ac">
          Acero
        </span>
        <span style={{ width: `${((6.67 - 1.76) / 6.67) * 100}%` }} className="fu">
          Fundición
        </span>
        <i style={{ left: `${(c / 6.67) * 100}%` }} />
      </div>
      <div className="readouts">
        <Readout label="Material" value={tipo} />
        <Readout label="Hierro" value={`${fmt(100 - c)} %`} />
      </div>
      <p className="hint">{info}</p>
    </div>
  )
}

function AltoHorno() {
  return (
    <svg viewBox="0 0 320 230" className="t1-svg" role="img" aria-label="Esquema del alto horno">
      <path d="M130 30 L190 30 L215 150 L205 200 L115 200 L105 150 Z" className="furnace" />
      <path d="M118 150 L202 150" className="hot" />
      <text x={160} y={22} className="lbl" textAnchor="middle">
        Tragante
      </text>
      <text x={20} y={50} className="lbl in">Mineral de hierro</text>
      <text x={20} y={68} className="lbl in">Coque (95 % C)</text>
      <text x={20} y={86} className="lbl in">Fundente (caliza)</text>
      <path d="M110 70 Q130 60 145 40" className="arrow" markerEnd="url(#t1-ar)" />
      <text x={230} y={175} className="lbl out">Escoria →</text>
      <text x={230} y={195} className="lbl out">fertilizantes, pavimento</text>
      <text x={20} y={205} className="lbl out">← Arrabio</text>
      <text x={20} y={222} className="lbl">(con oxígeno → acero)</text>
      <path d="M210 178 L228 178" className="arrow" markerEnd="url(#t1-ar)" />
      <path d="M115 198 L95 205" className="arrow" markerEnd="url(#t1-ar)" />
      <text x={160} y={110} className="lbl" textAnchor="middle">
        Se funde
      </text>
      <defs>
        <marker id="t1-ar" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto">
          <path d="M0 0L10 5L0 10z" fill="#fbbf24" />
        </marker>
      </defs>
    </svg>
  )
}

function CalibreLink() {
  const sub = useSub()
  return (
    <p>
      <Link to={sub('/calibre')} className="btn primary">
        Practicar con el calibre →
      </Link>
    </p>
  )
}
function Link3D({ id, label }: { id: string; label: string }) {
  const sub = useSub()
  return (
    <p>
      <Link to={sub(`/componentes/${id}`)} className="btn">
        {label} →
      </Link>
    </p>
  )
}

/* ------------------------------------------------------------------ temas */

export const TEC1_TOPICS: Topic[] = [
  {
    id: 't1-taller',
    title: 'El taller: banco, morsas y seguridad',
    icon: '🗜️',
    summary: 'Qué es el ajuste, el banco del ajustador, la morsa paralela y las normas del taller.',
    content: (
      <>
        <p>
          El <b>ajuste mecánico</b> es el conjunto de operaciones manuales (trazar, limar, aserrar, taladrar, roscar…) con las que se le da a una
          pieza la forma y las medidas indicadas, para que encaje con otra. Según cómo queden las piezas, el ajuste puede ser <b>apretado</b>,{' '}
          <b>deslizante</b> o <b>suelto</b>.
        </p>
        <h3>El banco del ajustador</h3>
        <p>
          Es la mesa de trabajo: firme, de <b>80 a 90 cm</b> de alto, simple o doble, de madera, metálica o de madera forrada en chapa. Lleva un
          atril para el plano, una goma donde apoyar las herramientas y una tabla para los instrumentos de medición.
        </p>
        <h3>Morsas</h3>
        <ul>
          <li>
            <b>Articulada</b> (forjada): sus mordazas giran sobre un eje y no quedan paralelas. Sirve para trabajos de fuerza, no para el ajuste.
          </li>
          <li>
            <b>Paralela</b>: la mordaza móvil se desliza paralela a la fija, movida por un <b>husillo</b> con su <b>manija</b>. Es la del ajustador.
          </li>
          <li>
            <b>De máquina</b>: se fija a la mesa de la taladradora o de otras máquinas.
          </li>
        </ul>
        <p>
          Para no marcar las piezas terminadas se usan <b>mordazas postizas</b> de plomo, cinc, cobre o cartón.
        </p>
        <h3>Uso de la morsa</h3>
        <ul>
          <li>Limpiar las mordazas antes de sujetar.</li>
          <li>La pieza, baja y centrada, con la superficie a trabajar paralela a las mordazas.</li>
          <li>Se aprieta con un empujón firme de la manija: <b>nunca a martillazos</b> ni con un caño de prolongación.</li>
          <li>Piezas chicas o blandas, con suavidad; grandes y duras, con firmeza.</li>
          <li>La morsa paralela no es para trabajos violentos. Se engrasan las guías, poco.</li>
          <li>Cuidado con los dedos entre las mordazas.</li>
        </ul>
        <Link3D id="morsa" label="Ver la morsa en 3D" />
        <h3>Normas del taller</h3>
        <p>
          <b>Disciplina, limpieza y orden</b>: cada herramienta en su lugar, el banco despejado y el piso limpio. <b>Higiene y seguridad</b>: ropa de
          trabajo, anteojos de protección, protectores y guantes cuando corresponde, pelo recogido y lavado de manos al terminar.
        </p>
      </>
    ),
    activities: [
      { id: 't1-ta-1', type: 'num', q: '¿Hasta cuántos cm de alto mide el banco del ajustador?', answer: 90, tolerance: 0, unit: 'cm', explain: 'Entre 80 y 90 cm.' },
      { id: 't1-ta-2', type: 'mc', q: '¿Qué morsa usa el ajustador?', options: ['La paralela', 'La articulada', 'La de máquina', 'Ninguna'], answer: 0, explain: 'En la articulada las mordazas no quedan paralelas.' },
      { id: 't1-ta-3', type: 'mc', q: '¿Qué pieza de la morsa mueve la mordaza móvil?', options: ['El husillo', 'La base', 'La mordaza fija', 'El banco'], answer: 0, explain: 'Se gira con la manija.' },
      { id: 't1-ta-4', type: 'mc', q: '¿Para qué se ponen mordazas postizas de plomo o cobre?', options: ['Para no marcar la pieza', 'Para apretar más', 'Para que pese más', 'Para calentar la pieza'], answer: 0, explain: 'Son más blandas que la pieza.' },
      { id: 't1-ta-5', type: 'mc', q: '¿Cómo se aprieta la morsa?', options: ['Con un empujón firme de la manija', 'A martillazos', 'Con un caño de prolongación', 'Con el pie'], answer: 0, explain: 'Golpearla la daña.' },
      { id: 't1-ta-6', type: 'mc', q: 'Un ajuste donde una pieza entra justa pero se puede mover es…', options: ['Deslizante', 'Apretado', 'Suelto', 'Roto'], answer: 0, explain: 'Apretado: no se mueve; suelto: queda juego.' },
    ],
  },
  {
    id: 't1-trazado',
    title: 'Trazado mecánico',
    icon: '✏️',
    summary: 'Herramientas e instrumentos de trazado, la preparación de la superficie y el orden de trabajo.',
    content: (
      <>
        <p>
          <b>Trazar</b> es marcar sobre el material las líneas y puntos que indican dónde se va a limar, cortar o taladrar, copiando las medidas
          del plano. Puede ser <b>en el plano</b> (sobre una sola cara) o <b>al aire</b> (en varias caras, en el espacio).
        </p>
        <h3>Herramientas</h3>
        <ul>
          <li><b>Punta de trazar</b>: acero templado y afilado; raya el metal.</li>
          <li><b>Compás de puntas</b> y <b>de alargadera</b> (para radios grandes).</li>
          <li><b>Martillo</b> (de 300 g a 2 kg) y <b>granete</b>: punzón con punta cónica de 60° a 70° para marcar puntos.</li>
          <li><b>Mármol de trazado</b>: superficie plana de referencia; <b>cubos</b> y <b>escuadras</b> para apoyar la pieza.</li>
        </ul>
        <h3>Instrumentos</h3>
        <p>
          Regla graduada, <b>gramil</b> (traza paralelas al mármol a la altura elegida; algunos con nonio), altímetro, regla de ángulos, escuadras
          (incluida la <b>de solapa</b>) y la <b>escuadra para centrar</b>, que encuentra el centro de un redondo.
        </p>
        <Link3D id="instrumentos" label="Ver los instrumentos de trazado en 3D" />
        <h3>Orden del trazado</h3>
        <ol>
          <li><b>Preparación</b> de la superficie, para que las líneas se vean.</li>
          <li><b>Orientación</b>: elegir las caras o líneas de referencia.</li>
          <li><b>Trazado</b> de las líneas.</li>
          <li><b>Marcado</b> de puntos con el granete.</li>
          <li><b>Control</b> y retoque.</li>
        </ol>
        <h3>Preparar la superficie</h3>
        <p>
          Tiza (piezas en bruto), barniz o blanco de cinc, yeso con alcohol, <b>sulfato de cobre</b> (acero limado: lo deja color cobre), tinta
          negra (aluminio) o azulado por calentamiento a 200–300 °C.
        </p>
        <h3>Graneteado</h3>
        <p>
          Sobre las líneas se marcan puntos de granete separados de <b>5 a 50 mm</b>: más juntos en las curvas. Para un agujero se trazan dos
          perpendiculares, se granetea el cruce, se traza la circunferencia y se marcan puntos donde los ejes la cortan.
        </p>
      </>
    ),
    activities: [
      { id: 't1-tr-1', type: 'mc', q: '¿Con qué se marcan los puntos sobre las líneas trazadas?', options: ['Con el granete', 'Con la lima', 'Con el gramil', 'Con tiza'], answer: 0, explain: 'Un golpe de martillo sobre el granete.' },
      { id: 't1-tr-2', type: 'mc', q: '¿Qué instrumento traza paralelas al mármol a una altura dada?', options: ['El gramil', 'El compás', 'El granete', 'La escuadra de solapa'], answer: 0, explain: 'Se apoya en el mármol y la punta raya la pieza.' },
      { id: 't1-tr-3', type: 'mc', q: '¿Qué se usa para que se vean las líneas sobre el acero limado?', options: ['Sulfato de cobre', 'Agua', 'Aceite', 'Nada'], answer: 0, explain: 'Deja la superficie color cobre.' },
      { id: 't1-tr-4', type: 'mc', q: '¿Cuál es el primer paso del trazado?', options: ['Preparar la superficie', 'Granetear', 'Controlar', 'Taladrar'], answer: 0, explain: 'Preparación, orientación, trazado, marcado, control.' },
      { id: 't1-tr-5', type: 'mc', q: 'En una curva, los puntos de granete van…', options: ['Más juntos', 'Más separados', 'No van', 'Cada 50 mm'], answer: 0, explain: 'Se separan entre 5 y 50 mm según la forma.' },
      { id: 't1-tr-6', type: 'mc', q: 'La escuadra para centrar sirve para…', options: ['Encontrar el centro de un redondo', 'Medir ángulos de 45°', 'Cortar', 'Limar'], answer: 0, explain: 'Con dos trazos se marca el centro.' },
    ],
  },
  {
    id: 't1-limado',
    title: 'Limado',
    icon: '🪚',
    summary: 'Desbastado y acabado, formas, tamaños, picado y grado de corte de las limas.',
    content: (
      <>
        <p>
          <b>Limar</b> es quitar pequeñas cantidades de material con la lima para dar forma y medida. El <b>desbastado</b> quita mucho material y
          deja huellas; el <b>acabado</b> quita poco y deja la superficie lisa.
        </p>
        <ul>
          <li><b>Tamaño</b>: de 3" a 20" (el largo del cuerpo, sin la espiga).</li>
          <li><b>Forma</b>: plana, cuadrada, redonda, media caña, triangular.</li>
          <li><b>Picado</b>: simple (surcos a 60–80°, para blandos), doble (45–60°, para acero), escofina (dientes sueltos, madera) y fresado.</li>
          <li><b>Grado de corte</b>: de 18 a 1200 dientes por cm². Basta, entrefina, fina y extrafina.</li>
        </ul>
        <Link3D id="lima" label="Ver la lima en 3D" />
        <p className="hint">El limado se trabaja en detalle en el taller de Ajuste (1er año).</p>
      </>
    ),
    activities: [
      { id: 't1-li-1', type: 'mc', q: '¿Qué picado se usa para el acero?', options: ['Doble', 'Escofina', 'Simple', 'Ninguno'], answer: 0, explain: 'Las dos filas cruzadas rompen la viruta.' },
      { id: 't1-li-2', type: 'mc', q: 'El tamaño de una lima se mide…', options: ['En pulgadas, el largo del cuerpo', 'Por el peso', 'Por el ancho del mango', 'En cm² de dientes'], answer: 0, explain: 'De 3" a 20".' },
      { id: 't1-li-3', type: 'mc', q: 'Para dejar la superficie lisa se usa una lima…', options: ['Fina', 'Basta', 'Escofina', 'Grande'], answer: 0, explain: 'Muchos dientes chicos.' },
    ],
  },
  {
    id: 't1-taladrado',
    title: 'Taladrado',
    icon: '🌀',
    summary: 'La taladradora y sus partes, la mecha helicoidal, la velocidad de corte y los refrigerantes.',
    content: (
      <>
        <p>
          <b>Taladrar</b> es hacer agujeros con una herramienta que gira (la <b>mecha</b> o broca) y avanza. Las taladradoras pueden ser{' '}
          <b>portátiles</b>, <b>fijas</b> (de mesa, de columna, radiales) o <b>especiales</b>.
        </p>
        <h3>Partes de la taladradora de columna</h3>
        <p>
          Base, columna, ménsula y mesa (con su fijación y manivela), plato giratorio, cabezal con el motor y la transmisión, husillo (donde va el
          portabrocas), volante de avance e interruptor. La transmisión por <b>poleas escalonadas</b> y correa en V permite cambiar las vueltas: la
          mecha puede girar más lento, igual o más rápido que el motor.
        </p>
        <h3>La mecha helicoidal</h3>
        <ul>
          <li><b>Cola</b>: cilíndrica (va en el portabrocas o mandril) o cónica, con cono Morse del 0 al 7 (va directo en el husillo y se saca con una cuña).</li>
          <li><b>Cuerpo</b>: dos ranuras helicoidales por donde sale la viruta; en el centro, el <b>núcleo</b> o alma.</li>
          <li><b>Boca</b>: los dos <b>labios</b> cortantes y el <b>filo transversal</b>.</li>
          <li>Ángulo de la hélice: 10–13° para materiales duros, 16–30° normal, 35–40° para blandos. Diámetros de 0,25 en 0,25 mm.</li>
        </ul>
        <h3>¿A cuántas vueltas?</h3>
        <p>
          Cada material tiene una <b>velocidad de corte</b> (Vc, en m/min): la velocidad con que el filo pasa por el material. Con ella y el
          diámetro se calculan las vueltas por minuto:
        </p>
        <RpmDemo />
        <h3>Refrigeración</h3>
        <p>
          El refrigerante enfría la mecha y ayuda a sacar la viruta. Acero duro: taladrina mitad aceite y mitad agua; acero dulce: 20 % de
          aceite; aluminio: querosén o agua de sosa; latón, bronce y fundición: en seco o con aire. <b>Nunca agua fría de a ratos</b>: la mecha
          caliente se templa de golpe y se agrieta.
        </p>
      </>
    ),
    activities: [
      { id: 't1-tl-1', type: 'num', q: 'Con Vc = 25 m/min y una mecha de 10 mm, ¿cuántas rpm da la fórmula? (redondeá)', answer: 796, tolerance: 0.01, unit: 'rpm', explain: '1000 · 25 ÷ (3,14 · 10) ≈ 796 rpm.' },
      { id: 't1-tl-2', type: 'mc', q: 'Si la máquina no tiene la velocidad calculada, se elige…', options: ['La inmediata inferior', 'La inmediata superior', 'La más alta', 'Cualquiera'], answer: 0, explain: 'Así no se quema la mecha.' },
      { id: 't1-tl-3', type: 'mc', q: 'Con el mismo material, una mecha más grande gira…', options: ['Más lento', 'Más rápido', 'Igual', 'No importa'], answer: 0, explain: 'El diámetro está dividiendo en la fórmula.' },
      { id: 't1-tl-4', type: 'mc', q: '¿Por dónde sale la viruta de la mecha?', options: ['Por las ranuras helicoidales', 'Por la cola', 'Por el núcleo', 'No sale'], answer: 0, explain: 'Son dos ranuras en el cuerpo.' },
      { id: 't1-tl-5', type: 'mc', q: 'Una mecha con cola de cono Morse se saca con…', options: ['Una cuña', 'Un martillo directo', 'La llave del mandril', 'Con la mano'], answer: 0, explain: 'Se mete en la ranura del husillo.' },
      { id: 't1-tl-6', type: 'mc', q: '¿Qué refrigerante se usa para el aluminio?', options: ['Querosén o agua de sosa', 'Taladrina 50/50', 'Ninguno, en seco', 'Agua fría de a ratos'], answer: 0, explain: 'Latón, bronce y fundición van en seco.' },
    ],
  },
  {
    id: 't1-aserrado',
    title: 'Corte y aserrado',
    icon: '🪚',
    summary: 'Cortar con y sin viruta, la hoja de sierra, cuántos dientes elegir y la técnica.',
    content: (
      <>
        <p>
          Los metales llegan al taller <b>fundidos</b>, <b>forjados</b> o <b>laminados</b> (barras, perfiles, chapas). Para cortarlos se puede
          trabajar <b>con viruta</b> (aserrado), <b>sin viruta</b> (cortafrío, cizalla) o con <b>soplete</b>.
        </p>
        <h3>El arco y la hoja</h3>
        <p>
          El <b>arco</b> tiene un sujetador fijo, uno móvil (que gira 90° para cortes largos), el mango y la mariposa para tensar. La{' '}
          <b>hoja</b> es de acero medio duro, templada sólo en los dientes, de 8" a 24" de largo y 0,5 a 0,8 mm de espesor. Los dientes van{' '}
          <b>trabados</b> (inclinados uno a cada lado) para que el corte sea más ancho que la hoja y no se trabe, y se colocan{' '}
          <b>mirando hacia adelante</b>.
        </p>
        <h3>¿Cuántos dientes?</h3>
        <p>
          Las hojas se piden por <b>dientes por pulgada</b>: 14, 16, 18, 24 o 32. Materiales blandos: 14–18; duros: 24–32; perfiles y caños
          delgados: 24–32; uso general: 16–24. La regla: siempre <b>al menos 3 dientes</b> apoyados en el material.
        </p>
        <SierraDemo />
        <h3>Técnica</h3>
        <ul>
          <li>Empezar con una pequeña muesca hecha con la lima triangular.</li>
          <li>Presionar sólo <b>al ir hacia adelante</b>; al volver, sin presión.</li>
          <li>De <b>40 a 50 golpes por minuto</b>, usando todo el largo de la hoja.</li>
          <li>Controlar la tensión cada 20 o 25 golpes. Unas gotas de aceite ayudan.</li>
          <li>Al terminar el corte, aflojar la presión para no golpearse ni romper la hoja.</li>
        </ul>
      </>
    ),
    activities: [
      { id: 't1-as-1', type: 'num', q: 'Una hoja de 18 dientes por pulgada, ¿qué paso tiene? (25,4 ÷ 18)', answer: 1.41, tolerance: 0.02, unit: 'mm', explain: '≈ 1,41 mm entre diente y diente.' },
      { id: 't1-as-2', type: 'num', q: '¿Cuántos dientes, como mínimo, tienen que estar apoyados en el material?', answer: 3, tolerance: 0, unit: 'dientes', explain: 'Si no, se enganchan y se rompen.' },
      { id: 't1-as-3', type: 'mc', q: 'Para cortar un caño de pared delgada, ¿qué hoja conviene?', options: ['32 dientes por pulgada', '14 dientes por pulgada', 'Cualquiera', 'Una escofina'], answer: 0, explain: 'Dientes finos: más dientes apoyados en la pared delgada.' },
      { id: 't1-as-4', type: 'mc', q: '¿Cuándo se presiona la sierra?', options: ['Sólo al ir hacia adelante', 'Al volver', 'En los dos sentidos', 'Nunca'], answer: 0, explain: 'Los dientes miran hacia adelante.' },
      { id: 't1-as-5', type: 'mc', q: '¿Para qué están trabados los dientes?', options: ['Para que el corte sea más ancho que la hoja', 'Para que corten menos', 'Por defecto de fabricación', 'Para que no se oxiden'], answer: 0, explain: 'Así la hoja no se traba en el corte.' },
      { id: 't1-as-6', type: 'mc', q: '¿Qué ritmo se recomienda?', options: ['40 a 50 golpes por minuto', '200 golpes por minuto', '5 golpes por minuto', 'Lo más rápido posible'], answer: 0, explain: 'Rápido calienta y gasta la hoja.' },
    ],
  },
  {
    id: 't1-medicion',
    title: 'Medición: SIMELA, pulgadas y calibre',
    icon: '📏',
    summary: 'Milímetros y sus divisiones, la pulgada y sus fracciones, y cómo funciona el nonio del calibre.',
    content: (
      <>
        <p>
          En la Argentina rige el <b>SIMELA</b> (Sistema Métrico Legal Argentino). En el taller se mide en <b>milímetros</b> y sus divisiones:
          décimas (0,1), centésimas (0,01) y milésimas (0,001 mm = 1 micrón, µ).
        </p>
        <h3>La pulgada</h3>
        <p>
          Muchas herramientas, caños y tornillos vienen en pulgadas. <b>1" = 25,4 mm</b>. Se escribe en fracciones (1/2, 1/4, 1/8 … hasta 1/128) o
          en milésimas de pulgada: 1/8" = .125", 7/8" = .875".
        </p>
        <PulgadasDemo />
        <h3>El calibre (pie de rey)</h3>
        <p>
          Tiene una regla fija graduada en mm y una corredera con el <b>nonio</b>: una escala corta con divisiones un poco más chicas que el mm.
          La <b>apreciación</b> es lo más chico que se puede leer:
        </p>
        <Formula>Apreciación = menor división de la regla ÷ número de divisiones del nonio</Formula>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Nonio</th>
                <th>Largo del nonio</th>
                <th>Divisiones</th>
                <th>Apreciación</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>1/10</td>
                <td>9 mm</td>
                <td>10</td>
                <td>0,1 mm</td>
              </tr>
              <tr>
                <td>1/20</td>
                <td>19 mm</td>
                <td>20</td>
                <td>0,05 mm</td>
              </tr>
              <tr>
                <td>1/50</td>
                <td>49 mm</td>
                <td>50</td>
                <td>0,02 mm</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p>
          Para leer: los <b>mm enteros</b> están a la izquierda del cero del nonio; la fracción la da la <b>raya del nonio que coincide</b> con una
          raya de la regla, multiplicada por la apreciación.
        </p>
        <CalibreLink />
      </>
    ),
    activities: [
      { id: 't1-me-1', type: 'num', q: '¿Cuántos mm tiene una pulgada?', answer: 25.4, tolerance: 0, unit: 'mm', explain: '1" = 25,4 mm.' },
      { id: 't1-me-2', type: 'num', q: 'Pasá 1 1/2" a mm.', answer: 38.1, tolerance: 0.001, unit: 'mm', explain: '1,5 × 25,4 = 38,1 mm.' },
      { id: 't1-me-3', type: 'num', q: 'Pasá 6 3/4" a mm.', answer: 171.45, tolerance: 0.001, unit: 'mm', explain: '6,75 × 25,4 = 171,45 mm.' },
      { id: 't1-me-4', type: 'num', q: '¿Cuánto es 7/8" en milésimas de pulgada? (escribilo como decimal, ej. 0,5)', answer: 0.875, tolerance: 0.001, unit: '"', explain: '7 ÷ 8 = .875".' },
      { id: 't1-me-5', type: 'num', q: 'Un nonio de 20 divisiones sobre una regla en mm, ¿qué apreciación tiene?', answer: 0.05, tolerance: 0.001, unit: 'mm', explain: '1 ÷ 20 = 0,05 mm.' },
      { id: 't1-me-6', type: 'num', q: 'Calibre de 1/10: el cero del nonio pasó los 23 mm y coincide la raya 7. ¿Cuánto mide?', answer: 23.7, tolerance: 0.001, unit: 'mm', explain: '23 + 7 × 0,1 = 23,7 mm.' },
      { id: 't1-me-7', type: 'mc', q: '¿Qué es un micrón?', options: ['Una milésima de milímetro', 'Una décima de milímetro', 'Un centímetro', 'Una milésima de pulgada'], answer: 0, explain: '0,001 mm = 1 µ.' },
    ],
  },
  {
    id: 't1-verificacion',
    title: 'Verificación e instrumentos de control',
    icon: '🔍',
    summary: 'Mármol, reglas y escuadras de control, comparador, galgas, bloques patrón y nivel.',
    content: (
      <>
        <p>
          <b>Verificar</b> es comprobar que la pieza tiene la forma y las medidas pedidas. Se controlan las materias primas, las piezas al pie de la
          máquina, en un puesto de control y los conjuntos armados.
        </p>
        <ul>
          <li><b>Regleta de ajustador</b> y <b>mármol de comprobación</b> (de granito, plano con una tolerancia de 0,01 mm): controlan planitud.</li>
          <li><b>Escuadras</b> de 90°, 120°, 135°, 45° y 60° (lisas, de solapa, de precisión) y la <b>falsa escuadra</b>, que copia cualquier ángulo.</li>
          <li><b>Rendija luminosa</b>: se apoya la escuadra o la regla contra la pieza a contraluz; si pasa luz, la superficie no está plana o a escuadra.</li>
          <li><b>Compás de espesores</b> y <b>de interiores</b>: transportan medidas.</li>
          <li>
            <b>Comparador</b> (reloj): una vuelta de la aguja = <b>1 mm</b>, con 100 divisiones de <b>0,01 mm</b>. Mide diferencias, no medidas. Se
            cuida de golpes y no se lo fuerza.
          </li>
          <li><b>Bloques patrón</b> (Johansson): medidas exactas para calibrar. <b>Galgas</b> de espesores: láminas de 0,05 a 1 mm.</li>
          <li><b>Nivel de burbuja</b>: la burbuja se va hacia el lado <b>más alto</b>.</li>
        </ul>
      </>
    ),
    activities: [
      { id: 't1-ve-1', type: 'num', q: 'En el comparador, ¿cuántos mm es una vuelta completa de la aguja?', answer: 1, tolerance: 0, unit: 'mm', explain: '100 divisiones de 0,01 mm.' },
      { id: 't1-ve-2', type: 'mc', q: 'Si al apoyar la escuadra a contraluz pasa luz…', options: ['La pieza no está a escuadra o plana', 'Está perfecta', 'La escuadra está rota', 'Hay que limpiar la luz'], answer: 0, explain: 'Es el método de la rendija luminosa.' },
      { id: 't1-ve-3', type: 'mc', q: 'En el nivel, la burbuja se va hacia…', options: ['El lado más alto', 'El lado más bajo', 'El centro siempre', 'La izquierda'], answer: 0, explain: 'El aire sube.' },
      { id: 't1-ve-4', type: 'mc', q: '¿Qué instrumento copia cualquier ángulo?', options: ['La falsa escuadra', 'La escuadra de 90°', 'La galga', 'El mármol'], answer: 0, explain: 'Tiene la hoja articulada.' },
      { id: 't1-ve-5', type: 'mc', q: '¿Para qué sirven las galgas de espesores?', options: ['Para medir rendijas finas entre piezas', 'Para trazar', 'Para cortar', 'Para limar'], answer: 0, explain: 'Láminas de 0,05 a 1 mm.' },
    ],
  },
  {
    id: 't1-materiales',
    title: 'Materiales: metales y no metales',
    icon: '🧱',
    summary: 'Ferrosos y no ferrosos, propiedades, acero y fundición, aleaciones y el alto horno.',
    content: (
      <>
        <h3>Metales</h3>
        <ul>
          <li>
            <b>Ferrosos</b> (tienen hierro): hierro, acero, fundición, ferroaleaciones.
          </li>
          <li>
            <b>No ferrosos</b>: <b>pesados</b> (cobre, bronce, latón, estaño, plomo, cinc), <b>ligeros</b> (aluminio, titanio) y{' '}
            <b>ultraligeros</b> (magnesio, berilio).
          </li>
        </ul>
        <p>
          Una <b>aleación</b> es la mezcla de un metal con otros elementos: el latón es cobre + cinc; el bronce, cobre + estaño; el acero, hierro +
          carbono.
        </p>
        <h3>Acero y fundición</h3>
        <CarbonoDemo />
        <h3>Del mineral al acero</h3>
        <p>
          En el <b>alto horno</b> se cargan por el tragante el mineral de hierro, el <b>coque</b> (carbón con 95 % de carbono) y un{' '}
          <b>fundente</b> (caliza o dolomita). Abajo sale el <b>arrabio</b> (hierro con mucho carbono) y, flotando, la <b>escoria</b>, que se usa en
          fertilizantes y pavimentos. Soplándole oxígeno al arrabio se le quita carbono y se obtiene <b>acero</b>. La <b>siderurgia</b> trabaja el
          hierro; la <b>metalurgia</b>, los metales en general.
        </p>
        <AltoHorno />
        <h3>Propiedades</h3>
        <ul>
          <li><b>Físicas</b>: densidad, punto de fusión, conductividad, color.</li>
          <li><b>Químicas</b>: resistencia a la oxidación y a la corrosión.</li>
          <li>
            <b>Tecnológicas</b>: maquinabilidad, colabilidad (se cuela en moldes), soldabilidad, <b>ductilidad</b> (se estira en hilos) y{' '}
            <b>maleabilidad</b> (se estira en láminas).
          </li>
          <li>
            <b>Mecánicas</b>: resistencia, <b>dureza</b> (resistir ser rayado), plasticidad, <b>tenacidad</b> (absorber golpes sin romperse),{' '}
            <b>fragilidad</b> (lo contrario), <b>elasticidad</b> (volver a su forma) y fatiga.
          </li>
        </ul>
        <h3>No metales</h3>
        <p>
          Plásticos (<b>termoplásticos</b>, que se ablandan con calor y se pueden reciclar, y <b>termoestables</b>, que no), maderas, textiles,
          pétreos y cerámicos.
        </p>
      </>
    ),
    activities: [
      { id: 't1-ma-1', type: 'mc', q: '¿Cuál es un metal ferroso?', options: ['La fundición', 'El aluminio', 'El cobre', 'El bronce'], answer: 0, explain: 'Tiene hierro.' },
      { id: 't1-ma-2', type: 'mc', q: 'El aluminio es un no ferroso…', options: ['Ligero', 'Pesado', 'Ultraligero', 'Ferroso'], answer: 0, explain: 'Igual que el titanio.' },
      { id: 't1-ma-3', type: 'mc', q: 'Un material con 3 % de carbono es…', options: ['Fundición', 'Acero', 'Hierro puro', 'Latón'], answer: 0, explain: 'Más de 1,76 %: fundición, no forjable.' },
      { id: 't1-ma-4', type: 'mc', q: 'La propiedad de estirarse en hilos es la…', options: ['Ductilidad', 'Maleabilidad', 'Dureza', 'Fragilidad'], answer: 0, explain: 'En láminas: maleabilidad.' },
      { id: 't1-ma-5', type: 'mc', q: 'El latón es una aleación de…', options: ['Cobre y cinc', 'Cobre y estaño', 'Hierro y carbono', 'Aluminio y plomo'], answer: 0, explain: 'El bronce es cobre y estaño.' },
      { id: 't1-ma-6', type: 'mc', q: '¿Qué sale del alto horno?', options: ['Arrabio y escoria', 'Acero inoxidable', 'Aluminio', 'Coque'], answer: 0, explain: 'El arrabio después se convierte en acero.' },
      { id: 't1-ma-7', type: 'mc', q: 'Resistir golpes sin romperse es la…', options: ['Tenacidad', 'Fragilidad', 'Dureza', 'Colabilidad'], answer: 0, explain: 'Lo contrario es la fragilidad.' },
    ],
  },
]
