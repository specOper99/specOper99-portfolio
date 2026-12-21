import App from './App.jsx'
import CaseStudy from './CaseStudy.jsx'
import { caseStudies } from './caseStudies.js'
import { caseIdFromPath } from './site.js'

// Picks the page for a path. Links between pages are plain links, so each page is a full load.
export default function Root({ path }) {
  const id = caseIdFromPath(path)
  return id && caseStudies[id] ? <CaseStudy id={id} /> : <App />
}
