// Direcciones de las dos páginas: la de los talleres y la de los simuladores (que va aparte, con su propia
// dirección, para poder hacerla crecer sin tocar la plataforma de los cursos).
// Si se cambia de dominio, alcanza con definir VITE_TALLERES_URL y VITE_SIMULADORES_URL en Vercel.

const env = import.meta.env as Record<string, string | undefined>

export const TALLERES_URL = env.VITE_TALLERES_URL || 'https://escuela-talleres.vercel.app/'
export const SIMULADORES_URL = env.VITE_SIMULADORES_URL || 'https://villada-simuladores.vercel.app/'

/** link directo a un simulador (la app de simuladores usa direcciones con #) */
export const simLink = (path: string) => `${SIMULADORES_URL.replace(/\/$/, '')}/#/${path.replace(/^\//, '')}`

/** Simuladores de cada taller: se ofrecen en el menú, en la portada y al lado de cada modelo 3D. */
export const SIMULADORES: Record<string, { label: string; href?: string; /** simulador que está dentro del mismo taller */ to?: string }[]> = {
  '3/torno': [{ label: 'Simulador de torno', href: simLink('torno') }],
  '3/electricidad': [
    { label: 'Simulador de bloques (FUP)', to: '/simulador' },
    { label: 'Simulador de contactos (KOP)', href: simLink('plc/kop') },
  ],
}
