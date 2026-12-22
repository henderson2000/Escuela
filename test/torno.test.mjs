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
