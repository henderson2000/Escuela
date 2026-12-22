// Pruebas del motor del torno: npm run test:sim
import test from 'node:test'
import assert from 'node:assert/strict'
import { LatheSim, MISSIONS, SPEEDS, WHEELS, checkMission } from '../src/tornosim/engine.ts'

const DT = 1 / 120
const run = (s, sec) => {
  for (let i = 0, n = Math.round((sec * s.timeScale) / DT); i < n; i++) s.step(DT)
}
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg ?? ''} esperado ${b} ± ${tol}, dio ${a}`)

function ready(material, rpm) {
  const s = new LatheSim()
  s.resetPiece(material)
  Object.assign(s.safety, { anteojos: true, llave: false, ajustada: true, proteccion: true })
  s.setPower(true)
  assert.ok(SPEEDS.includes(rpm), 'esa velocidad no está en la caja')
  s.setSpeed(SPEEDS.indexOf(rpm))
  s.setDir(1)
  run(s, 2.5)
  return s
}
const stop = (s) => {
  s.setDir(0)
  s.timeScale = 1
  run(s, 3)
}
/** lleva la punta con los volantes, como el alumno */
const goX = (s, x) => (s.turn('x', x - s.x), run(s, 4))
const goD = (s, d) => (s.turn('r', d / 2 - s.rad), run(s, 4))
const mission = (id) => MISSIONS.find((m) => m.id === id)

function facing(s, x) {
  goX(s, x)
  s.setAuto('r', -1)
  for (let i = 0; i < 400000 && s.rad > -0.5; i++) s.step(DT)
  s.setAuto('r', 0)
  goX(s, x + 15) // retirada rápida
  goD(s, 44)
}
function turning(s, d, xEnd, xStart = 92, scale = 1) {
  goX(s, xStart)
  goD(s, d)
  s.timeScale = scale
  s.setAuto('x', -1)
  for (let i = 0; i < 4000000 && s.x > xEnd; i++) s.step(DT)
  s.setAuto('x', 0)
  s.timeScale = 1
  goD(s, 44)
}

test('una vuelta de cada volante mueve exactamente lo que dice el nonio', () => {
  for (const scale of [1, 20]) {
    const s = new LatheSim()
    s.timeScale = scale
    const x = s.x, r = s.rad, c = s.comp
    s.turn('x', WHEELS.x.perTurn)
    run(s, 2)
    near(s.x - x, 20, 1e-6)
    s.turn('r', -WHEELS.r.perTurn / WHEELS.r.divs) // una división del transversal
    run(s, 2)
    near(2 * (r - s.rad), 0.02, 1e-6, 'división en diámetro')
    s.turn('c', WHEELS.c.perTurn)
    run(s, 2)
    near(s.comp - c, 2, 1e-6)
    near(s.x, x + 20 - 2, 1e-6, 'el charriot acerca la punta al plato')
    near(s.carX, x + 20 + 20, 1e-6, 'pero el carro longitudinal no se mueve')
  }
})

test('refrentar a mano muy rápido deja la cara rayada', () => {
  const s = ready('aluminio', 710)
  goX(s, 89)
  goD(s, 0)
  assert.equal(s.faceFinish, 3)
})

test('el charriot no pasa de su recorrido', () => {
  const s = new LatheSim()
  s.turn('c', 500)
  run(s, 60)
  near(s.comp, 60, 1e-6)
  near(s.carX, 130, 1e-6)
})

test('refrentado bien hecho: 100 puntos aunque se pase del centro y se retire rápido', () => {
  const s = ready('aluminio', 710)
  for (const x of [89, 88, 87]) facing(s, x)
  stop(s)
  const r = checkMission(s, mission('refrentado'))
  assert.equal(r.score, 100, JSON.stringify(r.checks))
  assert.ok(!s.incidents.some((i) => /Muy pocas vueltas/.test(i.text)))
})

for (const scale of [1, 20])
  test(`cilindrado a medida con el tiempo a ×${scale}`, () => {
    const s = ready('acero', 180)
    for (const d of [38, 36, 34]) turning(s, d, 45, 92, scale)
    stop(s)
    near(s.diameterAt(70), 34, 0.02)
    near(s.diameterAt(20), 40, 0.02)
    const r = checkMission(s, mission('cilindrado'))
    assert.equal(r.score, 100, JSON.stringify(r.checks))
  })

test('eje escalonado completo', () => {
  const s = ready('acero', 180)
  for (const x of [88.5, 87, 85.5, 85]) facing(s, x)
  for (const d of [38, 36]) turning(s, d, 30, 87)
  for (const d of [33, 31, 30]) turning(s, d, 60, 87)
  stop(s)
  const r = checkMission(s, mission('escalonado'))
  assert.equal(r.score, 100, JSON.stringify(r.checks) + JSON.stringify(s.incidents))
})

test('una cuchilla quemada cuenta una sola vez y el tiempo vuelve a ×1', () => {
  const s = ready('acero', 710)
  goX(s, 92)
  goD(s, 38)
  s.timeScale = 20
  s.setAuto('x', -1)
  let back = false
  for (let i = 0; i < 6000; i++) {
    s.step(DT)
    if (s.heat < 100 && s.heat > 60 && s.timeScale === 1) back = true
  }
  assert.ok(back, 'avisa antes de quemarse')
  assert.equal(s.incidents.filter((i) => i.kind === 'rotura').length, 1)
})

test('el calor no depende de los cuadros por segundo', () => {
  const heat = (dt) => {
    const s = ready('acero', 450)
    goX(s, 92)
    goD(s, 38)
    s.setAuto('x', -1)
    for (let t = 0; t < 8; t += dt) s.step(dt)
    return s.heat
  }
  const a = heat(1 / 120)
  assert.ok(a > 10, 'tiene que calentarse: ' + a)
  near(heat(1 / 60), a, 3)
})

test('sin ajustar la pieza, sale despedida', () => {
  const s = ready('acero', 180)
  s.safety.ajustada = false
  goX(s, 80)
  goD(s, 38)
  assert.ok(s.thrown)
})

/* ---- etapa 2: torreta, conos, rosca y agujeros */
function setup(id, rpm) {
  const m = mission(id)
  const s = new LatheSim()
  s.resetPiece(m.material, m.stockD, m.stockL)
  Object.assign(s.safety, { anteojos: true, llave: false, ajustada: true, proteccion: true })
  s.setPower(true)
  assert.ok(SPEEDS.includes(rpm), 'esa velocidad no está en la caja')
  s.setSpeed(SPEEDS.indexOf(rpm))
  return s
}
const start = (s) => (s.setDir(1), run(s, 2.5))
const goQ = (s, q, sec) => {
  s.jogQ = (q > s.quill ? 1 : -1) * 2
  for (let i = 0; i < 40000 && (s.jogQ > 0 ? s.quill < q : s.quill > q); i++) s.step(DT)
  s.jogQ = 0
}
const show = (r, s) => JSON.stringify(r.checks, null, 1) + JSON.stringify(s.incidents)

test('una pieza sin tocar no suma puntos en ningún trabajo', () => {
  for (const m of MISSIONS) {
    const s = setup(m.id, 180)
    assert.equal(checkMission(s, m).score, 0, m.id)
  }
})

test('cono: charriot a 10° y se corta sólo con su volante', () => {
  const s = setup('cono', 280)
  s.turn('c', -20)
  run(s, 3)
  s.setAngle(10)
  start(s)
  for (const d of [37, 34, 31, 29, 28]) {
    goX(s, 92)
    // el charriot sube 2·tan(10°) por milímetro: el Ø se pone en x = 92 para que dé d en la punta (90)
    goD(s, d - 4 * Math.tan((10 * Math.PI) / 180))
    s.timeScale = 5
    s.jogC = 2
    for (let i = 0; i < 100000 && s.comp < 46; i++) s.step(DT)
    s.jogC = 0
    s.timeScale = 1
    goD(s, 60)
    s.turn('c', -s.comp)
    run(s, 4)
  }
  stop(s)
  near(s.diameterAt(89), 28.35, 0.1)
  near(s.diameterAt(57), 39.65, 0.1)
  const r = checkMission(s, mission('cono'))
  assert.equal(r.score, 100, show(r, s))
})

function plunge(s, x, d) {
  goX(s, x)
  s.jogR = -1
  for (let i = 0; i < 100000 && s.rad > d / 2 + 1e-9; i++) {
    if (s.rad - d / 2 < 0.02) s.jogR = -0.1
    s.step(DT)
  }
  s.jogR = 0
  goD(s, 50)
}

test('ranura en dos entradas', () => {
  const s = setup('ranura', 710)
  goD(s, 60)
  s.setTool('tronzar')
  start(s)
  for (const x of [64, 67]) plunge(s, x, 28)
  stop(s)
  const r = checkMission(s, mission('ranura'))
  assert.equal(r.score, 100, show(r, s))
})

test('la cuchilla de ranurar se rompe si se mueve de costado', () => {
  const s = setup('ranura', 710)
  goD(s, 60)
  s.setTool('tronzar')
  start(s)
  goX(s, 64)
  goD(s, 36)
  goX(s, 60)
  assert.ok(s.broken)
})

test('el chaflán no se lleva el resto de la punta', () => {
  const s = setup('ranura', 710)
  goD(s, 60)
  s.setTool('chaflan')
  start(s)
  plunge(s, 90, 36)
  near(s.length(), 90, 0.01)
  near(s.diameterAt(89), 38, 0.3)
  near(s.diameterAt(80), 40, 0.01)
})

/** una pasada de rosca con la tuerca siempre cerrada: corta, sale en la salida y vuelve con marcha atrás */
function pasada(s, depth, { abrir = false } = {}) {
  goD(s, 20 - 2 * depth)
  s.setNut(true)
  s.setDir(1)
  for (let i = 0; i < 40000 && s.x > 59; i++) s.step(DT)
  s.turn('r', 14 - s.rad)
  run(s, 0.6)
  s.setDir(0)
  run(s, 3)
  if (abrir) {
    s.setNut(false)
    goX(s, 95)
  } else {
    s.setDir(-1)
    for (let i = 0; i < 100000 && s.x < 95; i++) s.step(DT)
    s.setDir(0)
    run(s, 3)
  }
}
function hastaRosca(pitchIdx) {
  const s = setup('rosca', 280)
  start(s)
  for (const d of [23, 21, 20]) turning(s, d, 54, 92)
  goD(s, 50)
  s.setTool('tronzar')
  for (const x of [54, 57]) plunge(s, x, 16)
  s.setTool('chaflan')
  plunge(s, 90, 16)
  stop(s)
  s.setTool('roscar')
  s.setPitch(pitchIdx)
  s.setSpeed(SPEEDS.indexOf(70))
  goX(s, 95)
  return s
}

test('rosca M20 × 2,5 completa', () => {
  const s = hastaRosca(3)
  for (const p of [0.3, 0.6, 0.85, 1.1, 1.3, 1.45, 1.53]) pasada(s, p)
  goD(s, 50)
  assert.ok(s.x > 53)
  const r = checkMission(s, mission('rosca'))
  assert.equal(r.score, 100, show(r, s))
})

test('abrir la media tuerca cruza la rosca de 2,5 y no la de 2', () => {
  const cruza = (idx) => {
    const s = hastaRosca(idx)
    for (const p of [0.3, 0.6, 0.85, 1.1, 1.3]) pasada(s, p, { abrir: true })
    return s.thBad.some((v) => v)
  }
  assert.equal(cruza(3), true)
  assert.equal(cruza(2), false)
})

function buje(centrar) {
  const s = setup('buje', 450)
  start(s)
  for (const x of [49, 48]) facing(s, x)
  for (const d of [37, 34]) turning(s, d, 18, 52)
  goD(s, 60)
  stop(s)
  s.setTail(true)
  run(s, 6)
  if (centrar) {
    start(s)
    goQ(s, 16)
    goQ(s, 0)
    stop(s)
  }
  s.setTailTool('broca12')
  start(s)
  for (const q of [35, 60, 72]) {
    goQ(s, q)
    goQ(s, 5)
  }
  goQ(s, 0)
  stop(s)
  return s
}
test('buje: centrar y agujerear de lado a lado', () => {
  const s = buje(true)
  const r = checkMission(s, mission('buje'))
  assert.equal(r.score, 100, show(r, s))
})
test('sin centrar antes, el agujero queda corrido', () => {
  assert.ok(buje(false).offCenter)
})
test('empujar la broca de golpe la rompe', () => {
  const s = setup('buje', 180)
  goD(s, 60)
  s.setTail(true)
  run(s, 6)
  start(s)
  s.jogQ = 12
  run(s, 2)
  assert.ok(s.drillBroken)
})
test('el refrigerante baja la temperatura', () => {
  const heat = (coolant) => {
    const s = ready('acero', 450)
    s.coolant = coolant
    goX(s, 92)
    goD(s, 38)
    s.setAuto('x', -1)
    run(s, 6)
    return s.heat
  }
  assert.ok(heat(true) < heat(false) * 0.6)
})

test('la práctica guiada avanza sólo cuando cada paso está bien hecho', async () => {
  const { PASOS, problema } = await import('../src/tornosim/pasosGuia.ts')
  const s = new LatheSim()
  const m = mission('refrentado')
  s.resetPiece(m.material, m.stockD, m.stockL)
  const c = { medida: null, entregada: false }
  let i = 0
  const avanza = () => {
    while (i < PASOS.length && !problema(s, i) && PASOS[i].ok(s, c)) i++
    return i
  }
  assert.equal(avanza(), 0)
  s.setSafety('ajustada', true)
  assert.equal(avanza(), 0, 'sin anteojos no sigue')
  s.setSafety('anteojos', true)
  assert.equal(avanza(), 2)
  s.setSafety('llave', false)
  s.setSafety('proteccion', true)
  s.setSpeed(SPEEDS.indexOf(450))
  assert.equal(avanza(), 4, 'con otra velocidad no sigue')
  s.setSpeed(SPEEDS.indexOf(710))
  s.setPower(true)
  assert.equal(avanza(), 6)
  s.setSafety('anteojos', false)
  assert.equal(problema(s, i).donde, 'anteojos', 'si se los saca, lo hace volver')
  s.setSafety('anteojos', true)
  s.setDir(1)
  assert.equal(avanza(), 6, 'espera a que tome velocidad')
  run(s, 2)
  assert.equal(avanza(), 7)
  for (const x of [89, 88, 87]) {
    goX(s, x + 1)
    const antes = i
    assert.equal(avanza(), antes)
    goX(s, x)
    assert.equal(avanza(), antes + 1)
    s.setAuto('r', -1)
    for (let k = 0; k < 400000 && s.rad > -0.3; k++) s.step(DT)
    assert.equal(avanza(), antes + 2, 'no sigue sin desembragar')
    s.setAuto('r', 0)
    goX(s, x + 6)
    goD(s, 44)
    assert.equal(avanza(), antes + 3)
  }
  s.setDir(0)
  run(s, 3)
  avanza()
  c.medida = 85
  assert.equal(avanza(), PASOS.length - 2, 'una medida mal leída no pasa')
  c.medida = 87
  assert.equal(avanza(), PASOS.length - 1)
  c.entregada = true
  assert.equal(avanza(), PASOS.length)
  assert.equal(checkMission(s, m).score, 100)
})

test('refrentar apenas corrido de la medida, dentro de lo que acepta la guía, da 100', () => {
  for (const x of [86.88, 86.95, 87.05, 87.12]) {
    const s = ready('aluminio', 710)
    for (const v of [89, 88, x]) facing(s, v)
    stop(s)
    const r = checkMission(s, mission('refrentado'))
    assert.equal(r.score, 100, x + ' ' + JSON.stringify(r.checks[0]))
  }
})
