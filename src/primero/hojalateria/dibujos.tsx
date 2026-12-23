import { Dibujo } from '../../components/Dibujo'

/** Engrafado en tres pasos, visto de punta. */
export function PasosEngrafado() {
  const chapa = (d: string, c: string) => (
    <>
      <path d={d} fill="none" stroke="#10151c" strokeWidth={9.5} strokeLinejoin="round" />
      <path d={d} fill="none" stroke={c} strokeWidth={7} strokeLinejoin="round" />
    </>
  )
  const A = '#b9c3ce'
  const B = '#6fb7e6'
  return (
    <Dibujo viewBox="0 0 660 170" label="Engrafado: se pliegan los ganchos, se enganchan y se aplastan" pie="La unión engrafada, vista de punta: cada chapa de un color para seguir el recorrido.">
      {(id) => (
        <>
          <g>
            {chapa('M14 92 H92 Q104 92 104 78 Q104 64 92 64 H62', A)}
            {chapa('M206 64 H128 Q116 64 116 78 Q116 92 128 92 H158', B)}
            <text x={110} y={142} className="medio">1. Plegar los ganchos</text>
          </g>
          <path className="cota" d="M212 78 H238" markerEnd={`url(#${id}f)`} />
          <g transform="translate(232 0)">
            {chapa('M14 96 H112 Q126 96 126 78 Q126 72 112 72 H82', A)}
            {chapa('M206 60 H84 Q70 60 70 72 Q70 84 84 84 H108', B)}
            <text x={106} y={142} className="medio">2. Engancharlos</text>
          </g>
          <path className="cota" d="M442 78 H468" markerEnd={`url(#${id}f)`} />
          <g transform="translate(454 0)">
            {chapa('M14 94 H118 Q128 94 128 86 Q128 76 118 76 H80', A)}
            {chapa('M200 67 H78 Q68 67 68 76 Q68 85 78 85 H114', B)}
            <path className="cota" d="M98 20 V54" markerEnd={`url(#${id}f)`} />
            <rect x={56} y={99} width={84} height={16} rx={2} fill={`url(#${id}acero)`} />
            <text x={100} y={142} className="medio">3. Aplastar</text>
          </g>
        </>
      )}
    </Dibujo>
  )
}

/** Punzón y matriz en V plegando una chapa. */
export function PunzonMatriz() {
  return (
    <Dibujo viewBox="0 0 660 200" label="Plegado con punzón y matriz en V" pie="El punzón baja y empuja la chapa adentro de la V de la matriz.">
      {(id) => (
        <>
          {[0, 330].map((x, k) => (
            <g key={x} transform={`translate(${x} 0)`}>
              <path d={k ? 'M138 14 H192 V72 L165 122 L138 72z' : 'M138 14 H192 V42 L165 88 L138 42z'} fill={`url(#${id}aceroH)`} stroke="#1a2028" />
              <path d="M95 178 V126 H137 L165 168 L193 126 H235 V178z" fill={`url(#${id}acero)`} stroke="#1a2028" />
              <path d={k ? 'M68 74 L165 128 L262 74' : 'M56 121 H274'} fill="none" stroke="#10151c" strokeWidth={9} strokeLinejoin="round" />
              <path d={k ? 'M68 74 L165 128 L262 74' : 'M56 121 H274'} fill="none" stroke="#7cc4f2" strokeWidth={6} strokeLinejoin="round" />
              <path className="cota" d="M216 20 V60" markerEnd={`url(#${id}f)`} />
            </g>
          ))}
          <text x={22} y={40}>Punzón</text>
          <path className="guia" d="M74 36 H138 M66 150 H95" />
          <text x={16} y={154}>Matriz</text>
          <text x={14} y={112}>Chapa</text>
          <text x={165} y={196} className="medio chico">antes</text>
          <text x={495} y={196} className="medio chico">después</text>
        </>
      )}
    </Dibujo>
  )
}
