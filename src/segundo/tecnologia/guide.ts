// Guía de Educación Tecnológica, 2do año: como las evaluaciones del Drive (calibre, micrómetro, mm-pulgada, tolerancias, roscado, mechas).
import type { GuideSection } from '../../lib/subject'

export const TEC2_GUIDE: GuideSection[] = [
  {
    id: 't2g-micro',
    title: 'Lectura del micrómetro',
    intro: 'mm enteros + medio mm (si se ve) + tambor × 0,01.',
    activities: [
      { id: 't2g-m1', type: 'num', q: '3 mm, sin medio mm, tambor 27.', answer: 3.27, tolerance: 0.001, unit: 'mm', explain: '3 + 0 + 0,27.' },
      { id: 't2g-m2', type: 'num', q: '18 mm, con medio mm, tambor 4.', answer: 18.54, tolerance: 0.001, unit: 'mm', explain: '18 + 0,5 + 0,04.' },
      { id: 't2g-m3', type: 'num', q: '9 mm, con medio mm, tambor 49.', answer: 9.99, tolerance: 0.001, unit: 'mm', explain: '9 + 0,5 + 0,49.' },
      { id: 't2g-m4', type: 'num', q: 'Micrómetro de 25-50: la escala marca 6 mm, con medio mm, tambor 15. ¿Medida?', answer: 31.65, tolerance: 0.001, unit: 'mm', explain: '25 + 6 + 0,5 + 0,15.' },
      { id: 't2g-m5', type: 'num', q: 'Con nonio: 5 + 0,5 + 0,28 y coincide la división 3 del nonio.', answer: 5.783, tolerance: 0.0001, unit: 'mm', explain: '+ 0,003.' },
    ],
  },
  {
    id: 't2g-calibre',
    title: 'Calibre y pulgadas',
    activities: [
      { id: 't2g-c1', type: 'num', q: 'Calibre 1/20: 41 mm y coincide la raya 13.', answer: 41.65, tolerance: 0.001, unit: 'mm', explain: '41 + 13 × 0,05.' },
      { id: 't2g-c2', type: 'num', q: 'Calibre 1/50: 3 mm y coincide la raya 29.', answer: 3.58, tolerance: 0.001, unit: 'mm', explain: '3 + 29 × 0,02 (el ejemplo del apunte).' },
      { id: 't2g-c3', type: 'num', q: '3/16" a mm', answer: 4.7625, tolerance: 0.001, unit: 'mm', explain: '0,1875 × 25,4.' },
      { id: 't2g-c4', type: 'num', q: '1 5/8" a mm', answer: 41.275, tolerance: 0.001, unit: 'mm', explain: '1,625 × 25,4.' },
      { id: 't2g-c5', type: 'num', q: '63,5 mm a pulgadas (decimal)', answer: 2.5, tolerance: 0.001, unit: '"', explain: '63,5 ÷ 25,4 = 2 1/2".' },
    ],
  },
  {
    id: 't2g-gonio',
    title: 'Goniómetro',
    intro: "Grados enteros + división del nonio × 5'. Escribí los minutos como número (ej.: 35).",
    activities: [
      { id: 't2g-g1', type: 'num', q: "Pasó los 52° y coincide la división 9. ¿Cuántos minutos se suman?", answer: 45, tolerance: 0, unit: "'", explain: "9 × 5' = 45' → 52° 45'." },
      { id: 't2g-g2', type: 'num', q: "Ángulo obtuso: se leyó 40° 20'. ¿Cuántos grados enteros tiene el ángulo? (180° − 40° 20' = …° 40')", answer: 139, tolerance: 0, unit: '°', explain: "139° 40'." },
      { id: 't2g-g3', type: 'num', q: "¿Cuántos minutos son 2 divisiones del nonio?", answer: 10, tolerance: 0, unit: "'", explain: "2 × 5'." },
    ],
  },
  {
    id: 't2g-tol',
    title: 'Tolerancias',
    activities: [
      { id: 't2g-t1', type: 'num', q: '25 +0,05 / −0,02: medida máxima', answer: 25.05, tolerance: 0.0001, unit: 'mm', explain: '25 + 0,05.' },
      { id: 't2g-t2', type: 'num', q: '25 +0,05 / −0,02: medida mínima', answer: 24.98, tolerance: 0.0001, unit: 'mm', explain: '25 − 0,02.' },
      { id: 't2g-t3', type: 'num', q: '25 +0,05 / −0,02: tolerancia', answer: 0.07, tolerance: 0.001, unit: 'mm', explain: '25,05 − 24,98.' },
      { id: 't2g-t4', type: 'mc', q: '40 ±0,1 y la pieza mide 39,85. ¿Qué pasa?', options: ['Se rechaza: está por debajo de la mínima', 'Se acepta', 'Se retoca limando', 'Está justo'], answer: 0, explain: 'La mínima es 39,9 y no se puede agregar material.' },
    ],
  },
  {
    id: 't2g-rosca',
    title: 'Roscado y mechas',
    activities: [
      { id: 't2g-r1', type: 'num', q: 'Mecha para M8 × 1,25', answer: 6.75, tolerance: 0.001, unit: 'mm', explain: '8 − 1,25 (en la práctica 6,8).' },
      { id: 't2g-r2', type: 'num', q: 'Mecha para M5 × 0,8', answer: 4.2, tolerance: 0.001, unit: 'mm', explain: '5 − 0,8.' },
      { id: 't2g-r3', type: 'num', q: 'Mecha para M16 × 2', answer: 14, tolerance: 0, unit: 'mm', explain: '16 − 2.' },
      { id: 't2g-r4', type: 'num', q: 'rpm para una mecha de 8 mm en acero dulce (Vc = 25 m/min). Redondeá.', answer: 995, tolerance: 0.01, unit: 'rpm', explain: '1000 · 25 ÷ (π · 8) ≈ 995.' },
      { id: 't2g-r5', type: 'mc', q: '¿Qué macho se pasa último?', options: ['El de acabado (sin anillo)', 'El de desbaste', 'El intermedio', 'Cualquiera'], answer: 0, explain: 'Desbaste, intermedio y acabado.' },
    ],
  },
]
