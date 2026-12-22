import type { LatheSim } from './engine'

/** Práctica guiada del primer plano (refrentar a 87 mm). Cada paso se cumple mirando el torno, no con "siguiente". */
export interface Contexto {
  /** largo que anotó el alumno al medir */
  medida: number | null
  entregada: boolean
}
export interface Paso {
  titulo: string
  texto: string
  /** nombre del mando que hay que tocar (atributo data-guia) */
  donde: (s: LatheSim) => string
  ok: (s: LatheSim, c: Contexto) => boolean
  /** dato que se actualiza mientras lo hace */
  dato?: (s: LatheSim) => string
}

export const VELOCIDAD = 710
const mm = (v: number) => v.toFixed(1).replace('.', ',')
const TOL = 0.12

const ubicar = (x: number, n: number): Paso => ({
  titulo: `Pasada ${n} de 3: ubicá la cuchilla`,
  texto: `Con la cuchilla afuera de la pieza, llevá el carro longitudinal a ${x} mm del plato. Para el final usá la mano en Fino.`,
  donde: (s) => (s.rad <= 20.3 && Math.abs(s.x - x) > TOL ? 'volante-r' : 'volante-x'),
  ok: (s) => s.length() <= x + 0.15 || (Math.abs(s.x - x) <= TOL && s.jogX === 0 && s.rad > 20.3),
  dato: (s) => {
    if (s.rad <= 20.3) return 'Primero sacá la cuchilla para afuera con el transversal ▼.'
    const d = s.x - x
    if (Math.abs(d) <= TOL) return '¡Ahí! Soltá.'
    return d > 0 ? `Faltan ${mm(d)} mm hacia el plato ◀` : `Te pasaste ${mm(-d)} mm: volvé para afuera ▶`
  },
})
const refrentar = (x: number, n: number): Paso => ({
  titulo: `Pasada ${n} de 3: refrentá`,
  texto: 'Embragá el avance con “↓ Refrentar” y dejá que la cuchilla llegue al centro. Podés poner el tiempo en ×5.',
  donde: (s) => (s.autoR === -1 ? 'tiempo' : 'refrentar'),
  ok: (s) => s.length() <= x + 0.15,
  dato: (s) => (s.autoR === -1 ? `Faltan ${mm(Math.max(0, s.rad))} mm para el centro.` : 'El avance está desembragado.'),
})
const retirar = (n: number): Paso => ({
  titulo: `Pasada ${n} de 3: retirá la cuchilla`,
  texto: 'Llegó al centro. Desembragá, corré el carro longitudinal ▶ unos 5 mm y recién después sacá el transversal ▼ para afuera.',
  donde: (s) => (s.autoR !== 0 ? 'desembragar' : s.x < s.length() + 3 && s.rad < 20.3 ? 'volante-x' : 'volante-r'),
  ok: (s) => s.autoR === 0 && s.rad > 21,
  dato: (s) => (s.autoR !== 0 ? 'Primero desembragá.' : s.x < s.length() + 3 && s.rad < 20.3 ? 'Ahora el longitudinal ▶ afuera.' : 'Ahora el transversal ▼ afuera.'),
})

export const PASOS: Paso[] = [
  { titulo: 'Anteojos', texto: 'Antes de tocar nada, ponete los anteojos: la viruta salta caliente.', donde: () => 'anteojos', ok: (s) => s.safety.anteojos },
  { titulo: 'Pieza firme', texto: 'Ajustá la pieza en el plato. Si queda floja, sale despedida.', donde: () => 'ajustada', ok: (s) => s.safety.ajustada },
  { titulo: 'Sacá la llave', texto: 'Sacá la llave del plato. Si arranca con la llave puesta, vuela como un proyectil.', donde: () => 'llave', ok: (s) => !s.safety.llave },
  { titulo: 'Bajá la protección', texto: 'Bajá la protección del plato.', donde: () => 'proteccion', ok: (s) => s.safety.proteccion },
  { titulo: 'Velocidad', texto: `Con el torno parado, elegí ${VELOCIDAD} rpm: es la que va bien para aluminio de Ø40.`, donde: () => `vel-${VELOCIDAD}`, ok: (s) => s.speed === VELOCIDAD },
  { titulo: 'Dale corriente', texto: 'Encendé la llave general.', donde: () => 'general', ok: (s) => s.power },
  { titulo: 'Arrancá', texto: 'Arrancá el husillo y esperá a que tome velocidad. Las manos, lejos del plato.', donde: () => 'arrancar', ok: (s) => s.dir === 1 && s.rpm > VELOCIDAD * 0.95 },
  ubicar(89, 1),
  refrentar(89, 1),
  retirar(1),
  ubicar(88, 2),
  refrentar(88, 2),
  retirar(2),
  ubicar(87, 3),
  refrentar(87, 3),
  retirar(3),
  { titulo: 'Frená', texto: 'Parar el torno es lo primero antes de medir. Esperá a que se detenga del todo.', donde: () => 'arrancar', ok: (s) => s.dir === 0 && s.rpm < 1 },
  { titulo: 'Medí', texto: 'Mirá el largo en el calibre y escribilo acá abajo.', donde: () => 'calibre', ok: (s, c) => c.medida !== null && Math.abs(c.medida - s.length()) <= 0.1 },
  { titulo: 'Entregá', texto: 'Si está entre 86,8 y 87,2 mm, entregá la pieza para ver la nota.', donde: () => 'entregar', ok: (_, c) => c.entregada },
]
const ARRANQUE = 6
const PRIMER_CORTE = 7
const ULTIMO_CORTE = 15

/** algo que hay que arreglar antes de seguir con el paso */
export function problema(s: LatheSim, i: number): { texto: string; donde: string } | null {
  if (s.thrown || s.length() < 86.75) return { texto: s.thrown ? 'La pieza salió despedida. Poné una nueva y arrancamos otra vez.' : 'Cortaste de más: la pieza quedó más corta que en el plano. Poné una nueva y arrancamos otra vez.', donde: 'nueva' }
  if (s.emergency) return { texto: 'Está apretada la parada de emergencia. Soltala.', donde: 'emergencia' }
  if (s.broken || s.wear >= 100) {
    if (s.running) return { texto: 'La cuchilla no corta más. Pará el torno para cambiarla.', donde: 'arrancar' }
    return { texto: 'Cambiá la cuchilla por una nueva.', donde: 'cambiar' }
  }
  // si deshace un paso de seguridad, hay que volver a hacerlo
  for (let k = 0; k < Math.min(i, ARRANQUE); k++) if (!PASOS[k].ok(s, { medida: null, entregada: false })) return { texto: PASOS[k].texto, donde: PASOS[k].donde(s) }
  if (i >= ARRANQUE && i <= ULTIMO_CORTE) {
    if (s.tool !== 'cilindrar') return { texto: 'Para refrentar va la cuchilla de cilindrar y refrentar.', donde: 'torreta' }
    if (s.nut !== 'abierta') return { texto: 'Abrí la media tuerca: ahora no estamos roscando.', donde: 'tuerca' }
    if (s.tailNear) return { texto: 'Retirá la contrapunta, que ahora estorba.', donde: 'contrapunta' }
  }
  if (i >= PRIMER_CORTE && i <= ULTIMO_CORTE && s.dir !== 1) return { texto: 'El torno está parado. Arrancalo para seguir.', donde: 'arrancar' }
  return null
}
