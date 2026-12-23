import { Dibujo } from '../../components/Dibujo'

/** Escamas del cordón visto de costado o de arriba: medias lunas parejas o irregulares. */
function escamas(x0: number, x1: number, y: number, h: number, paso: number, azar = 0) {
  let d = ''
  let k = 3
  for (let x = x0 + paso; x < x1; x += paso * (1 + azar * (((k = (k * 73) % 101) / 101) - 0.5))) {
    const q = h * (1 + azar * 0.5 * (((k * 31) % 101) / 101 - 0.5))
    d += `M${x.toFixed(1)} ${(y - q).toFixed(1)} q${(paso * 0.9).toFixed(1)} ${q.toFixed(1)} 0 ${(2 * q).toFixed(1)} `
  }
  return d
}

/** Corte del arco: qué hay en la punta del electrodo y cómo se va formando el cordón. */
export function CorteArco() {
  return (
    <Dibujo viewBox="0 0 640 330" label="Corte de la zona del arco: electrodo, gotas, charco de fusión, cordón y escoria" pie="El electrodo avanza hacia la derecha. Atrás queda el cordón, tapado por la escoria.">
      {(id) => (
        <>
          <rect x={20} y={200} width={600} height={90} rx={4} fill={`url(#${id}chapa)`} />
          {/* zona afectada por el calor y penetración */}
          <path d="M20 200 H420 C416 262 360 272 330 272 H20z" fill="#7b5a48" opacity={0.55} />
          <path d="M20 200 H404 C400 246 350 256 322 256 H20z" fill={`url(#${id}cordon)`} />
          <path d="M20 200 V176 C120 170 220 172 300 176 C330 178 345 190 356 202z" fill={`url(#${id}cordon)`} />
          <path d={escamas(30, 300, 214, 28, 17)} fill="none" stroke="#3f4853" strokeWidth={1.2} opacity={0.6} />
          {/* escoria sólida */}
          <path d="M20 176 V160 C110 152 210 156 286 168 C304 171 312 176 318 180 C220 170 110 169 20 176z" fill={`url(#${id}escoria)`} />
          {/* gases protectores */}
          <path d="M330 196 C300 150 330 108 352 96 L424 96 C452 120 470 160 446 198z" fill="#9fc9ff" opacity={0.13} />
          {/* charco */}
          <path d="M306 190 C330 196 350 206 372 204 C392 202 404 198 412 200 C408 238 362 248 336 244 C314 240 304 214 306 190z" fill={`url(#${id}charco)`} />
          <circle cx={384} cy={176} r={64} fill={`url(#${id}arco)`} className="late" />
          {/* electrodo inclinado hacia el avance */}
          <g transform="translate(386 152) rotate(18)">
            <path d="M-19 6 L-19 -170 H19 V6 L10 -4 H-10z" fill={`url(#${id}flux)`} />
            <rect x={-10} y={-170} width={20} height={168} fill={`url(#${id}aceroH)`} />
            <path d="M-10 -10 H10 V-3 Q0 6 -10 -3z" fill="#ffb347" />
          </g>
          {[0, 1, 2].map((i) => (
            <circle key={i} cx={383 - i * 3} cy={164 + i * 11} r={4.5 - i * 0.5} fill="#fff0b0" className="gota" style={{ animationDelay: `${i * 0.3}s` }} />
          ))}
          {/* rótulos */}
          <path className="guia" d="M492 40 L436 52 M492 78 L452 66 M500 128 L440 148 M500 166 L396 172 M498 236 L378 224 M150 122 L150 160 M70 122 L60 184 M232 316 L250 266" />
          <text x={498} y={44}>Alma (varilla)</text>
          <text x={498} y={82}>Revestimiento</text>
          <text x={506} y={132}>Gases protectores</text>
          <text x={506} y={170}>Arco y gotas</text>
          <text x={504} y={240}>Charco de fusión</text>
          <text x={150} y={114} className="medio">Escoria</text>
          <text x={62} y={114} className="medio">Cordón</text>
          <text x={150} y={322}>Zona fundida</text>
          <text x={500} y={278}>Metal base</text>
          <path className="cota" d="M250 40 H330" markerEnd={`url(#${id}f)`} />
          <text x={250} y={30} className="cota-t">Avance</text>
        </>
      )}
    </Dibujo>
  )
}

/** Tres cordones vistos de arriba y en corte: intensidad baja, justa y alta. */
export function CordonesIntensidad() {
  const casos = [
    { t: 'Intensidad baja', s: 'fino, alto y mal pegado', c: 'mal', w: 13, h: 15, p: 7, paso: 9, azar: 1 },
    { t: 'Intensidad justa', s: 'parejo y bien penetrado', c: 'bien', w: 22, h: 11, p: 22, paso: 9, azar: 0 },
    { t: 'Intensidad alta', s: 'ancho, con mordeduras y salpicaduras', c: 'mal', w: 34, h: 8, p: 36, paso: 14, azar: 1.1 },
  ]
  return (
    <div className="dib-varios">
      {casos.map((q, k) => (
        <Dibujo key={q.t} viewBox="0 0 240 220" label={`${q.t}: cordón ${q.s}`}>
          {(id) => (
            <>
              <text x={120} y={22} className={`medio ${q.c}`}>{q.t}</text>
              {/* vista de arriba */}
              <rect x={12} y={34} width={216} height={84} rx={3} fill={`url(#${id}chapa2)`} />
              <rect x={24} y={76 - Math.min(41, q.w * 1.55)} width={192} height={Math.min(82, q.w * 3.1)} rx={q.w * 1.5} fill="#6c5570" opacity={0.35} />
              <rect x={26} y={76 - Math.min(40, q.w * 1.25)} width={188} height={Math.min(80, q.w * 2.5)} rx={q.w * 1.2} fill="#9a7a4a" opacity={0.3} />
              {k === 2 && <path d={`M34 ${76 - q.w - 1} H206 M34 ${76 + q.w + 1} H206`} stroke="#0b0e13" strokeWidth={3} strokeDasharray="22 5 9 7 30 4" />}
              <rect x={30} y={76 - q.w} width={180} height={q.w * 2} rx={q.w} fill={`url(#${id}cordon)`} />
              <path d={escamas(34, 200 - q.w * 0.3, 76, q.w * 0.9, q.paso, q.azar)} fill="none" stroke="#333c47" strokeWidth={1.5} opacity={0.8} />
              {k === 2 &&
                Array.from({ length: 26 }, (_, i) => <circle key={i} cx={20 + ((i * 53) % 200)} cy={i % 2 ? 37 + ((i * 7) % 5) : 113 - ((i * 5) % 5)} r={1.2 + (i % 3) * 0.7} fill="#cbd3dc" />)}
              {/* corte */}
              <rect x={12} y={150} width={216} height={48} rx={2} fill={`url(#${id}chapa)`} />
              <path d={`M${120 - q.w * 1.35} 150 A${q.w * 1.35} ${q.p * 1.3} 0 0 0 ${120 + q.w * 1.35} 150z`} fill="#7b5a48" opacity={0.7} />
              <path d={`M${120 - q.w} 150 A${q.w} ${q.p} 0 0 0 ${120 + q.w} 150 A${q.w} ${q.h} 0 0 0 ${120 - q.w} 150z`} fill={`url(#${id}cordon)`} />
              {k === 2 && <path d={`M${120 - q.w - 7} 150 q5 8 8 0z M${120 + q.w - 1} 150 q3 8 8 0z`} fill="#0c1320" />}
              <text x={120} y={214} className="medio chico">{q.s}</text>
            </>
          )}
        </Dibujo>
      ))}
    </div>
  )
}

/** Ángulo de avance y longitud del arco. */
export function AnguloYArco() {
  return (
    <div className="dib-varios">
      <Dibujo viewBox="0 0 320 230" label="Ángulo de avance del electrodo: entre 60 y 80 grados con la pieza" pie="Ángulo de avance, visto de costado">
        {(id) => (
          <>
            <rect x={14} y={176} width={292} height={34} rx={3} fill={`url(#${id}chapa)`} />
            <path d="M14 176 V168 Q90 162 150 170 L160 176z" fill={`url(#${id}cordon)`} />
            <circle cx={164} cy={164} r={26} fill={`url(#${id}arco)`} />
            {/* 70° respecto de la pieza, hacia el lado del avance */}
            <g transform="translate(166 158) rotate(20)">
              <rect x={-8} y={-132} width={16} height={132} rx={2} fill={`url(#${id}flux)`} />
              <rect x={-4} y={-146} width={8} height={18} fill={`url(#${id}aceroH)`} />
            </g>
            <path d="M250 176 A84 84 0 0 0 195 97" className="cota" />
            <path d="M166 176 V40" className="guia" strokeDasharray="5 4" />
            <text x={274} y={122} className="cota-t medio">60° a 80°</text>
            <path className="cota" d="M40 60 H110" markerEnd={`url(#${id}f)`} />
            <text x={74} y={50} className="cota-t medio">Avance</text>
          </>
        )}
      </Dibujo>
      <Dibujo viewBox="0 0 320 230" label="La longitud del arco es parecida al diámetro del electrodo" pie="Largo del arco ≈ diámetro del electrodo">
        {(id) => (
          <>
            <rect x={14} y={176} width={292} height={34} rx={3} fill={`url(#${id}chapa)`} />
            <circle cx={160} cy={156} r={46} fill={`url(#${id}arco)`} />
            <rect x={124} y={20} width={72} height={116} rx={3} fill={`url(#${id}flux)`} />
            <rect x={142} y={14} width={36} height={122} fill={`url(#${id}aceroH)`} />
            <path className="cota" d="M142 60 H178" markerStart={`url(#${id}f)`} markerEnd={`url(#${id}f)`} />
            <path className="guia" d="M178 60 H226" />
            <text x={232} y={64} className="cota-t">diámetro</text>
            <path className="guia" d="M196 137 H234 M196 175 H234" />
            <path className="cota" d="M224 138 V174" markerStart={`url(#${id}f)`} markerEnd={`url(#${id}f)`} />
            <text x={236} y={161} className="cota-t">arco</text>
          </>
        )}
      </Dibujo>
    </div>
  )
}

/** Los cuatro tipos de unión, vistos de frente. */
export function TiposDeUnion() {
  const b = { stroke: '#1b222c', strokeWidth: 1 }
  return (
    <Dibujo viewBox="0 0 640 170" label="Uniones a tope, en ángulo, en T y solapada" pie="Los cuatro tipos de unión, vistos de punta. En claro, el cordón.">
      {(id) => {
        const A = `url(#${id}chapa)`
        const B = `url(#${id}chapa2)`
        const C = `url(#${id}cordon)`
        return (
          <>
            <g transform="translate(10 0)">
              <rect x={4} y={84} width={68} height={22} fill={A} {...b} />
              <rect x={76} y={84} width={68} height={22} fill={B} {...b} />
              <path d="M58 84 Q74 70 90 84 Q80 104 74 106 Q68 104 58 84z" fill={C} />
              <text x={74} y={154} className="medio">A tope</text>
            </g>
            <g transform="translate(168 0)">
              <rect x={14} y={106} width={116} height={22} fill={A} {...b} />
              <rect x={14} y={24} width={22} height={82} fill={B} {...b} />
              <path d="M36 80 Q42 98 62 106 H36z" fill={C} />
              <text x={74} y={154} className="medio">En ángulo</text>
            </g>
            <g transform="translate(326 0)">
              <rect x={8} y={106} width={132} height={22} fill={A} {...b} />
              <rect x={63} y={24} width={22} height={82} fill={B} {...b} />
              <path d="M85 80 Q91 98 111 106 H85z M63 80 Q57 98 37 106 H63z" fill={C} />
              <text x={74} y={154} className="medio">En T</text>
            </g>
            <g transform="translate(484 0)">
              <rect x={4} y={94} width={92} height={22} fill={A} {...b} />
              <rect x={52} y={72} width={92} height={22} fill={B} {...b} />
              <path d="M52 72 Q46 88 28 94 H52z M96 116 Q102 100 120 94 H96z" fill={C} />
              <text x={74} y={154} className="medio">Solapada</text>
            </g>
          </>
        )
      }}
    </Dibujo>
  )
}

/** Circuito de soldadura: máquina, pinza con electrodo, arco, pieza y pinza de masa. */
export function CircuitoArco() {
  return (
    <Dibujo viewBox="0 0 640 290" label="Circuito de soldadura: la corriente sale de la máquina, pasa por la pinza y el electrodo, salta en el arco y vuelve por la pieza y la pinza de masa" pie="La corriente da toda la vuelta: si la pinza de masa no hace buen contacto, el arco no prende.">
      {(id) => (
        <>
          <rect x={30} y={90} width={150} height={128} rx={10} fill="#1d5fae" stroke="#0d2c55" strokeWidth={2} />
          <rect x={30} y={90} width={150} height={20} rx={8} fill="#4a8ad6" opacity={0.6} />
          <path d="M66 90 V74 H144 V90" fill="none" stroke="#1b222c" strokeWidth={9} strokeLinejoin="round" />
          <rect x={46} y={122} width={56} height={28} rx={4} fill="#0b0f16" />
          <text x={74} y={141} className="medio" style={{ fill: '#f87171' }}>90 A</text>
          <circle cx={142} cy={138} r={17} fill="#1b222c" stroke="#8a95a3" strokeWidth={2} />
          <path d="M142 138 L152 126" stroke="#fff" strokeWidth={3} strokeLinecap="round" />
          <text x={105} y={244} className="medio">Máquina</text>
          <path d="M176 178 C250 178 230 40 330 44 L390 58" fill="none" stroke="#07090d" strokeWidth={11} strokeLinecap="round" />
          <path d="M176 178 C250 178 230 40 330 44 L390 58" fill="none" stroke="#d05a2a" strokeWidth={6} strokeLinecap="round" />
          <path d="M176 202 C260 206 230 262 330 262 C390 262 330 214 380 208" fill="none" stroke="#07090d" strokeWidth={11} strokeLinecap="round" />
          <path d="M176 202 C260 206 230 262 330 262 C390 262 330 214 380 208" fill="none" stroke="#4b5563" strokeWidth={6} strokeLinecap="round" />
          <circle cx={176} cy={178} r={8} fill="#c9a24a" stroke="#1b222c" />
          <circle cx={176} cy={202} r={8} fill="#c9a24a" stroke="#1b222c" />
          <rect x={360} y={184} width={250} height={24} rx={3} fill={`url(#${id}chapa)`} />
          <g transform="translate(388 58) rotate(14)">
            <rect x={-8} y={-10} width={74} height={20} rx={8} fill="#20262f" stroke="#4b5563" />
            <path d="M64 -9 H98 V9 H64z" fill="#c9a24a" stroke="#6b4f16" />
          </g>
          <circle cx={503} cy={176} r={36} fill={`url(#${id}arco)`} className="late" />
          <g transform="translate(482 82) rotate(-13)">
            <rect x={-3} y={-14} width={6} height={18} fill={`url(#${id}aceroH)`} />
            <rect x={-6} y={0} width={12} height={90} rx={2} fill={`url(#${id}flux)`} />
          </g>
          <path d="M366 172 H398 M366 220 H398" stroke="#c9a24a" strokeWidth={9} strokeLinecap="round" />
          <path d="M368 172 V220" stroke="#8a6a22" strokeWidth={7} />
          <path className="cota" d="M226 106 L240 84" markerEnd={`url(#${id}f)`} />
          <path className="cota" d="M260 262 L244 250" markerEnd={`url(#${id}f)`} />
          <path className="guia" d="M532 172 L556 150" />
          <text x={410} y={36}>Pinza porta electrodo</text>
          <text x={510} y={110}>Electrodo</text>
          <text x={560} y={150}>Arco</text>
          <text x={560} y={228} className="medio">Pieza</text>
          <text x={404} y={236}>Pinza de masa</text>
        </>
      )}
    </Dibujo>
  )
}

/** El electrodo por dentro: alma, revestimiento, extremo sin revestir y numeración. */
export function PartesElectrodo() {
  return (
    <Dibujo viewBox="0 0 640 180" label="Electrodo revestido con un corte: alma, revestimiento y extremo desnudo para la pinza">
      {(id) => (
        <>
          <defs>
            <linearGradient id={`${id}rv`} x1={0} y1={0} x2={0} y2={1}>
              <stop offset={0} stopColor="#d8ccab" />
              <stop offset={0.3} stopColor="#f3e9cb" />
              <stop offset={1} stopColor="#867a59" />
            </linearGradient>
          </defs>
          <ellipse cx={320} cy={126} rx={290} ry={6} fill="#000" opacity={0.35} />
          <rect x={30} y={80} width={580} height={20} rx={2} fill={`url(#${id}acero)`} />
          <path d="M112 66 H420 L432 76 L424 90 L434 104 L422 114 H112z" fill={`url(#${id}rv)`} />
          <path d="M424 66 H606 V80 H432z M430 100 H606 V114 H422z" fill="#b7a982" stroke="#7d7153" />
          <text x={250} y={95} style={{ fill: '#4a4030' }}>E 6013</text>
          <path className="guia" d="M70 44 V80 M200 44 V68 M500 44 V88 M570 142 V108" />
          <text x={16} y={36}>Extremo desnudo</text>
          <text x={200} y={36} className="medio">Revestimiento</text>
          <text x={500} y={36} className="medio">Alma (en corte)</text>
          <text x={560} y={158} className="medio">Punta: acá salta el arco</text>
          <text x={70} y={150} className="medio cota-t">acá va la pinza</text>
        </>
      )}
    </Dibujo>
  )
}

/** Soldador con todo el equipo puesto y de qué protege cada parte. */
export function Proteccion() {
  return (
    <Dibujo viewBox="0 0 640 400" label="Persona soldando con máscara, guantes, delantal y zapatos de seguridad" pie="Todo el equipo puesto antes de prender el arco.">
      {() => (
        <>
          <ellipse cx={320} cy={376} rx={120} ry={9} fill="#000" opacity={0.4} />
          {/* piernas y zapatos */}
          <path d="M276 236 L270 346 H308 L318 262 L330 346 H368 L364 236z" fill="#27364d" stroke="#141d2b" strokeWidth={2} />
          <path d="M268 340 H310 V374 H240 Q240 356 268 354z M328 340 H370 Q372 354 398 358 V374 H328z" fill="#5b4634" stroke="#241a12" strokeWidth={2} />
          <path d="M240 372 H311 M328 372 H398" stroke="#0b0d10" strokeWidth={6} />
          {/* torso y brazos */}
          <path d="M282 122 Q320 108 358 122 L368 246 H272z" fill="#35507a" stroke="#182740" strokeWidth={2} />
          <path d="M286 126 Q246 150 236 206" fill="none" stroke="#2f486e" strokeWidth={30} strokeLinecap="round" />
          <path d="M354 126 Q394 150 404 206" fill="none" stroke="#2f486e" strokeWidth={30} strokeLinecap="round" />
          {/* delantal */}
          <path d="M296 118 L300 150 M344 118 L340 150" stroke="#7a4a1e" strokeWidth={6} />
          <path d="M298 146 H342 L350 182 Q368 190 368 204 L364 304 H276 L272 204 Q272 190 290 182z" fill="#b87333" stroke="#5f3714" strokeWidth={2} />
          <path d="M278 208 L282 298 H358 L362 208" fill="none" stroke="#f0d2a0" strokeDasharray="5 4" />
          {/* guantes */}
          <path d="M218 190 L256 198 L250 236 L212 228z M422 190 L384 198 L390 236 L428 228z" fill="#a8672b" stroke="#5f3714" strokeWidth={2} />
          <path d="M213 228 L250 236 Q252 262 236 272 Q214 272 210 252z M427 228 L390 236 Q388 262 404 272 Q426 272 430 252z" fill="#dcae6c" stroke="#7a4a1e" strokeWidth={2} />
          {/* máscara */}
          <path d="M282 66 Q280 22 320 20 Q360 22 358 66 Q360 104 336 122 Q320 130 304 122 Q280 104 282 66z" fill="#1c2129" stroke="#59626d" strokeWidth={2} />
          <path d="M292 44 Q302 28 322 27" fill="none" stroke="#fff" strokeWidth={4} opacity={0.35} strokeLinecap="round" />
          <rect x={294} y={54} width={52} height={28} rx={4} fill="#1f6b3f" stroke="#8a95a3" strokeWidth={3} />
          <path d="M300 76 L312 58" stroke="#b7f7cf" strokeWidth={3} opacity={0.6} />
          {/* rótulos */}
          <path className="guia" d="M352 62 H440 M228 242 H190 M366 270 H440 M250 362 H190" />
          <text x={446} y={58}>Máscara con filtro</text>
          <text x={446} y={75} className="chico">cara y ojos: luz del arco</text>
          <text x={184} y={238} className="fin">Guantes largos</text>
          <text x={184} y={255} className="chico fin">calor y chispas</text>
          <text x={446} y={266}>Delantal de cuero</text>
          <text x={446} y={283} className="chico">salpicaduras calientes</text>
          <text x={184} y={358} className="fin">Zapatos de seguridad</text>
          <text x={184} y={375} className="chico fin">golpes y chispas</text>
        </>
      )}
    </Dibujo>
  )
}
