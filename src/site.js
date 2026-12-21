// Shared by the home page, the case studies and the build-time prerender.
import { CONTACT_EMAIL, CONTACT_PHONE, CONTACT_PHONE_HREF } from './contact.js'

export const SITE_URL = 'https://specoper99.vercel.app'

export const contactLinks = [
  ...(CONTACT_EMAIL ? [{ label: 'Email', href: `mailto:${CONTACT_EMAIL}`, icon: 'mail', detail: CONTACT_EMAIL }] : []),
  { label: 'Phone', href: CONTACT_PHONE_HREF, icon: 'call', detail: CONTACT_PHONE },
  { label: 'GitHub', href: 'https://github.com/specOper99', icon: 'code', detail: 'specOper99' },
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/specOper99', icon: 'linkedin', detail: 'in/specOper99' },
]

export const casePath = (id) => `/work/${id}`

// "/work/ris" or "/work/ris/" -> "ris"; anything else -> null.
export const caseIdFromPath = (path = '/') => path.match(/^\/work\/([a-z0-9-]+)\/?$/)?.[1] ?? null

export const caseTitle = (project) => `${project.name} · Case study · Mohammad Nawfal`

export const badgeClass = (status) => {
  if (status === 'Live') return 'is-live'
  if (status === 'Launching soon') return 'is-soon'
  return 'is-note'
}
