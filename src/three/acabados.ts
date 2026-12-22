import * as THREE from 'three'
import { canvasTex, normalTex, rng, smoothNoise } from './models/segundo/soldaduraShared'

/* ------------------------------------------------------------------ */
/* Acabados de taller compartidos: acero rectificado, forjado, fundido, */
/* limado, pintado y madera. Las marcas de uso van en la rugosidad: así */
/* el metal refleja desparejo, como el de verdad, sin cambiar de color. */
/* ------------------------------------------------------------------ */

const std = (p: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(p)
const v2 = (k: number) => new THREE.Vector2(k, k)

/** Rugosidad con roces y huellas (canal verde). */
export const USO_R = canvasTex(
  256,
  256,
  (ctx, w, h) => {
    ctx.fillStyle = 'rgb(255,170,255)'
    ctx.fillRect(0, 0, w, h)
    const r = rng(23)
    for (let i = 0; i < 40; i++) {
      const x = r() * w
      const y = r() * h
      const rad = 14 + r() * 46
      const g = ctx.createRadialGradient(x, y, 0, x, y, rad)
      const v = r() < 0.5 ? 235 : 120
      g.addColorStop(0, `rgba(255,${v},255,0.45)`)
      g.addColorStop(1, `rgba(255,${v},255,0)`)
      ctx.fillStyle = g
      ctx.fillRect(0, 0, w, h)
    }
    for (let i = 0; i < 90; i++) {
      ctx.strokeStyle = `rgba(255,${r() < 0.5 ? 250 : 110},255,${0.15 + r() * 0.3})`
      ctx.lineWidth = 0.5 + r()
      const x = r() * w
      const y = r() * h
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.lineTo(x + (r() - 0.5) * 90, y + (r() - 0.5) * 30)
      ctx.stroke()
    }
  },
  [1, 1],
  false,
)

const ruido = (seed: number, n: number) => {
  const r = rng(seed)
  const a = Float32Array.from({ length: n * n }, () => r())
  return (x: number, y: number) => {
    let s = 0
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) s += a[((y + j + n) % n) * n + ((x + i + n) % n)]
    return s / 9
  }
}

const f1 = ruido(31, 256)
const f2 = smoothNoise(7, 6)
/** Piel de fundición en arena (o pintura gruesa sobre fundición). */
export const FUNDICION_N = normalTex(256, (x, y) => f1(x, y) * 1.6 + f2(x, y, 256) * 0.5, 1.5)
/** Superficie forjada: ondulada, con golpes suaves. */
const g1 = smoothNoise(5, 5)
const g2 = smoothNoise(11, 11)
export const FORJA_N = normalTex(256, (x, y) => g1(x, y, 256) * 2.2 + g2(x, y, 256) * 0.9 + f1(x, y) * 0.35, 1.1)

/** Marcas cruzadas de lima. */
export const LIMA_N = (() => {
  const r = rng(77)
  const a = Float32Array.from({ length: 256 }, () => r())
  const b = Float32Array.from({ length: 256 }, () => r())
  return normalTex(256, (x, y) => a[(x + y) & 255] * 0.6 + b[(x * 2 - y + 512) & 255] * 0.4, 0.55)
})()
/** Rectificado: rayas finas y parejas en un solo sentido. */
export const RECTIFICADO_N = (() => {
  const r = rng(19)
  const a = Float32Array.from({ length: 256 }, () => r())
  return normalTex(256, (_, y) => a[y], 0.35)
})()

/** Fresno lustrado: veta larga con las líneas de los anillos. */
export const MADERA = canvasTex(256, 1024, (ctx, w, h) => {
  ctx.fillStyle = '#b98350'
  ctx.fillRect(0, 0, w, h)
  const r = rng(17)
  for (let i = 0; i < 190; i++) {
    const x0 = r() * w
    const dark = r() < 0.62
    ctx.strokeStyle = dark ? `rgba(104,60,26,${0.06 + r() * 0.2})` : `rgba(232,190,134,${0.06 + r() * 0.16})`
    ctx.lineWidth = 0.5 + r() * (i % 9 === 0 ? 7 : 1.8)
    ctx.beginPath()
    for (let y = 0; y <= h; y += 16) ctx.lineTo(x0 + Math.sin((y / h) * Math.PI * 2 + x0 * 0.02) * 9 + Math.sin((y / h) * Math.PI * 6 + x0 * 0.03) * 2.5, y)
    ctx.stroke()
  }
  // poros cortos, a favor de la veta
  for (let i = 0; i < 1500; i++) {
    ctx.fillStyle = `rgba(74,40,16,${0.12 + r() * 0.28})`
    ctx.fillRect(r() * w, r() * h, 1, 5 + r() * 16)
  }
})

export const AC = {
  pulido: std({ color: '#c3c8ce', metalness: 1, roughness: 0.24, roughnessMap: USO_R }),
  acero: std({ color: '#a9aeb5', metalness: 1, roughness: 0.46, roughnessMap: USO_R, normalMap: RECTIFICADO_N, normalScale: v2(0.5) }),
  forja: std({ color: '#4b4e53', metalness: 0.85, roughness: 0.68, roughnessMap: USO_R, normalMap: FORJA_N, normalScale: v2(0.3) }),
  pavonado: std({ color: '#2a2f38', metalness: 0.85, roughness: 0.5, roughnessMap: USO_R }),
  limado: std({ color: '#a7acb3', metalness: 0.95, roughness: 0.55, roughnessMap: USO_R, normalMap: LIMA_N, normalScale: v2(0.9) }),
  laton: std({ color: '#b9924c', metalness: 1, roughness: 0.4, roughnessMap: USO_R }),
  fundicionAzul: std({ color: '#234f77', metalness: 0.25, roughness: 0.62, roughnessMap: USO_R, normalMap: FUNDICION_N, normalScale: v2(0.5) }),
  fundicion: std({ color: '#53575c', metalness: 0.7, roughness: 0.75, normalMap: FUNDICION_N, normalScale: v2(0.6) }),
  goma: std({ color: '#17181a', roughness: 0.78, normalMap: FUNDICION_N, normalScale: v2(0.3) }),
  pvcRojo: std({ color: '#b3151d', roughness: 0.42, roughnessMap: USO_R }),
  madera: new THREE.MeshPhysicalMaterial({ map: MADERA, roughness: 0.5, clearcoat: 0.55, clearcoatRoughness: 0.3 }),
}

/** Perfil torneado con curvas suaves: pasa por los puntos dados (radio, alto), con n puntos intermedios. */
export const perfilSuave = (pts: [number, number][], n = 6): [number, number][] =>
  new THREE.SplineCurve(pts.map(([r, y]) => new THREE.Vector2(r, y))).getPoints((pts.length - 1) * n).map((p) => [Math.max(0, p.x), p.y])
