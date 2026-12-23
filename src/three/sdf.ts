import * as THREE from 'three'

/* ------------------------------------------------------------------ */
/* Formas orgánicas a partir de distancias ("surface nets"): se         */
/* describe la pieza como mezcla suave de volúmenes simples y sale una  */
/* sola malla, con las uniones redondeadas como en una pieza forjada,   */
/* fundida o cosida.                                                    */
/* ------------------------------------------------------------------ */

export type Sdf = (x: number, y: number, z: number) => number
type P = [number, number, number]

const { abs, hypot, max, min } = Math
const clamp = (x: number, a: number, b: number) => min(b, max(a, x))

/** Unión con las uniones redondeadas (k = radio aproximado del filete). */
export const smin = (a: number, b: number, k: number) => {
  const h = max(k - abs(a - b), 0) / k
  return min(a, b) - h * h * k * 0.25
}
/** Intersección redondeada (para restar: smax(a, -b, k)). */
export const smax = (a: number, b: number, k: number) => -smin(-a, -b, k)

/** Caja de medias medidas (hx, hy, hz) con los cantos redondeados. */
export const box = (x: number, y: number, z: number, hx: number, hy: number, hz: number, r = 0) => {
  const qx = abs(x) - hx + r
  const qy = abs(y) - hy + r
  const qz = abs(z) - hz + r
  return hypot(max(qx, 0), max(qy, 0), max(qz, 0)) + min(max(qx, qy, qz), 0) - r
}

export const ellipsoid = (x: number, y: number, z: number, a: number, b: number, c: number) => {
  const k0 = hypot(x / a, y / b, z / c)
  const k1 = hypot(x / (a * a), y / (b * b), z / (c * c))
  return k1 < 1e-9 ? -min(a, b, c) : (k0 * (k0 - 1)) / k1
}

/** Tramo redondo de radio ra (en a) a rb (en b). */
export const cone = (x: number, y: number, z: number, a: P, b: P, ra: number, rb: number) => {
  const bx = b[0] - a[0]
  const by = b[1] - a[1]
  const bz = b[2] - a[2]
  const px = x - a[0]
  const py = y - a[1]
  const pz = z - a[2]
  const t = clamp((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz), 0, 1)
  return hypot(px - bx * t, py - by * t, pz - bz * t) - (ra + (rb - ra) * t)
}

/** Convierte la función en malla. `uv` = repeticiones de textura por unidad (proyección por cara). */
export function sdfGeometry(f: Sdf, lo: P, hi: P, step: number, uv = 1) {
  const nx = Math.ceil((hi[0] - lo[0]) / step) + 1
  const ny = Math.ceil((hi[1] - lo[1]) / step) + 1
  const nz = Math.ceil((hi[2] - lo[2]) / step) + 1
  const val = new Float32Array(nx * ny * nz)
  const at = (i: number, j: number, k: number) => i + nx * (j + ny * k)
  // de a bloques: si el centro está lejos de la superficie, todo el bloque queda afuera (o adentro) y no hace
  // falta calcularlo punto por punto; si está cerca, se parte en ocho. Es la mayor parte del tiempo en las compus lentas.
  const bloque = (i0: number, j0: number, k0: number, B: number) => {
    if (i0 >= nx || j0 >= ny || k0 >= nz) return
    const m = (B - 1) / 2
    const c = f(lo[0] + (i0 + m) * step, lo[1] + (j0 + m) * step, lo[2] + (k0 + m) * step)
    if (B === 1) val[at(i0, j0, k0)] = c
    else if (abs(c) > step * B * 1.48) {
      for (let k = k0; k < k0 + B && k < nz; k++) for (let j = j0; j < j0 + B && j < ny; j++) for (let i = i0; i < i0 + B && i < nx; i++) val[at(i, j, k)] = c
    } else {
      const q = B / 2
      for (let o = 0; o < 8; o++) bloque(i0 + (o & 1) * q, j0 + ((o >> 1) & 1) * q, k0 + (o >> 2) * q, q)
    }
  }
  for (let k = 0; k < nz; k += 8) for (let j = 0; j < ny; j += 8) for (let i = 0; i < nx; i += 8) bloque(i, j, k, 8)

  const cell = new Int32Array(nx * ny * nz).fill(-1)
  const pos: number[] = []
  const nor: number[] = []
  const e = step * 0.35
  for (let k = 0; k < nz - 1; k++)
    for (let j = 0; j < ny - 1; j++)
      for (let i = 0; i < nx - 1; i++) {
        if (abs(val[at(i, j, k)]) > step * 3) continue // celda lejos de la superficie
        let n = 0
        let sx = 0
        let sy = 0
        let sz = 0
        // cruces de la superficie en las 12 aristas de la celda
        for (let a = 0; a < 8; a++)
          for (let b = 1; b < 8; b <<= 1) {
            if (a & b) continue
            const c = a | b
            const va = val[at(i + (a & 1), j + ((a >> 1) & 1), k + (a >> 2))]
            const vc = val[at(i + (c & 1), j + ((c >> 1) & 1), k + (c >> 2))]
            if (va < 0 === vc < 0) continue
            const t = va / (va - vc)
            sx += (a & 1) + (b === 1 ? t : 0)
            sy += ((a >> 1) & 1) + (b === 2 ? t : 0)
            sz += (a >> 2) + (b === 4 ? t : 0)
            n++
          }
        if (!n) continue
        let x = lo[0] + (i + sx / n) * step
        let y = lo[1] + (j + sy / n) * step
        let z = lo[2] + (k + sz / n) * step
        let gx = f(x + e, y, z) - f(x - e, y, z)
        let gy = f(x, y + e, z) - f(x, y - e, z)
        let gz = f(x, y, z + e) - f(x, y, z - e)
        const l = hypot(gx, gy, gz) || 1
        gx /= l
        gy /= l
        gz /= l
        // se acerca el vértice a la superficie exacta: las caras planas quedan lisas
        const d = clamp(f(x, y, z), -step * 0.5, step * 0.5)
        x -= gx * d
        y -= gy * d
        z -= gz * d
        cell[at(i, j, k)] = pos.length / 3
        pos.push(x, y, z)
        nor.push(gx, gy, gz)
      }
  const idx: number[] = []
  const quad = (a: number, b: number, c: number, d: number, flip: boolean) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return
    if (flip) idx.push(a, c, b, a, d, c)
    else idx.push(a, b, c, a, c, d)
  }
  for (let k = 1; k < nz - 1; k++)
    for (let j = 1; j < ny - 1; j++)
      for (let i = 1; i < nx - 1; i++) {
        const s = val[at(i, j, k)] < 0
        if (s !== val[at(i + 1, j, k)] < 0) quad(cell[at(i, j - 1, k - 1)], cell[at(i, j, k - 1)], cell[at(i, j, k)], cell[at(i, j - 1, k)], !s)
        if (s !== val[at(i, j + 1, k)] < 0) quad(cell[at(i - 1, j, k - 1)], cell[at(i - 1, j, k)], cell[at(i, j, k)], cell[at(i, j, k - 1)], !s)
        if (s !== val[at(i, j, k + 1)] < 0) quad(cell[at(i - 1, j - 1, k)], cell[at(i, j - 1, k)], cell[at(i, j, k)], cell[at(i - 1, j, k)], !s)
      }
  // cada triángulo toma la textura desde el eje que mira: así no se estira en los costados
  const seen = new Map<number, number>()
  const p2: number[] = []
  const n2: number[] = []
  const t2: number[] = []
  for (let q = 0; q < idx.length; q += 3) {
    let ax = 0
    let best = -1
    for (let c = 0; c < 3; c++) {
      const m = abs(nor[idx[q] * 3 + c] + nor[idx[q + 1] * 3 + c] + nor[idx[q + 2] * 3 + c])
      if (m > best) {
        best = m
        ax = c
      }
    }
    for (let c = 0; c < 3; c++) {
      const v = idx[q + c]
      const key = v * 3 + ax
      let w = seen.get(key)
      if (w === undefined) {
        w = p2.length / 3
        seen.set(key, w)
        const [x, y, z] = [pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]]
        p2.push(x, y, z)
        n2.push(nor[v * 3], nor[v * 3 + 1], nor[v * 3 + 2])
        t2.push((ax === 0 ? z : x) * uv, (ax === 1 ? z : y) * uv)
      }
      idx[q + c] = w
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(p2, 3))
  g.setAttribute('normal', new THREE.Float32BufferAttribute(n2, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(t2, 2))
  g.setIndex(idx)
  return g
}

/** Tubo suave que pasa por los puntos dados. */
export const tube = (pts: P[], r: number, seg = pts.length * 8, radial = 10, closed = false) =>
  new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), closed, 'centripetal'), seg, r, radial, closed)

const guardados = new Map<string, unknown>()
/** Guarda lo que cuesta calcular: al volver a abrir el modelo aparece al instante. */
export function guardado<T>(clave: string, armar: () => T): T {
  if (!guardados.has(clave)) guardados.set(clave, armar())
  return guardados.get(clave) as T
}
