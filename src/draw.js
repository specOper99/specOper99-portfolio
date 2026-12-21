// Canvas helpers and scenery shared by the game and the postcard.
import { brokenTop, scaffold, withRebuild } from './city.js'
import { CAT, art } from './pixel.js'
import { COATS } from './settings.js'

export const clamp = (value, min, max) => Math.max(min, Math.min(max, value))

const hexToRgb = (hex) => {
  const n = parseInt(hex.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

export const mix = (a, b, t) => {
  const ca = hexToRgb(a)
  const cb = hexToRgb(b)
  const c = ca.map((v, i) => Math.round(v + (cb[i] - v) * t))
  return `rgb(${c[0]},${c[1]},${c[2]})`
}

// Night to sunrise by t, then on to midday by noon.
export const mix3 = (night, sunrise, midday, t, noon) => {
  if (noon <= 0) return mix(night, sunrise, t)
  const [a, b, c] = [night, sunrise, midday].map(hexToRgb)
  return `rgb(${a.map((v, i) => {
    const early = v + (b[i] - v) * t
    return Math.round(early + (c[i] - early) * noon)
  })})`
}

export const seeded = (seed) => () => {
  seed |= 0
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

export const SKYLINE_WIDTH = 720
export const skyline = (() => {
  const rand = seeded(964)
  const shapes = []
  let x = 0
  while (x < SKYLINE_WIDTH) {
    const w = 12 + Math.floor(rand() * 22)
    const h = 12 + Math.floor(rand() * 34)
    shapes.push({ x, w, h, dome: rand() < 0.18, mast: rand() < 0.2 })
    x += w + Math.floor(rand() * 6)
  }
  return withRebuild(shapes)
})()

// Handjet has the Arabic letters that Pixelify Sans lacks. It is only downloaded in Arabic.
const pixelFont = (size) => `${size}px "Pixelify Sans", "Handjet", ui-monospace, monospace`

// In Arabic the whole street is drawn mirrored; words flip back so they stay readable.
let mirrored = false
export const setMirrored = (on) => {
  mirrored = on
}

export const text = (ctx, value, x, y, color, size = 8) => {
  ctx.font = pixelFont(size)
  ctx.fillStyle = color
  ctx.textBaseline = 'top'
  ctx.textAlign = 'left'
  const left = Math.round(x)
  if (!mirrored) {
    ctx.fillText(value, left, Math.round(y))
    return
  }
  ctx.save()
  ctx.translate(left * 2 + Math.ceil(ctx.measureText(value).width), 0)
  ctx.scale(-1, 1)
  ctx.fillText(value, left, Math.round(y))
  ctx.restore()
}

export const textWidth = (ctx, value, size = 8) => {
  ctx.font = pixelFont(size)
  return Math.ceil(ctx.measureText(value).width)
}

// A filled half-disc, drawn row by row so it stays pixel-crisp. `rows` stops it short, like a broken dome.
export const dome = (ctx, cx, baseY, r, color, rows = r) => {
  ctx.fillStyle = color
  for (let i = 0; i < Math.min(r, rows); i += 1) {
    const half = Math.round(Math.sqrt(r * r - i * i))
    ctx.fillRect(Math.round(cx - half), Math.round(baseY - i - 1), half * 2, 1)
  }
}

// A filled pixel circle.
export const disc = (ctx, cx, cy, r, color) => {
  ctx.fillStyle = color
  for (let i = -r; i < r; i += 1) {
    const half = Math.round(Math.sqrt(r * r - i * i))
    ctx.fillRect(Math.round(cx - half), Math.round(cy + i), half * 2, 1)
  }
}

// The leaning al-Hadba minaret, with the al-Nouri mosque dome beside it.
// `state` (from minaretState) says how much of it stands: a stump after 2017, whole again by 2025.
export const minaret = (ctx, sx, baseY, body, band, state, scaf) => {
  dome(ctx, sx + 22, baseY, 15, body, state.domeRows)
  ctx.fillStyle = body
  if (state.domeRows < 15) brokenTop(ctx, Math.round(sx + 22 - 13), baseY - state.domeRows, 26, 5)
  ctx.fillRect(Math.round(sx + 6), baseY - 10, 32, 10)
  ctx.fillRect(Math.round(sx - 7), baseY - 14, 14, 14)
  for (let row = 0; row < state.rows; row += 1) {
    const lean = Math.floor(row * 0.09)
    const w = row < 40 ? 8 : 7
    ctx.fillStyle = row % 9 === 4 ? band : body
    ctx.fillRect(Math.round(sx - 4 + lean), baseY - 15 - row, w, 1)
  }
  ctx.fillStyle = body
  const top = baseY - 15 - state.rows
  if (state.whole) {
    ctx.fillRect(Math.round(sx + 1), baseY - 81, 5, 4)
    ctx.fillRect(Math.round(sx + 3), baseY - 85, 1, 4)
  } else {
    brokenTop(ctx, Math.round(sx - 4 + Math.floor(state.rows * 0.09)), top, 8, 3)
  }
  if (state.building) {
    // Scaffolding hugging the new top, a few rows above it
    const lean = Math.floor(state.rows * 0.09)
    scaffold(ctx, Math.round(sx - 6 + lean), top + 14, 12, top - 5, scaf)
  }
}

export const palm = (ctx, sx, baseY, color, sway) => {
  ctx.fillStyle = color
  for (let i = 0; i < 22; i += 1) {
    ctx.fillRect(Math.round(sx + Math.sin(i / 7) * 3), baseY - i, 2, 1)
  }
  const top = baseY - 22
  const cx = sx + Math.sin(22 / 7) * 3 + 1
  const fronds = [
    [-1, 0],
    [1, 0],
    [-0.8, -0.6],
    [0.8, -0.6],
    [-0.5, 0.5],
    [0.5, 0.5],
  ]
  fronds.forEach(([dx, dy]) => {
    for (let i = 0; i < 9; i += 1) {
      const droop = (i * i) / 18
      ctx.fillRect(Math.round(cx + dx * i + sway * (i / 9)), Math.round(top + dy * i + droop), 2, 1)
    }
  })
}

// `coat` recolours the cat; `walking` and `right` are for when it follows you.
export const drawCat = (ctx, sx, groundY, time, { coat = 'orange', walking = false, right = false } = {}) => {
  const step = walking ? ['walkA', 'walkB'][Math.floor(time / 7) % 2] : Math.floor(time / 40) % 2 ? 'up' : 'down'
  const img = art(`cat-${coat}-${step}`, { grid: CAT[step].grid, colors: COATS[coat] })
  const x = Math.round(sx)
  if (!right) {
    ctx.drawImage(img, x, groundY - 10)
    return
  }
  ctx.save()
  ctx.translate(x + 12, groundY - 10)
  ctx.scale(-1, 1)
  ctx.drawImage(img, 0, 0)
  ctx.restore()
}
