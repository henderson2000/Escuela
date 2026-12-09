// Guía de Dibujo Técnico, 3er año: como los prácticos del apunte (vistas, escalas, acotación, cortes, roscas y perspectivas).
import type { GuideSection } from '../../lib/subject'

export const DIBUJO3_GUIDE: GuideSection[] = [
  {
    id: 'd3g-vistas',
    title: 'Vistas y centrado',
    intro: 'Hoja A4 vertical: espacio útil 175 × 277 mm. Centrado = [espacio − (vistas + separación)] ÷ 2.',
    activities: [
      { id: 'd3g-v1', type: 'mc', q: 'Práctico 5: dibujar las seis vistas. ¿Qué vista se dibuja primero?', options: ['El alzado', 'La posterior', 'La inferior', 'Cualquiera'], answer: 0, explain: 'Las demás se proyectan desde el alzado.' },
      { id: 'd3g-v2', type: 'num', q: 'Alzado de 60 de largo y perfil de 40, con 20 mm entre ambos, en 175 mm. ¿Margen a cada lado?', answer: 27.5, tolerance: 0.001, unit: 'mm', explain: '[175 − (60 + 40 + 20)] ÷ 2.' },
      { id: 'd3g-v3', type: 'mc', q: 'La vista posterior se ubica…', options: ['A la derecha (o izquierda) del conjunto', 'Debajo de la planta', 'Arriba del alzado', 'En otra hoja'], answer: 0, explain: 'Junto a una de las laterales.' },
    ],
  },
  {
    id: 'd3g-escala',
    title: 'Escalas',
    activities: [
      { id: 'd3g-e1', type: 'num', q: 'Pieza 5E a escala 5:1: una medida real de 8 mm se dibuja de…', answer: 40, tolerance: 0, unit: 'mm', explain: '8 × 5.' },
      { id: 'd3g-e2', type: 'num', q: 'Pieza 5F a escala 1:4: una medida real de 120 mm se dibuja de…', answer: 30, tolerance: 0, unit: 'mm', explain: '120 ÷ 4.' },
      { id: 'd3g-e3', type: 'num', q: 'Dibujada a 2:1 mide 50 mm. ¿Qué cota se escribe?', answer: 25, tolerance: 0, unit: 'mm', explain: 'La cota es la medida real: 50 ÷ 2.' },
    ],
  },
  {
    id: 'd3g-acot',
    title: 'Acotación',
    activities: [
      { id: 'd3g-a1', type: 'num', q: 'Flecha de 0,75 mm de alto: ¿largo?', answer: 3, tolerance: 0.001, unit: 'mm', explain: '4 × 0,75.' },
      { id: 'd3g-a2', type: 'mc', q: 'Una circunferencia completa se acota con…', options: ['Ø y dos flechas', 'R y una flecha', 'M', 'Sin símbolo'], answer: 0, explain: 'Ø para arcos mayores de 180°.' },
      { id: 'd3g-a3', type: 'mc', q: 'Las cifras de cota se leen…', options: ['En posición normal o desde la derecha', 'Desde cualquier lado', 'Siempre verticales', 'Desde la izquierda'], answer: 0, explain: 'Regla 5 de las cotas.' },
      { id: 'd3g-a4', type: 'mc', q: '¿Puede una línea de cota ser continuación de una arista?', options: ['No', 'Sí', 'Sólo en cadena', 'Sólo en paralelo'], answer: 0, explain: 'Tampoco puede coincidir con ejes.' },
    ],
  },
  {
    id: 'd3g-cortes',
    title: 'Cortes y roscas',
    activities: [
      { id: 'd3g-c1', type: 'num', q: 'Separación máxima del rayado:', answer: 3, tolerance: 0, unit: 'mm', explain: 'Entre 0,7 y 3 mm.' },
      { id: 'd3g-c2', type: 'mc', q: 'En un medio corte, la mitad sin cortar…', options: ['No lleva aristas ocultas', 'Lleva todas las ocultas', 'Se raya igual', 'Se deja en blanco'], answer: 0, explain: 'Lo interior ya se ve en la mitad cortada.' },
      { id: 'd3g-c3', type: 'mc', q: 'Bulón M12: el Ø 12 se dibuja con…', options: ['Línea gruesa (cresta)', 'Línea fina (raíz)', 'Trazos', 'Trazo y punto'], answer: 0, explain: 'En la rosca macho la cresta es el Ø exterior.' },
      { id: 'd3g-c4', type: 'mc', q: 'Agujero roscado M12: el Ø 12 se dibuja con…', options: ['Línea fina (raíz)', 'Línea gruesa (cresta)', 'Trazos', 'No se dibuja'], answer: 0, explain: 'En la hembra el Ø nominal es el fondo del filete.' },
    ],
  },
  {
    id: 'd3g-persp',
    title: 'Perspectivas (prácticos 7 y 8)',
    activities: [
      { id: 'd3g-p1', type: 'num', q: 'Caballera a escala 2:1 con profundidad reducida a la mitad: profundidad real 30 mm. ¿Cuánto se dibuja?', answer: 30, tolerance: 0, unit: 'mm', explain: '30 × 2 × 0,5.' },
      { id: 'd3g-p2', type: 'num', q: 'Isométrica a escala 2:1: arista de 25 mm. ¿Cuánto se dibuja?', answer: 50, tolerance: 0, unit: 'mm', explain: 'Verdadera magnitud × escala.' },
      { id: 'd3g-p3', type: 'num', q: 'Práctico 8: un cuadradito = 1 cm. Una arista de 4 cuadraditos mide…', answer: 40, tolerance: 0, unit: 'mm', explain: '4 × 10 mm.' },
    ],
  },
]
