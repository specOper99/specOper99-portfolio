import { useEffect, useState } from 'react'
import { Analytics } from '@vercel/analytics/react'
import { SpeedInsights } from '@vercel/speed-insights/react'
import { caseStudies, featuredOrder } from './caseStudies.js'
import { TIMEZONE, certificates, mentoring, projects, work } from './data.js'
import Game from './Game.jsx'
import PixelIcon from './PixelIcon.jsx'
import SectionTitle from './SectionTitle.jsx'
import { badgeClass, casePath, contactLinks } from './site.js'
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


function App() {
  const [time, setTime] = useState(formatTime)

  useEffect(() => {
    const timer = setInterval(() => setTime(formatTime()), 20 * 1000)
    return () => clearInterval(timer)
  }, [])

  return (
    <>
      <Game contactLinks={contactLinks} />

      <main className="read" id="read">
        <header className="read-intro">
          <p className="read-ar" lang="ar" dir="rtl">
            محمد نوفل
          </p>
          <h2>Mohammad Nawfal</h2>
          <p className="read-lead">
            I’ve been building software in Mosul since 2017. These days I manage product at FALAQ and work as a
            software engineer at the University of Mosul. In 2022 I co-founded Soft-Y, a small studio that makes apps
            for clients like +964 Media.
          </p>
          <p>
            Most of what I do sits between people and code: working out what is actually needed, writing it down,
            building it, and keeping it running after launch.
          </p>
        </header>

        <section aria-labelledby="projects-title" className="read-section" id="projects">
          <SectionTitle icon="tower" id="projects-title">
            Projects
          </SectionTitle>
          <ul className="cards">
            {featuredProjects.map((project) => {
              const hasCase = Boolean(caseStudies[project.id])
              const Tag = hasCase || project.href ? 'a' : 'div'
              const props = hasCase ? { href: casePath(project.id) } : linkProps(project.href)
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
                          <span className={`badge ${badgeClass(project.status)}`}>{project.status}</span>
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
                      {hasCase ? <span className="card-more">Read the case study →</span> : null}
                    </span>
                  </Tag>
                </li>
              )
            })}
          </ul>

          <h3 className="more-title">More projects</h3>
          <ul className="minis">
            {moreProjects.map((project) => {
              const Tag = project.href ? 'a' : 'div'
              return (
                <li key={project.id}>
                  <Tag className={`mini${project.href ? ' is-link' : ''}`} {...linkProps(project.href)}>
                    <PixelIcon name={project.icon} size={24} className="mini-icon" />
                    <span className="mini-body">
                      <span className="mini-top">
                        <strong>{project.name}</strong>
                        <span className="mini-year">{project.year}</span>
                        {project.status ? (
                          <span className={`badge ${badgeClass(project.status)}`}>{project.status}</span>
                        ) : null}
                      </span>
                      <span className="mini-text">{project.about}</span>
                      <span className="mini-stack">{project.stack.join(' · ')}</span>
                    </span>
                  </Tag>
                </li>
              )
            })}
          </ul>
        </section>

        <section aria-labelledby="work-title" className="read-section">
          <SectionTitle icon="briefcase" id="work-title">
            Work
          </SectionTitle>
          <ol className="log">
            {work.map((job) => (
              <li key={job.id}>
                <span className="log-period">{job.period}</span>
                <div>
                  <h3>
                    {job.role} <span>at {job.org}</span>
                  </h3>
                  <p>{job.about}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="mentoring-title" className="read-section">
          <SectionTitle icon="heart" id="mentoring-title">
            Mentoring
          </SectionTitle>
          <ul className="badges">
            {mentoring.map((item) => (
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
            <span>Certificates</span>
            {certificates.map((cert) => (
              <span key={cert} className="chip">
                {cert}
              </span>
            ))}
          </p>
        </section>

        <section aria-labelledby="contact-title" className="read-section">
          <SectionTitle icon="mail" id="contact-title">
            Say hi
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
                    <strong>{link.label}</strong>
                    <small>{link.detail}</small>
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </section>

        <footer className="foot">
          <span>{time} in Mosul</span>
          <a href="#top">Back to the game ↑</a>
        </footer>
      </main>
      <Analytics />
      <SpeedInsights />
    </>
  )
}

export default App
