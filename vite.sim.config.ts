import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

/**
 * App de simuladores: se publica aparte (con su propia dirección) pero comparte el código de la plataforma.
 * `npm run build:sim` deja la página lista en `dist-sim/`.
 */
const VENDORS: { name: string; test: RegExp }[] = [
  { name: 'react', test: /node_modules[\\/](react|react-dom|scheduler|react-router|react-router-dom|cookie|set-cookie-parser)[\\/]/ },
  { name: 'three', test: /node_modules[\\/]three[\\/]/ },
  { name: 'r3f', test: /node_modules[\\/](@react-three|three-stdlib|its-fine|react-use-measure|zustand|suspend-react|use-sync-external-store|react-reconciler)[\\/]/ },
]

export default defineConfig({
  root: 'simuladores',
  base: './',
  publicDir: false,
  plugins: [react()],
  build: {
    outDir: '../dist-sim',
    emptyOutDir: true,
    chunkSizeWarningLimit: 800,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: VENDORS.map((v, i) => ({ ...v, priority: VENDORS.length - i })),
        },
      },
    },
  },
})
