import fs from 'node:fs'
import path from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

// Served from alexbacro.com/records/. The root build (../scripts/assemble_site.mjs)
// copies records/dist/ to dist/records/.
//
// Dev runs on 127.0.0.1, not localhost: Spotify rejects `localhost` redirect URIs
// (loopback IP literals are allowed). See SPOTIFY_SETUP.md.

// In dev, serve the landing page's fonts at /fonts/ so type matches production.
const siteFonts = (): Plugin => ({
  name: 'site-fonts',
  configureServer(server) {
    server.middlewares.use('/fonts', (req, res, next) => {
      const file = path.resolve(import.meta.dirname, '../site/fonts', path.basename(req.url ?? ''))
      if (!fs.existsSync(file)) return next()
      res.setHeader('Content-Type', 'font/woff2')
      fs.createReadStream(file).pipe(res)
    })
  },
})

export default defineConfig({
  base: '/records/',
  build: { outDir: 'dist', emptyOutDir: true },
  // fs.allow: main.tsx imports ../../site/ (theme.css, home-name.js)
  server: { host: '127.0.0.1', port: 5174, strictPort: true, fs: { allow: ['..'] } },
  plugins: [react(), siteFonts()],
})
