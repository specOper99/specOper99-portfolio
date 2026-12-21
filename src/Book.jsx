import { useEffect, useRef, useState } from 'react'
import { caseStudies } from './caseStudies.js'
import { projects, yearX } from './data.js'
import { OUTFITS, isUnlocked, outfitSprite, silhouette, unlockText } from './outfits.js'
import PixelIcon from './PixelIcon.jsx'
import { formatTime } from './run.js'
import { SECRETS } from './secrets.js'
import { casePath } from './site.js'

// Oldest first, the order you meet them walking right.
const byPlace = [...projects].sort((a, b) => a.x - b.x)

const TABS = [
  { id: 'projects', label: 'Projects', icon: 'tower' },
  { id: 'secrets', label: 'Secrets', icon: 'star' },
  { id: 'outfits', label: 'Outfits', icon: 'shades' },
  { id: 'run', label: 'Speedrun', icon: 'trophy' },
]

export default function Book({ collected, most, secrets, outfitId, best, run, shareNote, onWear, onNewRun, onGo, onShare, onClose }) {
  const [tab, setTab] = useState('projects')
  const [picked, setPicked] = useState(null)
  const [confirming, setConfirming] = useState(false)
  const closeRef = useRef(null)

  useEffect(() => {
    // preventScroll: focusing must never scroll the clipped game area sideways.
    closeRef.current?.focus({ preventScroll: true })
    const onKey = (event) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const unlocked = OUTFITS.filter((outfit) => isUnlocked(outfit, most, projects.length, secrets))
  const counts = {
    projects: `${collected.length}/${projects.length}`,
    secrets: `${secrets.length}/${SECRETS.length}`,
    outfits: `${unlocked.length}/${OUTFITS.length}`,
    run: best ? formatTime(best) : '–',
  }
  const pickedProject = picked ? projects.find((p) => p.id === picked) : null

  return (
    <div className="book" role="dialog" aria-modal="true" aria-labelledby="book-title">
      <div className="book-inner pixel-frame">
        <header className="book-head">
          <h2 id="book-title">
            <PixelIcon name="book" size={20} /> Collection book
          </h2>
          <button ref={closeRef} type="button" className="book-close" onClick={onClose} aria-label="Close the book">
            ✕
          </button>
        </header>

        <div className="book-tabs" role="tablist" aria-label="Book sections">
          {TABS.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={tab === item.id}
              className={tab === item.id ? 'is-on' : ''}
              onClick={() => {
                setTab(item.id)
                setConfirming(false)
              }}
            >
              <PixelIcon name={item.icon} size={14} />
              {item.label}
              <span>{counts[item.id]}</span>
            </button>
          ))}
        </div>

        <div className="book-body" role="tabpanel">
          {tab === 'projects' ? (
            <>
              {pickedProject ? (
                <div className="book-detail">
                  {collected.includes(pickedProject.id) ? (
                    <PixelIcon name={pickedProject.icon} size={36} />
                  ) : (
                    <span className="book-q is-big">?</span>
                  )}
                  <div>
                    {collected.includes(pickedProject.id) ? (
                      <>
                        <p className="book-kicker">
                          {pickedProject.year}
                          {pickedProject.status ? ` · ${pickedProject.status}` : ''}
                        </p>
                        <h3>{pickedProject.name}</h3>
                        <p>{pickedProject.about}</p>
                        <p className="book-meta">
                          {pickedProject.stack.join(' · ')}
                          {pickedProject.href ? (
                            <>
                              {' · '}
                              <a href={pickedProject.href} target="_blank" rel="noreferrer">
                                Open site ↗
                              </a>
                            </>
                          ) : null}
                          {caseStudies[pickedProject.id] ? (
                            <>
                              {' · '}
                              <a href={casePath(pickedProject.id)}>Case study →</a>
                            </>
                          ) : null}
                        </p>
                      </>
                    ) : (
                      <>
                        <p className="book-kicker">Not found yet</p>
                        <h3>???</h3>
                        <p>It floats somewhere in {pickedProject.year}.</p>
                        <button type="button" className="book-action" onClick={() => onGo(yearX(pickedProject.year) - 24)}>
                          Take me to {pickedProject.year}
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ) : (
                <p className="book-note">Pick a tile. Found projects show what they are; the rest show which year to search.</p>
              )}
              <ul className="book-grid">
                {byPlace.map((project) => {
                  const found = collected.includes(project.id)
                  return (
                    <li key={project.id}>
                      <button
                        type="button"
                        className={`book-tile${found ? ' is-found' : ''}${picked === project.id ? ' is-picked' : ''}`}
                        onClick={() => setPicked(project.id)}
                        aria-label={found ? project.name : `Unknown project from ${project.year}`}
                      >
                        {found ? <PixelIcon name={project.icon} size={24} /> : <span className="book-q">?</span>}
                        <small>{found ? project.short || project.name : project.year}</small>
                      </button>
                    </li>
                  )
                })}
              </ul>
            </>
          ) : null}

          {tab === 'secrets' ? (
            <ul className="book-list">
              {SECRETS.map((secret) => {
                const found = secrets.includes(secret.id)
                return (
                  <li key={secret.id} className={found ? 'is-found' : ''}>
                    {found ? <PixelIcon name={secret.icon} size={28} /> : <span className="book-q">?</span>}
                    <div>
                      <h3>{found ? secret.title : '???'}</h3>
                      <p>{found ? secret.text : 'Still hidden. Some are in plain sight.'}</p>
                    </div>
                  </li>
                )
              })}
            </ul>
          ) : null}

          {tab === 'outfits' ? (
            <>
              <p className="book-note">Projects and secrets unlock new looks. Pick one to wear it.</p>
              <ul className="book-grid is-outfits">
                {OUTFITS.map((outfit) => {
                  const open = unlocked.includes(outfit)
                  const sprite = outfitSprite(outfit.id, 'idle')
                  const wearing = outfit.id === outfitId
                  return (
                    <li key={outfit.id}>
                      <button
                        type="button"
                        className={`book-tile${open ? ' is-found' : ''}${wearing ? ' is-picked' : ''}`}
                        disabled={!open}
                        onClick={() => onWear(outfit.id)}
                        aria-pressed={wearing}
                        aria-label={open ? `Wear ${outfit.name}` : `Locked: ${unlockText(outfit, projects.length)}`}
                      >
                        <PixelIcon
                          source={open ? sprite : silhouette(sprite, '#3a3570')}
                          cacheKey={`outfit-${outfit.id}-${open ? 'open' : 'locked'}`}
                          size={30}
                        />
                        <small>{open ? (wearing ? 'Wearing' : outfit.name) : unlockText(outfit, projects.length)}</small>
                      </button>
                    </li>
                  )
                })}
              </ul>
            </>
          ) : null}

          {tab === 'run' ? (
            <div className="book-run">
              <p className="book-best">
                <span>Best time</span>
                <strong>{best ? formatTime(best) : 'No best yet'}</strong>
              </p>
              <p className="book-note">
                {run.phase === 'armed'
                  ? `The clock starts on your first step and stops when you find all ${projects.length} projects. It pauses while this book is open.`
                  : run.phase === 'running'
                    ? 'A run is on. The clock is paused while the book is open.'
                    : `Find all ${projects.length} projects as fast as you can. A new run clears the projects you’ve found; secrets and outfits stay.`}
              </p>
              <div className="book-actions">
                {run.phase !== 'armed' ? (
                  confirming ? (
                    <>
                      <button type="button" className="book-action is-main" onClick={onNewRun}>
                        Yes, clear projects and start
                      </button>
                      <button type="button" className="book-action" onClick={() => setConfirming(false)}>
                        Cancel
                      </button>
                    </>
                  ) : (
                    <button type="button" className="book-action is-main" onClick={() => setConfirming(true)}>
                      New run
                    </button>
                  )
                ) : null}
                {best ? (
                  <button type="button" className="book-action" onClick={() => onShare(best)}>
                    Share my best
                  </button>
                ) : null}
              </div>
              {shareNote ? <p className="book-note">{shareNote}</p> : null}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  )
}
