import { useCallback, useEffect, useRef, useState } from 'react'
import {
  CONTACT_X,
  FIRST_YEAR,
  LAST_YEAR,
  WORLD_WIDTH,
  mentoring,
  projects,
  work,
  yearX,
} from './data.js'
import Book from './Book.jsx'
import { caseStudies } from './caseStudies.js'
import { DEFAULT_OUTFIT, HAT_ROWS, OUTFITS, findOutfit, isUnlocked, outfitSprite } from './outfits.js'
import { CAT, ICONS, art } from './pixel.js'
import PixelIcon from './PixelIcon.jsx'
import { formatTime, shareTime } from './run.js'
import { SECRETS } from './secrets.js'
import { casePath } from './site.js'
import { createSound } from './sound.js'

// ---------- Tuning (per 1/60 s step, in world pixels) ----------
const GRAVITY = 0.32
const JUMP_VELOCITY = -5.6
const MAX_SPEED = 2.1
const ACCEL = 0.35
const FRICTION = 0.3
const PLAYER_W = 10
const PLAYER_H = 14
const STEP_MS = 1000 / 60
const STORAGE_KEY = 'portfolio-collected'
const YEARS = Array.from({ length: LAST_YEAR - FIRST_YEAR + 1 }, (_, i) => FIRST_YEAR + i)

const stops = [
  ...work.map((item) => ({ ...item, kind: 'work' })),
  ...mentoring.map((item) => ({ ...item, kind: 'mentor' })),
].sort((a, b) => a.x - b.x)

const platforms = projects.flatMap((project) => project.perch)

// Items sit 16px above their top ledge, or float one jump up from the street (project.y).
const items = projects.map((project) => {
  const top = project.perch[project.perch.length - 1]
  return { id: project.id, icon: project.icon, x: project.x, y: top ? top.y - 16 : project.y }
})

// ---------- Secrets ----------
const SECRETS_KEY = 'portfolio-secrets'
const SOUND_KEY = 'portfolio-sound'
const WORLD_START = -200 // the world quietly carries on left of 2017
const DESK_X = -160
const CAT_X = 560
const KLEICHA = { x: 3340, y: -136 }
const clouds = [{ x: 3322, y: -120, w: 36 }]
const solids = [...platforms, ...clouds]
const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a']
const DISCO = ['#ff6bd6', '#5ce1c6', '#ffd27a', '#8f7bea']


// Safe on the server too: no localStorage there, so these fall back to defaults.
const loadList = (key, valid) => {
  try {
    const saved = JSON.parse(localStorage.getItem(key) || '[]')
    return Array.isArray(saved) ? saved.filter((id) => valid.includes(id)) : []
  } catch {
    return []
  }
}
const loadCollected = () => loadList(STORAGE_KEY, projects.map((p) => p.id))
const loadSecrets = () => loadList(SECRETS_KEY, SECRETS.map((secret) => secret.id))
const OUTFIT_KEY = 'portfolio-outfit'
const BEST_KEY = 'portfolio-best'
const MOST_KEY = 'portfolio-most'

// The most projects ever found at once. Outfits earned by finding projects stay earned after a new run.
const loadMost = () => {
  try {
    return Math.max(Number(localStorage.getItem(MOST_KEY)) || 0, loadCollected().length)
  } catch {
    return 0
  }
}

// The outfit saved last time, if it is still unlocked (storage can be cleared in parts).
const loadOutfit = () => {
  try {
    const outfit = findOutfit(localStorage.getItem(OUTFIT_KEY))
    return isUnlocked(outfit, loadMost(), projects.length, loadSecrets()) ? outfit.id : DEFAULT_OUTFIT
  } catch {
    return DEFAULT_OUTFIT
  }
}
// Best speedrun, in frames (1/60 s), or null.
const loadBest = () => {
  try {
    const frames = Number(localStorage.getItem(BEST_KEY))
    return Number.isFinite(frames) && frames > 0 ? frames : null
  } catch {
    return null
  }
}
// A fresh player is "armed": the clock starts on their first step.
const initialRun = () => ({ phase: loadCollected().length ? 'idle' : 'armed' })
const projectsNeeded = (outfit) => (outfit.unlock?.projects === 'all' ? projects.length : outfit.unlock?.projects)

const loadSoundOn = () => {
  try {
    return localStorage.getItem(SOUND_KEY) !== 'off'
  } catch {
    return true
  }
}

// ---------- Small helpers ----------
const clamp = (value, min, max) => Math.max(min, Math.min(max, value))

const hexToRgb = (hex) => {
  const n = parseInt(hex.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

const mix = (a, b, t) => {
  const ca = hexToRgb(a)
  const cb = hexToRgb(b)
  const c = ca.map((v, i) => Math.round(v + (cb[i] - v) * t))
  return `rgb(${c[0]},${c[1]},${c[2]})`
}

const seeded = (seed) => () => {
  seed |= 0
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

const SKYLINE_WIDTH = 720
const skyline = (() => {
  const rand = seeded(964)
  const shapes = []
  let x = 0
  while (x < SKYLINE_WIDTH) {
    const w = 12 + Math.floor(rand() * 22)
    const h = 12 + Math.floor(rand() * 34)
    shapes.push({ x, w, h, dome: rand() < 0.18, mast: rand() < 0.2 })
    x += w + Math.floor(rand() * 6)
  }
  return shapes
})()

const text = (ctx, value, x, y, color, size = 8) => {
  ctx.font = `${size}px "Pixelify Sans", ui-monospace, monospace`
  ctx.fillStyle = color
  ctx.textBaseline = 'top'
  ctx.fillText(value, Math.round(x), Math.round(y))
}

const textWidth = (ctx, value, size = 8) => {
  ctx.font = `${size}px "Pixelify Sans", ui-monospace, monospace`
  return Math.ceil(ctx.measureText(value).width)
}

// A filled half-disc, drawn row by row so it stays pixel-crisp.
const dome = (ctx, cx, baseY, r, color) => {
  ctx.fillStyle = color
  for (let i = 0; i < r; i += 1) {
    const half = Math.round(Math.sqrt(r * r - i * i))
    ctx.fillRect(Math.round(cx - half), Math.round(baseY - i - 1), half * 2, 1)
  }
}

// A filled pixel circle.
const disc = (ctx, cx, cy, r, color) => {
  ctx.fillStyle = color
  for (let i = -r; i < r; i += 1) {
    const half = Math.round(Math.sqrt(r * r - i * i))
    ctx.fillRect(Math.round(cx - half), Math.round(cy + i), half * 2, 1)
  }
}

// The leaning al-Hadba minaret, with a mosque dome beside it.
const minaret = (ctx, sx, baseY, body, band) => {
  dome(ctx, sx + 22, baseY, 15, body)
  ctx.fillRect(Math.round(sx + 6), baseY - 10, 32, 10)
  ctx.fillRect(Math.round(sx - 7), baseY - 14, 14, 14)
  for (let row = 0; row < 62; row += 1) {
    const lean = Math.floor(row * 0.09)
    const w = row < 40 ? 8 : 7
    ctx.fillStyle = row % 9 === 4 ? band : body
    ctx.fillRect(Math.round(sx - 4 + lean), baseY - 15 - row, w, 1)
  }
  ctx.fillStyle = body
  ctx.fillRect(Math.round(sx + 1), baseY - 81, 5, 4)
  ctx.fillRect(Math.round(sx + 3), baseY - 85, 1, 4)
}

const palm = (ctx, sx, baseY, color, sway) => {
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

const drawBuilding = (ctx, stop, sx, groundY, active, time, disco) => {
  const { w, h, body, roof, glass } = stop.building
  const top = groundY - h
  const x = Math.round(sx)

  // Roof shapes go behind the body so they sit on it cleanly.
  if (roof === 'dome') {
    dome(ctx, x + w / 2, top, Math.round(w * 0.2), '#4fb3a3')
    ctx.fillStyle = '#7fd6c6'
    ctx.fillRect(Math.round(x + w / 2 - 3), top - Math.round(w * 0.2) + 2, 2, 3)
    ctx.fillStyle = '#ffd27a'
    ctx.fillRect(Math.round(x + w / 2), top - Math.round(w * 0.2) - 4, 1, 4)
  }
  if (roof === 'tent') {
    for (let i = 0; i < 14; i += 1) {
      const inset = Math.round((14 - i) * (w / 30))
      ctx.fillStyle = i % 4 < 2 ? '#e8dcc0' : '#d06a4a'
      ctx.fillRect(x + inset - 2, top - 14 + i, w - inset * 2 + 4, 1)
    }
  }

  ctx.fillStyle = body
  ctx.fillRect(x, top, w, h)
  ctx.fillStyle = 'rgba(255,255,255,0.12)'
  ctx.fillRect(x, top, w, 2)
  ctx.fillStyle = 'rgba(0,0,0,0.18)'
  ctx.fillRect(x + w - 3, top, 3, h)

  // Windows: lit while you're standing at this building.
  const rand = seeded(stop.x)
  const doorTop = groundY - 18
  if (glass) {
    for (let wx = x + 5; wx < x + w - 6; wx += 7) {
      for (let wy = top + 6; wy < doorTop - 12; wy += 7) {
        const lit = active || rand() < 0.35
        ctx.fillStyle = disco ? DISCO[(wx + wy + Math.floor(time / 6)) % 4] : lit ? '#ffd27a' : '#1e3440'
        ctx.fillRect(wx, wy, 5, 5)
      }
    }
  } else {
    for (let wx = x + 6; wx < x + w - 8; wx += 10) {
      for (let wy = top + 8; wy < doorTop - 12; wy += 11) {
        const lit = active || rand() < 0.4
        ctx.fillStyle = disco ? DISCO[(wx + wy + Math.floor(time / 6)) % 4] : lit ? '#ffd27a' : 'rgba(10,8,30,0.55)'
        ctx.fillRect(wx, wy, 5, 6)
      }
    }
  }

  // Door
  const doorX = Math.round(x + w / 2 - 5)
  ctx.fillStyle = active ? '#ffd27a' : '#120f22'
  ctx.fillRect(doorX - 1, doorTop - 1, 12, 19)
  ctx.fillStyle = '#120f22'
  ctx.fillRect(doorX, doorTop, 10, 18)
  if (active) {
    ctx.fillStyle = 'rgba(255,210,122,0.35)'
    ctx.fillRect(doorX + 1, doorTop + 1, 8, 17)
  }

  // Sign over the door, or a neon one on the roof.
  const label = stop.sign
  const tw = textWidth(ctx, label)
  if (roof === 'neon') {
    const glow = 0.75 + Math.sin(time * 0.12) * 0.25
    ctx.fillStyle = '#120f22'
    ctx.fillRect(Math.round(x + w / 2 - tw / 2 - 4), top - 13, tw + 8, 12)
    ctx.globalAlpha = glow
    text(ctx, label, x + w / 2 - tw / 2, top - 11, '#ff6bd6')
    ctx.globalAlpha = 1
  } else {
    ctx.fillStyle = '#120f22'
    ctx.fillRect(Math.round(x + w / 2 - tw / 2 - 3), doorTop - 12, tw + 6, 10)
    text(ctx, label, x + w / 2 - tw / 2, doorTop - 11, active ? '#ffd27a' : '#d9cfe6')
  }

  if (roof === 'antenna') {
    const ax = Math.round(x + w * 0.72)
    ctx.fillStyle = '#c9c2dc'
    ctx.fillRect(ax, top - 18, 1, 18)
    ctx.fillRect(ax - 3, top - 12, 7, 1)
    ctx.fillStyle = Math.floor(time / 30) % 2 ? '#ff5e5e' : '#6b2a3a'
    ctx.fillRect(ax - 1, top - 20, 3, 2)
  }
  if (roof === 'flag') {
    const fx = Math.round(x + 6)
    ctx.fillStyle = '#c9c2dc'
    ctx.fillRect(fx, top - 18, 1, 18)
    ctx.fillStyle = '#ff9f43'
    const wave = Math.floor(time / 12) % 2
    ctx.fillRect(fx + 1, top - 18, 9, 5)
    ctx.fillRect(fx + 10, top - 17 + wave, 2, 3)
  }
}

const drawContact = (ctx, sx, groundY, active, time) => {
  const x = Math.round(sx)
  // Tower
  ctx.fillStyle = '#8a6a4a'
  ctx.fillRect(x, groundY - 120, 36, 120)
  ctx.fillStyle = 'rgba(255,255,255,0.12)'
  ctx.fillRect(x, groundY - 120, 36, 2)
  for (let i = 0; i < 6; i += 1) {
    ctx.fillStyle = 'rgba(0,0,0,0.14)'
    ctx.fillRect(x, groundY - 104 + i * 16, 36, 1)
  }
  dome(ctx, x + 18, groundY - 120, 12, '#4fb3a3')
  ctx.fillStyle = '#c9c2dc'
  ctx.fillRect(x + 18, groundY - 150, 1, 20)
  ctx.fillStyle = '#ff9f43'
  ctx.fillRect(x + 19, groundY - 150, 10, 6)
  ctx.fillRect(x + 29, groundY - 149 + (Math.floor(time / 12) % 2), 2, 4)
  // Window that glows
  ctx.fillStyle = active ? '#ffd27a' : '#2a2140'
  ctx.fillRect(x + 12, groundY - 96, 12, 16)
  // Door
  ctx.fillStyle = '#120f22'
  ctx.fillRect(x + 12, groundY - 20, 12, 20)
  // Mailbox
  ctx.fillStyle = '#c9c2dc'
  ctx.fillRect(x - 20, groundY - 14, 2, 14)
  ctx.fillStyle = '#e0505a'
  ctx.fillRect(x - 26, groundY - 24, 14, 10)
  ctx.fillStyle = '#ff8a8f'
  ctx.fillRect(x - 26, groundY - 24, 14, 2)
  ctx.fillStyle = active ? '#ffd27a' : '#120f22'
  ctx.fillRect(x - 23, groundY - 20, 8, 2)
  // Sign
  const label = 'Say hi'
  const tw = textWidth(ctx, label)
  ctx.fillStyle = '#120f22'
  ctx.fillRect(Math.round(x + 18 - tw / 2 - 3), groundY - 36, tw + 6, 10)
  text(ctx, label, x + 18 - tw / 2, groundY - 35, active ? '#ffd27a' : '#d9cfe6')
}

// Before 2017: a desk, a chunky old PC and a chair.
const drawDesk = (ctx, sx, groundY, time) => {
  const x = Math.round(sx)
  ctx.fillStyle = '#7a4f3a'
  ctx.fillRect(x, groundY - 16, 44, 3)
  ctx.fillRect(x + 2, groundY - 13, 2, 13)
  ctx.fillRect(x + 40, groundY - 13, 2, 13)
  ctx.drawImage(art('icon-pc', ICONS.pc), x + 14, groundY - 28)
  // the screen flickers like an old CRT
  ctx.fillStyle = Math.floor(time / 20) % 3 ? '#5ce1c6' : '#3aa892'
  ctx.fillRect(x + 18, groundY - 24, 1, 1)
  ctx.fillStyle = '#4a3f78'
  ctx.fillRect(x + 50, groundY - 10, 10, 2)
  ctx.fillRect(x + 58, groundY - 22, 2, 12)
  ctx.fillRect(x + 51, groundY - 8, 1, 8)
  ctx.fillRect(x + 58, groundY - 8, 1, 8)
}

// A little sign by the start, hinting that left is worth a look.
const drawSignpost = (ctx, sx, groundY) => {
  const x = Math.round(sx)
  ctx.fillStyle = '#7a4f3a'
  ctx.fillRect(x + 5, groundY - 16, 2, 16)
  ctx.fillStyle = '#c9935a'
  ctx.fillRect(x, groundY - 20, 14, 7)
  ctx.fillRect(x - 2, groundY - 18, 2, 3)
  text(ctx, '?', x + 5, groundY - 21, '#2a1d18')
}

const drawCat = (ctx, sx, groundY, time) => {
  const frame = Math.floor(time / 40) % 2 ? 'up' : 'down'
  ctx.drawImage(art(`cat-${frame}`, CAT[frame]), Math.round(sx), groundY - 10)
}

const drawCloud = (ctx, sx, sy, w, alpha) => {
  ctx.globalAlpha = alpha
  ctx.fillStyle = '#f3ead8'
  ctx.fillRect(Math.round(sx), sy, w, 4)
  ctx.fillRect(Math.round(sx + 3), sy - 3, 11, 3)
  ctx.fillRect(Math.round(sx + 16), sy - 5, 13, 5)
  ctx.fillRect(Math.round(sx + 2), sy + 4, w - 4, 2)
  ctx.globalAlpha = 1
}

// A small boat drifting on the Tigris.
const drawBoat = (ctx, sx, y, color, lamp) => {
  const x = Math.round(sx)
  ctx.fillStyle = color
  ctx.fillRect(x, y, 18, 2)
  ctx.fillRect(x + 2, y + 2, 14, 1)
  ctx.fillRect(x + 8, y - 12, 1, 12)
  for (let i = 0; i < 10; i += 1) ctx.fillRect(x + 9, y - 12 + i, Math.ceil(i * 0.7), 1)
  if (lamp) {
    ctx.fillStyle = '#ffd27a'
    ctx.fillRect(x + 15, y - 2, 1, 1)
  }
}

const HEART = ['.X.X.', 'XXXXX', '.XXX.', '..X..']
const drawHeart = (ctx, x, y) => {
  HEART.forEach((row, ry) => {
    for (let rx = 0; rx < row.length; rx += 1) if (row[rx] === 'X') ctx.fillRect(x + rx - 2, y + ry, 1, 1)
  })
}

// A bird: wings up or wings down.
const drawBird = (ctx, x, y, up) => {
  const bx = Math.round(x)
  const by = Math.round(y)
  if (up) {
    ctx.fillRect(bx - 3, by - 1, 1, 1)
    ctx.fillRect(bx + 3, by - 1, 1, 1)
    ctx.fillRect(bx - 2, by, 1, 1)
    ctx.fillRect(bx + 2, by, 1, 1)
    ctx.fillRect(bx - 1, by + 1, 3, 1)
  } else {
    ctx.fillRect(bx - 3, by, 3, 1)
    ctx.fillRect(bx + 1, by, 3, 1)
    ctx.fillRect(bx, by + 1, 1, 1)
  }
}

const makeGroundTile = () => {
  const tile = document.createElement('canvas')
  tile.width = 16
  tile.height = 48
  const c = tile.getContext('2d')
  c.fillStyle = '#6b4a3a'
  c.fillRect(0, 0, 16, 48)
  c.fillStyle = '#4f3529'
  for (let row = 0; row < 12; row += 1) {
    const y = 4 + row * 4
    c.fillRect(0, y, 16, 1)
    const offset = row % 2 ? 0 : 8
    c.fillRect(offset, y - 3, 1, 3)
  }
  c.fillStyle = '#c9935a'
  c.fillRect(0, 0, 16, 2)
  c.fillStyle = '#a8774e'
  c.fillRect(0, 2, 16, 2)
  return tile
}

// Screen x of each minaret copy in the parallax layer.
const MINARET_SPACING = 820
const minaretXs = (cam, vw) => {
  const offset = -((cam * 0.35) % MINARET_SPACING)
  const xs = []
  for (let mx = offset - MINARET_SPACING; mx < vw + 60; mx += MINARET_SPACING) xs.push(mx + 260)
  return xs
}

// ---------- Component ----------

export default function Game({ contactLinks }) {
  const wrapRef = useRef(null)
  const canvasRef = useRef(null)
  const markerRef = useRef(null)
  const timerRef = useRef(null)
  const bookButtonRef = useRef(null)
  const apiRef = useRef(null)
  const soundRef = useRef(null)
  const [started, setStarted] = useState(false)
  const [activeId, setActiveId] = useState(null)
  const [toastId, setToastId] = useState(null)
  const [collected, setCollected] = useState(loadCollected)
  const [secrets, setSecrets] = useState(loadSecrets)
  const [soundOn, setSoundOn] = useState(loadSoundOn)
  const [outfit, setOutfit] = useState(loadOutfit)
  const [most, setMost] = useState(loadMost)
  const [best, setBest] = useState(loadBest)
  const [run, setRun] = useState(initialRun)
  const [bookOpen, setBookOpen] = useState(false)
  const [shareNote, setShareNote] = useState('')
  const [isTouch] = useState(() => typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches)

  useEffect(() => {
    const wrap = wrapRef.current
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const groundTile = makeGroundTile()
    const sound = createSound()
    sound.setEnabled(loadSoundOn())
    soundRef.current = sound
    let groundPattern = null

    const s = {
      player: { x: 56, y: -PLAYER_H, vx: 0, vy: 0, onGround: true, face: 1, anim: 0 },
      keys: { left: false, right: false, jump: false, jumpQueued: false },
      cam: 0,
      coyote: 0,
      buffer: 0,
      time: 0,
      started: false,
      activeId: null,
      toastId: null,
      toastUntil: 0,
      reachedEnd: false,
      fireworks: 0,
      collected: new Set(loadCollected()),
      secrets: new Set(loadSecrets()),
      outfit: loadOutfit(),
      most: loadMost(),
      best: loadBest(),
      run: initialRun(),
      paused: false,
      squash: { kind: null, t: 0 },
      idle: 0,
      catLove: 0,
      party: false,
      partyUntil: 0,
      taps: [],
      konami: [],
      particles: [],
      popups: [],
      birds: [],
      nextBirds: 240,
      shooters: [],
      stars: [],
      groundY: 200,
      view: { scale: 3, w: 400, h: 260 },
      inView: false,
      visible: false,
      raf: 0,
      last: 0,
      acc: 0,
    }

    const begin = () => {
      sound.unlock()
      if (s.started) return
      s.started = true
      setStarted(true)
    }

    const burst = (x, y, colors, count = 14, speed = 1.6) => {
      for (let i = 0; i < count; i += 1) {
        const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4
        const v = speed * (0.5 + Math.random() * 0.7)
        s.particles.push({
          x,
          y,
          vx: Math.cos(angle) * v,
          vy: Math.sin(angle) * v - 0.6,
          life: 40 + Math.random() * 25,
          color: colors[i % colors.length],
          size: Math.random() < 0.3 ? 2 : 1,
        })
      }
    }

    const popup = (x, y, label, color = '#ffd27a') => s.popups.push({ x, y, label, color, life: 70 })

    const hearts = () => {
      for (let i = 0; i < 3; i += 1) {
        s.particles.push({
          x: CAT_X + 3 + i * 3,
          y: -13,
          vx: (i - 1) * 0.2,
          vy: -0.45 - i * 0.12,
          g: -0.003,
          life: 75,
          color: '#ff6b81',
          kind: 'heart',
        })
      }
    }

    const confetti = (count) => {
      const colors = ['#ffd27a', '#5ce1c6', '#ff6bd6', '#ff9f43', '#8f7bea', '#f3ead8']
      for (let i = 0; i < count; i += 1) {
        s.particles.push({
          x: s.cam + Math.random() * s.view.w,
          y: -s.groundY - Math.random() * 60,
          vx: (Math.random() - 0.5) * 0.5,
          vy: 0.35 + Math.random() * 0.5,
          g: 0.003,
          drag: 1,
          life: 260 + Math.random() * 80,
          color: colors[i % colors.length],
          kind: 'confetti',
          phase: Math.random() * 60,
        })
      }
    }

    const save = (key, set) => {
      try {
        localStorage.setItem(key, JSON.stringify([...set]))
      } catch {
        /* storage can be blocked */
      }
    }

    const showToast = (id, frames) => {
      s.toastId = id
      s.toastUntil = s.time + frames
      setToastId(id)
    }

    // Returns false if this secret was already found, so callers can do something smaller.
    const findSecret = (id, x, y) => {
      if (s.secrets.has(id)) return false
      begin()
      s.secrets.add(id)
      save(SECRETS_KEY, s.secrets)
      setSecrets([...s.secrets])
      sound.play('secret')
      burst(x, y, ['#ffd27a', '#fff3c4', '#ff9f43'], 24, 2)
      popup(x, y - 12, 'Secret!')
      if (OUTFITS.some((outfit) => outfit.unlock?.secret === id)) popup(x, y - 24, 'New outfit!', '#5ce1c6')
      showToast(`secret:${id}`, 420)
      return true
    }

    const startParty = () => {
      const p = s.player
      s.party = true
      s.partyUntil = s.time + 480
      if (!reduceMotion) confetti(90)
      if (!findSecret('party', p.x + PLAYER_W / 2, p.y)) sound.play('fanfare')
    }

    const resize = () => {
      // Measure the canvas itself: on portrait phones it stops above the touch controls.
      const rect = canvas.getBoundingClientRect()
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const pxW = Math.max(1, Math.round(rect.width * dpr))
      const pxH = Math.max(1, Math.round(rect.height * dpr))
      canvas.width = pxW
      canvas.height = pxH
      // Aim for ~270 world pixels tall, but keep at least ~240 across so phones still see a useful slice.
      const scale = Math.max(1, Math.min(Math.round(pxH / 270), Math.floor(pxW / 240)))
      s.view = { scale, w: pxW / scale, h: pxH / scale }
      const rand = seeded(17)
      s.stars = Array.from({ length: 90 }, () => ({
        x: rand() * s.view.w,
        y: rand() * (s.view.h - 90),
        phase: rand() * 6.28,
        big: rand() < 0.12,
      }))
      groundPattern = ctx.createPattern(groundTile, 'repeat')
      render()
    }

    const step = () => {
      const p = s.player
      const k = s.keys
      s.time += 1

      const dir = (k.right ? 1 : 0) - (k.left ? 1 : 0)
      if (dir) {
        p.vx = clamp(p.vx + dir * ACCEL, -MAX_SPEED, MAX_SPEED)
        p.face = dir
      } else {
        p.vx -= Math.sign(p.vx) * Math.min(Math.abs(p.vx), FRICTION)
      }

      if (k.jumpQueued) {
        s.buffer = 8
        k.jumpQueued = false
      } else if (s.buffer > 0) {
        s.buffer -= 1
      }
      if (p.onGround) s.coyote = 6
      else if (s.coyote > 0) s.coyote -= 1

      // Speedrun: a fresh run's clock starts on the first step or jump.
      if (s.run.phase === 'armed' && s.started && (dir !== 0 || s.buffer > 0)) {
        s.run = { phase: 'running', start: s.time }
        setRun({ phase: 'running' })
      }

      if (s.buffer > 0 && s.coyote > 0) {
        p.vy = JUMP_VELOCITY
        s.buffer = 0
        s.coyote = 0
        p.onGround = false
        s.squash = { kind: 'stretch', t: 8 }
        sound.play('jump')
        if (!reduceMotion) burst(p.x + PLAYER_W / 2, p.y + PLAYER_H, ['#c9935a', '#a8774e'], 6, 0.8)
      }
      if (!k.jump && p.vy < -2) p.vy = -2
      p.vy = Math.min(p.vy + GRAVITY, 7)

      p.x = clamp(p.x + p.vx, WORLD_START + 10, WORLD_WIDTH - PLAYER_W)
      const prevBottom = p.y + PLAYER_H
      const fall = p.vy
      const wasOnGround = p.onGround
      p.y += p.vy
      p.onGround = false
      if (p.vy >= 0) {
        for (const pl of solids) {
          const overX = p.x + PLAYER_W > pl.x + 1 && p.x < pl.x + pl.w - 1
          if (overX && prevBottom <= pl.y + 0.01 && p.y + PLAYER_H >= pl.y) {
            p.y = pl.y - PLAYER_H
            p.vy = 0
            p.onGround = true
            break
          }
        }
        if (!p.onGround && p.y + PLAYER_H >= 0) {
          p.y = -PLAYER_H
          p.vy = 0
          p.onGround = true
        }
      }
      if (p.onGround && !wasOnGround && fall > 2.2) {
        s.squash = { kind: 'squash', t: 7 }
        sound.play('land')
        if (!reduceMotion) burst(p.x + PLAYER_W / 2, p.y + PLAYER_H, ['#c9935a', '#a8774e'], 8, 0.9)
      }
      if (s.squash.t > 0) s.squash.t -= 1
      p.anim += Math.abs(p.vx) * 0.09

      // Running kicks up a little dust.
      if (!reduceMotion && p.onGround && Math.abs(p.vx) > 1.6 && s.time % 8 === 0) {
        s.particles.push({
          x: p.x + PLAYER_W / 2 - p.face * 4,
          y: p.y + PLAYER_H - 1,
          vx: -p.face * 0.3,
          vy: -0.25,
          g: 0,
          life: 22,
          color: '#c9935a',
          size: 1,
        })
      }

      const pcx = p.x + PLAYER_W / 2
      const pcy = p.y + PLAYER_H / 2

      // Stand still long enough and you nod off.
      const busy = dir !== 0 || k.jump || !p.onGround
      s.idle = busy || !s.started ? 0 : s.idle + 1
      if (s.idle > 600 && s.idle % 45 === 0) popup(pcx + 5, p.y - 2, 'z', '#bcd0ff')
      if (s.idle === 1200) findSecret('nap', pcx, p.y)

      // Collect projects
      for (const item of items) {
        if (s.collected.has(item.id)) continue
        if (Math.abs(pcx - item.x) < 11 && Math.abs(pcy - item.y) < 13) {
          s.collected.add(item.id)
          save(STORAGE_KEY, s.collected)
          const list = [...s.collected]
          setCollected(list)
          burst(item.x, item.y, ['#ffd27a', '#5ce1c6', '#ff9f43', '#f3ead8'], 20, 2)
          const finished = list.length === projects.length
          if (finished) {
            popup(item.x, item.y - 12, `All ${projects.length}!`)
            sound.play('fanfare')
            if (!reduceMotion) confetti(70)
          } else {
            popup(item.x, item.y - 12, '+1')
            sound.play('collect')
          }
          if (list.length > s.most) {
            s.most = list.length
            try {
              localStorage.setItem(MOST_KEY, String(s.most))
            } catch {
              /* storage can be blocked */
            }
            setMost(s.most)
            if (OUTFITS.some((outfit) => projectsNeeded(outfit) === list.length)) {
              popup(item.x, item.y - 24, 'New outfit!', '#5ce1c6')
            }
          }
          if (finished && s.run.phase === 'running') {
            const frames = s.time - s.run.start
            const isBest = !s.best || frames < s.best
            s.run = { phase: 'done', frames }
            if (isBest) {
              s.best = frames
              try {
                localStorage.setItem(BEST_KEY, String(frames))
              } catch {
                /* storage can be blocked */
              }
              setBest(frames)
            }
            setRun({ phase: 'done', frames, isBest })
            showToast('finish', 900)
          } else {
            showToast(item.id, 300)
          }
        }
      }

      // Secrets you walk into
      if (!s.secrets.has('kleicha') && Math.abs(pcx - KLEICHA.x) < 11 && Math.abs(pcy - KLEICHA.y) < 13) {
        findSecret('kleicha', KLEICHA.x, KLEICHA.y)
      }
      if (pcx < DESK_X + 50) findSecret('before', DESK_X + 22, -30)
      const byCat = Math.abs(pcx - (CAT_X + 6)) < 16 && p.onGround && Math.abs(p.vx) < 0.3 && p.y > -20
      s.catLove = byCat ? s.catLove + 1 : 0
      if (s.catLove === 40 || (s.catLove > 40 && (s.catLove - 40) % 160 === 0)) {
        hearts()
        sound.play('meow')
        findSecret('cat', CAT_X + 6, -16)
      }

      if (s.toastId && s.time > s.toastUntil) {
        s.toastId = null
        setToastId(null)
      }

      // Which building are we at?
      let here = null
      if (pcx > CONTACT_X - 34) here = 'contact'
      else {
        for (const stop of stops) {
          if (pcx > stop.x - 10 && pcx < stop.x + stop.building.w + 10) {
            here = stop.id
            break
          }
        }
      }
      if (here !== s.activeId) {
        s.activeId = here
        setActiveId(here)
        if (here) sound.play('door')
        if (here && s.toastId) {
          s.toastId = null
          setToastId(null)
        }
        if (here === 'contact' && !s.reachedEnd) {
          s.reachedEnd = true
          s.fireworks = reduceMotion ? 0 : 200
        }
      }

      if (s.fireworks > 0) {
        s.fireworks -= 1
        if (s.fireworks % 28 === 0) {
          sound.play('pop')
          burst(
            CONTACT_X - 60 + Math.random() * 140,
            -110 - Math.random() * 60,
            [['#ffd27a', '#ff9f43'], ['#5ce1c6', '#f3ead8'], ['#ff6bd6', '#ffd27a']][Math.floor(Math.random() * 3)],
            26,
            1.9,
          )
        }
      }
      if (s.party && s.time < s.partyUntil && !reduceMotion && s.time % 24 === 0) confetti(5)

      s.particles = s.particles.filter((pt) => {
        pt.x += pt.vx
        if (pt.kind === 'confetti') pt.x += Math.sin((s.time + pt.phase) * 0.06) * 0.25
        pt.y += pt.vy
        pt.vy += pt.g ?? 0.06
        pt.vx *= pt.drag ?? 0.98
        pt.life -= 1
        return pt.life > 0 && pt.y < 20
      })
      s.popups = s.popups.filter((pop) => {
        pop.y -= 0.35
        pop.life -= 1
        return pop.life > 0
      })

      // Ambient life: birds, and the odd shooting star while it's still night.
      if (!reduceMotion) {
        if (s.time >= s.nextBirds) {
          const way = Math.random() < 0.5 ? 1 : -1
          const count = 3 + Math.floor(Math.random() * 3)
          const baseY = 22 + Math.random() * 50
          const startX = way > 0 ? -16 : s.view.w + 16
          const speed = 0.5 + Math.random() * 0.15
          for (let i = 0; i < count; i += 1) {
            s.birds.push({ x: startX - way * i * 9, y: baseY + (i % 2) * 4 + i * 2, vx: way * speed, phase: i * 7 })
          }
          s.nextBirds = s.time + 900 + Math.random() * 900
        }
        s.birds = s.birds.filter((bird) => {
          bird.x += bird.vx
          bird.y += Math.sin((s.time + bird.phase) * 0.05) * 0.08
          return bird.x > -80 && bird.x < s.view.w + 80
        })
        const night = clamp(1 - (s.cam / Math.max(1, WORLD_WIDTH - s.view.w)) * 1.35, 0, 1)
        if (night > 0.4 && Math.random() < 1 / 480) {
          s.shooters.push({ x: s.view.w * (0.3 + Math.random() * 0.7), y: 8 + Math.random() * 40, life: 32 })
        }
        s.shooters = s.shooters.filter((star) => {
          star.x -= 3.2
          star.y += 1.3
          star.life -= 1
          return star.life > 0
        })
      }

      // Camera eases toward the player. It only follows past the start if you go looking.
      const minCam = p.x < 40 ? WORLD_START : 0
      const target = clamp(p.x + PLAYER_W / 2 - s.view.w * 0.42, minCam, Math.max(0, WORLD_WIDTH - s.view.w))
      s.cam += (target - s.cam) * 0.12

      if (markerRef.current) {
        markerRef.current.style.left = `${(clamp(pcx, 0, WORLD_WIDTH) / WORLD_WIDTH) * 100}%`
      }
    }

    const render = () => {
      const { scale, w: vw, h: vh } = s.view
      ctx.setTransform(scale, 0, 0, scale, 0, 0)
      ctx.imageSmoothingEnabled = false
      const cam = Math.round(s.cam)
      const groundY = Math.round(vh - Math.max(40, vh * 0.16))
      s.groundY = groundY
      const t = clamp(s.cam / Math.max(1, WORLD_WIDTH - vw), 0, 1)
      const disco = s.party && s.time < s.partyUntil

      // Sky: night in 2017, sunrise by 2026.
      const sky = ctx.createLinearGradient(0, 0, 0, groundY)
      sky.addColorStop(0, mix('#0a0d2a', '#3b4f99', t))
      sky.addColorStop(1, mix('#2a2356', '#ffad6b', t))
      ctx.fillStyle = sky
      ctx.fillRect(0, 0, vw, vh)

      const starAlpha = clamp(1 - t * 1.35, 0, 1)
      if (starAlpha > 0) {
        for (const star of s.stars) {
          const twinkle = reduceMotion ? 0.8 : 0.55 + Math.sin(s.time * 0.04 + star.phase) * 0.45
          ctx.globalAlpha = starAlpha * twinkle
          ctx.fillStyle = '#f3ead8'
          const sx = (((star.x - cam * 0.03) % vw) + vw) % vw
          ctx.fillRect(Math.round(sx), Math.round(star.y), star.big ? 2 : 1, star.big ? 2 : 1)
        }
        ctx.fillStyle = '#fff3c4'
        for (const star of s.shooters) {
          for (let j = 0; j < 7; j += 1) {
            ctx.globalAlpha = starAlpha * (star.life / 32) * (1 - j / 7)
            ctx.fillRect(Math.round(star.x + j * 2.4), Math.round(star.y - j), 2, 1)
          }
        }
        ctx.globalAlpha = 1
      }

      // Moon early on, sun later.
      if (t < 0.5) {
        ctx.globalAlpha = 1 - t * 2
        disc(ctx, vw * 0.2, 48, 9, '#f3ead8')
        disc(ctx, vw * 0.2 + 4, 45, 8, mix('#0a0d2a', '#3b4f99', t))
        ctx.globalAlpha = 1
      }
      if (t > 0.45) {
        const rise = (t - 0.45) / 0.55
        const sunY = groundY - 6 - rise * 80
        const sunX = vw * 0.82
        ctx.globalAlpha = 0.16
        disc(ctx, sunX, sunY, 24, '#ffd27a')
        ctx.globalAlpha = 1
        disc(ctx, sunX, sunY, 13, '#ffd27a')
      }

      // Birds
      ctx.fillStyle = mix('#05040f', '#3a2440', t)
      for (const bird of s.birds) drawBird(ctx, bird.x, bird.y, Math.floor((s.time + bird.phase) / 9) % 2 === 0)

      // Far city
      const far = mix('#1b1940', '#6a4f78', t)
      ctx.fillStyle = far
      const farOffset = -((cam * 0.15) % SKYLINE_WIDTH)
      for (let tile = farOffset - SKYLINE_WIDTH; tile < vw; tile += SKYLINE_WIDTH) {
        for (const b of skyline) {
          const bx = Math.round(tile + b.x)
          if (bx > vw || bx + b.w < 0) continue
          ctx.fillRect(bx, groundY - 12 - b.h, b.w, b.h + 12)
          if (b.dome) dome(ctx, bx + b.w / 2, groundY - 12 - b.h, Math.round(b.w / 3), far)
          if (b.mast) ctx.fillRect(bx + 3, groundY - 20 - b.h, 1, 8)
          ctx.fillStyle = far
        }
      }
      // Far windows twinkle a little at night.
      if (t < 0.7) {
        ctx.fillStyle = `rgba(255,210,122,${0.5 * (1 - t / 0.7)})`
        for (let tile = farOffset - SKYLINE_WIDTH; tile < vw; tile += SKYLINE_WIDTH) {
          skyline.forEach((b, i) => {
            if (i % 3) return
            const bx = Math.round(tile + b.x)
            if (bx > vw || bx + b.w < 0) return
            ctx.fillRect(bx + 3, groundY - 6 - b.h + 6, 1, 1)
            if (b.h > 24) ctx.fillRect(bx + b.w - 5, groundY - b.h + 10, 1, 1)
          })
        }
      }

      // Mid layer: the minaret and mosque domes.
      const mid = mix('#2b2752', '#8b5e6c', t)
      const band = mix('#3a3566', '#b07a74', t)
      for (const mx of minaretXs(cam, vw)) {
        ctx.fillStyle = mid
        minaret(ctx, mx, groundY - 8, mid, band)
      }

      // Tigris, with a boat drifting along
      ctx.fillStyle = mix('#151b40', '#c9867a', t)
      ctx.fillRect(0, groundY - 9, vw, 9)
      ctx.fillStyle = mix('#2a3570', '#ffd0a0', t)
      for (let i = 0; i < 26; i += 1) {
        const rx = (((i * 53 - cam * 0.5 + s.time * (reduceMotion ? 0 : 0.15)) % vw) + vw) % vw
        ctx.fillRect(Math.round(rx), groundY - 7 + (i % 3) * 2, 4 + (i % 3) * 2, 1)
      }
      const loop = vw + 300
      const boatX = ((((500 - cam * 0.5 + s.time * (reduceMotion ? 0 : 0.1)) % loop) + loop) % loop) - 150
      drawBoat(ctx, boatX, groundY - 6, mix('#120f26', '#4a3048', t), t < 0.6)

      // Palms along the bank
      const palmColor = mix('#151233', '#4a3048', t)
      const palmOffset = -((cam * 0.6) % 300)
      for (let px = palmOffset - 300; px < vw + 30; px += 300) {
        const sway = reduceMotion ? 0 : Math.sin(s.time * 0.03 + px) * 1.2
        palm(ctx, px + 40, groundY - 2, palmColor, sway)
        palm(ctx, px + 190, groundY - 2, palmColor, -sway)
      }

      // Ground
      ctx.save()
      ctx.translate(-(((cam % 16) + 16) % 16), groundY)
      ctx.fillStyle = groundPattern
      ctx.fillRect(0, 0, vw + 32, vh - groundY + 2)
      ctx.restore()

      // Year plaques set into the ground
      for (const year of YEARS) {
        const sx = yearX(year) - cam
        if (sx < -40 || sx > vw + 40) continue
        ctx.fillStyle = '#2a1d18'
        ctx.fillRect(Math.round(sx - 14), groundY + 10, 28, 11)
        ctx.fillStyle = '#c9935a'
        ctx.fillRect(Math.round(sx - 14), groundY + 10, 28, 1)
        text(ctx, String(year), sx - textWidth(ctx, String(year)) / 2, groundY + 11, '#ffd27a')
      }

      // Buildings
      for (const stop of stops) {
        const sx = stop.x - cam
        if (sx > vw + 20 || sx + stop.building.w < -20) continue
        drawBuilding(ctx, stop, sx, groundY, s.activeId === stop.id, s.time, disco)
      }
      if (CONTACT_X - cam < vw + 40) drawContact(ctx, CONTACT_X - cam, groundY, s.activeId === 'contact', s.time)
      if (DESK_X - cam > -80 && DESK_X - cam < vw) drawDesk(ctx, DESK_X - cam, groundY, s.time)
      if (18 - cam > -20 && 18 - cam < vw) drawSignpost(ctx, 18 - cam, groundY)
      if (CAT_X - cam > -20 && CAT_X - cam < vw + 20) drawCat(ctx, CAT_X - cam, groundY, s.time)

      // Platforms
      for (const pl of platforms) {
        const sx = Math.round(pl.x - cam)
        if (sx > vw || sx + pl.w < 0) continue
        const sy = groundY + pl.y
        ctx.fillStyle = '#4f3529'
        ctx.fillRect(sx, sy + 5, pl.w, 1)
        ctx.fillStyle = '#8a5a3e'
        ctx.fillRect(sx, sy, pl.w, 5)
        ctx.fillStyle = '#c9935a'
        ctx.fillRect(sx, sy, pl.w, 2)
        ctx.fillStyle = '#4f3529'
        for (let bx = sx + 7; bx < sx + pl.w - 2; bx += 8) ctx.fillRect(bx, sy + 2, 1, 3)
      }
      for (const cloud of clouds) {
        if (cloud.x - cam > vw || cloud.x + cloud.w - cam < 0) continue
        drawCloud(ctx, cloud.x - cam, groundY + cloud.y, cloud.w, 0.55)
      }
      if (!s.secrets.has('kleicha') && KLEICHA.x - cam > -20 && KLEICHA.x - cam < vw + 20) {
        const bob = reduceMotion ? 0 : Math.round(Math.sin(s.time * 0.05) * 1.5)
        ctx.drawImage(art('icon-kleicha', ICONS.kleicha), Math.round(KLEICHA.x - cam - 6), groundY + KLEICHA.y - 6 + bob)
      }

      // Floating project items
      items.forEach((item, i) => {
        if (s.collected.has(item.id)) return
        const sx = item.x - cam
        if (sx < -20 || sx > vw + 20) return
        const bob = reduceMotion ? 0 : Math.round(Math.sin(s.time * 0.07 + i) * 2)
        const sy = groundY + item.y + bob
        const pulse = 0.35 + Math.sin(s.time * 0.1 + i) * 0.2
        ctx.globalAlpha = pulse
        ctx.fillStyle = '#ffd27a'
        ctx.fillRect(Math.round(sx - 9), Math.round(sy - 9), 18, 1)
        ctx.fillRect(Math.round(sx - 9), Math.round(sy + 8), 18, 1)
        ctx.fillRect(Math.round(sx - 9), Math.round(sy - 8), 1, 16)
        ctx.fillRect(Math.round(sx + 8), Math.round(sy - 8), 1, 16)
        ctx.globalAlpha = 1
        ctx.drawImage(art(`icon-${item.icon}`, ICONS[item.icon]), Math.round(sx - 6), Math.round(sy - 6))
      })

      // Player: squashes on landing, stretches on take-off, blinks, naps, and maybe wears shades.
      const p = s.player
      let frame = 'idle'
      if (!p.onGround) frame = 'jump'
      else if (Math.abs(p.vx) > 0.25) frame = Math.floor(p.anim) % 2 ? 'walk' : 'idle'
      const blinking = p.onGround && (s.idle > 600 || s.time % 230 < 7)
      const key = s.party ? `${frame}-party` : blinking ? `${frame}-blink` : frame
      const img = art(`player-${s.outfit}-${key}`, outfitSprite(s.outfit, key))
      let w = PLAYER_W
      let h = PLAYER_H
      if (s.squash.t > 0 && !reduceMotion) {
        if (s.squash.kind === 'squash') [w, h] = [12, 11]
        else [w, h] = [8, 16]
      }
      const px = Math.round(p.x - cam - (w - PLAYER_W) / 2)
      const py = Math.round(groundY + p.y + (PLAYER_H - h))
      ctx.fillStyle = 'rgba(0,0,0,0.25)'
      ctx.fillRect(Math.round(p.x - cam) + 1, groundY - 1 + (p.onGround ? p.y + PLAYER_H : 0), PLAYER_W - 2, 1)
      // The art has HAT_ROWS of headroom for hats; scale it with the body so squash still works.
      const artH = (h * (PLAYER_H + HAT_ROWS)) / PLAYER_H
      const lift = artH - h
      if (p.face < 0) {
        ctx.save()
        ctx.translate(px + w, py)
        ctx.scale(-1, 1)
        ctx.drawImage(img, 0, -lift, w, artH)
        ctx.restore()
      } else {
        ctx.drawImage(img, px, py - lift, w, artH)
      }

      // Particles
      for (const pt of s.particles) {
        ctx.globalAlpha = clamp(pt.life / 30, 0, 1)
        ctx.fillStyle = pt.color
        const x = Math.round(pt.x - cam)
        const y = Math.round(groundY + pt.y)
        if (pt.kind === 'heart') drawHeart(ctx, x, y)
        else if (pt.kind === 'confetti') {
          if (Math.floor((s.time + pt.phase) / 10) % 2) ctx.fillRect(x, y, 2, 1)
          else ctx.fillRect(x, y, 1, 2)
        } else ctx.fillRect(x, y, pt.size, pt.size)
      }
      ctx.globalAlpha = 1

      // Little floating words: +1, Secret!, z
      for (const pop of s.popups) {
        ctx.globalAlpha = clamp(pop.life / 25, 0, 1)
        const tw = textWidth(ctx, pop.label)
        text(ctx, pop.label, pop.x - cam - tw / 2 + 1, groundY + pop.y + 1, '#120f22')
        text(ctx, pop.label, pop.x - cam - tw / 2, groundY + pop.y, pop.color)
      }
      ctx.globalAlpha = 1

      // The run clock lives in the HUD; written here so React doesn't re-render every frame.
      if (timerRef.current) {
        const r = s.run
        timerRef.current.textContent =
          r.phase === 'running' ? formatTime(s.time - r.start) : r.phase === 'done' ? formatTime(r.frames) : ''
      }
    }

    const frame = (now) => {
      s.raf = requestAnimationFrame(frame)
      if (!s.last) s.last = now
      s.acc += Math.min(250, now - s.last)
      s.last = now
      while (s.acc >= STEP_MS) {
        if (!s.paused) step()
        s.acc -= STEP_MS
      }
      render()
    }

    const syncLoop = () => {
      const shouldRun = s.visible && !document.hidden
      if (shouldRun && !s.raf) {
        s.last = 0
        s.acc = 0
        s.raf = requestAnimationFrame(frame)
      } else if (!shouldRun && s.raf) {
        cancelAnimationFrame(s.raf)
        s.raf = 0
      }
    }

    const releaseKeys = () => {
      s.keys.left = false
      s.keys.right = false
      s.keys.jump = false
    }

    const onKey = (event, down) => {
      if (!s.inView || s.paused || event.metaKey || event.ctrlKey || event.altKey) return
      const key = event.key
      const target = event.target instanceof Element ? event.target : null
      if ((key === ' ' || key === 'Enter') && target?.closest('a, button')) return
      let handled = true
      if (key === 'ArrowLeft' || key === 'a' || key === 'A') s.keys.left = down
      else if (key === 'ArrowRight' || key === 'd' || key === 'D') s.keys.right = down
      else if (key === 'ArrowUp' || key === ' ' || key === 'w' || key === 'W') {
        if (down && !event.repeat) s.keys.jumpQueued = true
        s.keys.jump = down
      } else handled = false
      if (handled) {
        event.preventDefault()
        if (down) begin()
      }
    }
    const onKeyDown = (event) => {
      if (s.inView && !s.paused && !event.repeat) {
        const key = event.key.length === 1 ? event.key.toLowerCase() : event.key
        s.konami = [...s.konami, key].slice(-KONAMI.length)
        if (KONAMI.every((code, i) => s.konami[i] === code)) {
          s.konami = []
          begin()
          startParty()
        }
      }
      onKey(event, true)
    }
    const onKeyUp = (event) => onKey(event, false)

    // Clicks and taps on the canvas: the minaret rings, and the player has a party trick.
    const toView = (event) => {
      const rect = canvas.getBoundingClientRect()
      return {
        x: ((event.clientX - rect.left) / rect.width) * s.view.w,
        y: ((event.clientY - rect.top) / rect.height) * s.view.h,
      }
    }
    const minaretAt = ({ x, y }) => {
      const baseY = s.groundY - 8
      return minaretXs(Math.round(s.cam), s.view.w).find((mx) => x > mx - 9 && x < mx + 14 && y > baseY - 88 && y < baseY - 12)
    }
    const playerAt = ({ x, y }) => {
      const px = s.player.x - Math.round(s.cam)
      const py = s.groundY + s.player.y
      return x > px - 5 && x < px + PLAYER_W + 5 && y > py - 5 && y < py + PLAYER_H + 5
    }
    const onPointerDown = (event) => {
      sound.unlock()
      const point = toView(event)
      const mx = minaretAt(point)
      if (mx !== undefined) {
        const wx = mx + 3 + Math.round(s.cam)
        const wy = -s.groundY + point.y
        sound.play('bell')
        if (!findSecret('hadba', wx, wy)) burst(wx, wy, ['#ffd27a', '#f3ead8'], 10, 1.2)
        return
      }
      if (playerAt(point)) {
        const now = performance.now()
        s.taps = [...s.taps.filter((at) => now - at < 2500), now]
        popup(s.player.x + PLAYER_W / 2, s.player.y - 4, s.taps.length >= 4 ? 'hehe' : '!')
        if (s.taps.length >= 7) {
          s.taps = []
          startParty()
        }
      }
    }
    const onPointerMove = (event) => {
      if (event.pointerType !== 'mouse') return
      const point = toView(event)
      canvas.style.cursor = minaretAt(point) !== undefined || playerAt(point) ? 'pointer' : ''
    }

    const warp = (x) => {
      begin()
      const p = s.player
      p.x = clamp(x, 0, WORLD_WIDTH - PLAYER_W)
      p.y = -PLAYER_H
      p.vx = 0
      p.vy = 0
      s.cam = clamp(p.x - s.view.w * 0.42, 0, Math.max(0, WORLD_WIDTH - s.view.w))
    }

    apiRef.current = {
      start: begin,
      press: (key, down) => {
        if (key === 'jump') {
          if (down) s.keys.jumpQueued = true
          s.keys.jump = down
        } else {
          s.keys[key] = down
        }
        if (down) begin()
      },
      warp,
      setPaused: (on) => {
        s.paused = on
        if (on) releaseKeys()
      },
      setOutfit: (id) => {
        s.outfit = id
      },
      // Clears found projects (not secrets or outfits) and arms the clock at the start of the street.
      newRun: () => {
        s.collected.clear()
        save(STORAGE_KEY, s.collected)
        setCollected([])
        s.run = { phase: 'armed' }
        setRun({ phase: 'armed' })
        s.reachedEnd = false
        s.toastId = null
        setToastId(null)
        warp(56)
        s.player.face = 1
      },
    }

    // Dev-only hook so the physics can be tested without a real-time browser.
    if (import.meta.env.DEV) window.__game = { s, step, render, startParty, onPointerDown, api: apiRef.current }

    const io = new IntersectionObserver(
      ([entry]) => {
        s.visible = entry.isIntersecting
        s.inView = entry.intersectionRatio >= 0.5
        if (!s.inView) releaseKeys()
        syncLoop()
      },
      { threshold: [0, 0.5, 1] },
    )
    const ro = new ResizeObserver(resize)
    const onVisibility = () => syncLoop()

    io.observe(wrap)
    ro.observe(canvas)
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('blur', releaseKeys)
    document.addEventListener('visibilitychange', onVisibility)
    canvas.addEventListener('pointerdown', onPointerDown)
    canvas.addEventListener('pointermove', onPointerMove)
    document.fonts?.ready.then(render)

    return () => {
      cancelAnimationFrame(s.raf)
      io.disconnect()
      ro.disconnect()
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', releaseKeys)
      document.removeEventListener('visibilitychange', onVisibility)
      canvas.removeEventListener('pointerdown', onPointerDown)
      canvas.removeEventListener('pointermove', onPointerMove)
      sound.close()
      soundRef.current = null
    }
  }, [])

  useEffect(() => {
    soundRef.current?.setEnabled(soundOn)
    try {
      localStorage.setItem(SOUND_KEY, soundOn ? 'on' : 'off')
    } catch {
      /* storage can be blocked */
    }
  }, [soundOn])

  const toggleSound = () => {
    soundRef.current?.unlock()
    setSoundOn((on) => !on)
  }

  const openBook = () => {
    setShareNote('')
    setBookOpen(true)
    apiRef.current?.setPaused(true)
  }
  const closeBook = useCallback(() => {
    setBookOpen(false)
    apiRef.current?.setPaused(false)
    bookButtonRef.current?.focus()
  }, [])
  const wear = (id) => {
    setOutfit(id)
    apiRef.current?.setOutfit(id)
    try {
      localStorage.setItem(OUTFIT_KEY, id)
    } catch {
      /* storage can be blocked */
    }
  }
  const share = async (frames) => {
    const result = await shareTime(frames, projects.length)
    setShareNote(result === 'copied' ? 'Copied to your clipboard.' : result === 'failed' ? 'Couldn’t share from this browser.' : '')
  }

  const hold = (key) => ({
    onPointerDown: (event) => {
      event.preventDefault()
      apiRef.current?.press(key, true)
      try {
        event.currentTarget.setPointerCapture(event.pointerId)
      } catch {
        /* capture is a nicety; the press already registered */
      }
    },
    onPointerUp: () => apiRef.current?.press(key, false),
    onPointerCancel: () => apiRef.current?.press(key, false),
    onContextMenu: (event) => event.preventDefault(),
  })

  const secret = toastId?.startsWith('secret:') ? SECRETS.find((item) => `secret:${item.id}` === toastId) : null
  const finish = toastId === 'finish' && run.phase === 'done'
  const toast = toastId && !secret && !finish ? projects.find((p) => p.id === toastId) : null
  // The outfit this moment unlocked, if any: a secret's own outfit, or a project-count milestone.
  const newOutfit = secret
    ? OUTFITS.find((item) => item.unlock?.secret === secret.id)
    : (toast || finish) && most === collected.length
      ? OUTFITS.find((item) => projectsNeeded(item) === collected.length)
      : null
  const outfitLine = newOutfit ? (
    <p className="dialog-meta dialog-unlock">
      New outfit: {newOutfit.name}.{' '}
      <button type="button" className="dialog-link" onClick={openBook}>
        Wear it from the book
      </button>
    </p>
  ) : null
  const stop = activeId && activeId !== 'contact' ? stops.find((s) => s.id === activeId) : null
  const allFound = collected.length === projects.length
  const allSecrets = secrets.length === SECRETS.length

  let dialog = null
  if (secret) {
    dialog = (
      <>
        <PixelIcon name={secret.icon} size={36} className="dialog-icon" />
        <div>
          <p className="dialog-kicker">
            Secret found · {secrets.length} of {SECRETS.length}
          </p>
          <h3>{secret.title}</h3>
          <p>{secret.text}</p>
          {outfitLine}
        </div>
      </>
    )
  } else if (finish) {
    dialog = (
      <>
        <PixelIcon name="trophy" size={36} className="dialog-icon" />
        <div>
          <p className="dialog-kicker">
            All {projects.length} projects{run.isBest ? ' · New best!' : ''}
          </p>
          <h3 className="dialog-time">{formatTime(run.frames)}</h3>
          <p>{run.isBest ? 'Your fastest run yet.' : `Your best is ${formatTime(best)}.`}</p>
          {outfitLine}
          <p className="dialog-meta">
            <button type="button" className="dialog-link" onClick={() => share(run.frames)}>
              Share this time
            </button>
            {shareNote ? ` · ${shareNote}` : ''}
          </p>
        </div>
      </>
    )
  } else if (toast) {
    dialog = (
      <>
        <PixelIcon name={toast.icon} size={36} className="dialog-icon" />
        <div>
          <p className="dialog-kicker">
            Found {collected.length} of {projects.length}
            {toast.status ? ` · ${toast.status}` : ''}
          </p>
          <h3>{toast.name}</h3>
          <p>{toast.about}</p>
          <p className="dialog-meta">
            {toast.stack.join(' · ')}
            {toast.href ? (
              <>
                {' · '}
                <a href={toast.href} target="_blank" rel="noreferrer">
                  Open site ↗
                </a>
              </>
            ) : null}
            {caseStudies[toast.id] ? (
              <>
                {' · '}
                <a href={casePath(toast.id)}>Case study →</a>
              </>
            ) : null}
          </p>
          {outfitLine}
        </div>
      </>
    )
  } else if (activeId === 'contact') {
    dialog = (
      <>
        <PixelIcon name="mail" size={36} className="dialog-icon" />
        <div>
          <p className="dialog-kicker">{allFound ? `You found all ${projects.length} projects` : 'End of the road, for now'}</p>
          <h3>Say hi</h3>
          <div className="dialog-links">
            {contactLinks.map((link) => (
              <a
                key={link.label}
                href={link.href}
                {...(link.href.startsWith('http') ? { target: '_blank', rel: 'noreferrer' } : {})}
              >
                <PixelIcon name={link.icon} size={16} />
                {link.label}
              </a>
            ))}
          </div>
          <p className="dialog-meta">
            {secrets.length} of {SECRETS.length} secrets found.{' '}
            {allSecrets ? 'All of them. Respect.' : 'Some are hiding in plain sight.'}
            {best ? ` Best run: ${formatTime(best)}.` : ''}{' '}
            <button type="button" className="dialog-link" onClick={openBook}>
              Open the book
            </button>
          </p>
        </div>
      </>
    )
  } else if (stop) {
    dialog = (
      <>
        <PixelIcon name={stop.kind === 'work' ? 'briefcase' : stop.icon} size={36} className="dialog-icon" />
        <div>
          <p className="dialog-kicker">
            {stop.period} · {stop.kind === 'work' ? stop.role : 'Mentoring'}
          </p>
          <h3>{stop.kind === 'work' ? stop.org : stop.name}</h3>
          <p>{stop.about}</p>
          {stop.href ? (
            <p className="dialog-meta">
              <a href={stop.href} target="_blank" rel="noreferrer">
                {stop.href.replace('https://', '')} ↗
              </a>
            </p>
          ) : null}
        </div>
      </>
    )
  }

  return (
    <section
      id="top"
      className={`game${isTouch ? ' has-touch' : ''}${started ? ' is-started' : ''}`}
      ref={wrapRef}
      aria-label="Career game. The same content is written out below."
    >
      <canvas ref={canvasRef} className="game-canvas" aria-hidden="true" />

      <div className="hud-top">
        <p className={`hud-name${started ? '' : ' is-hidden'}`}>Mohammad Nawfal</p>
        <div className="hud-right">
          <p
            className={`hud-score hud-timer${run.phase === 'running' || run.phase === 'done' ? '' : ' is-hidden'}${run.phase === 'done' ? ' is-done' : ''}`}
            title="Run time"
          >
            <PixelIcon name="clock" size={14} />
            <span ref={timerRef} />
          </p>
          {secrets.length ? (
            <p className="hud-score hud-secrets" title="Secrets found">
              <PixelIcon name="star" size={14} />
              {secrets.length}/{SECRETS.length}
            </p>
          ) : null}
          <p className="hud-score" title="Projects found">
            <PixelIcon name="tower" size={14} />
            {collected.length}/{projects.length}
          </p>
          {started ? (
            <button
              ref={bookButtonRef}
              type="button"
              className="hud-sound hud-book"
              onClick={openBook}
              aria-label="Open the collection book"
              title="Collection book"
            >
              <PixelIcon name="book" size={16} />
            </button>
          ) : null}
          <button
            type="button"
            className="hud-sound"
            onClick={toggleSound}
            aria-label={soundOn ? 'Mute sound effects' : 'Turn sound effects on'}
            title={soundOn ? 'Sound on' : 'Sound off'}
          >
            <PixelIcon name={soundOn ? 'sound' : 'mute'} size={16} />
          </button>
        </div>
      </div>

      {!started ? (
        <div className="title-card">
          <p className="title-ar" lang="ar" dir="rtl">
            محمد نوفل
          </p>
          <h1>Mohammad Nawfal</h1>
          <p className="title-sub">Product manager and software engineer from Mosul, Iraq.</p>
          <p className="title-how">
            Walk through my career from 2017 to now. Step up to a building to read about the job, and find the{' '}
            {projects.length} projects floating along the way. A few other things are hidden too.
          </p>
          <div className="title-actions">
            <button type="button" className="pixel-button" onClick={() => apiRef.current?.start()}>
              ▶ Start
            </button>
            <a className="title-skip" href="#read">
              Just read it ↓
            </a>
          </div>
          <p className="title-keys">{isTouch ? 'Use the buttons at the bottom to move and jump' : '← → to walk · ↑ or Space to jump'}</p>
        </div>
      ) : (
        <div className={`dialog${secret ? ' is-secret' : ''}`} aria-live="polite" key={toastId || activeId || 'hint'}>
          {dialog || (
            <p className="dialog-hint">
              {isTouch ? 'Walk right' : 'Walk right with →'} to move through the years. Jump with{' '}
              {isTouch ? 'the up button' : '↑ or Space'}.
            </p>
          )}
        </div>
      )}

      <div className="hud-bottom">
        <div className="timeline">
          {YEARS.map((year) => (
            <button
              key={year}
              type="button"
              style={{ left: `${(yearX(year) / WORLD_WIDTH) * 100}%` }}
              onClick={() => apiRef.current?.warp(yearX(year) - 24)}
              aria-label={`Jump to ${year}`}
            >
              {String(year).slice(2)}
            </button>
          ))}
          <button
            type="button"
            className="timeline-end"
            style={{ left: `${(CONTACT_X / WORLD_WIDTH) * 100}%` }}
            onClick={() => apiRef.current?.warp(CONTACT_X - 20)}
            aria-label="Jump to contact"
          >
            <PixelIcon name="flag" size={12} />
          </button>
          {started
            ? projects
                .filter((project) => !collected.includes(project.id))
                .map((project) => (
                  <span
                    key={project.id}
                    className="timeline-dot"
                    style={{ left: `${(project.x / WORLD_WIDTH) * 100}%` }}
                    aria-hidden="true"
                  />
                ))
            : null}
          <span className="timeline-marker" ref={markerRef} aria-hidden="true" />
        </div>
      </div>

      {bookOpen ? (
        <Book
          collected={collected}
          most={most}
          secrets={secrets}
          outfitId={outfit}
          best={best}
          run={run}
          shareNote={shareNote}
          onWear={wear}
          onNewRun={() => {
            apiRef.current?.newRun()
            closeBook()
          }}
          onGo={(x) => {
            apiRef.current?.warp(x)
            closeBook()
          }}
          onShare={share}
          onClose={closeBook}
        />
      ) : null}

      {isTouch ? (
        <div className="touch-pad">
          <div>
            <button type="button" aria-label="Walk left" {...hold('left')}>
              ◀
            </button>
            <button type="button" aria-label="Walk right" {...hold('right')}>
              ▶
            </button>
          </div>
          <button type="button" aria-label="Jump" className="touch-jump" {...hold('jump')}>
            ▲
          </button>
        </div>
      ) : null}
    </section>
  )
}
