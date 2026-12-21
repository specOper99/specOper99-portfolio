// Runs after `vite build`. Renders every page to HTML so crawlers and link previews
// that don't run JavaScript still see the content. The browser then renders over it
// as usual (main.jsx uses createRoot, which replaces it).
//
// Writes dist/index.html, dist/work/<id>.html for each case study, and dist/sitemap.xml.
// The case studies are flat files so /work/<id> (no trailing slash) serves them: vercel.json
// sets cleanUrls, and Netlify serves <path>.html for <path> on its own.
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { createServer } from 'vite'

const SITE_URL = 'https://specoper99.vercel.app'
const dist = new URL('../dist/', import.meta.url)
const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' })

const escapeAttr = (value) =>
  String(value).replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')

// Replace exactly one match, or fail the build: a silent miss would ship the home page's tags.
const replaceOnce = (html, pattern, replacement, what) => {
  const matches = html.match(new RegExp(pattern.source, 'g')) || []
  if (matches.length !== 1) throw new Error(`Expected one ${what} in index.html, found ${matches.length}`)
  return html.replace(pattern, replacement)
}

const setMeta = (html, attr, key, value) =>
  replaceOnce(
    html,
    new RegExp(`(<meta ${attr}="${key.replace(':', '\\:')}" content=")[^"]*(")`),
    `$1${escapeAttr(value)}$2`,
    `${attr}="${key}" tag`,
  )

try {
  const { render, caseStudies, featuredOrder, projects } = await vite.ssrLoadModule('/src/entry-server.jsx')
  const template = await readFile(new URL('index.html', dist), 'utf8')
  const marker = '<div id="root"></div>'
  if (!template.includes(marker)) throw new Error('Could not find the empty #root in dist/index.html')

  const fill = (html, path) => html.replace(marker, `<div id="root">${render(path)}</div>`)

  await writeFile(new URL('index.html', dist), fill(template, '/'))
  const pages = ['/']

  for (const id of featuredOrder.filter((item) => caseStudies[item])) {
    const project = projects.find((item) => item.id === id)
    const study = caseStudies[id]
    const path = `/work/${id}`
    const url = `${SITE_URL}${path}`
    const title = `${project.name} · Case study · Mohammad Nawfal`
    const description = study.summary

    let html = template
    html = replaceOnce(html, /<title>[^<]*<\/title>/, `<title>${escapeAttr(title)}</title>`, '<title>')
    html = setMeta(html, 'name', 'description', description)
    html = replaceOnce(html, /(<link rel="canonical" href=")[^"]*(")/, `$1${url}$2`, 'canonical link')
    html = setMeta(html, 'property', 'og:type', 'article')
    html = setMeta(html, 'property', 'og:url', url)
    html = setMeta(html, 'property', 'og:title', `${project.name} · Case study`)
    html = setMeta(html, 'property', 'og:description', description)
    html = setMeta(html, 'name', 'twitter:title', `${project.name} · Case study`)
    html = setMeta(html, 'name', 'twitter:description', description)

    const data = {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: `${project.name}: ${study.headline}`,
      description,
      url,
      mainEntityOfPage: url,
      image: `${SITE_URL}/og-image.png`,
      inLanguage: 'en',
      author: { '@type': 'Person', '@id': `${SITE_URL}/#person`, name: 'Mohammad Nawfal', url: `${SITE_URL}/` },
      about: {
        '@type': 'SoftwareApplication',
        name: project.name,
        ...(project.href ? { url: project.href } : {}),
      },
    }
    html = replaceOnce(
      html,
      /<script type="application\/ld\+json">[\s\S]*?<\/script>/,
      `<script type="application/ld+json">\n${JSON.stringify(data, null, 2).replaceAll('<', '\\u003c')}\n    </script>`,
      'JSON-LD block',
    )

    await mkdir(new URL('work/', dist), { recursive: true })
    await writeFile(new URL(`work/${id}.html`, dist), fill(html, path))
    pages.push(path)
  }

  const today = new Date().toISOString().slice(0, 10)
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pages.map((path) => `  <url>\n    <loc>${SITE_URL}${path}</loc>\n    <lastmod>${today}</lastmod>\n  </url>`).join('\n')}
</urlset>
`
  await writeFile(new URL('sitemap.xml', dist), sitemap)
  console.log(`Prerendered ${pages.length} pages: ${pages.join(', ')}`)
} finally {
  await vite.close()
}
