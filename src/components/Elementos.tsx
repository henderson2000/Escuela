// Dibujos realistas de los elementos de mando y señal de un tablero (Ø 22 mm): pulsadores, selectora, hongo,
// piloto, motor, contactor, sirena y electroválvula. Los usan los dos simuladores de PLC.
import { useId } from 'react'

type Mando = 'NA' | 'NC' | 'INT' | 'INT_NC'
type Salida = 'lampara' | 'motor' | 'contactor' | 'sirena' | 'valvula'

/** Aro cromado con el que se fija cualquier elemento de 22 mm a la chapa. */
function Aro({ id }: { id: string }) {
  return (
    <>
      <defs>
        <linearGradient id={id + 'aro'} x1="0" y1="0" x2="0.6" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.35" stopColor="#aab2bb" />
          <stop offset="0.6" stopColor="#59616b" />
          <stop offset="0.8" stopColor="#d3d9df" />
          <stop offset="1" stopColor="#747d87" />
        </linearGradient>
        <radialGradient id={id + 'luz'} cx="0.36" cy="0.28" r="0.75">
          <stop offset="0" stopColor="#fff" stopOpacity="0.75" />
          <stop offset="0.35" stopColor="#fff" stopOpacity="0.12" />
          <stop offset="1" stopColor="#000" stopOpacity="0.45" />
        </radialGradient>
      </defs>
      <ellipse cx="32" cy="36" rx="28" ry="26" fill="#000" opacity="0.35" />
      <circle cx="32" cy="32" r="28" fill={`url(#${id}aro)`} />
      <circle cx="32" cy="32" r="22.5" fill="#14181d" />
    </>
  )
}

export function MandoReal({ dev, act, className }: { dev: Mando; act: boolean; className?: string }) {
  const id = useId()
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <Aro id={id} />
      {(dev === 'NA' || dev === 'NC') && (
        <g transform={act ? 'translate(32 32.8) scale(0.93)' : 'translate(32 31)'} style={{ transition: 'transform 60ms' }}>
          <circle r="19.5" fill={dev === 'NA' ? '#1c9a49' : '#cf2b22'} />
          <circle r="19.5" fill={`url(#${id}luz)`} opacity={act ? 0.55 : 1} />
          <circle r="15" fill="none" stroke="#000" strokeOpacity="0.18" strokeWidth="1.2" />
          {dev === 'NA' ? <rect x="-1.8" y="-8" width="3.6" height="16" rx="1" fill="#fff" /> : <circle r="7" fill="none" stroke="#fff" strokeWidth="3.4" />}
        </g>
      )}
      {dev === 'INT' && (
        <g transform={`rotate(${act ? 45 : -45} 32 32)`} style={{ transition: 'transform 120ms' }}>
          <circle cx="32" cy="32" r="20" fill="#23282f" />
          <circle cx="32" cy="32" r="20" fill={`url(#${id}luz)`} opacity="0.6" />
          <rect x="25" y="9" width="14" height="46" rx="6" fill="#0d1014" stroke="#48515c" />
          <rect x="30.4" y="12" width="3.2" height="14" rx="1.4" fill="#fff" />
        </g>
      )}
      {dev === 'INT_NC' && (
        <g>
          <circle cx="32" cy="32" r="27" fill="#f0c419" />
          <circle cx="32" cy="32" r="27" fill="none" stroke="#a98608" />
          <g transform={act ? 'translate(32 33) scale(0.94)' : 'translate(32 31)'} style={{ transition: 'transform 80ms' }}>
            <circle r="21" fill="#c81f17" />
            <circle r="21" fill={`url(#${id}luz)`} />
            <path d="M -9 -4 A 10 10 0 0 1 8 -6 M 9 4 A 10 10 0 0 1 -8 6" fill="none" stroke="#fff" strokeWidth="2.2" />
            <path d="M 11 -9 L 9.5 -2 L 4 -6.5 Z M -11 9 L -9.5 2 L -4 6.5 Z" fill="#fff" />
          </g>
        </g>
      )}
    </svg>
  )
}

export function SalidaReal({ kind, on, color, className }: { kind: Salida; on: boolean; color: string; className?: string }) {
  const id = useId()
  if (kind === 'lampara')
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true" style={{ overflow: 'visible' }}>
        {on && <circle cx="32" cy="32" r="34" fill={color} opacity="0.28" style={{ filter: 'blur(6px)' }} />}
        <Aro id={id} />
        <circle cx="32" cy="32" r="20.5" fill={color} opacity={on ? 1 : 0.32} />
        {/* lente facetada */}
        <g stroke="#000" strokeOpacity={on ? 0.1 : 0.25} fill="none">
          <circle cx="32" cy="32" r="14" />
          <circle cx="32" cy="32" r="8" />
          <path d="M 32 12 V 52 M 12 32 H 52 M 18 18 L 46 46 M 46 18 L 18 46" />
        </g>
        {on && <circle cx="32" cy="32" r="12" fill="#fff" opacity="0.7" style={{ filter: 'blur(4px)' }} />}
        <circle cx="32" cy="32" r="20.5" fill={`url(#${id}luz)`} opacity={on ? 0.45 : 0.9} />
      </svg>
    )
  const metal = (
    <defs>
      <linearGradient id={id + 'c'} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#7fb0d8" />
        <stop offset="0.3" stopColor="#3f7fb3" />
        <stop offset="1" stopColor="#173f61" />
      </linearGradient>
      <linearGradient id={id + 'm'} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#fff" />
        <stop offset="0.5" stopColor="#9aa3ad" />
        <stop offset="1" stopColor="#4d565f" />
      </linearGradient>
      <linearGradient id={id + 'p'} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#f2f4f5" />
        <stop offset="1" stopColor="#b8bec4" />
      </linearGradient>
    </defs>
  )
  if (kind === 'motor')
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        {metal}
        <ellipse cx="32" cy="56" rx="26" ry="3.5" fill="#000" opacity="0.4" />
        <path d="M 14 48 h 9 v 7 h -11 Z M 38 48 h 9 l 2 7 h -11 Z" fill="#173f61" />
        <rect x="20" y="9" width="15" height="8" rx="1.5" fill={`url(#${id}c)`} />
        <rect x="9" y="16" width="38" height="33" rx="5" fill={`url(#${id}c)`} />
        {[21, 26, 31, 36, 41, 46].map((y) => (
          <path key={y} d={`M 12 ${y} H 44`} stroke="#0f2f4a" strokeWidth="1.4" />
        ))}
        <rect x="4" y="19" width="6" height="27" rx="3" fill="#24323e" />
        <rect x="47" y="21" width="4" height="23" rx="1.5" fill="#2f6b9a" />
        {/* eje con chaveta: gira cuando está en marcha */}
        <rect x="51" y="29" width="11" height="7" rx="1" fill={`url(#${id}m)`} />
        <rect x="52" y="31" width="9" height="2" fill="#1d242b" className={on ? 'eje-gira' : undefined} />
        <circle cx="41" cy="12" r="2.6" fill={on ? color : '#39434d'} />
      </svg>
    )
  if (kind === 'contactor')
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        {metal}
        <ellipse cx="32" cy="59" rx="22" ry="3" fill="#000" opacity="0.4" />
        <rect x="11" y="5" width="42" height="53" rx="3" fill={`url(#${id}p)`} />
        <rect x="11" y="17" width="42" height="29" fill="#e3e7ea" />
        {[17, 27, 37, 47].map((x) => (
          <g key={x}>
            <circle cx={x} cy="11" r="3.4" fill={`url(#${id}m)`} stroke="#6a737c" strokeWidth="0.6" />
            <path d={`M ${x - 2} 11 h 4`} stroke="#333b43" />
            <circle cx={x} cy="52" r="3.4" fill={`url(#${id}m)`} stroke="#6a737c" strokeWidth="0.6" />
            <path d={`M ${x - 2} 52 h 4`} stroke="#333b43" />
          </g>
        ))}
        {/* ventanita del núcleo: se hunde al cerrar */}
        <rect x="23" y="24" width="18" height="15" rx="1.5" fill="#1a2027" />
        <rect x="25" y={on ? 30 : 26} width="14" height="7" rx="1" fill={on ? color : '#5d6771'} style={{ transition: 'y 60ms' }} />
        <text x="32" y="22.5" textAnchor="middle" fontSize="5" fontWeight="700" fill="#47525d">
          KM
        </text>
      </svg>
    )
  if (kind === 'sirena')
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true" style={{ overflow: 'visible' }}>
        {metal}
        {on && <circle cx="32" cy="27" r="28" fill="#ff5a2a" opacity="0.35" className="baliza" style={{ filter: 'blur(6px)' }} />}
        <path d="M 17 42 V 25 a 15 15 0 0 1 30 0 V 42 Z" fill={on ? '#ff4a22' : '#7a2418'} />
        <path d="M 21 40 V 25 a 11 11 0 0 1 7 -10" stroke="#fff" strokeOpacity="0.55" strokeWidth="3" fill="none" strokeLinecap="round" />
        <rect x="27" y="24" width="10" height="17" rx="2" fill={on ? '#fff3c8' : '#4a150e'} className={on ? 'baliza' : undefined} />
        <rect x="12" y="42" width="40" height="9" rx="2" fill="#2b3138" />
        <rect x="9" y="50" width="46" height="7" rx="2" fill="#171b20" />
      </svg>
    )
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      {metal}
      <rect x="2" y="42" width="60" height="11" rx="2" fill={`url(#${id}m)`} />
      <rect x="16" y="37" width="32" height="20" rx="3" fill="#b98a3c" />
      <rect x="16" y="37" width="32" height="8" rx="3" fill="#e2bd72" />
      {/* flujo */}
      <path d="M 5 47.5 H 14 M 50 47.5 H 59" stroke={on ? '#44b9ff' : '#39434d'} strokeWidth="4" strokeDasharray={on ? '4 2' : undefined} />
      <rect x="28" y="28" width="8" height="10" fill={`url(#${id}m)`} />
      <rect x="18" y="7" width="28" height="23" rx="3" fill="#20262d" />
      <rect x="21" y="10" width="22" height="6" rx="1.5" fill="#fff" opacity="0.12" />
      <circle cx="32" cy="22" r="3" fill={on ? color : '#46515c'} />
    </svg>
  )
}
