// Speedrun helpers shared by the game and the collection book.
import { SITE_URL } from './site.js'

// Frames (1/60 s) as m:ss.t
export const formatTime = (frames) => {
  const tenths = Math.floor((frames / 60) * 10)
  const minutes = Math.floor(tenths / 600)
  const seconds = Math.floor((tenths % 600) / 10)
  return `${minutes}:${String(seconds).padStart(2, '0')}.${tenths % 10}`
}

// Share a time with the system share sheet, or copy it. Resolves to 'shared', 'copied' or 'failed'.
export const shareTime = async (frames, total) => {
  const text = `I found all ${total} projects in Mohammad Nawfal’s portfolio game in ${formatTime(frames)}. Can you beat it?`
  try {
    if (navigator.share) {
      await navigator.share({ title: 'Mohammad Nawfal · portfolio game', text, url: `${SITE_URL}/` })
      return 'shared'
    }
    await navigator.clipboard.writeText(`${text} ${SITE_URL}/`)
    return 'copied'
  } catch {
    return 'failed'
  }
}
