import { STRINGS } from './i18n.js'
import PixelIcon from './PixelIcon.jsx'
import { pagePath } from './site.js'

export function ThemeButton({ site, className = 'site-theme' }) {
  const { page } = STRINGS[site.lang]
  const next = site.theme === 'light' ? 'dark' : 'light'
  const label = next === 'light' ? page.toLight : page.toDark
  return (
    <button type="button" className={className} onClick={() => site.onTheme(next)} aria-label={label} title={label}>
      <PixelIcon name={next === 'light' ? 'sun' : 'moon'} size={16} />
    </button>
  )
}

// The language link and theme button. The link is a real address, so it can be opened in a new tab or found by search engines.
export default function SiteControls({ site }) {
  const other = site.lang === 'en' ? 'ar' : 'en'
  return (
    <span className="site-controls">
      <a
        href={pagePath(other, site.id)}
        lang={other}
        hrefLang={other}
        onClick={(event) => {
          if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
          event.preventDefault()
          site.onLang(other)
        }}
      >
        {STRINGS[site.lang].otherLang}
      </a>
      <ThemeButton site={site} />
    </span>
  )
}
