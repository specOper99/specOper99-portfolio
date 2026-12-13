import { StrictMode } from 'react'
import { renderToString } from 'react-dom/server'
import App from './App.jsx'

// Used at build time only (scripts/prerender.mjs): bakes the page into index.html
// so crawlers and link previews that don't run JavaScript still see the content.
export const render = () =>
  renderToString(
    <StrictMode>
      <App />
    </StrictMode>,
  )
