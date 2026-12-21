import { useEffect } from 'react'
import { Analytics } from '@vercel/analytics/react'
import { SpeedInsights } from '@vercel/speed-insights/react'
import { caseStudies, featuredOrder } from './caseStudies.js'
import { projects } from './data.js'
import PixelIcon from './PixelIcon.jsx'
import SectionTitle from './SectionTitle.jsx'
import { badgeClass, casePath, caseTitle, contactLinks } from './site.js'
import './App.css'

const Paragraphs = ({ text }) => (Array.isArray(text) ? text : [text]).map((p) => <p key={p}>{p}</p>)

export default function CaseStudy({ id }) {
  const project = projects.find((p) => p.id === id)
  const study = caseStudies[id]

  // The built HTML already has the right title; this keeps it right in dev too.
  useEffect(() => {
    document.title = caseTitle(project)
  }, [project])

  const others = featuredOrder.filter((other) => other !== id && caseStudies[other])
  const index = featuredOrder.indexOf(id)
  const next = featuredOrder.slice(index + 1).concat(featuredOrder.slice(0, index)).find((other) => caseStudies[other])

  return (
    <>
      <nav className="cs-bar" aria-label="Site">
        <a href="/#projects">← All projects</a>
        <a href="/">
          <PixelIcon name="flag" size={14} /> Play the game
        </a>
      </nav>

      <main className="read cs" id="read">
        <header className="cs-hero">
          <span className="cs-icon pixel-frame">
            <PixelIcon name={project.icon} size={56} />
          </span>
          <p className="cs-kicker">
            Case study · {study.period}
            {project.status ? (
              <span className={`badge ${badgeClass(project.status)}`}>{project.status}</span>
            ) : null}
          </p>
          <h1>{project.name}</h1>
          <p className="cs-headline">{study.headline}</p>

          <dl className="cs-facts">
            <div>
              <dt>My role</dt>
              <dd>{study.role}</dd>
            </div>
            {study.team ? (
              <div>
                <dt>Team</dt>
                <dd>{study.team}</dd>
              </div>
            ) : null}
            <div>
              <dt>Stack</dt>
              <dd>{(study.stack || project.stack).join(' · ')}</dd>
            </div>
          </dl>

          {project.href ? (
            <a className="pixel-button cs-visit" href={project.href} target="_blank" rel="noreferrer">
              Visit {project.href.replace(/^https?:\/\//, '').replace(/\/$/, '')} ↗
            </a>
          ) : null}
        </header>

        <section className="read-section cs-section" aria-labelledby="cs-problem">
          <SectionTitle icon="flag" id="cs-problem">
            The problem
          </SectionTitle>
          <Paragraphs text={study.problem} />
        </section>

        <section className="read-section cs-section" aria-labelledby="cs-built">
          <SectionTitle icon="code" id="cs-built">
            What we built
          </SectionTitle>
          {study.builtIntro ? <p>{study.builtIntro}</p> : null}
          <ul className="cs-list">
            {study.built.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>

        <section className="read-section cs-section" aria-labelledby="cs-decisions">
          <SectionTitle icon="star" id="cs-decisions">
            Decisions that mattered
          </SectionTitle>
          <ol className="cs-decisions">
            {study.decisions.map((decision, i) => (
              <li key={decision.title}>
                <span className="cs-num">{String(i + 1).padStart(2, '0')}</span>
                <div>
                  <h3>{decision.title}</h3>
                  <p>{decision.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section className="read-section cs-section" aria-labelledby="cs-result">
          <SectionTitle icon="trophy" id="cs-result">
            Where it is now
          </SectionTitle>
          <Paragraphs text={study.result} />
        </section>

        {next ? (
          <section className="read-section" aria-labelledby="cs-next">
            <h2 className="more-title" id="cs-next">
              More case studies
            </h2>
            <ul className="minis">
              {[next, ...others.filter((other) => other !== next)].map((other) => {
                const p = projects.find((item) => item.id === other)
                return (
                  <li key={other}>
                    <a className="mini is-case" href={casePath(other)}>
                      <PixelIcon name={p.icon} size={24} className="mini-icon" />
                      <span className="mini-body">
                        <span className="mini-top">
                          <strong>{p.name}</strong>
                          <span className="mini-year">{p.year}</span>
                        </span>
                        <span className="mini-text">{caseStudies[other].headline}</span>
                      </span>
                    </a>
                  </li>
                )
              })}
            </ul>
          </section>
        ) : null}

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
          <span>Mohammad Nawfal · Mosul</span>
          <a href="/#projects">All projects ↑</a>
        </footer>
      </main>
      <Analytics />
      <SpeedInsights />
    </>
  )
}
