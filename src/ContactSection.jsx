import { STRINGS } from './i18n.js'
import PixelIcon from './PixelIcon.jsx'
import SectionTitle from './SectionTitle.jsx'
import { contactLinks } from './site.js'

export default function ContactSection({ lang }) {
  const t = STRINGS[lang]
  return (
    <section aria-labelledby="contact-title" className="read-section">
      <SectionTitle icon="mail" id="contact-title">
        {t.sayHi}
      </SectionTitle>
      <ul className="contact-grid">
        {contactLinks.map((link) => (
          <li key={link.label}>
            <a
              className="contact-button"
              href={link.href}
              {...(link.href.startsWith('http') ? { target: '_blank', rel: 'noreferrer' } : {})}
            >
              <PixelIcon name={link.icon} size={24} />
              <span>
                <strong>{t.contact[link.label] ?? link.label}</strong>
                <small>
                  <bdi dir="ltr">{link.detail}</bdi>
                </small>
              </span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  )
}
