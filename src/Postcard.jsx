import { useEffect, useMemo, useRef, useState } from 'react'
import { Choice } from './Book.jsx'
import PixelIcon from './PixelIcon.jsx'
import { GREETINGS, POSTCARD_FILE, POSTCARD_SIZE, SCENES, STAMPS, cleanStyle, makePostcard, postcardAlt, postcardMessage } from './postcard.js'
import { loadJson, saveJson } from './settings.js'
import { SITE_URL, homePath } from './site.js'

const STYLE_KEY = 'portfolio-postcard'

const canShareFile = (file) => {
  try {
    return Boolean(navigator.canShare?.({ files: [file] }))
  } catch {
    return false
  }
}

export default function Postcard({ details: progress, t, onClose }) {
  const [card, setCard] = useState(null) // { blob, url }
  const [failed, setFailed] = useState(false)
  const [note, setNote] = useState('')
  const [style, setStyle] = useState(() => cleanStyle(loadJson(STYLE_KEY), progress.foundSecrets))
  const closeRef = useRef(null)
  const details = useMemo(() => ({ ...progress, ...style }), [progress, style])
  const restyle = (key) => (value) => {
    const next = { ...style, [key]: value }
    setStyle(next)
    setNote('')
    saveJson(STYLE_KEY, next)
  }

  useEffect(() => {
    closeRef.current?.focus({ preventScroll: true })
    const onKey = (event) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  useEffect(() => {
    let live = true
    makePostcard(details)
      .then((blob) => {
        if (!live) return
        setCard({ blob, url: URL.createObjectURL(blob) })
      })
      .catch(() => live && setFailed(true))
    return () => {
      live = false
    }
  }, [details])
  // Let go of a picture once the next one has replaced it on screen.
  useEffect(() => () => card && URL.revokeObjectURL(card.url), [card])

  const file = useMemo(() => (card ? new File([card.blob], POSTCARD_FILE, { type: 'image/png' }) : null), [card])
  const canShare = file ? canShareFile(file) : false
  const canCopy = Boolean(card && navigator.clipboard?.write && window.ClipboardItem)

  const share = async () => {
    setNote('')
    try {
      await navigator.share({ files: [file], text: `${postcardMessage(details)} ${SITE_URL}${homePath(progress.lang)}` })
    } catch (error) {
      // Closing the share sheet isn't a failure.
      if (error?.name !== 'AbortError') setNote(t.shareFailed)
    }
  }
  const copy = async () => {
    try {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': card.blob })])
      setNote(t.imageCopied)
    } catch {
      setNote(t.copyFailed)
    }
  }

  return (
    <div className="book" role="dialog" aria-modal="true" aria-labelledby="postcard-title">
      <div className="book-inner postcard pixel-frame">
        <header className="book-head">
          <h2 id="postcard-title">
            <PixelIcon name="mail" size={20} /> {t.postcard}
          </h2>
          <button ref={closeRef} type="button" className="book-close" onClick={onClose} aria-label={t.closePostcard}>
            ✕
          </button>
        </header>
        <div className="postcard-body">
          {card ? (
            <img className="postcard-img" src={card.url} alt={postcardAlt(details)} {...POSTCARD_SIZE} />
          ) : (
            <div className="postcard-img postcard-wait">{failed ? t.drawFailed : t.drawing}</div>
          )}
          <div className="postcard-styles">
            <Choice title={t.scene} options={SCENES.map((value) => ({ value, label: t.scenes[value] }))} value={style.scene} onPick={restyle('scene')} />
            <Choice title={t.greeting} options={GREETINGS.map((value) => ({ value, label: t.greetings[value] }))} value={style.greeting} onPick={restyle('greeting')} />
            <Choice
              title={t.stamp}
              options={STAMPS.map(({ id, secret }) => {
                const locked = Boolean(secret) && !progress.foundSecrets.includes(secret)
                return { value: id, label: locked ? '???' : t.stamps[id], disabled: locked, title: locked ? t.unlockSecret : undefined }
              })}
              value={style.stamp}
              onPick={restyle('stamp')}
            />
          </div>
          {card ? (
            <div className="book-actions">
              {canShare ? (
                <button type="button" className="book-action is-main" onClick={share}>
                  {t.share}
                </button>
              ) : null}
              <a className={`book-action${canShare ? '' : ' is-main'}`} href={card.url} download={POSTCARD_FILE}>
                {t.download}
              </a>
              {canCopy ? (
                <button type="button" className="book-action" onClick={copy}>
                  {t.copyImage}
                </button>
              ) : null}
            </div>
          ) : null}
          <p className="book-note" role="status">
            {note}
          </p>
        </div>
      </div>
    </div>
  )
}
