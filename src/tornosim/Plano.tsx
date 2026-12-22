import { MATERIALS, MISSIONS, coneAngle, stockDOf, threadDepth, type LatheSim, type Mission, type Tramo } from './engine'
import { useWatch } from './Paneles'

const n1 = (v: number) => String(v).replace('.', ',')

interface Zona extends Partial<Tramo> {
  x0: number
  x1: number
  /** Ø del lado del plato y del lado de la punta */
  a: number
  b: number
  /** hay que mecanizarlo */
  corta: boolean
}

/** tramos del plano, desde el plato hacia la punta */
function zonas(m: Mission): Zona[] {
  const out: Zona[] = []
  const stock = stockDOf(m)
  let end = m.length
  for (const s of m.steps) {
    out.unshift({ ...s, x0: end - s.len, x1: end, a: s.d2 ?? s.d, b: s.d, corta: s.d !== stock || s.d2 !== undefined })
    end -= s.len
  }
  if (end > 0) out.unshift({ x0: 0, x1: end, a: stock, b: stock, corta: false })
  return out
}

/** Plano de la pieza como una hoja de dibujo técnico: vista con cotas y tolerancias, eje, rugosidad y rótulo. */
export function Plano({ sim, mission }: { sim: LatheSim; mission: Mission | null }) {
  useWatch(() => [sim.version, sim.x.toFixed(1), sim.rad.toFixed(1), sim.tool, sim.tailNear, sim.quill.toFixed(1)].join(), 200)
  const W = 420
  const H = 262
  const k = 3.4 // px por mm
  const x0 = 44
  const cy = 92
  const X = (x: number) => x0 + x * k
  const Y = (r: number) => cy - r * k
  const R = sim.stockR
  const Lb = sim.stockL
  const p = (x: number, r: number) => `${X(x).toFixed(1)} ${Y(r).toFixed(1)}`

  // la pieza como está ahora: mitad de arriba y su espejo, con el agujero sin pintar
  const lado = (s: 1 | -1) => {
    let ida = ''
    let vuelta = ''
    for (let x = 0; x <= Lb; x += 0.5) {
      const r = sim.diameterAt(x) / 2
      const h = Math.min(r, sim.boreAt(x) / 2)
      ida += `${ida ? ' L' : 'M'} ${p(x, s * r)}`
      vuelta = ` L ${p(x, s * h)}` + vuelta
    }
    return ida + vuelta + ' Z'
  }
  let rosca = ''
  for (let i = 0; i < sim.th.length; i += 2) if (sim.th[i] > 0.1 && sim.r[i] > 0) for (const s of [1, -1]) rosca += `M ${p(i / 4, s * (sim.r[i] - sim.th[i]))} h ${0.5 * k} `

  const Z = mission ? zonas(mission) : []
  const L = mission?.length ?? 0
  const ch = mission?.chaflan ?? 0
  // contorno pedido
  const arriba: [number, number][] = []
  Z.forEach((z, i) => {
    arriba.push([z.x0, z.a / 2])
    if (ch && i === Z.length - 1) arriba.push([z.x1 - ch, z.b / 2], [z.x1, z.b / 2 - ch])
    else arriba.push([z.x1, z.b / 2])
  })
  const contorno = arriba.length ? 'M ' + [...arriba, ...[...arriba].reverse().map(([x, r]) => [x, -r] as [number, number])].map(([x, r]) => p(x, r)).join(' L ') + ' Z' : ''
  const aristas = Z.slice(1).map((z, i) => ({ x: z.x0, r: Math.max(z.a, Z[i].b) / 2 }))
  if (ch) aristas.push({ x: L - ch, r: Z[Z.length - 1].b / 2 })
  const hr = (mission?.hole ?? 0) / 2
  // medio corte: abajo se ve la pieza cortada, con el rayado y el agujero
  const corte = hr ? 'M ' + [[0, -hr] as [number, number], ...arriba.map(([x, r]) => [x, -r] as [number, number]), [L, -hr] as [number, number]].map(([x, r]) => p(x, r)).join(' L ') + ' Z' : ''

  const abajo = Y(-R)
  const cotaH = (xa: number, xb: number, y: number, txt: string, key: string) => {
    const corta = (xb - xa) * k < 24 // no entran las flechas adentro: van por afuera
    return (
      <g key={key} className="ts-cota">
        <path d={`M ${X(xa)} ${abajo + 3} V ${y + 4} M ${X(xb)} ${abajo + 3} V ${y + 4} M ${X(xa) - (corta ? 13 : 0)} ${y} H ${X(xb) + (corta ? 13 : 0)}`} />
        <path className="flecha" d={corta ? `M ${X(xa)} ${y} l -8 -2.4 v 4.8 Z M ${X(xb)} ${y} l 8 -2.4 v 4.8 Z` : `M ${X(xa)} ${y} l 8 -2.4 v 4.8 Z M ${X(xb)} ${y} l -8 -2.4 v 4.8 Z`} />
        <text x={(X(xa) + X(xb)) / 2} y={y - 3.5} textAnchor="middle">
          {txt}
        </text>
      </g>
    )
  }
  /** cota de diámetro; `ref` marca desde dónde salen las líneas auxiliares cuando va por afuera de la pieza */
  const cotaD = (px: number, d: number, txt: string, key: string, ref?: number) => (
    <g key={key} className="ts-cota">
      {ref !== undefined && <path d={`M ${X(ref) + 2} ${Y(d / 2)} H ${px + 4} M ${X(ref) + 2} ${Y(-d / 2)} H ${px + 4}`} />}
      <path d={`M ${px} ${Y(d / 2)} V ${Y(-d / 2)}`} />
      <path className="flecha" d={`M ${px} ${Y(d / 2)} l -2.4 8 h 4.8 Z M ${px} ${Y(-d / 2)} l -2.4 -8 h 4.8 Z`} />
      <text transform={`translate(${px - 4} ${cy}) rotate(-90)`} textAnchor="middle" className="fondo">
        {txt}
      </text>
    </g>
  )
  const tol = mission ? ` ±${n1(mission.tolD)}` : ''
  const cono = Z.find((z) => z.d2 !== undefined)
  const filete = Z.find((z) => z.paso)
  const afuera = X(L) + 20
  const punta = sim.tailNear ? sim.drillX : null

  return (
    <svg className="ts-plano" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={mission ? `Plano: ${mission.desc}` : 'Dibujo de la pieza'} data-guia="plano">
      <defs>
        <pattern id="ts-rayado" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <path d="M 0 0 V 5" stroke="#7b8894" strokeWidth="1" />
        </pattern>
      </defs>
      <rect x="6" y="6" width={W - 12} height={H - 12} className="marco" />
      {/* mordazas del plato */}
      <rect x={14} y={Y(R) - 9} width={x0 - 14} height={9} fill="url(#ts-rayado)" stroke="#7b8894" />
      <rect x={14} y={Y(-R)} width={x0 - 14} height={9} fill="url(#ts-rayado)" stroke="#7b8894" />
      <path d={lado(1)} className="hecho" />
      <path d={lado(-1)} className="hecho" />
      {rosca && <path d={rosca} className="fina azul" />}
      {corte && <path d={corte} fill="url(#ts-rayado)" />}
      {contorno && <path d={contorno} className="contorno" />}
      {aristas.map((a) => (
        <path key={a.x} d={`M ${p(a.x, a.r)} L ${p(a.x, corte ? 0 : -a.r)}`} className="contorno" />
      ))}
      {corte && <path d={`M ${p(0, -hr)} L ${p(L, -hr)}`} className="contorno" />}
      {/* rosca simplificada: el fondo del filete va con línea fina */}
      {filete && [1, -1].map((s) => <path key={s} className="fina" d={`M ${p(filete.x0, s * (filete.b / 2 - threadDepth(filete.paso!)))} L ${p(filete.x1 - ch / 2, s * (filete.b / 2 - threadDepth(filete.paso!)))}`} />)}
      <line x1={10} y1={cy} x2={mission ? X(Math.max(L, 60)) + 12 : W - 14} y2={cy} className="eje" />

      {/* diámetros */}
      {Z.map((z) => {
        if (z.d2 !== undefined || z.paso) return null
        if (!z.corta && z.x0 > 0) return null // el material sin tocar ya está acotado junto al plato
        const px = X(z.x0 + (z.x1 - z.x0) * (z.ranura ? 0.72 : 0.5))
        return cotaD(px, z.a, `Ø${n1(z.a)}${z.corta ? tol : ''}`, `d${z.x0}`)
      })}
      {cono && cotaD(afuera, cono.b, `Ø${n1(cono.b)}${tol}`, 'dcono', L)}
      {filete && cotaD(afuera, filete.b, `M${filete.b} × ${n1(filete.paso!)}`, 'drosca', L - ch)}
      {hr > 0 && cotaD(afuera, 2 * hr, '', 'dagujero', L)}
      {hr > 0 && (
        <text x={afuera + 8} y={cy + 4}>
          Ø{n1(2 * hr)} pasante
        </text>
      )}
      {cono && (
        <g className="ts-cota">
          <path d={`M ${p(cono.x1, cono.b / 2)} H ${X(cono.x0 + 2)}`} strokeDasharray="4 2" />
          <text x={X(cono.x0 + 9)} y={Y(cono.b / 2) - 3}>
            {Math.round(coneAngle(cono as Tramo))}°
          </text>
        </g>
      )}
      {ch > 0 && (
        <g className="ts-cota">
          <path d={`M ${p(L - ch / 2, Z[Z.length - 1].b / 2 - ch / 2)} l -12 -26 h -40`} />
          <text x={X(L - ch / 2) - 51} y={Y(Z[Z.length - 1].b / 2 - ch / 2) - 30}>
            {n1(ch)} × 45°
          </text>
        </g>
      )}
      {/* largos */}
      {mission && Z.filter((z) => z.corta || z.x0 > 0).map((z) => cotaH(z.x0, z.x1, abajo + 18, n1(z.x1 - z.x0), `l${z.x0}`))}
      {mission && cotaH(0, L, abajo + 36, `${n1(L)} ±${n1(mission.tolL)}`, 'total')}
      {/* rugosidad general */}
      {mission && (
        <g className="ts-cota">
          <path d={`M ${W - 52} 24 l 5 9 l 9 -17 h 20`} />
          <text x={W - 36} y={27}>
            3,2
          </text>
        </g>
      )}
      {/* la herramienta que está trabajando */}
      {punta === null && sim.x <= Lb + 14 && sim.rad < R + 4 && (
        <path
          className="cuchilla"
          d={`M ${X(sim.x)} ${2 * cy - Y(sim.rad)} ${{ cilindrar: 'l 3 13 h 9 v -9 Z', tronzar: `v 16 h ${3 * k} v -16 Z`, roscar: 'l -4 8 v 8 h 8 v -8 Z', chaflan: 'l -9 9 v 7 h 18 v -7 Z' }[sim.tool]}`}
        />
      )}
      {punta !== null && punta < Lb + 14 && <path className="cuchilla" d={`M ${X(punta)} ${cy} l 8 -13 H ${W - 12} v 26 H ${X(punta) + 8} Z`} opacity={0.55} />}
      {/* rótulo */}
      <g className="rotulo">
        <path d={`M 6 ${H - 42} H ${W - 6} M 6 ${H - 24} H ${W - 6} M 150 ${H - 42} V ${H - 6} M 268 ${H - 42} V ${H - 6} M 340 ${H - 42} V ${H - 6}`} />
        <text x="12" y={H - 29} className="fuerte">
          ITS VILLADA
        </text>
        <text x="12" y={H - 11}>
          Taller de Torno
        </text>
        <text x="156" y={H - 29} className="fuerte">
          {mission ? mission.name.replace(/^\d+ · /, '') : 'Trabajo libre'}
        </text>
        <text x="156" y={H - 11}>
          {MATERIALS[sim.material].name}
        </text>
        <text x="274" y={H - 29}>
          Esc. 1:1
        </text>
        <text x="274" y={H - 11}>
          Cotas mm
        </text>
        <text x="346" y={H - 29}>
          Plano
        </text>
        <text x="346" y={H - 11} className="fuerte">
          {mission ? `T-0${MISSIONS.indexOf(mission) + 1}` : '—'}
        </text>
      </g>
    </svg>
  )
}
