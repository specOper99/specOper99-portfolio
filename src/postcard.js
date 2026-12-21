// The postcard: a 1200×800 picture of the rebuilt city, the player in their outfit, and how far they got.
import { bridge, lamp, minaretState, planter } from './city.js'
import { SKYLINE_WIDTH, disc, dome, drawCat, minaret, mix, palm, skyline, text, textWidth } from './draw.js'
import { HAT_ROWS, outfitSprite, spriteKey } from './outfits.js'
import { CAT, ICONS, art } from './pixel.js'
import { formatTime } from './run.js'
import { STRINGS } from './i18n.js'
import { COATS } from './settings.js'
import { SITE_URL } from './site.js'

// Drawn in 300×200 "pixels", each one 4 real pixels wide.
const SCALE = 4
const W = 300
const H = 200
const EDGE = 6
const PICTURE = { x: EDGE, y: EDGE, w: W - EDGE * 2, h: 150 }
const GROUND_Y = 136
const NOW = 2026
const PAPER = '#f3ead8'
const INK = '#2a1d38'
const STAMP_RED = '#c2414b'
const CITY_AR = 'الموصل'
const GREETING_AR = 'تحيات من'
const ARABIC = '"Amiri", "Geeza Pro", "Noto Naskh Arabic", serif'

export const POSTCARD_SIZE = { width: W * SCALE, height: H * SCALE }
export const POSTCARD_FILE = 'postcard-from-mosul.png'

// How far night has turned to sunrise in each sky; midday has colours of its own.
const LIGHT = { sunrise: 0.86, day: 1, night: 0.04 }
export const SCENES = Object.keys(LIGHT)
export const GREETINGS = ['mosul', 'arabic', 'wish']
export const STAMPS = [{ id: 'progress' }, { id: 'minaret', secret: 'hadba' }, { id: 'cat', secret: 'cat' }, { id: 'kleicha', secret: 'kleicha' }]

// A stamp stays locked until its secret has been found.
export const cleanStyle = (saved, foundSecrets) => {
  const stamp = STAMPS.find((one) => one.id === saved?.stamp)
  return {
    scene: SCENES.includes(saved?.scene) ? saved.scene : 'sunrise',
    greeting: GREETINGS.includes(saved?.greeting) ? saved.greeting : 'mosul',
    stamp: stamp && (!stamp.secret || foundSecrets.includes(stamp.secret)) ? stamp.id : 'progress',
  }
}

const HOST = SITE_URL.replace(/^https?:\/\//, '')

const scenery = (ctx, scene) => {
  const light = LIGHT[scene]
  const day = scene === 'day'
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y)
  sky.addColorStop(0, day ? '#3f8fd6' : mix('#0a0d2a', '#3b4f99', light))
  sky.addColorStop(1, day ? '#cfeaf5' : mix('#2a2356', '#ffad6b', light))
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, W, H)

  if (scene === 'night') {
    ctx.fillStyle = PAPER
    for (let i = 0; i < 46; i += 1) ctx.fillRect((i * 67) % W, 10 + ((i * 41) % 84), 1, 1)
  }
  const sun = scene === 'night' ? { y: 82, r: 9, color: '#f3ead8' } : { y: 90, r: 15, color: '#ffd27a' }
  ctx.globalAlpha = 0.16
  disc(ctx, 176, sun.y, Math.round(sun.r * 1.75), sun.color)
  ctx.globalAlpha = 1
  disc(ctx, 176, sun.y, sun.r, sun.color)

  // The finished skyline
  const far = day ? '#7d95b8' : mix('#1b1940', '#6a4f78', light)
  for (let tile = -120; tile < W; tile += SKYLINE_WIDTH) {
    for (const b of skyline) {
      const x = tile + b.x
      if (x > W || x + b.w < 0) continue
      const top = GROUND_Y - 12 - b.h
      ctx.fillStyle = far
      ctx.fillRect(x, top, b.w, b.h + 12)
      if (b.dome) dome(ctx, x + b.w / 2, top, Math.round(b.w / 3), far)
      if (b.mast) ctx.fillRect(x + 3, top - 8, 1, 8)
      ctx.fillStyle = '#ffd27a'
      for (let wy = top + 5; wy < GROUND_Y - 14; wy += 7) {
        for (let wx = x + 4; wx < x + b.w - 4; wx += 6) if ((wx * 3 + wy * 5) % 11 < 3) ctx.fillRect(wx, wy, 1, 2)
      }
    }
  }

  // Lighter than in the game, so the minaret stands out from the skyline at postcard size.
  const stone = day ? '#b08a68' : '#a5707c'
  minaret(ctx, 205, GROUND_Y - 8, stone, day ? '#e0c09a' : '#d3a18c', minaretState(NOW), stone)

  // The Tigris and its bridge
  ctx.fillStyle = day ? '#4f9cc4' : mix('#151b40', '#c9867a', light)
  ctx.fillRect(0, GROUND_Y - 9, W, 9)
  ctx.fillStyle = day ? '#a9dcec' : mix('#2a3570', '#ffd0a0', light)
  for (let i = 0; i < 22; i += 1) ctx.fillRect((i * 53) % W, GROUND_Y - 7 + (i % 3) * 2, 4 + (i % 3) * 2, 1)
  bridge(ctx, 14, GROUND_Y, NOW, day ? '#a8927e' : mix('#4a4380', '#b07c80', light), true)

  const palmColor = day ? '#3f6b46' : mix('#151233', '#4a3048', light)
  palm(ctx, 178, GROUND_Y - 2, palmColor, 0)
  palm(ctx, 280, GROUND_Y - 2, palmColor, 1)

  // Street
  ctx.fillStyle = '#6b4a3a'
  ctx.fillRect(0, GROUND_Y, W, H - GROUND_Y)
  ctx.fillStyle = '#c9935a'
  ctx.fillRect(0, GROUND_Y, W, 2)
  ctx.fillStyle = '#a8774e'
  ctx.fillRect(0, GROUND_Y + 2, W, 8)
  ctx.fillStyle = '#4f3529'
  for (let row = 0; row < 3; row += 1) {
    const y = GROUND_Y + 10 + row * 4
    ctx.fillRect(0, y, W, 1)
    for (let x = row % 2 ? 0 : 8; x < W; x += 16) ctx.fillRect(x, y, 1, 4)
  }
}

// The street is closest to you, so it's drawn at twice the size of the city behind.
const street = (ctx, { outfit, look, foundSecrets, coat, scene }) => {
  const footY = GROUND_Y + 8
  ctx.save()
  ctx.scale(2, 2)
  const ground = footY / 2
  lamp(ctx, 22, ground, scene === 'day' ? 0 : 0.6)
  planter(ctx, 122, ground, 1)
  ctx.fillStyle = 'rgba(0,0,0,0.25)'
  ctx.fillRect(66, ground - 1, 8, 1)
  const sprite = art(`player-${spriteKey(outfit, 'idle', look)}`, outfitSprite(outfit, 'idle', look))
  ctx.drawImage(sprite, 65, ground - 14 - HAT_ROWS)
  if (foundSecrets.includes('cat')) drawCat(ctx, 80, ground, 0, { coat })
  ctx.restore()
}

const headline = (ctx, greeting) => {
  const shadowed = (value, x, y, color, size) => {
    text(ctx, value, x + 1, y + 1, 'rgba(18,15,34,0.75)', size)
    text(ctx, value, x, y, color, size)
  }
  // Arabic words, with their right edge at `right` and their baseline at `y`. Returns their width.
  const arabic = (value, right, y, color, size) => {
    ctx.font = `${size}px ${ARABIC}`
    ctx.textBaseline = 'alphabetic'
    ctx.direction = 'rtl'
    ctx.textAlign = 'right'
    ctx.fillStyle = 'rgba(18,15,34,0.75)'
    ctx.fillText(value, right + 1, y + 1)
    ctx.fillStyle = color
    ctx.fillText(value, right, y)
    const { width } = ctx.measureText(value)
    ctx.direction = 'ltr'
    ctx.textAlign = 'left'
    return Math.ceil(width)
  }
  if (greeting === 'arabic') {
    arabic(GREETING_AR, 128, 30, PAPER, 17)
    arabic(CITY_AR, 128, 66, '#ffd27a', 42)
    shadowed('Mosul', 136, 49, PAPER, 15)
  } else if (greeting === 'wish') {
    shadowed('Wish you', 17, 13, PAPER, 24)
    shadowed('were here', 17, 35, '#ffd27a', 32)
    arabic(CITY_AR, 60, 86, PAPER, 18)
  } else {
    shadowed('Greetings from', 18, 15, PAPER, 13)
    shadowed('Mosul', 17, 25, '#ffd27a', 40)
    arabic(CITY_AR, 18 + Math.ceil(textWidth(ctx, 'Mosul', 40)) + 58, 56, PAPER, 22)
  }
}

const stamp = (ctx, { found, total, date, stamp: kind, coat }) => {
  const x = 246
  const y = 14
  const w = 38
  const h = 46
  ctx.fillStyle = PAPER
  ctx.fillRect(x, y, w, h)
  // Perforated edge
  for (let i = 1; i < w; i += 4) {
    ctx.fillRect(x + i, y - 1, 2, 1)
    ctx.fillRect(x + i, y + h, 2, 1)
  }
  for (let i = 2; i < h; i += 4) {
    ctx.fillRect(x - 1, y + i, 1, 2)
    ctx.fillRect(x + w, y + i, 1, 2)
  }
  ctx.fillStyle = '#3b4f99'
  ctx.fillRect(x + 3, y + 3, w - 6, 28)
  if (kind === 'minaret') {
    ctx.save()
    ctx.beginPath()
    ctx.rect(x + 3, y + 3, w - 6, 28)
    ctx.clip()
    ctx.translate(x + 7, y + 31)
    ctx.scale(0.32, 0.32)
    ctx.imageSmoothingEnabled = false
    minaret(ctx, 24, 0, '#d9a07a', '#ffd27a', minaretState(NOW), '#d9a07a')
    ctx.restore()
  } else if (kind === 'cat') {
    ctx.drawImage(art(`cat-${coat}-down`, { grid: CAT.down.grid, colors: COATS[coat] }), x + 7, y + 9, 24, 20)
  } else {
    const icon = kind === 'kleicha' ? 'kleicha' : found === total ? 'trophy' : 'tower'
    ctx.drawImage(art(`icon-${icon}`, ICONS[icon]), x + 7, y + 5, 24, 24)
  }
  const count = kind === 'progress' ? `${found}/${total}` : 'IRAQ'
  text(ctx, count, x + (w - textWidth(ctx, count, 11)) / 2, y + 32, INK, 11)

  // Postmark beside the stamp
  const cx = x - 20
  const cy = y + 18
  ctx.globalAlpha = 0.9
  ctx.fillStyle = PAPER
  for (let a = 0; a < 120; a += 1) {
    const angle = (a / 120) * Math.PI * 2
    ctx.fillRect(Math.round(cx + Math.cos(angle) * 16), Math.round(cy + Math.sin(angle) * 16), 1, 1)
  }
  const [day, month, year] = date
  text(ctx, `${day} ${month}`, cx - textWidth(ctx, `${day} ${month}`, 8) / 2, cy - 8, PAPER, 8)
  text(ctx, year, cx - textWidth(ctx, year, 8) / 2, cy, PAPER, 8)
  ctx.globalAlpha = 1
}

const caption = (ctx, { lang, found, total, secrets, totalSecrets, frames }) => {
  const words = STRINGS[lang].card
  const top = PICTURE.y + PICTURE.h
  const stats = [
    [`${found}/${total}`, words.projects],
    [`${secrets}/${totalSecrets}`, words.secrets],
    ...(frames ? [[formatTime(frames), words.time]] : []),
  ]
  // Times of ten minutes or more are wider, so everything shrinks a little to stay clear of the name.
  const long = frames >= 10 * 60 * 60
  const size = long ? 15 : 17
  let x = 14
  for (const [value, label] of stats) {
    text(ctx, value, x, top + (long ? 8 : 6), INK, size)
    text(ctx, label, x, top + 25, '#7a6670', 9)
    x += Math.max(textWidth(ctx, value, size), textWidth(ctx, label, 9)) + (long ? 10 : 14)
  }
  const lines = [
    [words.name, 11, INK, 9],
    [HOST, 9, STAMP_RED, 24],
  ]
  for (const [value, size, color, dy] of lines) {
    text(ctx, value, W - 14 - textWidth(ctx, value, size), top + dy, color, size)
  }
}

// Web fonts load lazily; ask for the ones the card uses, but never let a blocked font stop it.
const loadFonts = (lang) =>
  Promise.race([
    Promise.allSettled([
      document.fonts.load('32px "Pixelify Sans"', 'Mosul 0123456789'),
      ...(lang === 'ar' ? [document.fonts.load('32px "Handjet"', STRINGS.ar.card.name)] : []),
      document.fonts.load('32px "Amiri"', CITY_AR + GREETING_AR),
    ]),
    new Promise((resolve) => setTimeout(resolve, 2500)),
  ])

// details: { lang, outfit, look, coat, found, total, secrets, totalSecrets, foundSecrets, frames, scene, greeting, stamp }. Resolves to a PNG blob.
export const makePostcard = async (details) => {
  await loadFonts(details.lang)
  const canvas = document.createElement('canvas')
  canvas.width = POSTCARD_SIZE.width
  canvas.height = POSTCARD_SIZE.height
  const ctx = canvas.getContext('2d')
  ctx.scale(SCALE, SCALE)
  ctx.imageSmoothingEnabled = false

  ctx.fillStyle = PAPER
  ctx.fillRect(0, 0, W, H)
  ctx.save()
  ctx.beginPath()
  ctx.rect(PICTURE.x, PICTURE.y, PICTURE.w, PICTURE.h)
  ctx.clip()
  scenery(ctx, details.scene)
  street(ctx, details)
  headline(ctx, details.greeting)
  const date = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }).split(' ')
  stamp(ctx, { ...details, date: [date[0], date[1].toUpperCase(), date[2]] })
  ctx.restore()
  caption(ctx, details)

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Could not draw the postcard'))), 'image/png')
  })
}

const time = (frames) => (frames ? formatTime(frames) : '')

export const postcardAlt = ({ lang, found, total, secrets, totalSecrets, frames }) =>
  STRINGS[lang].card.alt(`${found}/${total}`, `${secrets}/${totalSecrets}`, time(frames))

export const postcardMessage = ({ lang, found, total, frames }) => STRINGS[lang].card.message(found, total, time(frames))
