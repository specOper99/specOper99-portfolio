import { useEffect, useState } from 'react'
import { Analytics } from '@vercel/analytics/react'
import { SpeedInsights } from '@vercel/speed-insights/react'
import { caseStudies, featuredOrder } from './caseStudies.js'
import ContactSection from './ContactSection.jsx'
import { TIMEZONE, certificates, mentoring, projects, work } from './data.js'
import Game from './Game.jsx'
import { STRINGS, localStatus, localize } from './i18n.js'
import PixelIcon from './PixelIcon.jsx'
import SectionTitle from './SectionTitle.jsx'
import SiteControls from './SiteControls.jsx'
import { badgeClass, casePath, contactLinks, outsideLinks } from './site.js'
import './App.css'

const featuredProjects = featuredOrder.map((id) => projects.find((p) => p.id === id))
// Everything else, newest first; same year keeps the order in data.js.
const moreProjects = projects
  .filter((p) => !featuredOrder.includes(p.id))
  .map((p, i) => ({ p, i }))
  .sort((a, b) => b.p.year - a.p.year || a.i - b.i)
  .map(({ p }) => p)

const linkProps = (href) => (href ? { href, target: '_blank', rel: 'noreferrer' } : {})

const formatTime = () => {
  try {
    return new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: TIMEZONE }).format(
      new Date(),
    )
  } catch {
    return ''
  }
}

function App({ site }) {
  const { lang } = site
  const t = STRINGS[lang]
  const { page } = t
  const [time, setTime] = useState(formatTime)

  useEffect(() => {
    const timer = setInterval(() => setTime(formatTime()), 20 * 1000)
    return () => clearInterval(timer)
  }, [])

  return (
    <>
      <Game contactLinks={contactLinks} site={site} />

      <main className="read" id="read">
        <header className="read-intro">
          <div className="read-top">
            <p className={lang === 'en' ? 'read-ar' : 'read-latin'} lang={lang === 'en' ? 'ar' : 'en'}>
              {page.otherName}
            </p>
            <SiteControls site={site} />
          </div>
          <h2>{t.name}</h2>
          <p className="read-lead">{page.lead}</p>
          <p>{page.about}</p>
        </header>

        <section aria-labelledby="projects-title" className="read-section" id="projects">
          <SectionTitle icon="tower" id="projects-title">
            {page.projects}
          </SectionTitle>
          <ul className="cards">
            {featuredProjects.map((raw) => {
              const project = localize(raw, 'projects', lang)
              const hasCase = Boolean(caseStudies[project.id])
              const Tag = hasCase || project.href ? 'a' : 'div'
              const props = hasCase ? { href: casePath(project.id, lang) } : linkProps(project.href)
              return (
                <li key={project.id}>
                  <Tag className={`card${hasCase ? ' is-case' : project.href ? ' is-link' : ''}`} {...props}>
                    <span className="card-icon">
                      <PixelIcon name={project.icon} size={32} />
                    </span>
                    <span className="card-body">
                      <span className="card-top">
                        <strong>{project.name}</strong>
                        {project.status ? (
                          <span className={`badge ${badgeClass(project.status)}`}>{localStatus(project.status, lang)}</span>
                        ) : null}
                      </span>
                      <span className="card-text">{project.about}</span>
                      <span className="chips">
                        <span className="chip is-year">{project.year}</span>
                        {project.stack.map((tech) => (
                          <span key={tech} className="chip">
                            {tech}
                          </span>
                        ))}
                      </span>
                      {hasCase ? <span className="card-more">{page.readCase}</span> : null}
                    </span>
                  </Tag>
                </li>
              )
            })}
          </ul>

          <h3 className="more-title">{page.more}</h3>
          <ul className="minis">
            {moreProjects.map((raw) => {
              const project = localize(raw, 'projects', lang)
              // Several links (e.g. two app stores) can't share one clickable tile, so they're listed inside it.
              const many = Boolean(project.links?.length)
              const Tag = project.href && !many ? 'a' : 'div'
              return (
                <li key={project.id}>
                  <Tag className={`mini${Tag === 'a' ? ' is-link' : ''}`} {...(Tag === 'a' ? linkProps(project.href) : {})}>
                    <PixelIcon name={project.icon} size={24} className="mini-icon" />
                    <span className="mini-body">
                      <span className="mini-top">
                        <strong>{project.name}</strong>
                        <span className="mini-year">{project.year}</span>
                        {project.status ? (
                          <span className={`badge ${badgeClass(project.status)}`}>{localStatus(project.status, lang)}</span>
                        ) : null}
                      </span>
                      <span className="mini-text">{project.about}</span>
                      <span className="mini-stack">{project.stack.join(' · ')}</span>
                      {many ? (
                        <span className="mini-links">
                          {outsideLinks(project).map((link) => (
                            <a key={link.href} href={link.href} target="_blank" rel="noreferrer">
                              {link.label === 'Open site' ? t.openSite : link.label} ↗
                            </a>
                          ))}
                        </span>
                      ) : null}
                    </span>
                  </Tag>
                </li>
              )
            })}
          </ul>
        </section>

        <section aria-labelledby="work-title" className="read-section">
          <SectionTitle icon="briefcase" id="work-title">
            {page.work}
          </SectionTitle>
          <ol className="log">
            {work.map((raw) => localize(raw, 'work', lang)).map((job) => (
              <li key={job.id}>
                <span className="log-period">{job.period}</span>
                <div>
                  <h3>
                    {job.role} <span>{page.at(job.org)}</span>
                  </h3>
                  <p>{job.about}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="mentoring-title" className="read-section">
          <SectionTitle icon="heart" id="mentoring-title">
            {page.mentoring}
          </SectionTitle>
          <ul className="badges">
            {mentoring.map((raw) => localize(raw, 'mentoring', lang)).map((item) => (
              <li key={item.id} className="achievement">
                <PixelIcon name={item.icon} size={28} />
                <div>
                  <p className="achievement-top">
                    <strong>{item.name}</strong>
                    <span>{item.period}</span>
                  </p>
                  <p>{item.about}</p>
                </div>
              </li>
            ))}
          </ul>
          <p className="certs">
            <span>{page.certificates}</span>
            {certificates.map((cert) => (
              <span key={cert} className="chip">
                {cert}
              </span>
            ))}
          </p>
        </section>

        <ContactSection lang={lang} />

        <footer className="foot">
          <span>{page.timeHere(time)}</span>
          <a href="#top">{page.backToGame}</a>
        </footer>
      </main>
      <Analytics />
      <SpeedInsights />
    </>
  )
}

export default App
