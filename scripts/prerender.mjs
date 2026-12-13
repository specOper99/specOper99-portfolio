// Runs after `vite build`: renders the app to HTML and puts it inside #root in dist/index.html.
// The browser then renders over it as usual (main.jsx uses createRoot, which replaces it).
import { readFile, writeFile } from 'node:fs/promises'
import { createServer } from 'vite'

const file = new URL('../dist/index.html', import.meta.url)
const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' })

try {
  const { render } = await vite.ssrLoadModule('/src/entry-server.jsx')
  const html = await readFile(file, 'utf8')
  const marker = '<div id="root"></div>'
  if (!html.includes(marker)) throw new Error('Could not find the empty #root in dist/index.html')
  await writeFile(file, html.replace(marker, `<div id="root">${render()}</div>`))
  console.log('Prerendered dist/index.html')
} finally {
  await vite.close()
}
