import { useEffect, useState } from 'react'
import { Analytics } from '@vercel/analytics/react'
import { SpeedInsights } from '@vercel/speed-insights/react'
import { CONTACT_EMAIL, CONTACT_PHONE, CONTACT_PHONE_HREF } from './contact.js'
import './App.css'

const TIMEZONE = 'Asia/Baghdad'

const projects = [
  {
    name: 'Super 964',
    note: 'Launching soon',
    about:
      'The new platform for +964 Media. One app for news, video, polls and chat, a dashboard for the newsroom, and a single API underneath.',
    stack: 'Laravel, Next.js, Flutter',
  },
  {
    name: '+964 App',
    note: '2023',
    about: 'The news app +964 Media runs today, on iOS and Android. Built at Soft-Y.',
    stack: 'Flutter, Firebase',
    href: 'https://964media.com',
  },
  {
    name: 'Research Information System',
    note: '2025',
    about: 'Keeps track of the University of Mosul’s researchers and their work. Finished and in use.',
    stack: 'React, Supabase',
    href: 'https://mosul-research-hub.lovable.app',
  },
  {
    name: 'Stocktaking',
    note: '2024',
    about: 'Stock and inventory records for departments across the University of Mosul.',
    stack: 'Laravel, Livewire',
    href: 'https://stocktaking.uomosul.edu.iq',
  },
  {
    name: 'Alemtilak',
    note: '2022',
    about: 'Property listings app for the Alemtilak real estate company. Built at Soft-Y.',
    stack: 'Flutter, Flask',
    href: 'https://alemtilak.com',
  },
]

const work = [
  {
    org: 'FALAQ',
    role: 'Product Manager',
    years: '2026–',
    about: 'Back at FALAQ since October, this time on the product side.',
  },
  {
    org: 'University of Mosul',
    role: 'Software Engineer',
    years: '2023–',
    about:
      'Requirements, design, testing and documentation for university systems. Also helping grow a tech community on campus.',
  },
  {
    org: 'Soft-Y',
    role: 'Co-Founder',
    years: '2022–',
    about: 'A small software studio. I look after product, the team and the money, and still write code.',
  },
  {
    org: 'JOUSOR Project, WFP',
    role: 'Monitoring & Evaluation',
    years: '2023–24',
    about: 'Followed training programs in IT, English and entrepreneurship, and the students going through them.',
  },
  {
    org: 'FALAQ',
    role: 'Senior Software Engineer',
    years: '2022–23',
    about: 'Architecture, code review, planning and estimates.',
  },
  {
    org: 'QAF Lab',
    role: 'Software Engineer & IT Manager',
    years: '2019–23',
    about: 'Web and mobile apps, plus the lab’s networks, security and backups.',
  },
  {
    org: 'YANHAD Project, Expertise France',
    role: 'Bootcamp Trainer',
    years: '2021',
    about: 'Taught a coding bootcamp built around real projects, with one-to-one feedback for every trainee.',
  },
  {
    org: 'TAQA Information Technology',
    role: 'IT Specialist',
    years: '2017–19',
    about: 'Where it started: installing and looking after computers and networks.',
  },
]

const mentoring = [
  {
    name: 'Code The Dream',
    note: '2024–',
    about: 'Volunteer mentor. Regular 1:1s with students and reviews of their assignments.',
  },
  {
    name: 'Climate Action Hackathon',
    note: '2025',
    about: 'Mentored 6 teams over two days at Mosul Space. Three of them won.',
  },
]

const certificates = ['Python for Data Science & AI', 'Google Cloud Digital Leader', 'Google IT Support', 'Looker']

const formatTime = () => {
  try {
    return new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: TIMEZONE }).format(
      new Date(),
    )
  } catch {
    return ''
  }
}

const External = ({ href, children }) => (
  <a href={href} target="_blank" rel="noreferrer">
    {children}
  </a>
)

const Row = ({ name, note, href, children }) => {
  const head = (
    <span className="row-head">
      <span className="row-name">{name}</span>
      <span className="row-note">{note}</span>
    </span>
  )

  return (
    <li className="row">
      {href ? (
        <a className="row-body" href={href} target="_blank" rel="noreferrer">
          {head}
          {children}
        </a>
      ) : (
        <div className="row-body">
          {head}
          {children}
        </div>
      )}
    </li>
  )
}

const Section = ({ id, title, children }) => (
  <section className="block" aria-labelledby={id}>
    <h2 id={id}>{title}</h2>
    {children}
  </section>
)

function App() {
  const [time, setTime] = useState(formatTime)
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme || 'light')

  useEffect(() => {
    const timer = setInterval(() => setTime(formatTime()), 20 * 1000)
    return () => clearInterval(timer)
  }, [])

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    try {
      localStorage.setItem('theme-preference', theme)
    } catch {
      /* storage can be blocked in private mode */
    }
  }, [theme])

  return (
    <>
      <main className="page">
        <header className="intro">
          <h1>
            Mohammad Nawfal
            <span className="name-ar" lang="ar" dir="rtl">
              محمد نوفل
            </span>
          </h1>
          <p className="subtitle">Product manager and software engineer in Mosul, Iraq</p>
        </header>

        <div className="bio">
          <p>
            I’ve been building software since 2017. These days I manage product at FALAQ and work as a software
            engineer at the University of Mosul. In 2022 I co-founded Soft-Y, a small studio that makes apps for
            clients like +964 Media.
          </p>
          <p>
            Most of what I do sits between people and code: working out what is actually needed, writing it down,
            building it, and keeping it running after launch. I also mentor new developers through{' '}
            <External href="https://codethedream.org">Code The Dream</External>.
          </p>
        </div>

        <Section id="projects" title="Projects">
          <ul className="rows">
            {projects.map((project) => (
              <Row key={project.name} name={project.name} note={project.note} href={project.href}>
                <span className="row-text">{project.about}</span>
                <span className="row-meta">{project.stack}</span>
              </Row>
            ))}
          </ul>
        </Section>

        <Section id="work" title="Work">
          <ul className="rows">
            {work.map((job) => (
              <Row
                key={`${job.org}-${job.role}`}
                name={
                  <>
                    {job.role} <span className="row-org">at {job.org}</span>
                  </>
                }
                note={job.years}
              >
                <span className="row-text">{job.about}</span>
              </Row>
            ))}
          </ul>
        </Section>

        <Section id="mentoring" title="Mentoring">
          <ul className="rows">
            {mentoring.map((item) => (
              <Row key={item.name} name={item.name} note={item.note}>
                <span className="row-text">{item.about}</span>
              </Row>
            ))}
          </ul>
          <p className="certs">Certificates: {certificates.join(', ')}.</p>
        </Section>

        <Section id="contact" title="Contact">
          <p className="contact">
            {CONTACT_EMAIL ? (
              <>
                Email is best: <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>. You can also call or message{' '}
                <a href={CONTACT_PHONE_HREF}>{CONTACT_PHONE}</a>
              </>
            ) : (
              <>
                Call or message me on <a href={CONTACT_PHONE_HREF}>{CONTACT_PHONE}</a>
              </>
            )}
            , or find me on <External href="https://github.com/specOper99">GitHub</External> and{' '}
            <External href="https://www.linkedin.com/in/specOper99">LinkedIn</External>.
          </p>
        </Section>

        <footer className="foot">
          <span>{time} in Mosul</span>
          <button type="button" onClick={() => setTheme((current) => (current === 'dark' ? 'light' : 'dark'))}>
            {theme === 'dark' ? 'Light' : 'Dark'} mode
          </button>
        </footer>
      </main>
      <Analytics />
      <SpeedInsights />
    </>
  )
}

export default App
