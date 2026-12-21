// Speedrun helpers shared by the game and the collection book.
import { STRINGS } from './i18n.js'
import { SITE_URL, homePath } from './site.js'

// Frames (1/60 s) as m:ss.t
export const formatTime = (frames) => {
  const tenths = Math.floor((frames / 60) * 10)
  const minutes = Math.floor(tenths / 600)
  const seconds = Math.floor((tenths % 600) / 10)
  return `${minutes}:${String(seconds).padStart(2, '0')}.${tenths % 10}`
}

// Share a time with the system share sheet, or copy it. Resolves to 'shared', 'copied' or 'failed'.
export const shareTime = async (frames, total, lang) => {
  const url = SITE_URL + homePath(lang)
  const text = STRINGS[lang].shareTime(total, formatTime(frames))
  try {
    if (navigator.share) {
      await navigator.share({ title: STRINGS[lang].shareTitle, text, url })
      return 'shared'
    }
    await navigator.clipboard.writeText(`${text} ${url}`)
    return 'copied'
  } catch {
    return 'failed'
  }
}

// ---------- Ghost ----------
// A run is recorded as the player's position every GHOST_EVERY frames, rounded, as a flat [x, y, x, y…] list.
export const GHOST_EVERY = 4
const GHOST_MAX = (15 * 60 * 60) / GHOST_EVERY // stop recording after 15 minutes

export const recordGhost = (track, frames, player) => {
  if (frames % GHOST_EVERY === 0 && track.length < GHOST_MAX * 2) track.push(Math.round(player.x), Math.round(player.y))
}

export const cleanGhost = (saved) =>
  Array.isArray(saved) && saved.length >= 4 && saved.length % 2 === 0 && saved.every(Number.isFinite) ? saved : null

// Where the ghost is after this many frames: { x, y, face, moving }, or null once its run is over.
export const ghostAt = (track, frames) => {
  const at = Math.floor(frames / GHOST_EVERY)
  const last = track.length / 2 - 1
  if (at >= last) return null
  const [x0, y0, x1, y1] = [track[at * 2], track[at * 2 + 1], track[at * 2 + 2], track[at * 2 + 3]]
  const jumped = Math.abs(x1 - x0) > 40 // used the year track: don't glide across the city
  const part = jumped ? 0 : (frames % GHOST_EVERY) / GHOST_EVERY
  return { x: x0 + (x1 - x0) * part, y: y0 + (y1 - y0) * part, face: x1 < x0 ? -1 : 1, moving: x1 !== x0 }
}
