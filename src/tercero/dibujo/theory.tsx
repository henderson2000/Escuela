// Teoría de Dibujo Técnico, 3er año (apunte "Guía de Dibujo Técnico" de 3er año: vistas, acotación, cortes, roscas, perspectivas y detalles).
import { useState } from 'react'
import { Link } from 'react-router-dom'
import type { Topic } from '../../data/theory'
import { Formula, Slider } from '../../components/ui'
import { useSub } from '../../lib/nav'
import { CorteSvg, RoscaSvg } from './representacion'
import './d3.css'

const fmt = (n: number, d = 2) => Number(n.toFixed(d)).toString().replace('.', ',')

function LabLink({ label }: { label: string }) {
  const sub = useSub()
  return (
    <p>
      <Link to={sub('/representacion')} className="btn primary">
        {label} →
      </Link>
    </p>
  )
}

/* ------------------------------------------------------------------ seis vistas */

export const SEIS: { id: string; letra: string; name: string; pos: string; desde: string; cell: number }[] = [
  { id: 'A', letra: 'A', name: 'Alzado', pos: 'en el centro: es la vista principal', desde: 'de frente', cell: 5 },
  { id: 'B', letra: 'B', name: 'Vista superior (planta)', pos: 'debajo del alzado', desde: 'desde arriba', cell: 9 },
  { id: 'C', letra: 'C', name: 'Vista lateral izquierda', pos: 'a la derecha del alzado', desde: 'desde la izquierda', cell: 6 },
  { id: 'D', letra: 'D', name: 'Vista lateral derecha', pos: 'a la izquierda del alzado', desde: 'desde la derecha', cell: 4 },
  { id: 'E', letra: 'E', name: 'Vista inferior', pos: 'arriba del alzado', desde: 'desde abajo', cell: 1 },
  { id: 'F', letra: 'F', name: 'Vista posterior', pos: 'a la derecha (o a la izquierda) del conjunto', desde: 'desde atrás', cell: 7 },
]

function SeisVistasDemo() {
  const [on, setOn] = useState('B')
  const v = SEIS.find((s) => s.id === on)!
  return (
    <div className="calc">
      <div className="d3-six">
        {Array.from({ length: 12 }, (_, i) => {
          const s = SEIS.find((x) => x.cell === i)
          if (!s) return <span key={i} style={{ border: 'none' }} />
          return (
            <button key={i} type="button" className={`${s.id === on ? 'on' : ''} ${s.id === 'A' ? 'alz' : ''}`} onClick={() => setOn(s.id)}>
              <b>{s.letra}</b>
              <small>{s.name}</small>
            </button>
          )
        })}
      </div>
      <p className="feedback ok">
        <b>
          {v.letra} · {v.name}
        </b>
        : la pieza mirada {v.desde}. Se dibuja {v.pos}.
      </p>
    </div>
  )
}

/* ------------------------------------------------------------------ flecha de cota */

function FlechaDemo() {
  const [alto, setAlto] = useState(1)
  const largo = alto * 4
  const k = 30
  return (
    <div className="calc">
      <Slider label="Alto de la flecha" value={alto} min={0.5} max={2} step={0.25} onChange={setAlto} format={(v) => `${fmt(v)} mm`} />
      <svg viewBox="0 0 300 110" className="d3-svg d2-paper" role="img" aria-label="Proporción de la flecha de cota">
        <line x1={20} x2={280} y1={55} y2={55} className="ln" />
        <path d={`M20,55 l${largo * k},${(-alto * k) / 2} l0,${alto * k} z`} fill="#1f2937" />
        <path d={`M280,55 l${-largo * k},${(-alto * k) / 2} l0,${alto * k} z`} fill="#1f2937" />
        <text x={150} y={48} className="lbl" textAnchor="middle">
          50
        </text>
      </svg>
      <Formula>
        Relación 4 : 1 → alto {fmt(alto)} mm · largo {fmt(largo)} mm · ángulo de la punta ≈ 15°
      </Formula>
    </div>
  )
}

/* ------------------------------------------------------------------ temas */

export const DIBUJO3_TOPICS: Topic[] = [
  {
    id: 'd3-vistas',
    title: 'Las seis vistas',
    icon: '🧊',
    summary: 'Proyección ortogonal, el alzado como vista principal y dónde va cada una de las seis vistas en ISO E.',
    content: (
      <>
        <p>
          La representación ortogonal se obtiene con <b>proyecciones ortogonales paralelas</b>: el resultado son vistas planas ubicadas
          sistemáticamente unas respecto de las otras. Una pieza tiene seis vistas posibles; en general alcanzan tres (alzado, planta y perfil
          izquierdo) y se agregan las otras sólo si hacen falta.
        </p>
        <p>
          El <b>alzado</b> es la vista más importante: la posición y la designación de las demás dependen de él. Se elige la cara que muestra más
          detalles y menos aristas ocultas.
        </p>
        <h3>Disposición ISO E (tocá cada vista)</h3>
        <SeisVistasDemo />
        <h3>Antes de dibujar</h3>
        <ol>
          <li>Estudiar las dimensiones generales del objeto para ver si entra en la hoja (A4 o A3).</li>
          <li>Definir la escala de trabajo.</li>
          <li>Ubicar el centro de la hoja.</li>
          <li>Con un espacio no menor a 20 mm entre vista y vista, calcular el centro del dibujo.</li>
          <li>Empezar por el alzado: las demás vistas se proyectan desde él.</li>
        </ol>
      </>
    ),
    activities: [
      { id: 'd3-vi-1', type: 'mc', q: '¿Dónde va la vista superior (planta) en ISO E?', options: ['Debajo del alzado', 'Arriba del alzado', 'A la derecha', 'A la izquierda'], answer: 0, explain: 'En el método europeo cada vista va del lado opuesto al que se mira.' },
      { id: 'd3-vi-2', type: 'mc', q: '¿Dónde va la vista lateral derecha?', options: ['A la izquierda del alzado', 'A la derecha del alzado', 'Debajo', 'Arriba'], answer: 0, explain: 'Mirando desde la derecha, se dibuja a la izquierda.' },
      { id: 'd3-vi-3', type: 'mc', q: '¿Dónde va la vista inferior?', options: ['Arriba del alzado', 'Debajo del alzado', 'A la derecha', 'No se dibuja nunca'], answer: 0, explain: 'Es la opuesta a la planta.' },
      { id: 'd3-vi-4', type: 'num', q: '¿Cuántas vistas tiene una pieza en total?', answer: 6, tolerance: 0, unit: 'vistas', explain: 'Alzado, superior, inferior, las dos laterales y la posterior.' },
      { id: 'd3-vi-5', type: 'num', q: '¿Cuál es el espacio mínimo entre vistas que pide el apunte?', answer: 20, tolerance: 0, unit: 'mm', explain: 'No menos de 20 mm entre vista y vista.' },
    ],
  },
  {
    id: 'd3-cortes',
    title: 'Cortes y rayados',
    icon: '✂️',
    summary: 'Para qué sirve un corte, cómo se indica el plano y las reglas del rayado.',
    content: (
      <>
        <p>
          Un <b>corte</b> es el artificio por el cual eliminamos ficticiamente la parte de la pieza más cercana al observador, para que el interior
          se vea y se pueda acotar con claridad. Las aristas interiores pasan a dibujarse con el mismo espesor que las visibles y la superficie
          tocada por el plano se <b>raya</b>. La <b>sección</b> es la intersección del plano de corte con la pieza.
        </p>
        <CorteSvg tipo="total" />
        <h3>Indicación del corte</h3>
        <ul>
          <li>El recorrido del plano se marca con línea de <b>trazo y punto fina</b>, con trazos <b>gruesos</b> en los extremos y en los cambios de dirección.</li>
          <li>En los extremos van dos <b>letras mayúsculas</b> (A-A o A-B) y dos <b>flechas</b> que indican el sentido de observación.</li>
          <li>Sobre la vista cortada se escriben las letras del corte ("Corte A-A").</li>
          <li>Se puede cortar con un plano único, con planos paralelos, sucesivos o concurrentes (uno se gira antes de abatir).</li>
        </ul>
        <h3>Reglas del rayado</h3>
        <ol>
          <li>Líneas paralelas, con el trazo más fino de la serie.</li>
          <li>Inclinadas a <b>45°</b> respecto de los ejes de simetría o del contorno principal.</li>
          <li>Separación según el tamaño de la pieza, pero <b>nunca menor a 0,7 mm ni mayor a 3 mm</b>.</li>
          <li>En piezas grandes se puede rayar sólo una franja que siga el contorno.</li>
          <li>En conjuntos, cada pieza con otra inclinación (o, si no se puede, otra separación).</li>
          <li>Las superficies delgadas no se rayan: se <b>ennegrecen</b>.</li>
          <li>Evitar cotas sobre lo rayado; si hace falta, el rayado se interrumpe en la cifra (no en flechas ni líneas de cota).</li>
          <li>No se dibujan aristas ocultas sobre las superficies rayadas.</li>
        </ol>
        <LabLink label="Probar cortes y rayados" />
      </>
    ),
    activities: [
      { id: 'd3-co-1', type: 'num', q: '¿A cuántos grados va el rayado de un corte?', answer: 45, tolerance: 0, unit: '°', explain: 'Respecto de los ejes de simetría o del contorno principal.' },
      { id: 'd3-co-2', type: 'num', q: 'Separación mínima entre líneas de rayado:', answer: 0.7, tolerance: 0.001, unit: 'mm', explain: 'Y como máximo 3 mm.' },
      { id: 'd3-co-3', type: 'mc', q: '¿Cómo se representa una superficie cortada muy delgada?', options: ['Ennegrecida', 'Con rayado doble', 'Sin rayar ni pintar', 'Con trazos'], answer: 0, explain: 'No entra un rayado: se pinta.' },
      { id: 'd3-co-4', type: 'mc', q: '¿Se dibujan aristas ocultas sobre una superficie rayada?', options: ['No, salvo que sea inevitable', 'Sí, siempre', 'Sólo en medio corte', 'Sólo en conjuntos'], answer: 0, explain: 'El corte se hace justamente para no necesitarlas.' },
      { id: 'd3-co-5', type: 'mc', q: '¿Con qué línea se indica el recorrido del plano de corte?', options: ['Trazo y punto fina, gruesa en los extremos', 'Continua gruesa', 'De trazos', 'A mano alzada'], answer: 0, explain: 'Con letras y flechas en los extremos.' },
      { id: 'd3-co-6', type: 'mc', q: 'En un conjunto cortado, dos piezas vecinas se distinguen…', options: ['Cambiando la inclinación del rayado', 'Pintándolas de colores', 'Con el mismo rayado', 'Con líneas ocultas'], answer: 0, explain: 'Si no alcanza, se cambia la separación.' },
    ],
  },
  {
    id: 'd3-roscas',
    title: 'Representación de roscas',
    icon: '🔩',
    summary: 'Rosca macho y hembra: cresta con línea gruesa, raíz con línea fina y el arco de 3/4.',
    content: (
      <>
        <p>
          Las roscas se dibujan de forma <b>convencional</b> (UNE 1-108-83), sin dibujar los filetes, cualquiera sea el tipo de rosca. La
          representación detallada de los filetes casi no se usa.
        </p>
        <ul>
          <li>Las <b>crestas</b> de los filetes se dibujan con <b>línea llena gruesa</b>.</li>
          <li>El <b>fondo (raíz)</b> se dibuja con <b>línea fina continua</b>, separada de la gruesa aproximadamente la altura del filete (nunca menos de 0,7 mm).</li>
          <li>En la vista según el eje, la raíz es una <b>circunferencia incompleta</b> (unas tres cuartas partes) con línea fina.</li>
          <li>En los cortes, el rayado llega hasta la línea gruesa (la cresta), atravesando la línea fina.</li>
          <li>El fin de la rosca se marca con una línea gruesa.</li>
          <li>Se acota con <b>M</b> y el diámetro nominal: M10, o M10 × 1,25 si el paso es fino.</li>
        </ul>
        <h3>Rosca macho (bulón)</h3>
        <p>La cresta está afuera (Ø nominal, línea gruesa) y la raíz adentro (línea fina).</p>
        <RoscaSvg tipo="macho" />
        <h3>Rosca hembra (agujero roscado)</h3>
        <p>Al revés: la cresta está adentro (línea gruesa) y la raíz afuera (Ø nominal, línea fina).</p>
        <RoscaSvg tipo="hembra" />
        <LabLink label="Comparar roscas macho y hembra" />
      </>
    ),
    activities: [
      { id: 'd3-ro-1', type: 'mc', q: '¿Con qué línea se dibuja la cresta de la rosca?', options: ['Llena gruesa', 'Fina continua', 'De trazos', 'Trazo y punto'], answer: 0, explain: 'La raíz va con línea fina.' },
      { id: 'd3-ro-2', type: 'mc', q: 'En la vista según el eje, la raíz se dibuja como…', options: ['Un arco fino de unos 3/4 de vuelta', 'Una circunferencia gruesa completa', 'Un hexágono', 'No se dibuja'], answer: 0, explain: 'Así se distingue de la cresta.' },
      { id: 'd3-ro-3', type: 'mc', q: 'En una rosca hembra, la línea gruesa es…', options: ['La interior (cresta)', 'La exterior (Ø nominal)', 'El eje', 'La del chaflán'], answer: 0, explain: 'En la hembra la cresta está adentro.' },
      { id: 'd3-ro-4', type: 'mc', q: 'En un agujero roscado cortado, ¿hasta dónde llega el rayado?', options: ['Hasta la línea gruesa (cresta)', 'Hasta la línea fina', 'No se raya', 'Hasta el eje'], answer: 0, explain: 'El rayado cruza la línea fina.' },
      { id: 'd3-ro-5', type: 'num', q: 'Separación mínima entre la línea gruesa y la fina de una rosca:', answer: 0.7, tolerance: 0.001, unit: 'mm', explain: 'O dos veces el grosor del trazo grueso.' },
    ],
  },
  {
    id: 'd3-acotacion',
    title: 'Acotación (normas)',
    icon: '📏',
    summary: 'Líneas de cota y auxiliares, flechas, cifras y símbolos: las reglas del apunte de 3ro.',
    content: (
      <>
        <p>
          El plano debe tener <b>todas las medidas necesarias y suficientes</b> para fabricar la pieza sin medir sobre el dibujo. Intervienen
          líneas de cota, flechas, líneas auxiliares, cotas (cifras) y símbolos.
        </p>
        <h3>Líneas de cota</h3>
        <ul>
          <li>Línea fina continua terminada en flecha, paralela a la arista que se acota.</li>
          <li>No coinciden con aristas ni ejes, ni son su continuación. No se cruzan entre sí ni con otras líneas.</li>
          <li>Separación mínima de 5 mm con la arista de la pieza.</li>
          <li>En serie (cadena) van alineadas; en paralelo, las mayores más lejos y las menores más cerca.</li>
        </ul>
        <h3>Líneas auxiliares</h3>
        <p>Continuas finas, perpendiculares a la línea de cota, y la superan en 2 a 3 mm. Pueden cruzarse, aunque conviene evitarlo.</p>
        <h3>Flechas</h3>
        <FlechaDemo />
        <p>
          Todas iguales. Si quedan muy juntas se sacan afuera de las auxiliares; si tampoco entran, se reemplazan por un punto y la cifra se saca
          con una línea de referencia.
        </p>
        <h3>Cotas (cifras)</h3>
        <ol>
          <li>Una cota se indica una sola vez, en la vista que mejor muestra el elemento.</li>
          <li>Todas en las mismas unidades (mm), centradas y paralelas a la línea de cota.</li>
          <li>Se leen en la posición normal o mirando desde la derecha; preferiblemente fuera de la pieza.</li>
          <li>No cambian al cambiar la escala: indican siempre la medida real.</li>
          <li>Evitar cotas que se obtengan sumando o restando otras.</li>
        </ol>
        <h3>Símbolos</h3>
        <ul>
          <li><b>R</b>: arcos de hasta 180°; a la izquierda de la cifra y con una sola flecha.</li>
          <li><b>Ø</b>: arcos mayores de 180° y circunferencias; a la izquierda de la cifra, con dos flechas.</li>
          <li>Los ejes de simetría nunca cortan la cifra: la cota va a la derecha del eje y el signo a la izquierda.</li>
        </ul>
      </>
    ),
    activities: [
      { id: 'd3-ac-1', type: 'num', q: 'Una flecha de cota de 1 mm de alto, ¿cuánto mide de largo?', answer: 4, tolerance: 0, unit: 'mm', explain: 'Relación 4 : 1.' },
      { id: 'd3-ac-2', type: 'num', q: '¿Qué ángulo forman los lados iguales de la punta de la flecha?', answer: 15, tolerance: 0, unit: '°', explain: 'Triángulo isósceles de 15°.' },
      { id: 'd3-ac-3', type: 'num', q: '¿Cuánto superan las líneas auxiliares a la línea de cota? (máximo)', answer: 3, tolerance: 0, unit: 'mm', explain: 'Entre 2 y 3 mm.' },
      { id: 'd3-ac-4', type: 'num', q: 'Separación mínima entre la línea de cota y la arista:', answer: 5, tolerance: 0, unit: 'mm', explain: 'Según el apunte.' },
      { id: 'd3-ac-5', type: 'mc', q: 'Un arco de 120° se acota con…', options: ['R', 'Ø', 'M', '□'], answer: 0, explain: 'R para arcos de hasta 180°.' },
      { id: 'd3-ac-6', type: 'mc', q: 'En acotación en paralelo, las cotas más grandes van…', options: ['Más lejos de la pieza', 'Más cerca', 'Adentro', 'Da igual'], answer: 0, explain: 'Así las líneas no se cruzan.' },
      { id: 'd3-ac-7', type: 'mc', q: 'Dibujo a escala 2:1 de una pieza de 30 mm: ¿qué cota se escribe?', options: ['30', '60', '15', '30 × 2'], answer: 0, explain: 'La cota siempre indica la medida real.' },
    ],
  },
  {
    id: 'd3-perspectivas',
    title: 'Perspectivas',
    icon: '📦',
    summary: 'Perspectiva axonométrica: isométrica (30°) y caballera (45°), y cómo se pasa de las vistas a la perspectiva.',
    content: (
      <>
        <p>
          La <b>perspectiva axonométrica</b> representa un volumen en un plano mediante proyección paralela, referida a tres ejes ortogonales (X, Y,
          Z), de modo que conserve sus proporciones. Las aristas paralelas a un eje se dibujan paralelas a ese eje.
        </p>
        <h3>Isométrica</h3>
        <p>
          Los ejes X e Y forman <b>30°</b> con la horizontal (escuadra de 30°-60°) y Z es vertical. Las medidas van en <b>verdadera magnitud</b> sobre
          los tres ejes.
        </p>
        <h3>Caballera (oblicua)</h3>
        <p>
          La cara del frente se dibuja en <b>verdadera magnitud</b> y la profundidad va a <b>45°</b> (escuadra de 45°). Para que no se vea alargada, la
          profundidad suele <b>reducirse</b> (por ejemplo a la mitad).
        </p>
        <Formula>Profundidad dibujada = profundidad real × coeficiente de reducción (ej.: 40 × 0,5 = 20 mm)</Formula>
        <h3>De las vistas a la perspectiva</h3>
        <ol>
          <li>Dibujar los ejes y la caja que envuelve la pieza (largo × ancho × alto).</li>
          <li>Pasar las medidas desde las vistas, siempre sobre líneas paralelas a los ejes.</li>
          <li>Recortar los volúmenes que faltan y repasar las aristas visibles (no se dibujan ocultas).</li>
        </ol>
        <LabLink label="Ver una pieza en isométrica y en caballera" />
      </>
    ),
    activities: [
      { id: 'd3-pe-1', type: 'num', q: 'En isométrica, ¿qué ángulo forman los ejes X e Y con la horizontal?', answer: 30, tolerance: 0, unit: '°', explain: 'Se trazan con la escuadra de 30°-60°.' },
      { id: 'd3-pe-2', type: 'num', q: 'En caballera, ¿a cuántos grados va la profundidad?', answer: 45, tolerance: 0, unit: '°', explain: 'Con la escuadra de 45°.' },
      { id: 'd3-pe-3', type: 'num', q: 'Caballera reducida a la mitad: una profundidad de 60 mm se dibuja de…', answer: 30, tolerance: 0, unit: 'mm', explain: '60 × 0,5.' },
      { id: 'd3-pe-4', type: 'mc', q: '¿En qué perspectiva el frente se ve en verdadera forma?', options: ['Caballera', 'Isométrica', 'En las dos', 'En ninguna'], answer: 0, explain: 'En la isométrica todas las caras se ven deformadas.' },
      { id: 'd3-pe-5', type: 'mc', q: 'En la perspectiva, ¿se dibujan las aristas ocultas?', options: ['No', 'Sí, con trazos', 'Sólo en isométrica', 'Sólo las del frente'], answer: 0, explain: 'Se dibuja sólo lo que se ve.' },
    ],
  },
  {
    id: 'd3-detalles',
    title: 'Detalles',
    icon: '🔍',
    summary: 'Vistas parciales y vistas de detalle ampliadas: cómo se indican.',
    content: (
      <>
        <p>Cuando una parte de la pieza no queda bien definida con las vistas normales, se dibuja un <b>detalle</b>:</p>
        <ul>
          <li>
            <b>Vista parcial</b>: se dibuja sólo esa parte, vista desde la dirección que la muestra mejor. Se limita con una <b>línea fina a mano
            alzada</b>; la dirección se marca con una flecha y una letra mayúscula, que se repite sobre la vista.
          </li>
          <li>
            <b>Detalle ampliado</b>: cuando el problema es que el detalle es muy chico. La zona se encierra con un <b>círculo de línea fina</b> y una
            letra; la vista ampliada lleva la letra y la escala usada (por ejemplo "Detalle B · 5:1").
          </li>
        </ul>
        <p className="hint">Las cotas del detalle ampliado siguen siendo las medidas reales de la pieza, aunque esté dibujado más grande.</p>
      </>
    ),
    activities: [
      { id: 'd3-de-1', type: 'mc', q: '¿Cómo se marca la zona que se va a ampliar?', options: ['Con un círculo de línea fina y una letra', 'Pintándola', 'Con una flecha gruesa', 'Con trazo y punto'], answer: 0, explain: 'La vista ampliada lleva la misma letra.' },
      { id: 'd3-de-2', type: 'mc', q: '¿Qué se escribe junto a la vista ampliada?', options: ['La letra y la escala', 'Sólo la fecha', 'El nombre del alumno', 'Nada'], answer: 0, explain: 'Por ejemplo "Detalle B · 5:1".' },
      { id: 'd3-de-3', type: 'mc', q: 'Una vista parcial se limita con…', options: ['Línea fina a mano alzada', 'Línea gruesa', 'Trazos', 'Un rectángulo'], answer: 0, explain: 'Es la línea de rotura.' },
    ],
  },
]
