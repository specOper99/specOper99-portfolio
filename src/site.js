// Shared by the home page, the case studies and the build-time prerender.
import { CONTACT_EMAIL, CONTACT_PHONE, CONTACT_PHONE_HREF } from './contact.js'

export const SITE_URL = 'https://specoper99.vercel.app'

export const contactLinks = [
  ...(CONTACT_EMAIL ? [{ label: 'Email', href: `mailto:${CONTACT_EMAIL}`, icon: 'mail', detail: CONTACT_EMAIL }] : []),
  { label: 'Phone', href: CONTACT_PHONE_HREF, icon: 'call', detail: CONTACT_PHONE },
  { label: 'GitHub', href: 'https://github.com/specOper99', icon: 'code', detail: 'specOper99' },
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/specOper99', icon: 'linkedin', detail: 'in/specOper99' },
]

// Arabic pages live under /ar: "/ar", "/ar/work/ris".
export const homePath = (lang = 'en') => (lang === 'ar' ? '/ar' : '/')
export const casePath = (id, lang = 'en') => `${lang === 'ar' ? '/ar' : ''}/work/${id}`
export const pagePath = (lang, id) => (id ? casePath(id, lang) : homePath(lang))

// "/ar/work/ris/" -> { lang: 'ar', id: 'ris' }; anything that isn't a case study has id null.
export const parsePath = (path = '/') => {
  const [, ar, rest] = path.match(/^(\/ar(?=\/|$))?(.*)$/)
  return { lang: ar ? 'ar' : 'en', id: rest.match(/^\/work\/([a-z0-9-]+)\/?$/)?.[1] ?? null }
}

export const badgeClass = (status) => {
  if (status === 'Live') return 'is-live'
  if (status === 'Launching soon') return 'is-soon'
  return 'is-note'
}

// A project's outside links: its site (href) plus any others, such as app-store pages (links).
export const outsideLinks = (project) => [
  ...(project.href ? [{ label: 'Open site', href: project.href }] : []),
  ...(project.links || []),
]
