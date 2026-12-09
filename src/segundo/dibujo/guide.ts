// Guía de Dibujo Técnico, 2do año: formatos, vistas, centrado, escala y acotación.
import type { GuideSection } from '../../lib/subject'

export const DIBUJO2_GUIDE: GuideSection[] = [
  {
    id: 'd2g-consigna',
    title: 'La consigna de las láminas',
    intro: 'Lo que pide cada ejercicio del apunte: recuadro y rótulo, triedro fundamental, vistas centradas, escala y acotación.',
    activities: [
      { id: 'd2g-1', type: 'mc', q: '¿En qué formato y posición se dibujan los ejercicios?', options: ['Hoja lisa A4 vertical', 'A3 cuadriculada', 'A4 apaisada cuadriculada', 'Cualquiera'], answer: 0, explain: 'Con recuadro y rótulo normalizado.' },
      { id: 'd2g-2', type: 'mc', q: '¿Qué vistas pide la consigna?', options: ['El triedro fundamental', 'Sólo el alzado', 'Las seis vistas', 'Una isométrica'], answer: 0, explain: 'Alzado, planta y perfil izquierdo.' },
      { id: 'd2g-3', type: 'mc', q: '¿Cómo tienen que quedar las vistas?', options: ['Distanciadas uniformemente y centradas', 'Pegadas entre sí', 'En una esquina', 'Donde entren'], answer: 0, explain: 'Con el cálculo de centrado.' },
      { id: 'd2g-4', type: 'mc', q: '¿Cómo se acota la pieza?', options: ['Completa y sin repetir cotas', 'Sólo el largo', 'Con todas las cotas repetidas en cada vista', 'No se acota'], answer: 0, explain: 'Sin sobreacotar.' },
      { id: 'd2g-5', type: 'mc', q: '¿Qué tolerancia hay con las líneas borradas?', options: ['Cero', 'Hasta tres', 'Muchas', 'No importa'], answer: 0, explain: 'El dibujo técnico es un lenguaje gráfico: limpieza y prolijidad.' },
    ],
  },
  {
    id: 'd2g-centrado',
    title: 'Centrado de vistas',
    intro: 'Margen = [espacio útil − (vista 1 + vista 2 + espacio)] ÷ 2. A4: 175 mm de ancho y 277 de alto útiles.',
    activities: [
      { id: 'd2g-c1', type: 'num', q: 'Largo 60, ancho 40, espacio 25. Margen horizontal en A4:', answer: 25, tolerance: 0.001, unit: 'mm', explain: '[175 − (60 + 40 + 25)] ÷ 2 = 25 mm.' },
      { id: 'd2g-c2', type: 'num', q: 'Alto 45, ancho 40, espacio 25. Margen vertical (277 mm):', answer: 83.5, tolerance: 0.001, unit: 'mm', explain: '[277 − (45 + 40 + 25)] ÷ 2 = 83,5 mm.' },
      { id: 'd2g-c3', type: 'num', q: 'Largo 80, ancho 50, espacio 20. Margen horizontal en A4:', answer: 12.5, tolerance: 0.001, unit: 'mm', explain: '[175 − 150] ÷ 2 = 12,5 mm.' },
      { id: 'd2g-c4', type: 'num', q: 'A3 apaisado (385 mm útiles): largo 120, ancho 80, espacio 35. Margen horizontal:', answer: 75, tolerance: 0.001, unit: 'mm', explain: '[385 − 235] ÷ 2 = 75 mm.' },
      { id: 'd2g-c5', type: 'mc', q: 'Si el margen da negativo…', options: ['Las vistas no entran: hay que reducir la escala o usar un formato mayor', 'Se dibuja igual', 'Se achica el espacio a 0', 'Se cambia el rótulo'], answer: 0, explain: 'Por ejemplo, pasar a 1:2.' },
    ],
  },
  {
    id: 'd2g-escala',
    title: 'Escalas',
    activities: [
      { id: 'd2g-e1', type: 'num', q: 'Medida real 240 mm, escala 1:5. ¿Cuánto mide en el papel?', answer: 48, tolerance: 0, unit: 'mm', explain: '240 ÷ 5.' },
      { id: 'd2g-e2', type: 'num', q: 'Medida real 12 mm, escala 2:1. ¿Cuánto mide en el papel?', answer: 24, tolerance: 0, unit: 'mm', explain: '12 × 2.' },
      { id: 'd2g-e3', type: 'num', q: 'En el papel mide 35 mm y la escala es 1:2. ¿Medida real?', answer: 70, tolerance: 0, unit: 'mm', explain: '35 × 2.' },
      { id: 'd2g-e4', type: 'mc', q: '¿Cuál es una escala de ampliación?', options: ['5:1', '1:5', '1:1', '1:100'], answer: 0, explain: 'El primer número (dibujo) es mayor.' },
      { id: 'd2g-e5', type: 'mc', q: 'Una pieza de 300 mm de largo en A4 (175 útiles), ¿qué escala conviene?', options: ['1:2', '2:1', '1:1', '10:1'], answer: 0, explain: 'En 1:2 mide 150 mm y entra.' },
    ],
  },
  {
    id: 'd2g-acot',
    title: 'Acotación',
    activities: [
      { id: 'd2g-a1', type: 'mc', q: 'Las líneas de cota y auxiliares se dibujan…', options: ['Continuas finas', 'Continuas gruesas', 'De trazos', 'Trazo y punto'], answer: 0, explain: 'Para no confundirlas con el contorno.' },
      { id: 'd2g-a2', type: 'num', q: 'Altura mínima del número de cota:', answer: 3.5, tolerance: 0.001, unit: 'mm', explain: 'En formatos estándar.' },
      { id: 'd2g-a3', type: 'mc', q: 'Una pieza cilíndrica se acota en la vista donde…', options: ['Se ve como rectángulo', 'Se ve como círculo', 'No se ve', 'Es más chica'], answer: 0, explain: 'Con Ø delante de la medida.' },
      { id: 'd2g-a4', type: 'mc', q: 'Un agujero que no atraviesa la pieza (ciego) se acota con…', options: ['El diámetro y la profundidad', 'Sólo el diámetro', 'El radio', 'Nada'], answer: 0, explain: 'Si falta la profundidad, no se puede fabricar.' },
      { id: 'd2g-a5', type: 'mc', q: 'En la acotación en cadena…', options: ['Cada cota parte de la anterior', 'Todas parten de una base', 'No hay flechas', 'Se acota por dentro'], answer: 0, explain: 'Los errores se acumulan.' },
    ],
  },
]
