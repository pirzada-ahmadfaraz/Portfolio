# pirzadaahmadfaraz.com

Personal site of Pirzada Ahmad Faraz: projects, security write-ups and certificates.

Built with React and Vite and deployed on Vercel. Every push to `main` goes to production.

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # outputs dist/, including a generated sitemap.xml
```

- Home page content (projects, certificates): `src/data/content.js`
- Write-ups: one markdown file per post in `src/writeups/`. Copy `_template.md` to start one; `draft: true` keeps a post on localhost only.
