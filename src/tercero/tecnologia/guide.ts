// Guía de Educación Tecnológica, 3er año: cuestionarios como los TP de cada unidad.
import type { GuideSection } from '../../lib/subject'

export const TEC3_GUIDE: GuideSection[] = [
  {
    id: 't3g-ambiente',
    title: 'El hombre y el ambiente',
    activities: [
      { id: 't3g-a1', type: 'mc', q: 'Un basural a cielo abierto contamina sobre todo…', options: ['El suelo y el agua subterránea', 'Sólo el aire', 'Nada', 'Sólo el paisaje'], answer: 0, explain: 'Los líquidos de la basura se filtran (lixiviados).' },
      { id: 't3g-a2', type: 'mc', q: '¿Qué acción reduce más la huella de carbono de un viaje diario de 10 km?', options: ['Ir en bici o colectivo en vez de auto', 'Cambiar el color del auto', 'Ir más rápido', 'Usar otra ruta igual de larga'], answer: 0, explain: 'El auto emite mucho más por pasajero.' },
      { id: 't3g-a3', type: 'num', q: 'Una casa consume 250 kWh por mes. Con 0,35 kg de CO₂ por kWh, ¿cuánto emite por mes?', answer: 87.5, tolerance: 0.001, unit: 'kg', explain: '250 × 0,35.' },
      { id: 't3g-a4', type: 'num', q: 'Si cambia las lámparas y baja a 200 kWh, ¿cuántos kg de CO₂ ahorra por mes?', answer: 17.5, tolerance: 0.001, unit: 'kg', explain: '50 × 0,35.' },
      { id: 't3g-a5', type: 'mc', q: 'Los tres pilares del desarrollo sustentable son…', options: ['Ambiental, social y económico', 'Agua, aire y suelo', 'Reducir, reutilizar y reciclar', 'Sol, viento y agua'], answer: 0, explain: 'Las 3R son una herramienta, no los pilares.' },
    ],
  },
  {
    id: 't3g-analisis',
    title: 'Análisis de un objeto',
    intro: '¿Qué tipo de análisis responde cada afirmación?',
    activities: [
      { id: 't3g-n1', type: 'mc', q: '"Cuesta menos que el modelo eléctrico y dura años."', options: ['Económico', 'Funcional', 'Morfológico', 'Estructural'], answer: 0, explain: 'Precio y vida útil.' },
      { id: 't3g-n2', type: 'mc', q: '"Al apretar, el resorte empuja el broche siguiente."', options: ['De funcionamiento', 'Morfológico', 'Histórico', 'Económico'], answer: 0, explain: 'Cómo funciona.' },
      { id: 't3g-n3', type: 'mc', q: '"La patentó László Bíró en 1943."', options: ['Histórico', 'Tecnológico', 'Funcional', 'Comparativo'], answer: 0, explain: 'Origen y evolución.' },
      { id: 't3g-n4', type: 'mc', q: '"Tiene cuerpo, cuchilla y un tornillo."', options: ['Estructural', 'Funcional', 'Económico', 'De funcionamiento'], answer: 0, explain: 'Partes y uniones.' },
    ],
  },
  {
    id: 't3g-proyecto',
    title: 'Proyecto tecnológico',
    activities: [
      { id: 't3g-p1', type: 'mc', q: 'Armar una tabla con criterios y puntajes sirve para…', options: ['Elegir la mejor idea', 'Generar ideas', 'Detectar la necesidad', 'Hacer la monografía'], answer: 0, explain: 'Primero se generan, después se evalúan.' },
      { id: 't3g-p2', type: 'num', q: 'Prototipo: 2 m de varilla a $800/m, 4 tornillos a $150 y una placa a $3000. ¿Costo?', answer: 5200, tolerance: 0, unit: '$', explain: '1600 + 600 + 3000.' },
      { id: 't3g-p3', type: 'num', q: 'Una impresora 3D hace 12 mm de altura por hora. ¿Cuántas horas tarda una pieza de 60 mm de alto?', answer: 5, tolerance: 0, unit: 'h', explain: '60 ÷ 12.' },
      { id: 't3g-p4', type: 'mc', q: 'En la presentación final se entrega…', options: ['Monografía impresa y exposición con diapositivas', 'Sólo la maqueta', 'Sólo un dibujo', 'Nada, es oral'], answer: 0, explain: 'Por grupo, con la maqueta funcional.' },
    ],
  },
]
