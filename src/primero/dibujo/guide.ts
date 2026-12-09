// Guía de Dibujo Técnico, 1er año: las láminas, la caligrafía y la geometría, con autocorrección.
import type { GuideSection } from '../../lib/subject'

export const DIBUJO1_GUIDE: GuideSection[] = [
  {
    id: 'd1g-materiales',
    title: 'Materiales e instrumentos',
    intro: 'Lo que hay que traer a cada clase y cómo se usa.',
    activities: [
      { id: 'd1g-1', type: 'mc', q: '¿Qué lápices pide la lista de materiales?', options: ['HB y 2B', '6H y 9H', 'Sólo lapicera', '8B y 6B'], answer: 0, explain: 'Más una goma blanca, hojas A4 cuadriculadas y lisas, regla de 30 cm y escuadras.' },
      { id: 'd1g-2', type: 'mc', q: '¿Qué escuadras se usan?', options: ['45° × 45° y 30° × 60°', 'Sólo la de 45°', '15° y 75°', 'Ninguna: se usa transportador'], answer: 0, explain: 'Combinadas dan además 15° y 75°.' },
      { id: 'd1g-3', type: 'num', q: '¿Cuántos centímetros tiene que medir la regla rígida?', answer: 30, tolerance: 0, unit: 'cm', explain: 'Regla de 300 mm.' },
      { id: 'd1g-4', type: 'mc', q: 'Para guardar las láminas sin arrugarlas se usan…', options: ['Folios transparentes', 'Una bolsa', 'Se doblan en cuatro', 'Nada'], answer: 0, explain: 'Una lámina arrugada o sucia pierde puntos.' },
    ],
  },
  {
    id: 'd1g-l1',
    title: 'Lámina N°1: recuadro y rótulo',
    intro: 'Las medidas del recuadro se repiten en todas las láminas.',
    activities: [
      { id: 'd1g-l1-1', type: 'num', q: '¿A cuántos mm del borde izquierdo va la paralela?', answer: 25, tolerance: 0, unit: 'mm', explain: 'Es el margen para encarpetar.' },
      { id: 'd1g-l1-2', type: 'num', q: '¿A cuántos mm de los bordes superior y derecho?', answer: 10, tolerance: 0, unit: 'mm', explain: 'Son 10 mm.' },
      { id: 'd1g-l1-3', type: 'num', q: 'El rótulo queda entre dos paralelas al borde inferior: a 10 mm y a… ¿cuántos mm?', answer: 22, tolerance: 0, unit: 'mm', explain: 'El rótulo mide 12 mm de alto.' },
      { id: 'd1g-l1-4', type: 'num', q: 'La hoja A4 mide 210 mm de ancho. ¿Cuánto mide de ancho el recuadro? (210 − 25 − 10)', answer: 175, tolerance: 0, unit: 'mm', explain: 'Son 175 mm.' },
      { id: 'd1g-l1-5', type: 'num', q: 'La hoja mide 297 mm de alto. ¿Cuánto mide de alto el área de dibujo? (297 − 10 − 22)', answer: 265, tolerance: 0, unit: 'mm', explain: 'Son 265 mm.' },
      { id: 'd1g-l1-6', type: 'mc', q: '¿Con qué letra se completa el rótulo?', options: ['Con letra técnica normalizada', 'En cursiva', 'Con imprenta común de cualquier tamaño', 'No se completa'], answer: 0, explain: 'Está en el apunte de la materia y en las láminas paso a paso.' },
    ],
  },
  {
    id: 'd1g-l2-4',
    title: 'Láminas N°2, 3 y 4: rayados con escuadras',
    intro: 'Seis cuadrados de 70 mm rellenos con líneas finas cada 5 mm.',
    activities: [
      { id: 'd1g-l2-1', type: 'num', q: '¿Cuántos mm mide de lado cada cuadrado?', answer: 70, tolerance: 0, unit: 'mm', explain: 'Son 70 mm.' },
      { id: 'd1g-l2-2', type: 'num', q: '¿Cada cuántos mm se marcan los puntos para el rayado?', answer: 5, tolerance: 0, unit: 'mm', explain: 'Son 5 mm.' },
      { id: 'd1g-l2-3', type: 'num', q: 'Si se rayan líneas verticales cada 5 mm en un lado de 70 mm, ¿cuántas líneas interiores quedan?', answer: 13, tolerance: 0, unit: 'líneas', explain: '70 ÷ 5 = 14 espacios → 13 líneas entre los bordes.' },
      { id: 'd1g-l2-4', type: 'mc', q: 'En la lámina N°2, ¿cómo se rayan los cuadrados 4 y 5?', options: ['Perpendiculares a una diagonal de construcción a 45°', 'Con circunferencias', 'Con líneas a 60°', 'A mano alzada'], answer: 0, explain: 'Está en el apunte de la materia y en las láminas paso a paso.' },
      { id: 'd1g-l2-5', type: 'mc', q: 'La lámina N°3 usa la escuadra de…', options: ['30° × 60°', '45° × 45°', 'Ninguna', 'Compás'], answer: 0, explain: 'Está en el apunte de la materia y en las láminas paso a paso.' },
      { id: 'd1g-l2-6', type: 'mc', q: 'En la lámina N°4, ¿cómo se consigue 75°?', options: ['Combinando las escuadras: 45° + 30°', 'Con la de 45° sola', 'Con la de 30° sola', 'Con la plantilla de círculos'], answer: 0, explain: 'Y 15° = 45° − 30°.' },
      { id: 'd1g-l2-7', type: 'mc', q: 'Al terminar, ¿qué se repasa con trazo grueso?', options: ['El recuadro, el rótulo y el contorno de los cuadrados', 'Todas las líneas del rayado', 'Sólo el rótulo', 'Nada'], answer: 0, explain: 'Está en el apunte de la materia y en las láminas paso a paso.' },
    ],
  },
  {
    id: 'd1g-l5-6',
    title: 'Láminas N°5 y 6: plantilla de círculos y compás',
    activities: [
      { id: 'd1g-l5-1', type: 'mc', q: 'En el cuadrado N°1 de la lámina 5, ¿dónde va el centro del círculo de Ø40?', options: ['En el cruce de las diagonales', 'En una esquina', 'En el punto medio de un lado', 'Donde quede bien'], answer: 0, explain: 'Está en el apunte de la materia y en las láminas paso a paso.' },
      { id: 'd1g-l5-2', type: 'num', q: 'Un círculo de Ø40, ¿qué radio tiene?', answer: 20, tolerance: 0, unit: 'mm', explain: 'Son 20 mm.' },
      { id: 'd1g-l5-3', type: 'num', q: '¿Cuántos círculos de Ø14 lleva el cuadrado N°4?', answer: 6, tolerance: 0, unit: 'círculos', explain: 'Son 6 círculos.' },
      { id: 'd1g-l5-4', type: 'num', q: 'Lámina 6: ¿de cuántos mm de largo son los rectángulos?', answer: 160, tolerance: 0, unit: 'mm', explain: '160 × 80 mm.' },
      { id: 'd1g-l5-5', type: 'num', q: 'En el rectángulo N°1, los radios crecen de 10 en 10 mm desde Ø20. ¿Cuál es el último diámetro?', answer: 80, tolerance: 0, unit: 'mm', explain: 'Radios 10, 20, 30, 40 → Ø80, el alto del rectángulo.' },
      { id: 'd1g-l5-6', type: 'mc', q: 'Para trazar el semicírculo de Ø160 del rectángulo N°2, ¿qué abertura se le da al compás?', options: ['80 mm', '160 mm', '40 mm', '320 mm'], answer: 0, explain: 'La abertura es el radio.' },
    ],
  },
  {
    id: 'd1g-geo',
    title: 'Geometría aplicada',
    activities: [
      { id: 'd1g-g1', type: 'num', q: 'Suma de segmentos: AB = 45 mm y CD = 30 mm. ¿Cuánto mide AB + CD?', answer: 75, tolerance: 0, unit: 'mm', explain: 'Son 75 mm.' },
      { id: 'd1g-g2', type: 'num', q: 'Resta de segmentos: AB = 45 mm y CD = 30 mm. ¿Cuánto mide AB − CD?', answer: 15, tolerance: 0, unit: 'mm', explain: 'Son 15 mm.' },
      { id: 'd1g-g3', type: 'num', q: 'Un segmento de 80 mm se divide en 5 partes iguales. ¿Cuánto mide cada una?', answer: 16, tolerance: 0, unit: 'mm', explain: 'Son 16 mm.' },
      { id: 'd1g-g4', type: 'num', q: 'La mediatriz de un segmento de 64 mm lo corta a… ¿cuántos mm de cada extremo?', answer: 32, tolerance: 0, unit: 'mm', explain: 'Son 32 mm.' },
      { id: 'd1g-g5', type: 'num', q: '¿Cuántos grados tiene un semicírculo?', answer: 180, tolerance: 0, unit: '°', explain: 'Son 180 °.' },
      { id: 'd1g-g6', type: 'mc', q: 'Un triángulo con un ángulo de 110° es…', options: ['Obtusángulo', 'Acutángulo', 'Rectángulo', 'Equilátero'], answer: 0, explain: 'Tiene un ángulo mayor de 90°.' },
      { id: 'd1g-g7', type: 'num', q: '¿Cuánto mide cada ángulo de un triángulo equilátero?', answer: 60, tolerance: 0, unit: '°', explain: '180 ÷ 3.' },
      { id: 'd1g-g8', type: 'num', q: 'Ángulo central de un octógono regular (360 ÷ 8):', answer: 45, tolerance: 0, unit: '°', explain: 'Son 45 °.' },
    ],
  },
]
