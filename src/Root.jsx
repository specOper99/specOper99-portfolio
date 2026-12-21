import { useEffect, useState } from 'react'
import App from './App.jsx'
import CaseStudy from './CaseStudy.jsx'
import { caseStudies } from './caseStudies.js'
import { projects } from './data.js'
import { LANGS, STRINGS, loadArabicFont, localize } from './i18n.js'
import { loadJson, saveJson } from './settings.js'
import { pagePath, parsePath } from './site.js'

const LANG_KEY = 'portfolio-lang'
const THEME_KEY = 'portfolio-theme' // also read by the small script in index.html, before the first paint
const THEME_COLORS = { dark: '#12112b', light: '#f6ecd8' }
const lightDevice = () => (typeof window === 'undefined' ? null : window.matchMedia('(prefers-color-scheme: light)'))

// The address decides the language. The one exception: the plain home page opens in the language you last chose.
const startLang = ({ lang, id }) => {
  const saved = loadJson(LANG_KEY)
  return lang === 'en' && !id && LANGS.includes(saved) ? saved : lang
}

// Picks the page for a path, and holds the language and theme for all of them.
// Links between pages are plain links, so each page is a full load; switching language isn't, so the game carries on.
export default function Root({ path }) {
  const [id] = useState(() => {
    const found = parsePath(path).id
    return found && caseStudies[found] ? found : null
  })
  const [lang, setLang] = useState(() => startLang({ lang: parsePath(path).lang, id }))
  const [chosen, setChosen] = useState(() => loadJson(THEME_KEY))
  const [device, setDevice] = useState(() => (lightDevice()?.matches ? 'light' : 'dark'))
  const theme = chosen === 'light' || chosen === 'dark' ? chosen : device

  useEffect(() => {
    const query = lightDevice()
    const follow = () => setDevice(query.matches ? 'light' : 'dark')
    query.addEventListener('change', follow)
    return () => query.removeEventListener('change', follow)
  }, [])

  useEffect(() => {
    const back = () => setLang(parsePath(window.location.pathname).lang)
    window.addEventListener('popstate', back)
    return () => window.removeEventListener('popstate', back)
  }, [])

  useEffect(() => {
    const root = document.documentElement
    root.lang = lang
    root.dir = STRINGS[lang].dir
    if (lang === 'ar') loadArabicFont()
    const { page } = STRINGS[lang]
    document.title = id ? page.caseTitle(localize(projects.find((p) => p.id === id), 'projects', lang).name) : page.title
    // Covers the home page opening in the saved language.
    if (parsePath(window.location.pathname).lang !== lang) {
      window.history.replaceState(null, '', pagePath(lang, id) + window.location.hash)
    }
  }, [lang, id])

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLORS[theme])
  }, [theme])

  const site = {
    id,
    lang,
    theme,
    onLang: (next) => {
      if (next === lang) return
      saveJson(LANG_KEY, next)
      window.history.pushState(null, '', pagePath(next, id) + window.location.hash)
      setLang(next)
    },
    onTheme: (next) => {
      saveJson(THEME_KEY, next)
      setChosen(next)
    },
  }

  return id ? <CaseStudy id={id} site={site} /> : <App site={site} />
}
