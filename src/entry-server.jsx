import { StrictMode } from 'react'
import { renderToString } from 'react-dom/server'
import Root from './Root.jsx'

export { caseStudies, featuredOrder } from './caseStudies.js'
export { projects } from './data.js'

// Used at build time only (scripts/prerender.mjs): bakes each page into its HTML file
// so crawlers and link previews that don't run JavaScript still see the content.
export const render = (path = '/') =>
  renderToString(
    <StrictMode>
      <Root path={path} />
    </StrictMode>,
  )
