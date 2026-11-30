import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'
import { readdirSync, readFileSync } from 'node:fs'

const SITE = 'https://www.pirzadaahmadfaraz.com'

// Writes sitemap.xml at build time: home, the write-ups index, and every published (non-draft) write-up.
function sitemap() {
  return {
    name: 'sitemap',
    apply: 'build',
    generateBundle() {
      const dir = new URL('./src/writeups/', import.meta.url)
      const posts = readdirSync(dir)
        .filter((f) => f.endsWith('.md') && !f.startsWith('_'))
        .map((f) => {
          const head = readFileSync(new URL(f, dir), 'utf8').split(/^---$/m)[1] || ''
          const field = (k) => (head.match(new RegExp(`^${k}:\\s*(.+)$`, 'm')) || [])[1]?.trim()
          return { slug: f.slice(0, -3), draft: field('draft') === 'true', date: field('date') }
        })
        .filter((p) => !p.draft)
      const today = new Date().toISOString().slice(0, 10)
      const urls = [
        { loc: '/', lastmod: today, priority: '1.0' },
        ...(posts.length ? [{ loc: '/writeups', lastmod: today, priority: '0.8' }] : []),
        ...posts.map((p) => ({ loc: `/writeups/${p.slug}`, lastmod: p.date || today, priority: '0.6' })),
      ]
      const body = urls
        .map((u) => `  <url>\n    <loc>${SITE}${u.loc}</loc>\n    <lastmod>${u.lastmod}</lastmod>\n    <priority>${u.priority}</priority>\n  </url>`)
        .join('\n')
      this.emitFile({
        type: 'asset',
        fileName: 'sitemap.xml',
        source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`,
      })
    },
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), sitemap()],
})
