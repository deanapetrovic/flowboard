import { resolve } from 'node:path'
import type { Connect, Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

/**
 * Two entry points:
 * - index.html: the static landing page at "/" (no React, readable by search engines and AI crawlers)
 * - app.html:   the React app, served for every other route (/login, /boards, /boards/:id, ...)
 *
 * In dev and preview, any page request other than "/" is rewritten to app.html.
 * In production the host does the same rewrite (see vercel.json).
 */
const appRewrite: Connect.NextHandleFunction = (req, _res, next) => {
  const url = req.url ?? '/'
  const path = url.split('?')[0]
  const isPage = req.method === 'GET' && (req.headers.accept ?? '').includes('text/html')
  const isFile = /\.[a-z0-9]+$/i.test(path)
  if (isPage && !isFile && path !== '/' && path !== '/index.html') {
    req.url = '/app.html' + url.slice(path.length)
  }
  next()
}

const spaFallback = (): Plugin => ({
  name: 'flowboard-app-fallback',
  configureServer(server) {
    server.middlewares.use(appRewrite)
  },
  configurePreviewServer(server) {
    server.middlewares.use(appRewrite)
  },
})

export default defineConfig({
  plugins: [react(), spaFallback()],
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        app: resolve(__dirname, 'app.html'),
      },
    },
  },
})
