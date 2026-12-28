// Runs after `vite build`. Renders every page to HTML so crawlers and link previews
// that don't run JavaScript still see the content. The browser then renders over it
// as usual (main.jsx uses createRoot, which replaces it).
//
// Writes dist/index.html, dist/work/<id>.html for each case study, the same pages in Arabic
// (dist/ar.html, dist/ar/work/<id>.html), and dist/sitemap.xml. The pages are flat files so /work/<id> (no trailing slash) serves them: vercel.json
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
    new RegExp(`(<meta ${attr}="${key}" content=")[^"]*(")`),
    `$1${escapeAttr(value).replaceAll('$', '$$$$')}$2`,
    `${attr}="${key}" tag`,
  )

// The tags that differ by language on every page.
const setLanguage = (html, { lang, dir, id, pagePath, imageAlt }) => {
  const url = (code) => SITE_URL + pagePath(code, id)
  html = replaceOnce(html, /<html lang="en">/, `<html lang="${lang}" dir="${dir}">`, '<html> tag')
  html = replaceOnce(html, /(<link rel="canonical" href=")[^"]*(")/, `$1${url(lang)}$2`, 'canonical link')
  for (const [code, target] of [['en', 'en'], ['ar', 'ar'], ['x-default', 'en']]) {
    html = replaceOnce(html, new RegExp(`(hreflang="${code}" href=")[^"]*(")`), `$1${url(target)}$2`, `${code} alternate`)
  }
  html = setMeta(html, 'property', 'og:url', url(lang))
  if (lang === 'en') return html
  html = setMeta(html, 'property', 'og:locale', 'ar_IQ')
  html = setMeta(html, 'property', 'og:locale:alternate', 'en_US')
  html = setMeta(html, 'property', 'og:image:alt', imageAlt)
  html = setMeta(html, 'name', 'twitter:image:alt', imageAlt)
  // The Arabic pixel font (see src/index.css) is used by the first screen, so fetch it early.
  const font = '<link rel="preload" href="/fonts/handjet-arabic.woff2" as="font" type="font/woff2" crossorigin />'
  return html.replace('</head>', `  ${font}\n  </head>`)
}

const setText = (html, { title, share, description, shareDescription = description }) => {
  html = replaceOnce(html, /<title>[^<]*<\/title>/, `<title>${escapeAttr(title)}</title>`, '<title>')
  html = setMeta(html, 'name', 'description', description)
  html = setMeta(html, 'property', 'og:title', share)
  html = setMeta(html, 'property', 'og:description', shareDescription)
  html = setMeta(html, 'name', 'twitter:title', share)
  return setMeta(html, 'name', 'twitter:description', shareDescription)
}

const JSON_LD = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/
const setData = (html, data) =>
  replaceOnce(
    html,
    JSON_LD,
    // A function, so a "$" in the data is never read as a replacement pattern.
    () => `<script type="application/ld+json">\n${JSON.stringify(data, null, 2).replaceAll('<', '\\u003c')}\n    </script>`,
    'JSON-LD block',
  )

try {
  const { render, caseStudies, featuredOrder, projects } = await vite.ssrLoadModule('/src/entry-server.jsx')
  const { LANGS, STRINGS, localCase, localize } = await vite.ssrLoadModule('/src/i18n.js')
  const { pagePath } = await vite.ssrLoadModule('/src/site.js')
  const template = await readFile(new URL('index.html', dist), 'utf8')
  const marker = '<div id="root"></div>'
  if (!template.includes(marker)) throw new Error('Could not find the empty #root in dist/index.html')

  const pages = []
  const write = async (html, lang, id) => {
    const path = pagePath(lang, id)
    const file = new URL(path === '/' ? 'index.html' : `${path.slice(1)}.html`, dist)
    await mkdir(new URL('./', file), { recursive: true })
    await writeFile(file, html.replace(marker, () => `<div id="root">${render(path)}</div>`))
    pages.push({ path, en: pagePath('en', id), ar: pagePath('ar', id) })
  }

  for (const lang of LANGS) {
    const { dir, name, page } = STRINGS[lang]
    const language = { lang, dir, pagePath, imageAlt: page.imageAlt }

    let home = setLanguage(template, { ...language, id: null })
    if (lang !== 'en') {
      home = setText(home, { title: page.title, share: page.shareTitle, description: page.description, shareDescription: page.shareDescription })
      const data = JSON.parse(template.match(JSON_LD)[1])
      home = setData(home, { ...data, url: SITE_URL + pagePath(lang, null), name: page.title, inLanguage: lang })
    }
    await write(home, lang, null)

    for (const id of featuredOrder.filter((item) => caseStudies[item])) {
      const project = localize(projects.find((item) => item.id === id), 'projects', lang)
      const study = localCase(id, lang)
      const url = SITE_URL + pagePath(lang, id)
      let html = setLanguage(template, { ...language, id })
      html = setText(html, { title: page.caseTitle(project.name), share: `${project.name} · ${page.caseStudy}`, description: study.summary })
      html = setMeta(html, 'property', 'og:type', 'article')
      html = setData(html, {
        '@context': 'https://schema.org',
        '@type': 'Article',
        headline: `${project.name}: ${study.headline}`,
        description: study.summary,
        url,
        mainEntityOfPage: url,
        image: `${SITE_URL}/og-image.png`,
        inLanguage: lang,
        author: { '@type': 'Person', '@id': `${SITE_URL}/#person`, name, url: `${SITE_URL}/` },
        about: {
          '@type': 'SoftwareApplication',
          name: project.name,
          ...(project.href ? { url: project.href } : {}),
        },
      })
      await write(html, lang, id)
    }
  }

  const today = new Date().toISOString().slice(0, 10)
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${pages
  .map(
    ({ path, en, ar }) => `  <url>
    <loc>${SITE_URL}${path}</loc>
    <lastmod>${today}</lastmod>
    <xhtml:link rel="alternate" hreflang="en" href="${SITE_URL}${en}" />
    <xhtml:link rel="alternate" hreflang="ar" href="${SITE_URL}${ar}" />
  </url>`,
  )
  .join('\n')}
</urlset>
`
  await writeFile(new URL('sitemap.xml', dist), sitemap)
  console.log(`Prerendered ${pages.length} pages: ${pages.map(({ path }) => path).join(', ')}`)
} finally {
  await vite.close()
}
