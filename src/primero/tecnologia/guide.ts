// Guía de Educación Tecnológica, 1er año: los temas del programa de examen, con autocorrección.
import type { GuideSection } from '../../lib/subject'

export const TEC1_GUIDE: GuideSection[] = [
  {
    id: 't1g-pulgadas',
    title: 'Conversión mm ↔ pulgadas',
    intro: 'Como en las evaluaciones de mm-pulgadas. 1" = 25,4 mm.',
    activities: [
      { id: 't1g-p1', type: 'num', q: '1/2" a mm', answer: 12.7, tolerance: 0.001, unit: 'mm', explain: '0,5 × 25,4 = 12,7 mm.' },
      { id: 't1g-p2', type: 'num', q: '3/8" a mm', answer: 9.525, tolerance: 0.001, unit: 'mm', explain: '0,375 × 25,4 = 9,525 mm.' },
      { id: 't1g-p3', type: 'num', q: '2 1/4" a mm', answer: 57.15, tolerance: 0.001, unit: 'mm', explain: '2,25 × 25,4 = 57,15 mm.' },
      { id: 't1g-p4', type: 'num', q: '5/16" a mm', answer: 7.9375, tolerance: 0.001, unit: 'mm', explain: '0,3125 × 25,4 = 7,9375 mm.' },
      { id: 't1g-p5', type: 'num', q: '50,8 mm a pulgadas', answer: 2, tolerance: 0.001, unit: '"', explain: '50,8 ÷ 25,4 = 2".' },
      { id: 't1g-p6', type: 'num', q: '19,05 mm a pulgadas (en decimal)', answer: 0.75, tolerance: 0.001, unit: '"', explain: '19,05 ÷ 25,4 = 0,75" = 3/4".' },
      { id: 't1g-p7', type: 'num', q: '17 mm en milésimas de pulgada (en decimal, 3 cifras)', answer: 0.669, tolerance: 0.002, unit: '"', explain: '17 ÷ 25,4 = .669".' },
      { id: 't1g-p8', type: 'num', q: '1/8" en milésimas de pulgada (en decimal)', answer: 0.125, tolerance: 0.001, unit: '"', explain: '1 ÷ 8 = .125".' },
    ],
  },
  {
    id: 't1g-calibre',
    title: 'Lectura del calibre',
    intro: 'mm enteros + raya que coincide × apreciación.',
    activities: [
      { id: 't1g-c1', type: 'num', q: 'Nonio 1/10: 12 mm enteros y coincide la raya 4.', answer: 12.4, tolerance: 0.001, unit: 'mm', explain: '12 + 4 × 0,1.' },
      { id: 't1g-c2', type: 'num', q: 'Nonio 1/20: 35 mm enteros y coincide la raya 9.', answer: 35.45, tolerance: 0.001, unit: 'mm', explain: '35 + 9 × 0,05.' },
      { id: 't1g-c3', type: 'num', q: 'Nonio 1/50: 8 mm enteros y coincide la raya 17.', answer: 8.34, tolerance: 0.001, unit: 'mm', explain: '8 + 17 × 0,02.' },
      { id: 't1g-c4', type: 'num', q: '¿Cuánto mide el nonio de 1/20?', answer: 19, tolerance: 0, unit: 'mm', explain: '19 mm divididos en 20 partes.' },
      { id: 't1g-c5', type: 'num', q: 'Apreciación del nonio de 50 divisiones:', answer: 0.02, tolerance: 0.001, unit: 'mm', explain: '1 ÷ 50.' },
    ],
  },
  {
    id: 't1g-taladrado',
    title: 'Taladrado: cálculo de rpm',
    intro: 'n = 1000 · Vc ÷ (π · d). Redondeá al entero.',
    activities: [
      { id: 't1g-t1', type: 'num', q: 'Acero dulce (Vc = 25 m/min), mecha de 6 mm:', answer: 1326, tolerance: 0.01, unit: 'rpm', explain: '1000 · 25 ÷ (3,14 · 6) ≈ 1326 rpm.' },
      { id: 't1g-t2', type: 'num', q: 'Aluminio (Vc = 60 m/min), mecha de 12 mm:', answer: 1592, tolerance: 0.01, unit: 'rpm', explain: '1000 · 60 ÷ (3,14 · 12) ≈ 1592 rpm.' },
      { id: 't1g-t3', type: 'num', q: 'Acero duro (Vc = 15 m/min), mecha de 20 mm:', answer: 239, tolerance: 0.01, unit: 'rpm', explain: '1000 · 15 ÷ (3,14 · 20) ≈ 239 rpm.' },
      { id: 't1g-t4', type: 'mc', q: 'La fórmula da 1326 rpm y la máquina tiene 1120 y 1800. ¿Cuál se elige?', options: ['1120', '1800', 'Cualquiera', 'Ninguna'], answer: 0, explain: 'La inmediata inferior.' },
    ],
  },
  {
    id: 't1g-programa',
    title: 'Programa de examen',
    intro: 'Una pregunta por unidad del programa.',
    activities: [
      { id: 't1g-e1', type: 'mc', q: 'Unidad 1. ¿Por qué la morsa articulada no sirve para el ajuste?', options: ['Sus mordazas no quedan paralelas', 'Es muy chica', 'No tiene husillo', 'Es de plástico'], answer: 0, explain: 'Giran sobre un eje.' },
      { id: 't1g-e2', type: 'mc', q: 'Unidad 2. El picado simple tiene los surcos a…', options: ['60–80°', '45–60°', '90°', '10°'], answer: 0, explain: 'El doble, a 45–60°.' },
      { id: 't1g-e3', type: 'num', q: 'Unidad 3. ¿Cuántos grados tiene la punta del granete (el máximo)?', answer: 70, tolerance: 0.15, unit: '°', explain: 'Entre 60° y 70°.' },
      { id: 't1g-e4', type: 'mc', q: 'Unidad 4. ¿Qué parte de la mecha corta?', options: ['Los labios de la boca', 'La cola', 'El núcleo', 'Las ranuras'], answer: 0, explain: 'Más el filo transversal en el centro.' },
      { id: 't1g-e5', type: 'mc', q: 'Unidad 5. ¿Cómo se colocan los dientes de la hoja de sierra?', options: ['Mirando hacia adelante', 'Hacia el mango', 'No importa', 'Hacia arriba'], answer: 0, explain: 'Cortan al empujar.' },
      { id: 't1g-e6', type: 'mc', q: 'Unidad 6. ¿Qué significa SIMELA?', options: ['Sistema Métrico Legal Argentino', 'Sistema de Medidas Lineales', 'Sociedad de Metales', 'Simulador de mediciones'], answer: 0, explain: 'Rige en la Argentina.' },
      { id: 't1g-e7', type: 'mc', q: 'Unidad 7. El acero tiene entre… de carbono.', options: ['0,03 % y 1,76 %', '1,76 % y 6,67 %', '10 % y 20 %', '0 %'], answer: 0, explain: 'Más carbono: fundición.' },
    ],
  },
]
