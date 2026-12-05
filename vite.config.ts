/// <reference types="vitest/config" />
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

/**
 * Crawl files and domain-specific tags.
 * Set SITE_URL (e.g. SITE_URL=https://flowboard.app npm run build) to also get sitemap.xml,
 * the robots.txt Sitemap line, a canonical URL and absolute og:url / og:image on the landing page.
 * Without it those are left out, because they must be full URLs.
 */
const siteUrl = (process.env.SITE_URL ?? '').replace(/\/+$/, '')

const robotsTxt = () =>
  [
    '# FlowBoard: the landing page is public; boards are private to their members.',
    'User-agent: *',
    'Allow: /',
    'Disallow: /boards',
    'Disallow: /reset-password',
    'Disallow: /app.html',
    ...(siteUrl ? ['', `Sitemap: ${siteUrl}/sitemap.xml`] : []),
    '',
  ].join('\n')

const sitemapXml = () =>
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${siteUrl}/</loc><lastmod>${new Date().toISOString().slice(0, 10)}</lastmod></url>
</urlset>
`

const seoFiles = (): Plugin => ({
  name: 'flowboard-seo-files',
  transformIndexHtml(html, ctx) {
    if (!siteUrl || !ctx.filename.endsWith('index.html')) return html
    const tags = [
      `<link rel="canonical" href="${siteUrl}/" />`,
      `<meta property="og:url" content="${siteUrl}/" />`,
      `<meta property="og:image" content="${siteUrl}/og-image.png" />`,
      `<meta property="og:image:width" content="1200" />`,
      `<meta property="og:image:height" content="630" />`,
      `<meta property="og:image:alt" content="FlowBoard: a Kanban board with Backlog, In Progress, In Review and Done columns" />`,
      `<meta name="twitter:image" content="${siteUrl}/og-image.png" />`,
    ].join('\n    ')
    return html
      .replace('<meta name="twitter:card" content="summary" />', '<meta name="twitter:card" content="summary_large_image" />')
      .replace('</head>', `    ${tags}\n  </head>`)
  },
  configureServer(server) {
    server.middlewares.use((req, res, next) => {
      if (req.url === '/robots.txt') {
        res.setHeader('Content-Type', 'text/plain; charset=utf-8')
        return res.end(robotsTxt())
      }
      if (req.url === '/sitemap.xml' && siteUrl) {
        res.setHeader('Content-Type', 'application/xml; charset=utf-8')
        return res.end(sitemapXml())
      }
      next()
    })
  },
  generateBundle() {
    this.emitFile({ type: 'asset', fileName: 'robots.txt', source: robotsTxt() })
    if (siteUrl) this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: sitemapXml() })
  },
})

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
  plugins: [react(), seoFiles(), spaFallback()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
    restoreMocks: true,
  },
  build: {
    // Libraries go in their own files: they change rarely, so browsers keep them cached
    // across app updates and download them in parallel with the app code.
    rolldownOptions: {
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        app: resolve(import.meta.dirname, 'app.html'),
      },
      output: {
        codeSplitting: {
          groups: [
            { name: 'react', test: /node_modules[\\/](react|react-dom|react-router|react-router-dom|scheduler)[\\/]/ },
            { name: 'supabase', test: /node_modules[\\/]@supabase[\\/]/ },
          ],
        },
      },
    },
  },
})
