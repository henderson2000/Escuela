// Direcciones de las dos páginas: la de los talleres y la de los simuladores (que va aparte, con su propia
// dirección, para poder hacerla crecer sin tocar la plataforma de los cursos).
// Si se cambia de dominio, alcanza con definir VITE_TALLERES_URL y VITE_SIMULADORES_URL en Vercel.

const env = import.meta.env as Record<string, string | undefined>

export const TALLERES_URL = env.VITE_TALLERES_URL || 'https://escuela-talleres.vercel.app/'
export const SIMULADORES_URL = env.VITE_SIMULADORES_URL || 'https://villada-simuladores.vercel.app/'

/** link directo a un simulador (la app de simuladores usa direcciones con #) */
export const simLink = (path: string) => `${SIMULADORES_URL.replace(/\/$/, '')}/#/${path.replace(/^\//, '')}`
