// Teoría de Educación Tecnológica, 2do año (apuntes de Calibre y Micrómetro, Goniómetro y Plásticos; planificación anual).
import { useState } from 'react'
import { Link } from 'react-router-dom'
import type { Topic } from '../../data/theory'
import { Field, Formula, Readout, Segmented } from '../../components/ui'
import { useSub } from '../../lib/nav'
import './t2.css'

const fmt = (n: number, d = 3) => Number(n.toFixed(d)).toString().replace('.', ',')

function InstrLink({ label }: { label: string }) {
  const sub = useSub()
  return (
    <p>
      <Link to={sub('/instrumentos')} className="btn primary">
        {label} →
      </Link>
    </p>
  )
}

/* ------------------------------------------------------------------ tolerancias */

function ToleranciaDemo() {
  const [nom, setNom] = useState(20)
  const [ds, setDs] = useState(0.1)
  const [di, setDi] = useState(-0.05)
  const [real, setReal] = useState(20.04)
  const max = nom + ds
  const min = nom + di
  const tol = max - min
  const pasa = real <= max + 1e-9 && real >= min - 1e-9
  // dibujo: eje de ±0,3 mm alrededor de la nominal
  const span = Math.max(0.3, Math.abs(ds) * 1.6, Math.abs(di) * 1.6, Math.abs(real - nom) * 1.2)
  const X = (v: number) => 260 + ((v - nom) / span) * 220
  return (
    <div className="calc">
      <div className="row wrap">
        <Field label="Medida nominal (mm)">
          <input className="input" type="number" step="0.5" value={nom} onChange={(e) => setNom(Number(e.target.value))} />
        </Field>
        <Field label="Desviación superior">
          <input className="input" type="number" step="0.01" value={ds} onChange={(e) => setDs(Number(e.target.value))} />
        </Field>
        <Field label="Desviación inferior">
          <input className="input" type="number" step="0.01" value={di} onChange={(e) => setDi(Number(e.target.value))} />
        </Field>
        <Field label="Medida real de la pieza">
          <input className="input" type="number" step="0.01" value={real} onChange={(e) => setReal(Number(e.target.value))} />
        </Field>
      </div>
      <Formula>
        {fmt(nom)} <sup>{ds >= 0 ? '+' : ''}{fmt(ds)}</sup>
        <sub>{di >= 0 ? '+' : ''}{fmt(di)}</sub> → máx. {fmt(max)} · mín. {fmt(min)} · tolerancia = {fmt(max)} − {fmt(min)} = <b>{fmt(tol)} mm</b>
      </Formula>
      <svg viewBox="0 0 520 90" className="t2-svg" role="img" aria-label="Zona de tolerancia">
        <line x1={20} x2={500} y1={50} y2={50} className="axis" />
        {min <= max && <rect x={X(min)} y={30} width={Math.max(1, X(max) - X(min))} height={40} className="zone-ok" />}
        <line x1={X(nom)} x2={X(nom)} y1={20} y2={80} className="nom" />
        <line x1={X(real)} x2={X(real)} y1={22} y2={78} className={`meas ${pasa ? '' : 'bad'}`} />
        <text x={X(nom)} y={14} className="lbl" textAnchor="middle">nominal</text>
        <text x={X(real)} y={88} className="lbl" textAnchor="middle">real</text>
      </svg>
      <p className={`feedback ${pasa ? 'ok' : 'bad'}`}>{pasa ? 'La pieza está dentro de la tolerancia: es aceptada.' : real > max ? 'Se pasó de la medida máxima: se puede retocar (sacar material).' : 'Quedó por debajo de la mínima: pieza rechazada (no se puede agregar material).'}</p>
    </div>
  )
}

/* ------------------------------------------------------------------ roscado */

export const ROSCAS: [string, number, number][] = [
  ['M3', 3, 0.5],
  ['M4', 4, 0.7],
  ['M5', 5, 0.8],
  ['M6', 6, 1],
  ['M8', 8, 1.25],
  ['M10', 10, 1.5],
  ['M12', 12, 1.75],
  ['M16', 16, 2],
  ['M20', 20, 2.5],
]

function RoscaDemo() {
  const [i, setI] = useState(4)
  const [name, d, p] = ROSCAS[i]
  const broca = d - p
  return (
    <div className="calc">
      <Field label="Rosca métrica (paso normal)">
        <select className="input" value={i} onChange={(e) => setI(Number(e.target.value))}>
          {ROSCAS.map(([n, , pp], j) => (
            <option key={n} value={j}>
              {n} × {fmt(pp)}
            </option>
          ))}
        </select>
      </Field>
      <Formula>
        Mecha = diámetro nominal − paso = {d} − {fmt(p)} = <b>{fmt(broca)} mm</b>
      </Formula>
      <div className="readouts">
        <Readout label="Rosca" value={`${name} × ${fmt(p)}`} />
        <Readout label="Mecha para el agujero" value={`Ø ${fmt(broca)} mm`} />
        <Readout label="Machos" value="Juego de 3: desbaste, intermedio y acabado" />
      </div>
      <p className="hint">Si no hay mecha de esa medida exacta, se usa la más cercana disponible (por ejemplo 6,8 o 6,75 para M8).</p>
    </div>
  )
}

/* ------------------------------------------------------------------ plásticos */

export const CODIGOS: { n: number; sigla: string; name: string; usos: string }[] = [
  { n: 1, sigla: 'PET', name: 'Polietileno tereftalato', usos: 'Botellas de agua y gaseosa, envases transparentes.' },
  { n: 2, sigla: 'PEAD', name: 'Polietileno de alta densidad (HDPE)', usos: 'Bidones de leche y lavandina, envases de champú, caños.' },
  { n: 3, sigla: 'PVC', name: 'Policloruro de vinilo', usos: 'Caños, cables, perfiles de ventanas.' },
  { n: 4, sigla: 'PEBD', name: 'Polietileno de baja densidad (LDPE)', usos: 'Bolsas, film, envoltorios flexibles.' },
  { n: 5, sigla: 'PP', name: 'Polipropileno', usos: 'Tapas, potes, táperes, piezas de auto.' },
  { n: 6, sigla: 'PS', name: 'Poliestireno', usos: 'Vasos descartables, bandejas, telgopor.' },
  { n: 7, sigla: 'Otros', name: 'Otros plásticos y mezclas', usos: 'Policarbonato, acrílico, nylon y combinaciones.' },
]

function CodigosDemo() {
  const [n, setN] = useState(1)
  const c = CODIGOS[n - 1]
  return (
    <div className="calc">
      <div className="t2-codes">
        {CODIGOS.map((x) => (
          <button key={x.n} type="button" className={x.n === n ? 'on' : ''} onClick={() => setN(x.n)}>
            <span className="tri">♻️</span>
            <b>{x.n}</b>
            <small>{x.sigla}</small>
          </button>
        ))}
      </div>
      <div className="readouts">
        <Readout label={`${c.n} · ${c.sigla}`} value={c.name} />
        <Readout label="Se usa en" value={c.usos} />
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ economía circular */

function CircularDemo() {
  const [m, setM] = useState<'lineal' | 'circular'>('lineal')
  const steps = m === 'lineal' ? ['Extraer', 'Fabricar', 'Usar', 'Tirar'] : ['Diseñar', 'Fabricar', 'Usar', 'Reparar / reutilizar', 'Reciclar', '↺ materia prima']
  return (
    <div className="calc">
      <Segmented<typeof m>
        value={m}
        onChange={setM}
        options={[
          { value: 'lineal', label: 'Economía lineal' },
          { value: 'circular', label: 'Economía circular' },
        ]}
      />
      <div className="t2-flow">
        {steps.map((s, i) => (
          <span key={s}>
            {s}
            {i < steps.length - 1 && <i> →</i>}
          </span>
        ))}
      </div>
      <p className="hint">
        {m === 'lineal'
          ? 'El producto termina en la basura: se agotan los recursos y crecen los residuos.'
          : 'Los materiales vuelven a entrar al ciclo: menos extracción, menos residuos y menos energía.'}
      </p>
    </div>
  )
}

/* ------------------------------------------------------------------ temas */

export const TEC2_TOPICS: Topic[] = [
  {
    id: 't2-calibre',
    title: 'El calibre en profundidad',
    icon: '📏',
    summary: 'Partes del pie de rey, el principio del nonio, apreciación y la escala en pulgadas.',
    content: (
      <>
        <p>
          El <b>calibre</b> (pie de rey o cartabón de corredera) mide desde centímetros hasta fracciones de milímetro: 1/10, 1/20 o 1/50 mm. Tiene
          una escala inferior en mm y una superior en <b>pulgadas</b> (divisiones de 1/16" y nonio de 1/128").
        </p>
        <h3>Partes</h3>
        <ol>
          <li>Mordazas para medidas exteriores.</li>
          <li>Mordazas para medidas interiores.</li>
          <li>Varilla (coliza) para profundidades.</li>
          <li>Escala en cm y mm.</li>
          <li>Escala en pulgadas.</li>
          <li>Nonio en mm.</li>
          <li>Nonio en pulgadas.</li>
          <li>Botón de deslizamiento y freno.</li>
        </ol>
        <h3>El nonio</h3>
        <p>
          Se toma un tramo de la regla de <b>n − 1</b> divisiones (9, 19, 49 mm) y se divide en <b>n</b> partes. Cada división del nonio es un poco
          más corta que el mm, y esa diferencia es la apreciación:
        </p>
        <Formula>A = menor división de la regla ÷ n · · · L = (k · n − 1) × menor división</Formula>
        <p>
          <b>k</b> es la constante de extensión: con k = 2 el nonio de 10 divisiones mide 19 mm en vez de 9 y se lee más fácil, con la misma
          apreciación. Se atribuye el nonio al portugués <b>Pedro Núñez</b> (por eso "nonio"); también se lo llama vernier.
        </p>
        <p>
          Más allá de 0,05 mm es difícil leer a simple vista: para medidas más precisas se usa el micrómetro, en condiciones de temperatura y
          humedad controladas. También hay calibres digitales, de tornero (para agujeros grandes) y varillas para profundidades grandes.
        </p>
        <InstrLink label="Practicar con el calibre" />
      </>
    ),
    activities: [
      { id: 't2-ca-1', type: 'mc', q: '¿Con qué parte del calibre se mide la profundidad de un agujero?', options: ['La varilla de profundidad (coliza)', 'Las mordazas de exteriores', 'El nonio', 'El freno'], answer: 0, explain: 'Sale por el extremo de la regla.' },
      { id: 't2-ca-2', type: 'num', q: 'Un nonio de 50 divisiones sobre una regla en mm: ¿qué apreciación tiene?', answer: 0.02, tolerance: 0.001, unit: 'mm', explain: '1 ÷ 50.' },
      { id: 't2-ca-3', type: 'num', q: 'Nonio de 10 divisiones con k = 2: ¿cuánto mide? (L = (2 · 10 − 1) × 1)', answer: 19, tolerance: 0, unit: 'mm', explain: 'Misma apreciación (0,1) en el doble de largo.' },
      { id: 't2-ca-4', type: 'mc', q: '¿De qué fracción de pulgada es el nonio en pulgadas del calibre?', options: ['1/128"', '1/2"', '1/10"', '1/1000"'], answer: 0, explain: 'La regla está dividida en 1/16".' },
      { id: 't2-ca-5', type: 'mc', q: '¿A quién se atribuye el nonio?', options: ['Pedro Núñez', 'Isaac Newton', 'Jean Palmer', 'Galileo'], answer: 0, explain: 'Pedro Vernier inventó otra regla, por eso también se dice vernier.' },
    ],
  },
  {
    id: 't2-micrometro',
    title: 'El micrómetro',
    icon: '🔩',
    summary: 'Tornillo de Palmer: partes, cómo se lee (0,01 mm), el nonio de milésimas y los cuidados.',
    content: (
      <>
        <p>
          El <b>micrómetro</b> (tornillo de Palmer) mide con mucha precisión: centésimas de mm (0,01) y, con nonio, milésimas (0,001 mm = 1 µ). Se
          basa en un <b>tornillo de rosca fina</b>: el <b>husillo</b> avanza hacia el <b>yunque</b> al girar el <b>tambor</b>.
        </p>
        <p>
          El tornillo tiene <b>paso 0,5 mm</b> y un recorrido de 25 mm: por eso cada micrómetro mide un rango de 25 mm (0-25, 25-50, 50-75…).
        </p>
        <h3>Cómo se lee</h3>
        <ol>
          <li>En la escala del cuerpo, arriba de la línea: los <b>mm enteros</b>.</li>
          <li>Abajo de la línea: si se ve la rayita del <b>medio milímetro</b>, se suma 0,5.</li>
          <li>En el tambor (50 divisiones de <b>0,01 mm</b>): la división que coincide con la línea.</li>
        </ol>
        <Formula>Ejemplo: 5 + 0,5 + 0,28 = 5,78 mm (con nonio: + 0,003 = 5,783 mm)</Formula>
        <InstrLink label="Practicar con el micrómetro" />
        <h3>Cuidados al medir</h3>
        <ul>
          <li>Limpiar las caras del husillo y del yunque, y la pieza. Al guardarlo, aceite anticorrosivo.</li>
          <li>Tomarlo del cuerpo (por la parte aislada, así el calor de la mano no lo dilata).</li>
          <li>
            Acercar con el tambor y apretar <b>siempre con el trinquete</b> (3 o 4 clics): así la presión es siempre la misma. Girar el tambor
            directo aprieta de más y la medida es errónea.
          </li>
          <li>Medir a 90° de la superficie; en un cilindro, medir dos veces girándolo 90°.</li>
          <li>Verificar el cero con el patrón y la llave que trae el estuche. No levantar la pieza con el micrómetro ni golpearlo.</li>
        </ul>
        <p>
          Hay micrómetros de exteriores, interiores, de profundidad, para roscas, con platillos para engranajes y digitales. En pulgadas, una vuelta
          avanza .025" y el tambor tiene 25 divisiones de .001".
        </p>
      </>
    ),
    activities: [
      { id: 't2-mi-1', type: 'num', q: '¿Cuánto avanza el husillo en una vuelta del tambor?', answer: 0.5, tolerance: 0.001, unit: 'mm', explain: 'Es el paso del tornillo.' },
      { id: 't2-mi-2', type: 'num', q: '¿Cuántas divisiones tiene el tambor?', answer: 50, tolerance: 0, unit: 'divisiones', explain: '0,5 ÷ 50 = 0,01 mm cada una.' },
      { id: 't2-mi-3', type: 'num', q: 'Se ven 7 mm, se ve el medio mm y el tambor marca 12. ¿Medida?', answer: 7.62, tolerance: 0.001, unit: 'mm', explain: '7 + 0,5 + 0,12 = 7,62 mm.' },
      { id: 't2-mi-4', type: 'num', q: 'Se ven 12 mm, no se ve el medio mm y el tambor marca 40. ¿Medida?', answer: 12.4, tolerance: 0.001, unit: 'mm', explain: '12 + 0 + 0,40 = 12,40 mm.' },
      { id: 't2-mi-5', type: 'mc', q: '¿Para qué sirve el trinquete?', options: ['Para apretar siempre con la misma presión', 'Para trabar el tambor', 'Para medir pulgadas', 'Para limpiar'], answer: 0, explain: 'Si se aprieta con el tambor, se aprieta de más.' },
      { id: 't2-mi-6', type: 'mc', q: 'Para medir una pieza de 37 mm se usa un micrómetro de…', options: ['25 a 50 mm', '0 a 25 mm', '50 a 75 mm', 'Cualquiera'], answer: 0, explain: 'Cada micrómetro mide un rango de 25 mm.' },
      { id: 't2-mi-7', type: 'mc', q: '¿Cómo se mide un cilindro?', options: ['Dos veces, girándolo 90°', 'Una sola vez', 'En diagonal', 'Con el trinquete suelto'], answer: 0, explain: 'Así se detecta si está ovalado.' },
    ],
  },
  {
    id: 't2-goniometro',
    title: 'El goniómetro',
    icon: '📐',
    summary: 'El goniómetro universal: partes, nonio circular de 5\', ángulos agudos y obtusos.',
    content: (
      <>
        <p>
          El <b>goniómetro universal</b> mide ángulos. Tiene una escuadra fija unida a un <b>disco graduado</b> (limbo) en grados, y una <b>regla</b>{' '}
          corrediza que gira sobre el disco y puede tomar cualquier ángulo. El disco tiene el cero en dos posiciones opuestas y desde cada una la
          escala crece hasta 90° hacia los dos lados.
        </p>
        <p>
          Partes: escuadra fija (a), disco graduado (b), disco móvil con el nonio (c), regla con extremos a 45° y 60° (d), soporte de la regla (e),
          tornillo de la regla (f), tornillo de bloqueo (g) y nonio (h).
        </p>
        <Formula>Apreciación = valor de una división del limbo ÷ divisiones del nonio = 1° ÷ 12 = 60' ÷ 12 = 5'</Formula>
        <h3>Lectura</h3>
        <ul>
          <li>Los grados enteros: la división del disco antes del cero del nonio.</li>
          <li>Los minutos: la división del nonio que coincide, × 5'. Se lee del lado del nonio hacia donde crecen los grados.</li>
          <li>
            <b>Ángulo obtuso</b>: lo que se lee es el suplementario α; el ángulo es β = 180° − α. Ejemplo: α = 67° 45' → β = 112° 15'.
          </li>
        </ul>
        <InstrLink label="Practicar con el goniómetro" />
      </>
    ),
    activities: [
      { id: 't2-go-1', type: 'num', q: '¿Cuántos minutos tiene un grado?', answer: 60, tolerance: 0, unit: "'", explain: "1° = 60'." },
      { id: 't2-go-2', type: 'num', q: '¿Cuál es la apreciación del goniómetro, en minutos?', answer: 5, tolerance: 0, unit: "'", explain: "60' ÷ 12." },
      { id: 't2-go-3', type: 'mc', q: "El cero del nonio pasó los 34° y coincide la división 7. ¿Cuánto mide?", options: ["34° 35'", "34° 07'", "34° 70'", "41°"], answer: 0, explain: "7 × 5' = 35'." },
      { id: 't2-go-4', type: 'mc', q: "En un ángulo obtuso se leyó α = 67° 45'. ¿Cuánto mide el ángulo?", options: ["112° 15'", "112° 55'", "67° 45'", "122° 15'"], answer: 0, explain: "180° − 67° 45' = 112° 15'." },
      { id: 't2-go-5', type: 'mc', q: '¿Cuántas divisiones tiene el nonio del goniómetro?', options: ['12', '10', '50', '20'], answer: 0, explain: "Cada una vale 5'." },
    ],
  },
  {
    id: 't2-tolerancias',
    title: 'Tolerancias',
    icon: '🎯',
    summary: 'Medida nominal, máxima y mínima; desviaciones y tolerancia; cuándo una pieza se acepta.',
    content: (
      <>
        <p>
          Ninguna pieza sale con la medida exacta. Por eso el plano indica cuánto se puede apartar: la <b>tolerancia</b>.
        </p>
        <ul>
          <li><b>Medida nominal</b>: la del plano (por ejemplo 20).</li>
          <li><b>Desviaciones</b> superior e inferior: cuánto se puede pasar hacia arriba o hacia abajo (20 <sup>+0,1</sup><sub>−0,05</sub>).</li>
          <li><b>Medida máxima</b> = nominal + desviación superior; <b>mínima</b> = nominal + desviación inferior.</li>
          <li><b>Tolerancia</b> = máxima − mínima.</li>
        </ul>
        <p>
          Si la medida real está entre la mínima y la máxima, la pieza se <b>acepta</b>. En el taller se controla rápido con calibres "pasa / no pasa".
        </p>
        <ToleranciaDemo />
      </>
    ),
    activities: [
      { id: 't2-to-1', type: 'num', q: '30 +0,2 / −0,1: ¿medida máxima?', answer: 30.2, tolerance: 0.0001, unit: 'mm', explain: '30 + 0,2.' },
      { id: 't2-to-2', type: 'num', q: '30 +0,2 / −0,1: ¿medida mínima?', answer: 29.9, tolerance: 0.0001, unit: 'mm', explain: '30 − 0,1.' },
      { id: 't2-to-3', type: 'num', q: '30 +0,2 / −0,1: ¿tolerancia?', answer: 0.3, tolerance: 0.001, unit: 'mm', explain: '30,2 − 29,9.' },
      { id: 't2-to-4', type: 'mc', q: '50 ±0,05. La pieza mide 50,08. ¿Se acepta?', options: ['No: se pasó de la máxima (50,05)', 'Sí', 'Sí, porque es más grande', 'No se puede saber'], answer: 0, explain: 'Se puede retocar sacando material.' },
      { id: 't2-to-5', type: 'mc', q: '50 ±0,05. La pieza mide 49,97. ¿Se acepta?', options: ['Sí: está entre 49,95 y 50,05', 'No', 'Sólo si se retoca', 'No se puede saber'], answer: 0, explain: 'Dentro de la tolerancia.' },
    ],
  },
  {
    id: 't2-roscado',
    title: 'Roscado a mano y mechas',
    icon: '🌀',
    summary: 'Machos y terrajas, la mecha para roscar, cómo se rosca y repaso de la mecha helicoidal.',
    content: (
      <>
        <p>
          Una <b>rosca</b> es un filete helicoidal. Las métricas se nombran con <b>M</b> y el diámetro (M8) y se caracterizan por el <b>paso</b>: lo que
          avanza el tornillo en una vuelta.
        </p>
        <ul>
          <li>
            <b>Roscas interiores</b> (tuercas, agujeros): con <b>machos</b>, en juegos de tres —desbaste (1 anillo), intermedio (2 anillos) y acabado (sin
            anillo)—, girados con el <b>giramachos</b>.
          </li>
          <li>
            <b>Roscas exteriores</b> (tornillos, varillas): con la <b>terraja</b> montada en el <b>portaterraja</b>. Se empieza por el lado del chaflán y la
            varilla se achaflana antes.
          </li>
        </ul>
        <h3>¿Con qué mecha se hace el agujero?</h3>
        <RoscaDemo />
        <h3>Técnica</h3>
        <ol>
          <li>Trazar, granetear y agujerear con la mecha calculada; avellanar un poco la entrada.</li>
          <li>Colocar el macho bien perpendicular (controlar con escuadra).</li>
          <li>Girar con presión pareja; cada vuelta o vuelta y media, <b>media vuelta atrás</b> para cortar la viruta.</li>
          <li>Lubricar con aceite (en fundición, en seco).</li>
          <li>Pasar los tres machos en orden. En agujeros ciegos, sacar la viruta seguido para no romper el macho.</li>
        </ol>
        <p className="hint">
          La mecha helicoidal y el cálculo de rpm se vieron en 1er año: cola, cuerpo con dos ranuras, labios y filo transversal; n = 1000 · Vc ÷ (π ·
          d).
        </p>
      </>
    ),
    activities: [
      { id: 't2-ro-1', type: 'num', q: 'Mecha para roscar M10 × 1,5:', answer: 8.5, tolerance: 0.001, unit: 'mm', explain: '10 − 1,5.' },
      { id: 't2-ro-2', type: 'num', q: 'Mecha para roscar M6 × 1:', answer: 5, tolerance: 0, unit: 'mm', explain: '6 − 1.' },
      { id: 't2-ro-3', type: 'num', q: 'Mecha para roscar M12 × 1,75:', answer: 10.25, tolerance: 0.001, unit: 'mm', explain: '12 − 1,75 (se usa 10,2).' },
      { id: 't2-ro-4', type: 'mc', q: '¿Con qué se hace una rosca exterior?', options: ['Con la terraja', 'Con el macho', 'Con la lima', 'Con el granete'], answer: 0, explain: 'El macho hace roscas interiores.' },
      { id: 't2-ro-5', type: 'mc', q: '¿Cuál es el primer macho del juego?', options: ['El de desbaste (1 anillo)', 'El de acabado', 'Cualquiera', 'El intermedio'], answer: 0, explain: 'Desbaste, intermedio y acabado.' },
      { id: 't2-ro-6', type: 'mc', q: '¿Por qué se gira media vuelta atrás al roscar?', options: ['Para cortar y soltar la viruta', 'Para desenroscar', 'Para enfriar', 'Por costumbre'], answer: 0, explain: 'Si la viruta se acumula, el macho se rompe.' },
    ],
  },
  {
    id: 't2-plasticos',
    title: 'Plásticos',
    icon: '🧴',
    summary: 'Qué son, clasificación, códigos de reciclado y cómo se fabrican piezas de plástico.',
    content: (
      <>
        <p>
          Los <b>plásticos</b> son materiales sintéticos o semisintéticos hechos de <b>polímeros</b>. Se moldean con facilidad cuando están
          calientes y se usan en envases, medicina, juguetes, electrodomésticos, autos, construcción y textiles.
        </p>
        <h3>Clasificación</h3>
        <ul>
          <li><b>Termoplásticos</b>: se funden y moldean una y otra vez; se reciclan. PE, PP, PS, PVC.</li>
          <li><b>Termoestables</b>: una vez curados no se pueden volver a fundir (enlaces cruzados). Rígidos y resistentes al calor. Poliuretano, epoxi, baquelita.</li>
          <li><b>Elastómeros</b>: se estiran y vuelven a su forma. Caucho natural, SBR.</li>
          <li><b>De ingeniería</b>: alta resistencia mecánica, térmica o química. Policarbonato, PEEK, acrílico (PMMA).</li>
          <li><b>Bioplásticos</b>: de fuentes renovables (plantas, microorganismos). PLA, PHB, almidón termoplástico.</li>
        </ul>
        <h3>Códigos de reciclado</h3>
        <CodigosDemo />
        <h3>Cómo se fabrican</h3>
        <ul>
          <li>
            <b>Inyección</b>: el plástico se calienta y se inyecta a alta presión en un molde. La máquina tiene unidad de inyección, unidad de cierre y
            unidad de control.
          </li>
          <li><b>Extrusión</b>: se lo empuja por una boquilla y sale con esa sección: perfiles, caños, film, láminas.</li>
          <li><b>Extrusión soplado</b>: un tubo caliente se encierra en un molde y se lo infla con aire: bidones, botellas de leche.</li>
          <li><b>Inyección - estirado - soplado</b>: las botellas de PET.</li>
          <li><b>Moldeo al vacío</b>: una lámina caliente se aspira contra el molde: bandejas, cubeteras.</li>
          <li><b>Termoestables</b>: moldeo por <b>compresión</b> (enchufes, mangos) e impregnación de resinas (cascos de lanchas, paneles).</li>
        </ul>
      </>
    ),
    activities: [
      { id: 't2-pl-1', type: 'mc', q: '¿Qué plásticos se pueden fundir y volver a moldear?', options: ['Los termoplásticos', 'Los termoestables', 'Ninguno', 'Sólo la baquelita'], answer: 0, explain: 'Por eso se reciclan.' },
      { id: 't2-pl-2', type: 'mc', q: 'La baquelita de un enchufe es un…', options: ['Termoestable', 'Termoplástico', 'Elastómero', 'Bioplástico'], answer: 0, explain: 'Se fabrica por compresión.' },
      { id: 't2-pl-3', type: 'num', q: '¿Qué número de reciclado tiene el PET?', answer: 1, tolerance: 0, unit: '', explain: 'Botellas de agua y gaseosa.' },
      { id: 't2-pl-4', type: 'mc', q: '¿Con qué proceso se fabrican los caños de plástico?', options: ['Extrusión', 'Moldeo al vacío', 'Compresión', 'Soplado'], answer: 0, explain: 'Sale continuo con la sección de la boquilla.' },
      { id: 't2-pl-5', type: 'mc', q: '¿Cómo se hace un bidón de lavandina?', options: ['Extrusión soplado', 'Inyección de una pieza maciza', 'Compresión', 'Torneado'], answer: 0, explain: 'Se infla un tubo caliente dentro del molde.' },
      { id: 't2-pl-6', type: 'mc', q: 'El PLA es un…', options: ['Bioplástico', 'Termoestable', 'Elastómero', 'Metal'], answer: 0, explain: 'Viene de fuentes renovables, como el maíz.' },
    ],
  },
  {
    id: 't2-materiales',
    title: 'Materiales, reciclado y economía circular',
    icon: '♻️',
    summary: 'Clasificación de los materiales, vidrio, acero, papel y plástico, y la economía circular.',
    content: (
      <>
        <p>
          Los materiales se clasifican por su <b>origen</b> (naturales, como la madera o la piedra; artificiales, fabricados a partir de naturales, como
          el vidrio o el acero; y sintéticos, creados por el ser humano, como los plásticos) y por su <b>tipo</b>: metálicos, pétreos, cerámicos,
          plásticos, textiles y maderas.
        </p>
        <ul>
          <li><b>Vidrio</b>: arena (sílice), carbonato de sodio y caliza fundidos. Se recicla infinitas veces sin perder calidad.</li>
          <li><b>Acero</b>: se recicla fundiendo chatarra; ahorra mineral y mucha energía. Se separa con imanes.</li>
          <li><b>Papel y cartón</b>: fibras de celulosa. Se pueden reciclar varias veces, pero las fibras se van acortando.</li>
          <li><b>Plástico</b>: se separa por tipo (con los códigos) porque cada uno se recicla distinto.</li>
        </ul>
        <h3>Economía circular</h3>
        <p>
          La <b>economía lineal</b> extrae, fabrica, usa y tira. La <b>circular</b> diseña los productos para que duren, se reparen, se reutilicen y sus
          materiales vuelvan a ser materia prima. Se resume en las <b>3R</b>: <b>reducir</b>, <b>reutilizar</b> y <b>reciclar</b>, en ese orden de
          importancia.
        </p>
        <CircularDemo />
      </>
    ),
    activities: [
      { id: 't2-ma-1', type: 'mc', q: '¿Qué material se puede reciclar infinitas veces sin perder calidad?', options: ['El vidrio', 'El papel', 'El telgopor', 'La madera'], answer: 0, explain: 'El papel pierde largo de fibra en cada ciclo.' },
      { id: 't2-ma-2', type: 'mc', q: 'El plástico es un material…', options: ['Sintético', 'Natural', 'Pétreo', 'Cerámico'], answer: 0, explain: 'Creado por el ser humano.' },
      { id: 't2-ma-3', type: 'mc', q: '¿Cuál de las 3R es la más importante?', options: ['Reducir', 'Reciclar', 'Reutilizar', 'Todas igual'], answer: 0, explain: 'Lo mejor es no generar el residuo.' },
      { id: 't2-ma-4', type: 'mc', q: 'En la economía circular, el producto al final de su vida…', options: ['Vuelve como materia prima', 'Va a la basura', 'Se quema siempre', 'Se entierra'], answer: 0, explain: 'Se cierra el ciclo.' },
      { id: 't2-ma-5', type: 'mc', q: '¿Cómo se separa el acero de otros residuos?', options: ['Con imanes', 'Con agua', 'A mano por el color', 'No se separa'], answer: 0, explain: 'Es ferromagnético.' },
    ],
  },
  {
    id: 't2-energias',
    title: 'Energías renovables',
    icon: '☀️',
    summary: 'Fuentes renovables y no renovables, cómo funciona cada una y sus ventajas.',
    content: (
      <>
        <p>
          Las fuentes <b>no renovables</b> (petróleo, gas, carbón, uranio) se agotan y, salvo la nuclear, emiten gases de efecto invernadero. Las{' '}
          <b>renovables</b> se regeneran naturalmente:
        </p>
        <ul>
          <li><b>Solar fotovoltaica</b>: paneles que convierten la luz en electricidad. <b>Solar térmica</b>: colectores que calientan agua.</li>
          <li><b>Eólica</b>: el viento mueve las palas de un aerogenerador. La Patagonia tiene vientos excelentes.</li>
          <li><b>Hidráulica</b>: el agua de un embalse mueve turbinas.</li>
          <li><b>Biomasa</b>: se aprovechan residuos orgánicos (leña, cáscaras, biogás).</li>
          <li><b>Geotérmica</b>: el calor del interior de la Tierra.</li>
          <li><b>Mareomotriz</b>: el movimiento de las mareas.</li>
        </ul>
        <p>
          Desventajas a tener en cuenta: algunas dependen del clima (el sol y el viento no están siempre), por eso se combinan entre sí o con
          baterías. Además se ahorra energía con equipos eficientes, buena aislación y apagando lo que no se usa.
        </p>
      </>
    ),
    activities: [
      { id: 't2-en-1', type: 'mc', q: '¿Cuál es una fuente renovable?', options: ['El viento', 'El petróleo', 'El gas natural', 'El carbón'], answer: 0, explain: 'Se regenera naturalmente.' },
      { id: 't2-en-2', type: 'mc', q: 'Un panel que convierte la luz en electricidad es…', options: ['Fotovoltaico', 'Térmico', 'Geotérmico', 'Eólico'], answer: 0, explain: 'El térmico calienta agua.' },
      { id: 't2-en-3', type: 'mc', q: 'La energía del calor del interior de la Tierra es…', options: ['Geotérmica', 'Mareomotriz', 'Biomasa', 'Hidráulica'], answer: 0, explain: 'Geo = tierra.' },
      { id: 't2-en-4', type: 'mc', q: '¿Por qué se combinan las renovables con baterías?', options: ['Porque el sol y el viento no están siempre', 'Porque son peligrosas', 'Porque contaminan', 'No se combinan'], answer: 0, explain: 'Dependen del clima.' },
    ],
  },
]
