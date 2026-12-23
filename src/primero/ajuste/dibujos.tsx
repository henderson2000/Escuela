import { useId } from 'react'
import { Dibujo } from '../../components/Dibujo'

/** La lima con sus partes, a la vista y con la espiga marcada adentro del mango. */
export function PartesLima() {
  return (
    <Dibujo viewBox="0 0 680 170" label="La lima y sus partes: mango, virola, espiga, cuerpo y punta">
      {(id) => (
        <>
          <defs>
            <pattern id={`${id}pic`} width={9} height={7} patternUnits="userSpaceOnUse">
              <path d="M-1 8 L10 -1" stroke="#20262e" strokeWidth={1.5} />
              <path d="M-1 -1 L10 8" stroke="#dfe6ee" strokeWidth={0.7} opacity={0.6} />
            </pattern>
          </defs>
          <ellipse cx={350} cy={122} rx={310} ry={7} fill="#000" opacity={0.35} />
          {/* cuerpo */}
          <path d="M250 66 H560 Q630 70 652 84 Q655 90 652 96 Q630 110 560 114 H250z" fill={`url(#${id}acero)`} stroke="#1a2028" />
          <path d="M262 70 H560 Q628 74 648 86 Q650 90 648 94 Q628 106 560 110 H262z" fill={`url(#${id}pic)`} />
          <path d="M250 66 H560 Q630 70 652 84" fill="none" stroke="#fff" opacity={0.5} />
          {/* talón, espiga y mango */}
          <path d="M250 66 Q226 72 216 82 L190 85 V95 L216 98 Q226 108 250 114z" fill={`url(#${id}acero)`} stroke="#1a2028" />
          <path d="M190 74 Q160 60 120 60 Q60 58 34 72 Q18 90 34 108 Q60 122 120 120 Q160 120 190 106z" fill={`url(#${id}madera)`} stroke="#4b2b12" />
          <path d="M44 80 Q110 70 182 82 M40 96 Q110 108 182 98 M60 88 H176" stroke="#6b3f1a" opacity={0.45} fill="none" />
          <path d="M46 72 Q90 62 140 66" stroke="#fff" strokeWidth={3} opacity={0.35} fill="none" strokeLinecap="round" />
          <rect x={186} y={72} width={18} height={36} rx={2} fill={`url(#${id}acero)`} stroke="#1a2028" />
          <path d="M186 86 L84 89 V91 L186 94" fill="none" stroke="#38bdf8" strokeWidth={1.4} strokeDasharray="5 4" />
          <path className="guia" d="M66 34 V62 M195 34 V72 M430 34 V66 M640 34 V78 M130 146 V92" />
          <text x={66} y={26} className="medio">Mango</text>
          <text x={195} y={26} className="medio">Virola</text>
          <text x={430} y={26} className="medio">Cuerpo (picado)</text>
          <text x={640} y={26} className="medio">Punta</text>
          <text x={130} y={162} className="medio cota-t">Espiga (adentro del mango)</text>
        </>
      )}
    </Dibujo>
  )
}

/** Lima vista de costado o de arriba, para los simuladores: largo L, alto H, centrada en 0. */
export function LimaChica({ largo, alto, color = '#38bdf8' }: { largo: number; alto: number; color?: string }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '')
  const m = Math.min(46, largo * 0.42)
  const x0 = -largo / 2
  return (
    <g>
      <defs>
        <linearGradient id={`${id}a`} x1={0} y1={0} x2={0} y2={1}>
          <stop offset={0} stopColor="#f1f5f9" />
          <stop offset={0.5} stopColor="#94a3b8" />
          <stop offset={1} stopColor="#475569" />
        </linearGradient>
        <linearGradient id={`${id}m`} x1={0} y1={0} x2={0} y2={1}>
          <stop offset={0} stopColor="#e0ad72" />
          <stop offset={1} stopColor="#80501f" />
        </linearGradient>
        <pattern id={`${id}p`} width={4} height={4} patternUnits="userSpaceOnUse">
          <path d="M0 4 L4 0" stroke="#1f2937" strokeWidth={0.9} />
        </pattern>
      </defs>
      <path d={`M${x0} ${-alto / 2} H${-x0 - alto} L${-x0} ${-alto * 0.2} V${alto * 0.2} L${-x0 - alto} ${alto / 2} H${x0}z`} fill={`url(#${id}a)`} stroke={color} strokeWidth={0.8} />
      <path d={`M${x0} ${-alto / 2} H${-x0 - alto} L${-x0} ${-alto * 0.2} V${alto * 0.2} L${-x0 - alto} ${alto / 2} H${x0}z`} fill={`url(#${id}p)`} />
      <rect x={x0 - 8} y={-alto * 0.22} width={9} height={alto * 0.44} fill="#94a3b8" />
      <rect x={x0 - 8 - m} y={-alto * 0.62} width={m} height={alto * 1.24} rx={alto * 0.55} fill={`url(#${id}m)`} />
      <rect x={x0 - 12} y={-alto * 0.5} width={4} height={alto} fill="#cbd5e1" />
    </g>
  )
}
