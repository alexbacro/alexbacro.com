import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Served from alexbacro.com/chess/. The root build (../scripts/assemble_site.mjs)
// copies chess/dist/ to dist/chess/. Routes: /chess/, /chess/chill, /chess/vienna.
export default defineConfig({
  base: '/chess/',
  build: { outDir: 'dist', emptyOutDir: true },
  plugins: [react()],
})
