// Análisis de objetos, 3er año: recorrer los tipos de análisis con un objeto concreto, con preguntas guía y una respuesta modelo.
import { useState } from 'react'
import { Segmented } from '../../components/ui'
import './t3.css'

export const ANALISIS: { id: string; name: string; icon: string; pregunta: string; guia: string[] }[] = [
  { id: 'morfologico', name: 'Morfológico', icon: '📐', pregunta: '¿Qué forma tiene?', guia: ['Forma general y partes', 'Medidas, peso y color', 'Dibujo o boceto del objeto'] },
  { id: 'estructural', name: 'Estructural', icon: '🧩', pregunta: '¿Cuáles son sus partes y cómo se unen?', guia: ['Lista de piezas', 'Cómo se ensamblan (tornillos, encastres, pegamento)', 'Despiece'] },
  { id: 'funcional', name: 'Funcional', icon: '🎯', pregunta: '¿Para qué sirve?', guia: ['Función principal', 'Funciones secundarias', 'Quién lo usa y dónde'] },
  { id: 'funcionamiento', name: 'De funcionamiento', icon: '⚙️', pregunta: '¿Cómo funciona?', guia: ['Qué hace cada parte', 'Qué energía usa', 'Secuencia de uso'] },
  { id: 'tecnologico', name: 'Tecnológico', icon: '🏭', pregunta: '¿De qué está hecho y cómo se fabricó?', guia: ['Materiales de cada parte', 'Procesos de fabricación', 'Herramientas y máquinas'] },
  { id: 'economico', name: 'Económico', icon: '💲', pregunta: '¿Cuánto cuesta y por qué?', guia: ['Precio y costo de fabricación', 'Vida útil', 'Comparación con otros parecidos'] },
  { id: 'comparativo', name: 'Comparativo', icon: '⚖️', pregunta: '¿En qué se diferencia de otros que cumplen la misma función?', guia: ['Otros objetos con la misma función', 'Ventajas y desventajas', '¿Cuál conviene y para quién?'] },
  { id: 'historico', name: 'Histórico y del entorno', icon: '🕰️', pregunta: '¿Cómo cambió y qué impacto tiene?', guia: ['Antecesores del objeto', 'Qué necesidad resolvió', 'Impacto en el ambiente y qué pasa al desecharlo'] },
]

type Resp = Record<string, string>

export const OBJETOS: { id: string; name: string; icon: string; resp: Resp }[] = [
  {
    id: 'sacapuntas',
    name: 'Sacapuntas de metal',
    icon: '✏️',
    resp: {
      morfologico: 'Prisma pequeño (unos 25 × 15 × 10 mm) con un agujero cónico y una cuchilla atornillada. Pesa pocos gramos.',
      estructural: 'Dos piezas: el cuerpo y la cuchilla, unidas con un tornillo pequeño.',
      funcional: 'Sacar punta a lápices. Lo usan estudiantes, dibujantes y oficinistas.',
      funcionamiento: 'Al girar el lápiz dentro del cono, la cuchilla corta una viruta de madera y grafito. Usa la energía de la mano.',
      tecnologico: 'Cuerpo de aleación de magnesio o aluminio fundida a presión y mecanizada; cuchilla de acero templado; tornillo de acero.',
      economico: 'Muy barato porque se fabrica en serie. Dura años si la cuchilla no se desafila.',
      comparativo: 'Frente al de plástico es más durable; frente al eléctrico es más barato y no usa energía, pero es más lento.',
      historico: 'Antes se afilaba con cortaplumas. Hoy conviene separar el metal al desecharlo para reciclarlo.',
    },
  },
  {
    id: 'abrochadora',
    name: 'Abrochadora',
    icon: '📎',
    resp: {
      morfologico: 'Forma alargada de unos 15 cm, con una base y un brazo articulado.',
      estructural: 'Base con yunque, brazo, cargador de broches, resorte empujador, émbolo y perno de la bisagra.',
      funcional: 'Unir hojas de papel con un broche.',
      funcionamiento: 'Al apretar, el émbolo empuja un broche que atraviesa el papel; el yunque lo dobla. El resorte hace avanzar el siguiente broche.',
      tecnologico: 'Chapa de acero estampada y plegada, resortes de alambre de acero, base de plástico inyectado.',
      economico: 'Precio medio; los broches son el consumible.',
      comparativo: 'Frente al clip es más firme y no se suelta; frente al anillado, más rápido pero para pocas hojas.',
      historico: 'Surgió a fines del siglo XIX. Hoy muchas son de plástico y metal: hay que separarlos para reciclar.',
    },
  },
  {
    id: 'linterna',
    name: 'Linterna LED',
    icon: '🔦',
    resp: {
      morfologico: 'Cilindro de unos 12 cm con un cabezal más ancho y un botón.',
      estructural: 'Carcasa, tapa, pilas, resorte de contacto, interruptor, placa con LED, reflector y lente.',
      funcional: 'Iluminar donde no hay luz o hay un corte.',
      funcionamiento: 'Las pilas transforman energía química en eléctrica; el interruptor cierra el circuito y el LED la transforma en luz. El reflector concentra el haz.',
      tecnologico: 'Carcasa de aluminio extruido o plástico inyectado; lente de policarbonato; placa electrónica con componentes soldados.',
      economico: 'Barata; el costo de uso son las pilas (las recargables ahorran a largo plazo).',
      comparativo: 'Frente a la de lámpara incandescente gasta mucho menos y dura más; frente a la del celular, ilumina más y no gasta la batería del teléfono.',
      historico: 'Pasó de lámparas incandescentes a LED. Las pilas usadas son residuos peligrosos: van a puntos de recolección.',
    },
  },
  {
    id: 'broche',
    name: 'Broche de ropa',
    icon: '🧺',
    resp: {
      morfologico: 'Dos patas alargadas de unos 7 cm, con una muesca para sujetar la ropa.',
      estructural: 'Dos patas iguales y un resorte de alambre que hace de eje.',
      funcional: 'Sujetar la ropa a la soga mientras se seca.',
      funcionamiento: 'Es una palanca: al apretar un extremo se abre el otro; el resorte la vuelve a cerrar.',
      tecnologico: 'Patas de madera cortada y lijada o de plástico inyectado; resorte de alambre de acero galvanizado.',
      economico: 'Muy barato; se compra por docena.',
      comparativo: 'El de madera se puede compostar pero se mancha con la humedad; el de plástico dura menos al sol (se pone quebradizo).',
      historico: 'Antes era de una pieza de madera ranurada. Hoy al desecharlo conviene separar el resorte.',
    },
  },
  {
    id: 'birome',
    name: 'Birome',
    icon: '🖊️',
    resp: {
      morfologico: 'Cilindro hexagonal de unos 15 cm y 8 mm de diámetro, con tapa y capuchón.',
      estructural: 'Cuerpo, tapón, capuchón y cartucho con tinta y punta de bolilla.',
      funcional: 'Escribir con tinta.',
      funcionamiento: 'La bolilla gira al deslizarse sobre el papel y va dejando tinta del depósito.',
      tecnologico: 'Cuerpo de poliestireno transparente inyectado; punta de latón con bolilla de carburo de tungsteno.',
      economico: 'Muy barata gracias a la producción en serie de millones de unidades.',
      comparativo: 'Frente a la pluma no mancha ni hay que recargarla; frente al lápiz no se borra.',
      historico: 'La patentó en Argentina László Bíró en 1943. Se descartan millones por año: conviene usar las recargables.',
    },
  },
]

export function AnalisisPage() {
  const [oid, setOid] = useState(OBJETOS[0].id)
  const [aid, setAid] = useState(ANALISIS[0].id)
  const [show, setShow] = useState(false)
  const obj = OBJETOS.find((o) => o.id === oid)!
  const a = ANALISIS.find((x) => x.id === aid)!
  const i = ANALISIS.indexOf(a)
  const go = (d: number) => {
    setAid(ANALISIS[(i + d + ANALISIS.length) % ANALISIS.length].id)
    setShow(false)
  }
  return (
    <div className="page">
      <h1>
        Análisis de <span className="accent">objetos</span>
      </h1>
      <p className="lead">
        Elegí un objeto y recorrelo con cada tipo de análisis. Primero pensá tu respuesta con las preguntas guía y después mirá un ejemplo.
      </p>
      <div className="t3-objs">
        {OBJETOS.map((o) => (
          <button key={o.id} type="button" className={o.id === oid ? 'on' : ''} onClick={() => (setOid(o.id), setShow(false))}>
            <span>{o.icon}</span>
            {o.name}
          </button>
        ))}
      </div>
      <Segmented<string> value={aid} onChange={(v) => (setAid(v), setShow(false))} options={ANALISIS.map((x) => ({ value: x.id, label: `${x.icon} ${x.name}` }))} />
      <div className="card t3-an">
        <p className="t3-step">
          Análisis {i + 1} de {ANALISIS.length} · {obj.icon} {obj.name}
        </p>
        <h2>
          {a.icon} {a.name}: {a.pregunta}
        </h2>
        <ul>
          {a.guia.map((g) => (
            <li key={g}>{g}</li>
          ))}
        </ul>
        {show ? (
          <p className="feedback ok">{obj.resp[a.id]}</p>
        ) : (
          <button type="button" className="btn primary" onClick={() => setShow(true)}>
            Ver un ejemplo de respuesta
          </button>
        )}
        <div className="row" style={{ marginTop: 12 }}>
          <button type="button" className="btn" onClick={() => go(-1)}>
            ← Anterior
          </button>
          <button type="button" className="btn" onClick={() => go(1)}>
            Siguiente →
          </button>
        </div>
      </div>
      <p className="hint">Para el trabajo práctico: elegí otro objeto con tu grupo y respondé las mismas preguntas; después lo exponen oralmente.</p>
    </div>
  )
}
