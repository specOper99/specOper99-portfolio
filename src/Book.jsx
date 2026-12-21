import { useEffect, useRef, useState } from 'react'
import { caseStudies } from './caseStudies.js'
import { projects, yearX } from './data.js'
import { LANGS, STRINGS, localStatus, localize } from './i18n.js'
import { BEARDS, DEFAULT_LOOK, HAIR_COLORS, HAIR_STYLES, SHIRTS, SKINS, randomLook } from './look.js'
import { OUTFITS, findOutfit, isUnlocked, outfitSprite, silhouette, spriteKey } from './outfits.js'
import { CAT } from './pixel.js'
import PixelIcon from './PixelIcon.jsx'
import { formatTime } from './run.js'
import { SECRETS } from './secrets.js'
import { COATS, JOBS, PET_NAME_MAX, TIMES, WEATHERS } from './settings.js'
import { casePath, outsideLinks } from './site.js'
import { coins } from './street.js'

// Oldest first, the order you meet them walking right.
const byPlace = [...projects].sort((a, b) => a.x - b.x)

const TABS = [
  { id: 'projects', icon: 'tower' },
  { id: 'secrets', icon: 'star' },
  { id: 'wardrobe', icon: 'shades' },
  { id: 'world', icon: 'world' },
  { id: 'run', icon: 'trophy' },
]

const unlockHint = (outfit, t) => {
  const rule = outfit.unlock
  if (!rule) return ''
  if (rule.secret) return t.unlockSecret
  return rule.projects === 'all' ? t.unlockAll(projects.length) : t.unlockProjects(rule.projects)
}

// A row of buttons where one is chosen. `options` is [{ value, label, swatch? }]; swatches show only their colour.
export function Choice({ title, options, value, onPick }) {
  return (
    <div className="choice" role="group" aria-label={title}>
      <span className="choice-title">{title}</span>
      <div className="choice-options">
        {options.map((option) => (
          <button
            key={String(option.value)}
            type="button"
            className={option.swatch ? 'choice-swatch' : 'choice-pill'}
            style={option.swatch ? { background: option.swatch } : undefined}
            aria-pressed={option.value === value}
            aria-label={option.swatch ? option.label : undefined}
            title={option.title}
            disabled={option.disabled}
            onClick={() => onPick(option.value)}
          >
            {option.swatch ? null : option.label}
          </button>
        ))}
      </div>
    </div>
  )
}

const named = (list, names) => list.map((value) => ({ value, label: names[value] }))
const swatches = (list, label, t) => list.map((value, i) => ({ value, swatch: value, label: t.colorOption(label, i + 1) }))

function Wardrobe({ t, lang, look, outfitId, unlocked, onLook, onWear }) {
  const outfit = findOutfit(outfitId)
  const yesNo = [
    { value: true, label: t.on },
    { value: false, label: t.off },
  ]
  const change = (key) => (value) => onLook((now) => ({ ...now, [key]: value }))
  return (
    <>
      <h3 className="book-heading">{t.lookTitle}</h3>
      <div className="maker">
        <div className="maker-preview">
          <PixelIcon source={outfitSprite(outfitId, 'idle', look)} cacheKey={spriteKey(outfitId, 'idle', look)} size={80} />
          <button type="button" className="book-action" onClick={() => onLook(randomLook())}>
            {t.surprise}
          </button>
          <button type="button" className="book-action" onClick={() => onLook(DEFAULT_LOOK)}>
            {t.likeMohammad}
          </button>
        </div>
        <div className="maker-choices">
          <Choice title={t.skin} options={swatches(SKINS, t.skin, t)} value={look.skin} onPick={change('skin')} />
          <Choice title={t.hairStyle} options={named(HAIR_STYLES, t.styles)} value={look.style} onPick={change('style')} />
          <Choice title={t.hairColor} options={swatches(HAIR_COLORS, t.hairColor, t)} value={look.hair} onPick={change('hair')} />
          <Choice title={t.beard} options={named(BEARDS, t.beards)} value={look.beard} onPick={change('beard')} />
          <Choice title={t.glasses} options={yesNo} value={look.glasses} onPick={change('glasses')} />
          <Choice title={t.shirt} options={swatches(SHIRTS, t.shirt, t)} value={look.shirt} onPick={change('shirt')} />
          {outfit.colors ? <p className="book-note">{t.ownShirt(localize(outfit, 'outfits', lang).name)}</p> : null}
        </div>
      </div>

      <h3 className="book-heading">{t.outfitsTitle}</h3>
      <p className="book-note">{t.outfitsNote}</p>
      <ul className="book-grid is-outfits">
        {OUTFITS.map((raw) => {
          const item = localize(raw, 'outfits', lang)
          const open = unlocked.includes(raw)
          const sprite = outfitSprite(raw.id, 'idle', look)
          const wearing = raw.id === outfitId
          return (
            <li key={raw.id}>
              <button
                type="button"
                className={`book-tile${open ? ' is-found' : ''}${wearing ? ' is-picked' : ''}`}
                disabled={!open}
                onClick={() => onWear(raw.id)}
                aria-pressed={wearing}
                aria-label={open ? t.wear(item.name) : t.locked(unlockHint(raw, t))}
              >
                <PixelIcon
                  source={open ? sprite : silhouette(sprite, '#3a3570')}
                  cacheKey={`${spriteKey(raw.id, 'idle', look)}-${open ? 'open' : 'locked'}`}
                  size={30}
                />
                <small>{open ? (wearing ? t.wearing : item.name) : unlockHint(raw, t)}</small>
              </button>
            </li>
          )
        })}
      </ul>
    </>
  )
}

function World({ t, site, settings, purse, hasCat, onChoose }) {
  return (
    <div className="world">
      <Choice title={t.timeTitle} options={named(TIMES, t.times)} value={settings.time} onPick={(time) => onChoose({ time })} />
      <Choice title={t.weatherTitle} options={named(WEATHERS, t.weathers)} value={settings.weather} onPick={(weather) => onChoose({ weather })} />
      <Choice title={t.jobTitle} options={named(JOBS, t.jobs)} value={settings.job} onPick={(job) => onChoose({ job })} />
      <p className="book-note">{t.jobAbout[settings.job]}</p>
      {hasCat ? (
        <>
          <Choice
            title={t.petTitle}
            options={[
              { value: true, label: t.petOn },
              { value: false, label: t.petOff },
            ]}
            value={settings.pet}
            onPick={(pet) => onChoose({ pet })}
          />
          <Choice title={t.coat} options={named(Object.keys(COATS), t.coats)} value={settings.coat} onPick={(coat) => onChoose({ coat })} />
          <div className="choice">
            <label className="choice-title" htmlFor="pet-name">
              {t.petName}
            </label>
            <div className="choice-options">
              <input
                id="pet-name"
                className="choice-input"
                value={settings.petName}
                maxLength={PET_NAME_MAX}
                dir="auto"
                autoComplete="off"
                onChange={(event) => onChoose({ petName: event.target.value })}
              />
              <PixelIcon
                source={{ grid: CAT.down.grid, colors: COATS[settings.coat] }}
                cacheKey={`cat-${settings.coat}`}
                size={36}
              />
            </div>
          </div>
        </>
      ) : (
        <div className="choice">
          <span className="choice-title">{t.petTitle}</span>
          <p className="book-note">{t.petLocked}</p>
        </div>
      )}
      <div className="choice">
        <span className="choice-title">{t.walletTitle}</span>
        <p className="book-note">{t.walletNote(purse.have, purse.got.length, coins.length)}</p>
      </div>
      <Choice
        title={t.langTitle}
        options={LANGS.map((value) => ({ value, label: STRINGS[value === 'en' ? 'ar' : 'en'].otherLang }))}
        value={site.lang}
        onPick={site.onLang}
      />
      <Choice title={t.themeTitle} options={named(['dark', 'light'], t.themes)} value={site.theme} onPick={site.onTheme} />
    </div>
  )
}

export default function Book({
  t,
  site,
  collected,
  most,
  secrets,
  outfitId,
  look,
  settings,
  purse,
  best,
  run,
  hasGhost,
  shareNote,
  onWear,
  onLook,
  onChoose,
  onNewRun,
  onGo,
  onShare,
  onPostcard,
  onClose,
}) {
  const { lang } = site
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
    wardrobe: `${unlocked.length}/${OUTFITS.length}`,
    world: null,
    run: best ? formatTime(best) : '–',
  }
  const pickedProject = picked ? localize(projects.find((p) => p.id === picked), 'projects', lang) : null

  return (
    <div className="book" role="dialog" aria-modal="true" aria-labelledby="book-title">
      <div className="book-inner pixel-frame">
        <header className="book-head">
          <h2 id="book-title">
            <PixelIcon name="book" size={20} /> {t.book}
          </h2>
          <button ref={closeRef} type="button" className="book-close" onClick={onClose} aria-label={t.close}>
            ✕
          </button>
        </header>

        <div className="book-tabs" role="tablist" aria-label={t.bookSections}>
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
              {t.tabs[item.id]}
              {counts[item.id] ? <span>{counts[item.id]}</span> : null}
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
                          {pickedProject.status ? ` · ${localStatus(pickedProject.status, lang)}` : ''}
                        </p>
                        <h3>{pickedProject.name}</h3>
                        <p>{pickedProject.about}</p>
                        <p className="book-meta">
                          {pickedProject.stack.join(' · ')}
                          {outsideLinks(pickedProject).map((link) => (
                            <span key={link.href}>
                              {' · '}
                              <a href={link.href} target="_blank" rel="noreferrer">
                                {link.label === 'Open site' ? t.openSite : link.label} ↗
                              </a>
                            </span>
                          ))}
                          {caseStudies[pickedProject.id] ? (
                            <>
                              {' · '}
                              <a href={casePath(pickedProject.id, lang)}>{t.caseStudy}</a>
                            </>
                          ) : null}
                        </p>
                      </>
                    ) : (
                      <>
                        <p className="book-kicker">{t.notFound}</p>
                        <h3>???</h3>
                        <p>{t.floatsIn(pickedProject.year)}</p>
                        <button type="button" className="book-action" onClick={() => onGo(yearX(pickedProject.year) - 24)}>
                          {t.takeMe(pickedProject.year)}
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ) : (
                <p className="book-note">{t.pickTile}</p>
              )}
              <ul className="book-grid">
                {byPlace.map((raw) => {
                  const project = localize(raw, 'projects', lang)
                  const found = collected.includes(project.id)
                  return (
                    <li key={project.id}>
                      <button
                        type="button"
                        className={`book-tile${found ? ' is-found' : ''}${picked === project.id ? ' is-picked' : ''}`}
                        onClick={() => setPicked(project.id)}
                        aria-label={found ? project.name : t.unknownProject(project.year)}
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
              {SECRETS.map((raw) => {
                const secret = localize(raw, 'secrets', lang)
                const found = secrets.includes(secret.id)
                return (
                  <li key={secret.id} className={found ? 'is-found' : ''}>
                    {found ? <PixelIcon name={secret.icon} size={28} /> : <span className="book-q">?</span>}
                    <div>
                      <h3>{found ? secret.title : '???'}</h3>
                      <p>{found ? secret.text : t.stillHidden}</p>
                    </div>
                  </li>
                )
              })}
            </ul>
          ) : null}

          {tab === 'wardrobe' ? (
            <Wardrobe t={t} lang={lang} look={look} outfitId={outfitId} unlocked={unlocked} onLook={onLook} onWear={onWear} />
          ) : null}

          {tab === 'world' ? (
            <World
              t={t}
              site={site}
              settings={settings}
              purse={purse}
              hasCat={secrets.includes('cat')}
              onChoose={onChoose}
            />
          ) : null}

          {tab === 'run' ? (
            <div className="book-run">
              <p className="book-best">
                <span>{t.bestTime}</span>
                <strong>{best ? formatTime(best) : t.noBest}</strong>
              </p>
              <p className="book-note">
                {run.phase === 'armed'
                  ? t.runArmed(projects.length)
                  : run.phase === 'running'
                    ? t.runOn
                    : t.runIdle(projects.length)}
              </p>
              <div className="book-actions">
                {run.phase !== 'armed' ? (
                  confirming ? (
                    <>
                      <button type="button" className="book-action is-main" onClick={onNewRun}>
                        {t.confirmRun}
                      </button>
                      <button type="button" className="book-action" onClick={() => setConfirming(false)}>
                        {t.cancel}
                      </button>
                    </>
                  ) : (
                    <button type="button" className="book-action is-main" onClick={() => setConfirming(true)}>
                      {t.newRun}
                    </button>
                  )
                ) : null}
                {best ? (
                  <button type="button" className="book-action" onClick={() => onShare(best)}>
                    {t.shareBest}
                  </button>
                ) : null}
                <button type="button" className="book-action" onClick={onPostcard}>
                  {t.getPostcard}
                </button>
              </div>
              {shareNote ? <p className="book-note">{shareNote}</p> : null}
              <Choice
                title={t.ghostTitle}
                options={[
                  { value: true, label: t.on },
                  { value: false, label: t.off },
                ]}
                value={settings.ghost}
                onPick={(ghost) => onChoose({ ghost })}
              />
              <p className="book-note">{hasGhost ? t.ghostNote : t.ghostNone}</p>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  )
}
