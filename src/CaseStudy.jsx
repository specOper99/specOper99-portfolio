import { Analytics } from '@vercel/analytics/react'
import { SpeedInsights } from '@vercel/speed-insights/react'
import { caseStudies, featuredOrder } from './caseStudies.js'
import ContactSection from './ContactSection.jsx'
import { projects } from './data.js'
import { STRINGS, localCase, localStatus, localize } from './i18n.js'
import PixelIcon from './PixelIcon.jsx'
import SectionTitle from './SectionTitle.jsx'
import SiteControls from './SiteControls.jsx'
import { badgeClass, casePath, homePath } from './site.js'
import './App.css'

const Paragraphs = ({ text }) => (Array.isArray(text) ? text : [text]).map((p) => <p key={p}>{p}</p>)

export default function CaseStudy({ id, site }) {
  const { lang } = site
  const { page } = STRINGS[lang]
  const project = localize(projects.find((p) => p.id === id), 'projects', lang)
  const study = localCase(id, lang)
  const allProjects = `${homePath(lang)}#projects`

  const others = featuredOrder.filter((other) => other !== id && caseStudies[other])
  const index = featuredOrder.indexOf(id)
  const next = featuredOrder.slice(index + 1).concat(featuredOrder.slice(0, index)).find((other) => caseStudies[other])

  return (
    <>
      <nav className="cs-bar" aria-label={page.site}>
        <a href={allProjects}>{page.allProjects}</a>
        <a href={homePath(lang)} className="cs-play">
          <PixelIcon name="flag" size={14} /> {page.play}
        </a>
        <SiteControls site={site} />
      </nav>

      <main className="read cs" id="read">
        <header className="cs-hero">
          <span className="cs-icon pixel-frame">
            <PixelIcon name={project.icon} size={56} />
          </span>
          <p className="cs-kicker">
            {page.caseStudy} · {study.period}
            {project.status ? (
              <span className={`badge ${badgeClass(project.status)}`}>{localStatus(project.status, lang)}</span>
            ) : null}
          </p>
          <h1>{project.name}</h1>
          <p className="cs-headline">{study.headline}</p>

          <dl className="cs-facts">
            <div>
              <dt>{page.role}</dt>
              <dd>{study.role}</dd>
            </div>
            {study.team ? (
              <div>
                <dt>{page.team}</dt>
                <dd>{study.team}</dd>
              </div>
            ) : null}
            <div>
              <dt>{page.stack}</dt>
              <dd>{(study.stack || project.stack).join(' · ')}</dd>
            </div>
          </dl>

          {project.href ? (
            <a className="pixel-button cs-visit" href={project.href} target="_blank" rel="noreferrer">
              {page.visit} <bdi dir="ltr">{project.href.replace(/^https?:\/\//, '').replace(/\/$/, '')}</bdi> ↗
            </a>
          ) : null}
        </header>

        <section className="read-section cs-section" aria-labelledby="cs-problem">
          <SectionTitle icon="flag" id="cs-problem">
            {page.problem}
          </SectionTitle>
          <Paragraphs text={study.problem} />
        </section>

        <section className="read-section cs-section" aria-labelledby="cs-built">
          <SectionTitle icon="code" id="cs-built">
            {page.built}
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
            {page.decisions}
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
            {page.result}
          </SectionTitle>
          <Paragraphs text={study.result} />
        </section>

        {next ? (
          <section className="read-section" aria-labelledby="cs-next">
            <h2 className="more-title" id="cs-next">
              {page.moreCases}
            </h2>
            <ul className="minis">
              {[next, ...others.filter((other) => other !== next)].map((other) => {
                const p = localize(projects.find((item) => item.id === other), 'projects', lang)
                return (
                  <li key={other}>
                    <a className="mini is-case" href={casePath(other, lang)}>
                      <PixelIcon name={p.icon} size={24} className="mini-icon" />
                      <span className="mini-body">
                        <span className="mini-top">
                          <strong>{p.name}</strong>
                          <span className="mini-year">{p.year}</span>
                        </span>
                        <span className="mini-text">{localCase(other, lang).headline}</span>
                      </span>
                    </a>
                  </li>
                )
              })}
            </ul>
          </section>
        ) : null}

        <ContactSection lang={lang} />

        <footer className="foot">
          <span>{page.signature}</span>
          <a href={allProjects}>{page.upToProjects}</a>
        </footer>
      </main>
      <Analytics />
      <SpeedInsights />
    </>
  )
}
