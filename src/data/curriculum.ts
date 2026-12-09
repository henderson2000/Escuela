// Estructura de la plataforma: año → rotación (taller) → contenido. Además, cada año tiene materias de todo el año.
// Para habilitar el contenido de un taller en un año, se pone `ready: true` en esa rotación
// y se le arman sus páginas (ver SubjectLayout en src/pages/Structure.tsx).

export interface Subject {
  id: string
  name: string
  icon: string
}

export interface Rotation {
  n: number
  /** taller de esta rotación (null = todavía sin asignar) */
  subject: string | null
  /** el taller ya tiene contenido cargado para este año */
  ready?: boolean
  /** descripción que se ve en la tarjeta cuando hay contenido */
  desc?: string
}

export interface Year {
  id: string
  short: string
  name: string
  rotations: Rotation[]
  /** materias de todo el año (no rotan): Dibujo Técnico, Educación Tecnológica */
  materias?: Rotation[]
}

export const SUBJECTS: Record<string, Subject> = {
  electronica: { id: 'electronica', name: 'Electrónica', icon: '⚡' },
  computacion: { id: 'computacion', name: 'Computación', icon: '💻' },
  electricidad: { id: 'electricidad', name: 'Electricidad', icon: '🔌' },
  torno: { id: 'torno', name: 'Torno', icon: '⚙️' },
  hojalateria: { id: 'hojalateria', name: 'Hojalatería', icon: '🔨' },
  ajuste: { id: 'ajuste', name: 'Ajuste', icon: '🔧' },
  soldadura: { id: 'soldadura', name: 'Soldadura', icon: '🔥' },
  dibujo: { id: 'dibujo', name: 'Dibujo Técnico', icon: '📐' },
  tecnologia: { id: 'tecnologia', name: 'Educación Tecnológica', icon: '🧰' },
}


export const YEARS: Year[] = [
  {
    id: '1',
    short: '1ro',
    name: '1er año',
    rotations: [
      { n: 1, subject: 'electricidad', ready: true, desc: 'Instalaciones eléctricas básicas: átomo, materiales, cables, ley de Ohm y circuitos en 3D.' },
      { n: 2, subject: 'computacion', ready: true, desc: 'La computadora por dentro, sistema binario, redes y programación con bloques.' },
      { n: 3, subject: 'hojalateria', ready: true, desc: 'Chapas, herramientas y los proyectos del taller (caja, tapa y budinera) plegándose en 3D.' },
      { n: 4, subject: 'ajuste', ready: true, desc: 'Limado: la lima y sus tipos, la técnica correcta y el martillo de peña paso a paso.' },
    ],
    materias: [
      { n: 1, subject: 'dibujo', ready: true, desc: 'Letra técnica, normas, instrumentos, geometría aplicada y croquizado. Las láminas 1 a 6 paso a paso.' },
      { n: 2, subject: 'tecnologia', ready: true, desc: 'Banco del ajustador, trazado, taladrado, aserrado, medición (mm y pulgadas, calibre) y materiales.' },
    ],
  },
  {
    id: '2',
    short: '2do',
    name: '2do año',
    rotations: [
      { n: 1, subject: 'electronica', ready: true, desc: 'Soldadura con estaño, simulador del punto de soldadura, fabricación de circuitos impresos, componentes y fuente de alimentación con osciloscopio.' },
      { n: 2, subject: 'computacion', ready: true, desc: 'Von Neumann, redes, imagen digital, algoritmos y pseudocódigo con un intérprete que corrige solo.' },
      { n: 3, subject: 'electricidad', ready: true, desc: 'Instalaciones domiciliarias: protecciones, esquemas, los circuitos del taller en 3D y cálculo de circuitos.' },
      { n: 4, subject: 'soldadura', ready: true, desc: 'Soldadura por arco con electrodo revestido: seguridad, equipo, técnica y un simulador del cordón.' },
    ],
    materias: [
      { n: 1, subject: 'dibujo', ready: true, desc: 'Vistas ISO E con un armador de piezas, centrado de vistas, escalas y acotación. Formatos A4 y A3 y el rótulo.' },
      { n: 2, subject: 'tecnologia', ready: true, desc: 'Micrómetro y goniómetro (simuladores), tolerancias, roscado a mano, plásticos, reciclado y energías renovables.' },
    ],
  },
  {
    id: '3',
    short: '3ro',
    name: '3er año',
    rotations: [
      { n: 1, subject: 'electronica', ready: true, desc: 'Componentes en 3D, Arduino, teoría, actividades y juegos.' },
      { n: 2, subject: 'computacion', ready: true, desc: 'HTML y JavaScript básico con editor, vista previa en vivo y corrección automática.' },
      { n: 3, subject: 'electricidad', ready: true, desc: 'Automatización con LOGO!: simulador, guía de ejercicios, teoría y juegos.' },
      { n: 4, subject: 'torno', ready: true, desc: 'Torno paralelo en 3D, accesorios y herramientas, teoría del apunte, guía de cálculos y juegos.' },
    ],
    materias: [
      { n: 1, subject: 'dibujo', ready: true, desc: 'Las seis vistas, cortes y rayados, roscas, acotación, perspectivas isométrica y caballera, y detalles.' },
      { n: 2, subject: 'tecnologia', ready: true, desc: 'El hombre y el ambiente, análisis de objetos, creatividad, dibujo 3D y prototipado, y el proyecto tecnológico.' },
    ],
  },
]

export const getYear = (id?: string) => YEARS.find((y) => y.id === id)

/** La rotación de un taller en un año (undefined si ese año no tiene ese taller). */
export const getRotation = (yearId?: string, subjectId?: string) => {
  const y = getYear(yearId)
  return y?.rotations.find((r) => r.subject === subjectId) ?? y?.materias?.find((r) => r.subject === subjectId)
}

/** ¿Es una materia del año (y no un taller de rotación)? */
export const isMateria = (yearId?: string, subjectId?: string) => !!getYear(yearId)?.materias?.some((r) => r.subject === subjectId)
