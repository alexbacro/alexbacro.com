import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// The game is served from alexbacro.com/standle/. The root build
// (../scripts/assemble_site.mjs) copies standle/dist/ to dist/standle/.
export default defineConfig({
  base: '/standle/',
  build: { outDir: 'dist', emptyOutDir: true },
  plugins: [react()],
})
