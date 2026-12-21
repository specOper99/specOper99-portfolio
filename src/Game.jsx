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
import {
  BARRIERS,
  BRIDGE_TILE,
  CRANES,
  CRANE_TILE,
  RUBBLE,
  barrier,
  bridge,
  cityYear,
  crane,
  craneAlpha,
  farBuilding,
  lamp,
  minaretState,
  planter,
  rubble,
  ruin,
  scaffold,
  streetSpots,
} from './city.js'
import {
  clamp,
  disc,
  dome,
  drawCat,
  minaret,
  mix,
  mix3,
  palm,
  seeded,
  setMirrored,
  skyline,
  SKYLINE_WIDTH,
  text,
  textWidth,
} from './draw.js'
import { STRINGS, localStatus, localize } from './i18n.js'
import { cleanLook } from './look.js'
import { DEFAULT_OUTFIT, HAT_ROWS, OUTFITS, findOutfit, isUnlocked, outfitSprite, spriteKey } from './outfits.js'
import { ICONS, art } from './pixel.js'
import PixelIcon from './PixelIcon.jsx'
import Postcard from './Postcard.jsx'
import { cleanGhost, formatTime, ghostAt, recordGhost, shareTime } from './run.js'
import { SECRETS } from './secrets.js'
import { cleanSettings, loadJson, saveJson } from './settings.js'
import { casePath, outsideLinks } from './site.js'
import SiteControls, { ThemeButton } from './SiteControls.jsx'
import { createSound } from './sound.js'
import {
  ERRAND_REWARD,
  NOTES,
  TEA_FRAMES,
  TEA_PRICE,
  VEHICLES,
  awnings,
  cleanErrands,
  coins,
  drawAwning,
  drawCarried,
  drawCoin,
  drawLedge,
  drawPerson,
  drawStopSign,
  drawVehicle,
  errandIcon,
  people,
  personAction,
  roofs,
} from './street.js'
import { drawWeather } from './weather.js'

// ---------- Tuning (per 1/60 s step, in world pixels) ----------
const GRAVITY = 0.32
const JUMP_VELOCITY = -5.6
const AIR_JUMP_VELOCITY = -4.9
const DASH_SPEED = 5.2
const DASH_FRAMES = 11
const DASH_REST = 34 // frames before the next dash
const TEA_BOOST = 1.45
const LEDGE_FRAMES = 8 * 60
const LEDGE_MAX = 3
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
const solids = [...platforms, ...clouds, ...awnings, ...roofs]
const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a']
const DISCO = ['#ff6bd6', '#5ce1c6', '#ffd27a', '#8f7bea']

// Street furniture from 2022 on, kept clear of the buildings and the contact tower.
const BLOCKED = [...stops.map((stop) => [stop.x, stop.x + stop.building.w]), [CONTACT_X - 30, CONTACT_X + 40]]
const LAMPS = streetSpots(yearX(2022) + 40, CONTACT_X - 40, 140, 0, BLOCKED)
const PLANTERS = streetSpots(yearX(2024) + 30, CONTACT_X - 40, 180, 70, BLOCKED)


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
const LOOK_KEY = 'portfolio-look'
const SETTINGS_KEY = 'portfolio-settings'
const PURSE_KEY = 'portfolio-dinars'
const ERRANDS_KEY = 'portfolio-errands'
const GHOST_KEY = 'portfolio-ghost'

// Dinars: which ones were picked up, and how many are left to spend.
const loadPurse = () => {
  const saved = loadJson(PURSE_KEY)
  const got = Array.isArray(saved?.got) ? saved.got.filter((id) => coins[id]) : []
  return { got: [...new Set(got)], have: Number.isInteger(saved?.have) && saved.have >= 0 ? saved.have : got.length }
}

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

const drawContact = (ctx, sx, groundY, active, time, label) => {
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

export default function Game({ contactLinks, site }) {
  const { lang, theme } = site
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
  const [postcard, setPostcard] = useState(null) // what the open postcard shows, or null
  const postcardOpenerRef = useRef(null)
  const [shareNote, setShareNote] = useState('')
  const [look, setLook] = useState(() => cleanLook(loadJson(LOOK_KEY)))
  const [settings, setSettings] = useState(() => cleanSettings(loadJson(SETTINGS_KEY)))
  const [purse, setPurse] = useState(loadPurse)
  const [errands, setErrands] = useState(() => cleanErrands(loadJson(ERRANDS_KEY)))
  const [hasGhost, setHasGhost] = useState(() => Boolean(cleanGhost(loadJson(GHOST_KEY))))
  const t = STRINGS[lang]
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
      keys: { left: false, right: false, jump: false, jumpQueued: false, dashQueued: false },
      airJump: true,
      dash: { t: 0, ready: 0, fresh: true },
      echoes: [], // after-images of a dash
      ledges: [],
      rides: VEHICLES.map((v) => ({ ...v, x: v.from, vx: 0, wait: 0, rested: true })),
      ride: null,
      teaUntil: 0,
      purse: loadPurse(),
      errands: cleanErrands(loadJson(ERRANDS_KEY)),
      ghost: cleanGhost(loadJson(GHOST_KEY)),
      track: [],
      pet: null,
      trail: [],
      look: cleanLook(loadJson(LOOK_KEY)),
      settings: cleanSettings(loadJson(SETTINGS_KEY)),
      words: STRINGS.en, // set with the rest of the visitor's choices, in sync()
      light: false,
      stops,
      mirror: false,
      sky: 0,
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

    const hearts = (x = CAT_X, y = 0) => {
      for (let i = 0; i < 3; i += 1) {
        s.particles.push({
          x: x + 3 + i * 3,
          y: y - 13,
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
      popup(x, y - 12, s.words.pops.secret)
      if (OUTFITS.some((outfit) => outfit.unlock?.secret === id)) popup(x, y - 24, s.words.pops.outfit, '#5ce1c6')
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

    const pay = (amount) => {
      s.purse = { ...s.purse, have: s.purse.have + amount }
      saveJson(PURSE_KEY, s.purse)
      setPurse(s.purse)
    }
    const setErrand = (id, stage) => {
      s.errands = { ...s.errands, [id]: stage }
      saveJson(ERRANDS_KEY, cleanErrands(s.errands))
      setErrands(s.errands)
    }

    const talkTo = (id) => {
      const who = people.find((one) => one.id === id)
      const action = personAction(id, s.errands, s.purse.have)
      const say = (label, color) => popup(who.x, -34, label, color)
      const reward = (errand) => {
        setErrand(errand, 'done')
        pay(ERRAND_REWARD)
        say(s.words.pops.reward(ERRAND_REWARD))
        burst(who.x, -20, ['#ffd27a', '#5ce1c6', '#f3ead8'], 18, 1.8)
        sound.play('fanfare')
      }
      if (action === 'tea') {
        pay(-TEA_PRICE)
        s.teaUntil = s.time + TEA_FRAMES
        say(s.words.pops.tea, '#ff9f43')
        sound.play('tea')
      } else if (action === 'ask-notes') {
        setErrand('notes', 'asked')
        sound.play('ping')
      } else if (action === 'take-parcel') {
        setErrand('parcel', 'have')
        sound.play('collect')
      } else if (action === 'give-notes') reward('notes')
      else if (action === 'give-parcel') reward('parcel')
      else if (id === 'tea') say(s.words.pops.poor(TEA_PRICE))
      else return false
      return true
    }

    const nearestItem = () => {
      const x = s.player.x + PLAYER_W / 2
      let best = null
      for (const item of items) {
        if (!s.collected.has(item.id) && (!best || Math.abs(item.x - x) < Math.abs(best.x - x))) best = item
      }
      return best
    }

    // E: talk to whoever is here, or do what your job does.
    const act = () => {
      begin()
      const p = s.player
      if (s.activeId?.startsWith('person:') && talkTo(s.activeId.slice(7))) return
      if (s.settings.job === 'engineer') {
        // A plank ahead of you from the ground, or under your feet in the air.
        const feet = p.y + PLAYER_H
        const w = 30
        const ledge = p.onGround
          ? { x: p.x + PLAYER_W / 2 + p.face * 24 - w / 2, y: feet - 36 }
          : { x: p.x + PLAYER_W / 2 - w / 2, y: Math.min(-8, feet + 3) }
        s.ledges = [...s.ledges.slice(1 - LEDGE_MAX), { x: Math.round(ledge.x), y: Math.round(ledge.y), w, until: s.time + LEDGE_FRAMES }]
        sound.play('build')
        if (!reduceMotion) burst(ledge.x + w / 2, ledge.y, ['#ffcf4a', '#f3ead8'], 8, 0.9)
      } else {
        const next = nearestItem()
        const x = p.x + PLAYER_W / 2
        if (!next) popup(x, p.y - 8, s.words.pops.allFound)
        else {
          const ahead = next.x > x !== s.mirror // which way the arrow points on screen
          const away = s.words.pops.metres(Math.max(1, Math.round(Math.abs(next.x - x) / 10)))
          // The isolates keep the arrow on its own side of an Arabic distance.
          popup(x, p.y - 8, `\u2066${ahead ? `\u2068${away}\u2069 →` : `← \u2068${away}\u2069`}\u2069`, '#5ce1c6')
        }
        sound.play('ping')
      }
    }

    const switchJob = () => {
      const job = s.settings.job === 'engineer' ? 'pm' : 'engineer'
      setSettings((now) => ({ ...now, job }))
      popup(s.player.x + PLAYER_W / 2, s.player.y - 8, s.words.jobs[job], '#5ce1c6')
      sound.play('door')
    }

    // Rides leave once someone has stood on them for a moment, and come home when they're empty.
    const stepRides = () => {
      for (const v of s.rides) {
        const aboard = s.ride === v.id
        v.vx = 0
        if (!v.going) {
          if (!aboard) v.rested = true
          v.wait = aboard ? (v.rested ? Math.max(0, v.wait) + 1 : 0) : v.x === v.from ? 0 : Math.min(0, v.wait) - 1
          if (v.wait > 28 || v.wait < -200) {
            v.going = v.x === v.from ? 1 : -1
            v.wait = 0
          }
        }
        if (v.going) {
          const end = v.going > 0 ? v.to : v.from
          const move = Math.min(v.speed, Math.abs(end - v.x)) * v.going
          v.x += move
          v.vx = move
          if (v.x === end) {
            v.going = 0
            v.rested = false
          }
        }
        if (aboard) s.player.x += v.vx
      }
    }

    // The cat walks the path you took, a few steps behind, and sits when it catches up.
    const stepPet = () => {
      const p = s.player
      if (!s.settings.pet || !s.secrets.has('cat')) {
        s.pet = null
        return
      }
      const feet = p.y + PLAYER_H
      if (!s.pet || Math.abs(s.pet.x - p.x) > 400) {
        s.pet = { x: p.x - p.face * 14, y: p.onGround ? feet : 0, right: p.face > 0, ground: true, walking: false }
        s.trail = []
      }
      const last = s.trail[s.trail.length - 1] ?? s.pet
      if (Math.abs(last.x - p.x) > 0.1 || Math.abs(last.y - feet) > 0.1) s.trail.push({ x: p.x, y: feet, ground: p.onGround })
      const cat = s.pet
      const follow = Math.abs(p.x - cat.x) > 15 || !cat.ground || (p.onGround && Math.abs(cat.y - feet) > 2)
      cat.walking = follow && s.trail.length > 0
      let steps = follow ? (s.trail.length > 60 ? 3 : s.trail.length > 16 ? 2 : 1) : 0
      while (steps > 0 && s.trail.length) {
        const next = s.trail.shift()
        if (next.x !== cat.x) cat.right = next.x > cat.x
        cat.x = next.x
        cat.y = next.y
        cat.ground = next.ground
        steps -= 1
      }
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

      stepRides()
      if (s.ledges.length) s.ledges = s.ledges.filter((ledge) => ledge.until > s.time)

      const dir = (k.right ? 1 : 0) - (k.left ? 1 : 0)
      const top = s.time < s.teaUntil ? MAX_SPEED * TEA_BOOST : MAX_SPEED
      if (dir) {
        p.vx = clamp(p.vx + dir * ACCEL, -top, top)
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
      if (p.onGround) {
        s.coyote = 6
        s.airJump = true
        s.dash.fresh = true
      } else if (s.coyote > 0) s.coyote -= 1

      // Dash: a short burst straight ahead, once per jump.
      if (k.dashQueued) {
        k.dashQueued = false
        if (s.time >= s.dash.ready && s.dash.fresh) {
          s.dash = { t: DASH_FRAMES, ready: s.time + DASH_REST, fresh: false }
          sound.play('dash')
        }
      }

      // Speedrun: a fresh run's clock starts on the first step or jump.
      if (s.run.phase === 'armed' && s.started && (dir !== 0 || s.buffer > 0 || s.dash.t > 0)) {
        s.run = { phase: 'running', start: s.time }
        s.track = []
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
      } else if (s.buffer > 0 && !p.onGround && s.airJump) {
        // Second jump, in the air
        p.vy = AIR_JUMP_VELOCITY
        s.buffer = 0
        s.airJump = false
        s.squash = { kind: 'stretch', t: 8 }
        sound.play('jump2')
        if (!reduceMotion) burst(p.x + PLAYER_W / 2, p.y + PLAYER_H, ['#f3ead8', '#bcd0ff'], 9, 1)
      }
      if (!k.jump && p.vy < -2) p.vy = -2
      p.vy = Math.min(p.vy + GRAVITY, 7)
      if (s.dash.t > 0) {
        s.dash.t -= 1
        p.vx = p.face * (s.dash.t ? DASH_SPEED : top)
        p.vy = 0
        if (!reduceMotion && s.dash.t % 3 === 0) s.echoes.push({ x: p.x, y: p.y, face: p.face, life: 14 })
      }
      if (s.echoes.length) s.echoes = s.echoes.filter((echo) => (echo.life -= 1) > 0)

      p.x = clamp(p.x + p.vx, WORLD_START + 10, WORLD_WIDTH - PLAYER_W)
      const prevBottom = p.y + PLAYER_H
      const fall = p.vy
      const wasOnGround = p.onGround
      p.y += p.vy
      p.onGround = false
      s.ride = null
      if (p.vy >= 0) {
        const underfoot = s.ledges.length ? [...solids, ...s.ledges, ...s.rides] : [...solids, ...s.rides]
        for (const pl of underfoot) {
          const overX = p.x + PLAYER_W > pl.x + 1 && p.x < pl.x + pl.w - 1
          if (overX && prevBottom <= pl.y + 0.01 && p.y + PLAYER_H >= pl.y) {
            p.y = pl.y - PLAYER_H
            p.vy = 0
            p.onGround = true
            if (pl.speed) s.ride = pl.id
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

      stepPet()
      if (s.run.phase === 'running') recordGhost(s.track, s.time - s.run.start, p)

      // Dinars, up on the awnings, the roofs and over the rides
      for (const coin of coins) {
        if (Math.abs(pcx - coin.x) > 9 || Math.abs(pcy - coin.y) > 11 || s.purse.got.includes(coin.id)) continue
        s.purse = { got: [...s.purse.got, coin.id], have: s.purse.have + 1 }
        saveJson(PURSE_KEY, s.purse)
        setPurse(s.purse)
        burst(coin.x, coin.y, ['#ffd27a', '#fff3c4'], 6, 1)
        const all = s.purse.got.length === coins.length
        popup(coin.x, coin.y - 10, all ? s.words.pops.allCoins : `+1`)
        sound.play(all ? 'fanfare' : 'coin')
      }
      if (s.errands.notes === 'asked' && Math.abs(pcx - NOTES.x) < 11 && Math.abs(pcy - NOTES.y) < 13) {
        setErrand('notes', 'have')
        popup(NOTES.x, NOTES.y - 14, s.words.pops.notes)
        burst(NOTES.x, NOTES.y, ['#f3ead8', '#5a6fd6'], 12, 1.4)
        sound.play('secret')
      }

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
            popup(item.x, item.y - 12, s.words.pops.all(projects.length))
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
              popup(item.x, item.y - 24, s.words.pops.outfit, '#5ce1c6')
            }
          }
          if (finished && s.run.phase === 'running') {
            const frames = s.time - s.run.start
            const isBest = !s.best || frames < s.best
            s.run = { phase: 'done', frames }
            if (isBest) {
              if (s.ghost && s.settings.ghost) popup(p.x + PLAYER_W / 2, p.y - 30, s.words.pops.ghost, '#bcd0ff')
              s.best = frames
              s.ghost = cleanGhost(s.track)
              saveJson(GHOST_KEY, s.ghost)
              setHasGhost(Boolean(s.ghost))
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
      const byCat = !s.pet && Math.abs(pcx - (CAT_X + 6)) < 16 && p.onGround && Math.abs(p.vx) < 0.3 && p.y > -20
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
      if (s.ride) here = null
      else if (pcx > CONTACT_X - 34) here = 'contact'
      else {
        for (const stop of stops) {
          if (pcx > stop.x - 10 && pcx < stop.x + stop.building.w + 10) {
            here = stop.id
            break
          }
        }
        if (!here && p.y > -20) {
          const who = people.find((one) => Math.abs(pcx - one.x) < 18)
          if (who) here = `person:${who.id}`
        }
      }
      if (here !== s.activeId) {
        const building = here && !here.startsWith('person:')
        s.activeId = here
        setActiveId(here)
        if (building) sound.play('door')
        if (building && s.toastId) {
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
        const night = clamp(1 - s.sky * 1.35, 0, 1)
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
        markerRef.current.style.insetInlineStart = `${(clamp(pcx, 0, WORLD_WIDTH) / WORLD_WIDTH) * 100}%`
      }
    }

    const render = () => {
      const { scale, w: vw, h: vh } = s.view
      // Arabic reads right to left, so the whole street is mirrored and you walk the other way.
      if (s.mirror) ctx.setTransform(-scale, 0, 0, scale, vw * scale, 0)
      else ctx.setTransform(scale, 0, 0, scale, 0, 0)
      setMirrored(s.mirror)
      ctx.imageSmoothingEnabled = false
      const cam = Math.round(s.cam)
      const groundY = Math.round(vh - Math.max(40, vh * 0.16))
      s.groundY = groundY
      // t is how far night has turned to sunrise: with the story, or fixed by the visitor.
      const story = clamp(s.cam / Math.max(1, WORLD_WIDTH - vw), 0, 1)
      // noon is how far sunrise has turned to midday. In the light theme the story runs from sunrise to midday instead.
      const t = { night: 0.04, sunrise: 0.86, day: 1 }[s.settings.time] ?? (s.light ? 0.86 : story)
      const noon = { night: 0, sunrise: 0, day: 1 }[s.settings.time] ?? (s.light ? clamp(0.45 + story * 0.8, 0, 1) : 0)
      const tone = (night, sunrise, midday) => mix3(night, sunrise, midday, t, noon)
      s.sky = t
      const disco = s.party && s.time < s.partyUntil

      // Sky: night in 2017, sunrise by 2026.
      const sky = ctx.createLinearGradient(0, 0, 0, groundY)
      sky.addColorStop(0, tone('#0a0d2a', '#3b4f99', '#3f8fd6'))
      sky.addColorStop(1, tone('#2a2356', '#ffad6b', '#cfeaf5'))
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
        const low = groundY - 6 - rise * 80
        const sunY = low + (46 - low) * noon
        const sunX = vw * 0.82
        ctx.globalAlpha = 0.16
        disc(ctx, sunX, sunY, 24, '#ffd27a')
        ctx.globalAlpha = 1
        disc(ctx, sunX, sunY, 13, '#ffd27a')
      }

      // Birds
      ctx.fillStyle = mix('#05040f', '#3a2440', t)
      for (const bird of s.birds) drawBird(ctx, bird.x, bird.y, Math.floor((s.time + bird.phase) / 9) % 2 === 0)

      // Far city: in ruins after 2017, rebuilt a block at a time as the years go by.
      const year = cityYear(cam, vw)
      const far = tone('#1b1940', '#6a4f78', '#7d95b8')
      const farScaf = tone('#363170', '#8f6f88', '#9aabc6')
      const farHole = tone('#0c0a22', '#4a3654', '#5f7699')
      ctx.fillStyle = far
      const farOffset = -((cam * 0.15) % SKYLINE_WIDTH)
      for (let tile = farOffset - SKYLINE_WIDTH; tile < vw; tile += SKYLINE_WIDTH) {
        for (const b of skyline) {
          const bx = Math.round(tile + b.x)
          if (bx > vw || bx + b.w < 0) continue
          const { grow, h } = farBuilding(b, year)
          ctx.fillStyle = far
          ctx.fillRect(bx, groundY - 12 - h, b.w, h + 12)
          if (grow === 0) ruin(ctx, bx, groundY - 12 - h, b, far, farHole)
          else if (grow < 1) scaffold(ctx, bx, groundY - 12 - h, b.w, groundY - 12 - b.h, farScaf)
          else {
            if (b.dome) dome(ctx, bx + b.w / 2, groundY - 12 - b.h, Math.round(b.w / 3), far)
            if (b.mast) ctx.fillRect(bx + 3, groundY - 20 - b.h, 1, 8)
          }
        }
      }
      // Far windows twinkle a little at night, in the buildings that are finished.
      if (t < 0.7) {
        ctx.fillStyle = `rgba(255,210,122,${0.5 * (1 - t / 0.7)})`
        for (let tile = farOffset - SKYLINE_WIDTH; tile < vw; tile += SKYLINE_WIDTH) {
          skyline.forEach((b, i) => {
            if (i % 3 || farBuilding(b, year).grow < 1) return
            const bx = Math.round(tile + b.x)
            if (bx > vw || bx + b.w < 0) return
            ctx.fillRect(bx + 3, groundY - 6 - b.h + 6, 1, 1)
            if (b.h > 24) ctx.fillRect(bx + b.w - 5, groundY - b.h + 10, 1, 1)
          })
        }
      }

      // Cranes over the sites being rebuilt
      const craneColor = tone('#3a3262', '#9a6476', '#b98a4e')
      const craneOffset = -((cam * 0.25) % CRANE_TILE)
      for (let tile = craneOffset - CRANE_TILE; tile < vw + 60; tile += CRANE_TILE) {
        for (const c of CRANES) {
          const alpha = craneAlpha(c, year)
          const cx = Math.round(tile + c.x)
          if (alpha <= 0 || cx > vw + 60 || cx < -60) continue
          ctx.globalAlpha = alpha
          crane(ctx, cx, groundY - 10, c, craneColor, reduceMotion ? 0 : s.time, t < 0.7)
          ctx.globalAlpha = 1
        }
      }

      // Mid layer: the minaret and mosque domes, rebuilt from late 2022 and whole again by 2025.
      const mid = tone('#2b2752', '#8b5e6c', '#a98a72')
      const band = tone('#3a3566', '#b07a74', '#cfae8c')
      const hadba = minaretState(year)
      s.minaretTop = groundY - 8 - 15 - hadba.rows - (hadba.whole ? 10 : 0)
      for (const mx of minaretXs(cam, vw)) {
        ctx.fillStyle = mid
        minaret(ctx, mx, groundY - 8, mid, band, hadba, tone('#4a4478', '#c4927c', '#d3b48e'))
      }

      // Tigris, with a boat drifting along
      ctx.fillStyle = tone('#151b40', '#c9867a', '#4f9cc4')
      ctx.fillRect(0, groundY - 9, vw, 9)
      ctx.fillStyle = tone('#2a3570', '#ffd0a0', '#a9dcec')
      for (let i = 0; i < 26; i += 1) {
        const rx = (((i * 53 - cam * 0.5 + s.time * (reduceMotion ? 0 : 0.15)) % vw) + vw) % vw
        ctx.fillRect(Math.round(rx), groundY - 7 + (i % 3) * 2, 4 + (i % 3) * 2, 1)
      }
      // A bridge over the river: broken at first, patched in late 2019, then lit.
      const bridgeOffset = -((cam * 0.5) % BRIDGE_TILE)
      for (let bx = bridgeOffset - BRIDGE_TILE + 520; bx < vw + 20; bx += BRIDGE_TILE) {
        if (bx + 170 < 0) continue
        bridge(ctx, bx, groundY, year, tone('#4a4380', '#b07c80', '#a8927e'), t < 0.75)
      }
      const loop = vw + 300
      const boatX = ((((500 - cam * 0.5 + s.time * (reduceMotion ? 0 : 0.1)) % loop) + loop) % loop) - 150
      drawBoat(ctx, boatX, groundY - 6, tone('#120f26', '#4a3048', '#5a3f38'), t < 0.6)

      // Palms along the bank
      const palmColor = tone('#151233', '#4a3048', '#3f6b46')
      const palmOffset = -((cam * 0.6) % 300)
      for (let px = palmOffset - 300; px < vw + 30; px += 300) {
        const sway = reduceMotion ? 0 : Math.sin(s.time * 0.03 + px) * 1.2
        palm(ctx, px + 40, groundY - 2, palmColor, sway)
        palm(ctx, px + 190, groundY - 2, palmColor, -sway)
      }

      const boat = s.rides[0]
      if (boat.x - cam > -50 && boat.x - cam < vw + 30) drawVehicle(ctx, boat, boat.x - cam, groundY, s.time)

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

      // Street life: rubble in 2017, barriers while work goes on, then lamps and flower boxes.
      const onScreen = (x) => x - cam > -30 && x - cam < vw + 30
      for (const [i, x] of RUBBLE.entries()) if (onScreen(x)) rubble(ctx, x - cam, groundY, i * 11 + 3)
      for (const x of BARRIERS) if (onScreen(x)) barrier(ctx, x - cam, groundY, s.time, t < 0.75)
      const glow = clamp((0.85 - t) / 0.3, 0, 1)
      for (const x of LAMPS) if (onScreen(x)) lamp(ctx, x - cam, groundY, glow)
      for (const [i, x] of PLANTERS.entries()) if (onScreen(x)) planter(ctx, x - cam, groundY, i)

      // Buildings
      for (const stop of s.stops) {
        const sx = stop.x - cam
        if (sx > vw + 20 || sx + stop.building.w < -20) continue
        drawBuilding(ctx, stop, sx, groundY, s.activeId === stop.id, s.time, disco)
      }
      if (CONTACT_X - cam < vw + 40) drawContact(ctx, CONTACT_X - cam, groundY, s.activeId === 'contact', s.time, s.words.sayHi)
      if (DESK_X - cam > -80 && DESK_X - cam < vw) drawDesk(ctx, DESK_X - cam, groundY, s.time)
      if (18 - cam > -20 && 18 - cam < vw) drawSignpost(ctx, 18 - cam, groundY)
      if (!s.pet && CAT_X - cam > -20 && CAT_X - cam < vw + 20) drawCat(ctx, CAT_X - cam, groundY, s.time, { coat: s.settings.coat })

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
      for (const a of awnings) if (a.x - cam < vw && a.x + a.w - cam > 0) drawAwning(ctx, a.x - cam, groundY, a)
      for (const ledge of s.ledges) drawLedge(ctx, ledge.x - cam, groundY, ledge, ledge.until - s.time)
      for (const v of VEHICLES) {
        for (const x of [v.from - 8, v.to + v.w + 8]) if (onScreen(x)) drawStopSign(ctx, x - cam, groundY)
      }
      const bus = s.rides[1]
      if (bus.x - cam > -60 && bus.x - cam < vw + 10) drawVehicle(ctx, bus, bus.x - cam, groundY, s.time, s.words.busLabel)
      for (const who of people) {
        if (!onScreen(who.x)) continue
        drawPerson(ctx, who, who.x - cam, groundY, {
          faceLeft: s.player.x < who.x,
          time: reduceMotion ? 0 : s.time,
          bubble: who.id !== 'tea' && personAction(who.id, s.errands, 0) !== null,
        })
      }
      for (const coin of coins) {
        if (onScreen(coin.x) && !s.purse.got.includes(coin.id)) drawCoin(ctx, coin.x - cam, groundY + coin.y, reduceMotion ? 0 : s.time)
      }
      if (s.errands.notes === 'asked' && onScreen(NOTES.x)) {
        drawCarried(ctx, NOTES.x - cam, groundY + NOTES.y - 6 + (reduceMotion ? 0 : Math.round(Math.sin(s.time * 0.06) * 2)), 'notes')
      }
      for (const cloud of clouds) {
        if (cloud.x - cam > vw || cloud.x + cloud.w - cam < 0) continue
        drawCloud(ctx, cloud.x - cam, groundY + cloud.y, cloud.w, 0.55)
      }
      if (!s.secrets.has('kleicha') && KLEICHA.x - cam > -20 && KLEICHA.x - cam < vw + 20) {
        const bob = reduceMotion ? 0 : Math.round(Math.sin(s.time * 0.05) * 1.5)
        ctx.drawImage(art('icon-kleicha', ICONS.kleicha), Math.round(KLEICHA.x - cam - 6), groundY + KLEICHA.y - 6 + bob)
      }

      drawWeather(ctx, s.settings.weather, { vw, vh, groundY, cam, time: s.time, still: reduceMotion })

      // The product manager can see where every project is: a beam of light over each one.
      if (s.settings.job === 'pm') {
        for (const item of items) {
          if (s.collected.has(item.id) || !onScreen(item.x)) continue
          ctx.fillStyle = 'rgba(92,225,198,0.10)'
          ctx.fillRect(Math.round(item.x - cam - 8), 0, 16, groundY)
          ctx.fillStyle = 'rgba(92,225,198,0.16)'
          ctx.fillRect(Math.round(item.x - cam - 3), 0, 6, groundY)
        }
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
      const img = art(`player-${spriteKey(s.outfit, key, s.look)}`, outfitSprite(s.outfit, key, s.look))
      let w = PLAYER_W
      let h = PLAYER_H
      if (s.squash.t > 0 && !reduceMotion) {
        if (s.squash.kind === 'squash') [w, h] = [12, 11]
        else [w, h] = [8, 16]
      }
      const px = Math.round(p.x - cam - (w - PLAYER_W) / 2)
      const py = Math.round(groundY + p.y + (PLAYER_H - h))
      const faint = (at, alpha, frameKey) => {
        const x = Math.round(at.x - cam)
        ctx.save()
        ctx.globalAlpha = alpha
        if (at.face < 0) {
          ctx.translate(x * 2 + PLAYER_W, 0)
          ctx.scale(-1, 1)
        }
        ctx.drawImage(art(`player-${spriteKey(s.outfit, frameKey, s.look)}`, outfitSprite(s.outfit, frameKey, s.look)), x, Math.round(groundY + at.y - HAT_ROWS))
        ctx.restore()
      }
      // Your best run, running beside you
      if (s.run.phase === 'running' && s.ghost && s.settings.ghost) {
        const ghost = ghostAt(s.ghost, s.time - s.run.start)
        if (ghost) faint(ghost, 0.38, ghost.moving && Math.floor(s.time / 6) % 2 ? 'walk' : 'idle')
      }
      for (const echo of s.echoes) faint(echo, echo.life / 40, 'walk')
      if (s.pet) {
        drawCat(ctx, s.pet.x - cam - 1, groundY + s.pet.y, s.time, { coat: s.settings.coat, walking: s.pet.walking, right: s.pet.right })
      }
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

      const carrying = errandIcon(s.errands)
      if (carrying) drawCarried(ctx, p.x + PLAYER_W / 2 - cam, py - lift - 11, carrying)
      // Chai left, as a little bar underfoot
      if (s.time < s.teaUntil) {
        ctx.fillStyle = '#120f22'
        ctx.fillRect(px - 2, py + h + 2, 14, 3)
        ctx.fillStyle = '#ff9f43'
        ctx.fillRect(px - 1, py + h + 3, Math.ceil((12 * (s.teaUntil - s.time)) / TEA_FRAMES), 1)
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

      setMirrored(false)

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

    // Which way in the world a key or button on this side of the screen goes.
    const side = (onScreenLeft) => (onScreenLeft !== s.mirror ? 'left' : 'right')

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
      if (key === 'ArrowLeft' || key === 'a' || key === 'A') s.keys[side(true)] = down
      else if (key === 'ArrowRight' || key === 'd' || key === 'D') s.keys[side(false)] = down
      else if (key === 'ArrowUp' || key === ' ' || key === 'w' || key === 'W') {
        if (down && !event.repeat) s.keys.jumpQueued = true
        s.keys.jump = down
      } else if (key === 'Shift' || key === 'x' || key === 'X') {
        if (!s.started) return // Shift+Tab on the title card isn't a dash
        if (down && !event.repeat) s.keys.dashQueued = true
      } else if (key === 'e' || key === 'E') {
        if (down && !event.repeat) act()
      } else if (key === 'q' || key === 'Q') {
        if (down && !event.repeat) switchJob()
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
        x: (s.mirror ? rect.right - event.clientX : event.clientX - rect.left) * (s.view.w / rect.width),
        y: ((event.clientY - rect.top) / rect.height) * s.view.h,
      }
    }
    const minaretAt = ({ x, y }) => {
      const baseY = s.groundY - 8
      const top = s.minaretTop ?? baseY - 88
      return minaretXs(Math.round(s.cam), s.view.w).find((mx) => x > mx - 9 && x < mx + 14 && y > top - 3 && y < baseY - 12)
    }
    const playerAt = ({ x, y }) => {
      const px = s.player.x - Math.round(s.cam)
      const py = s.groundY + s.player.y
      return x > px - 5 && x < px + PLAYER_W + 5 && y > py - 5 && y < py + PLAYER_H + 5
    }
    const petAt = ({ x, y }) => {
      if (!s.pet) return false
      const cx = s.pet.x - Math.round(s.cam)
      const cy = s.groundY + s.pet.y
      return x > cx - 4 && x < cx + 15 && y > cy - 15 && y < cy + 3
    }
    const onPointerDown = (event) => {
      sound.unlock()
      const point = toView(event)
      if (petAt(point)) {
        if (!reduceMotion) hearts(s.pet.x, s.pet.y)
        if (s.settings.petName.trim()) popup(s.pet.x + 6, s.pet.y - 16, s.settings.petName.trim(), '#ff8fa3')
        sound.play('meow')
        return
      }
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
      canvas.style.cursor = minaretAt(point) !== undefined || playerAt(point) || petAt(point) ? 'pointer' : ''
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
        } else if (key === 'dash') {
          if (down) s.keys.dashQueued = true
        } else if (key === 'use') {
          if (down) act()
        } else {
          s.keys[side(key === 'left')] = down
        }
        if (down) begin()
      },
      warp,
      setPaused: (on) => {
        s.paused = on
        if (on) releaseKeys()
      },
      act,
      switchJob,
      // Everything the visitor can choose, copied from React whenever it changes.
      sync: ({ outfit: id, look: face, settings: chosen, lang: tongue, theme: mode }) => {
        s.light = mode === 'light'
        s.outfit = id
        s.look = face
        s.settings = chosen
        s.words = STRINGS[tongue]
        s.stops = stops.map((stop) => localize(stop, stop.kind === 'work' ? 'work' : 'mentoring', tongue))
        s.mirror = STRINGS[tongue].dir === 'rtl'
        releaseKeys()
        if (!s.raf) render()
      },
      // Clears found projects (not secrets or outfits) and arms the clock at the start of the street.
      newRun: () => {
        s.collected.clear()
        save(STORAGE_KEY, s.collected)
        setCollected([])
        s.run = { phase: 'armed' }
        setRun({ phase: 'armed' })
        s.reachedEnd = false
        s.ledges = []
        s.teaUntil = 0
        s.ride = null
        for (const v of s.rides) Object.assign(v, { x: v.from, vx: 0, wait: 0, going: 0, rested: true })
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

  // Hand choices to the game loop, and remember them.
  useEffect(() => {
    apiRef.current?.sync({ outfit, look, settings, lang, theme })
    saveJson(LOOK_KEY, look)
    saveJson(SETTINGS_KEY, settings)
  }, [outfit, look, settings, lang, theme])
  const choose = (change) => setSettings((now) => ({ ...now, ...change }))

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
  // Works from a dialog or the book. `frames` is the time to print on it, if there is one.
  const openPostcard = (event, frames) => {
    postcardOpenerRef.current = event.currentTarget
    setBookOpen(false)
    setPostcard({
      lang,
      outfit,
      look,
      coat: settings.coat,
      found: collected.length,
      total: projects.length,
      secrets: secrets.length,
      totalSecrets: SECRETS.length,
      foundSecrets: secrets,
      frames,
    })
    apiRef.current?.setPaused(true)
  }
  const closePostcard = useCallback(() => {
    setPostcard(null)
    apiRef.current?.setPaused(false)
    const opener = postcardOpenerRef.current
    ;(opener?.isConnected ? opener : bookButtonRef.current)?.focus({ preventScroll: true })
  }, [])
  const wear = (id) => {
    setOutfit(id)
    try {
      localStorage.setItem(OUTFIT_KEY, id)
    } catch {
      /* storage can be blocked */
    }
  }
  const share = async (frames) => {
    const result = await shareTime(frames, projects.length, lang)
    setShareNote(result === 'copied' ? t.copied : result === 'failed' ? t.cantShare : '')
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

  const secret = toastId?.startsWith('secret:') ? localize(SECRETS.find((item) => `secret:${item.id}` === toastId), 'secrets', lang) : null
  const finish = toastId === 'finish' && run.phase === 'done'
  const toast = toastId && !secret && !finish ? localize(projects.find((p) => p.id === toastId), 'projects', lang) : null
  // The outfit this moment unlocked, if any: a secret's own outfit, or a project-count milestone.
  const newOutfit = secret
    ? OUTFITS.find((item) => item.unlock?.secret === secret.id)
    : (toast || finish) && most === collected.length
      ? OUTFITS.find((item) => projectsNeeded(item) === collected.length)
      : null
  const outfitLine = newOutfit ? (
    <p className="dialog-meta dialog-unlock">
      {t.newOutfit(localize(newOutfit, 'outfits', lang).name)}{' '}
      <button type="button" className="dialog-link" onClick={openBook}>
        {t.wearIt}
      </button>
    </p>
  ) : null
  const rawStop = activeId && activeId !== 'contact' ? stops.find((s) => s.id === activeId) : null
  const stop = rawStop ? localize(rawStop, rawStop.kind === 'work' ? 'work' : 'mentoring', lang) : null
  const personId = activeId?.startsWith('person:') ? activeId.slice(7) : null
  const allFound = collected.length === projects.length
  const allSecrets = secrets.length === SECRETS.length

  let dialog = null
  if (secret) {
    dialog = (
      <>
        <PixelIcon name={secret.icon} size={36} className="dialog-icon" />
        <div>
          <p className="dialog-kicker">
            {t.secretKicker(secrets.length, SECRETS.length)}
          </p>
          <h3>{secret.title}</h3>
          <p>{secret.text}</p>
          {secret.id === 'cat' && !settings.pet ? (
            <p className="dialog-meta dialog-unlock">
              {t.newFriend}{' '}
              <button type="button" className="dialog-link" onClick={() => choose({ pet: true })}>
                {t.askCat}
              </button>
            </p>
          ) : null}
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
            {t.allProjects(projects.length)}
            {run.isBest ? ` · ${t.newBest}` : ''}
          </p>
          <h3 className="dialog-time">{formatTime(run.frames)}</h3>
          <p>{run.isBest ? t.fastest : t.yourBest(formatTime(best))}</p>
          {outfitLine}
          <button type="button" className="dialog-button" onClick={(event) => openPostcard(event, run.frames)}>
            {t.getPostcard}
          </button>
          <p className="dialog-meta">
            <button type="button" className="dialog-link" onClick={() => share(run.frames)}>
              {t.shareTimeOnly}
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
            {t.foundKicker(collected.length, projects.length)}
            {toast.status ? ` · ${localStatus(toast.status, lang)}` : ''}
          </p>
          <h3>{toast.name}</h3>
          <p>{toast.about}</p>
          <p className="dialog-meta">
            {toast.stack.join(' · ')}
            {outsideLinks(toast).map((link) => (
              <span key={link.href}>
                {' · '}
                <a href={link.href} target="_blank" rel="noreferrer">
                  {link.label === 'Open site' ? t.openSite : link.label} ↗
                </a>
              </span>
            ))}
            {caseStudies[toast.id] ? (
              <>
                {' · '}
                <a href={casePath(toast.id, lang)}>{t.caseStudy}</a>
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
          <p className="dialog-kicker">{allFound ? t.foundAll(projects.length) : t.endOfRoad}</p>
          <h3>{t.sayHi}</h3>
          <div className="dialog-links">
            {contactLinks.map((link) => (
              <a
                key={link.label}
                href={link.href}
                {...(link.href.startsWith('http') ? { target: '_blank', rel: 'noreferrer' } : {})}
              >
                <PixelIcon name={link.icon} size={16} />
                {t.contact[link.label] ?? link.label}
              </a>
            ))}
          </div>
          <button type="button" className="dialog-button" onClick={(event) => openPostcard(event, best)}>
            {t.getPostcard}
          </button>
          <p className="dialog-meta">
            {t.secretsCount(secrets.length, SECRETS.length)} {allSecrets ? t.allSecrets : t.someSecrets}
            {best ? ` ${t.bestRun(formatTime(best))}` : ''}{' '}
            <button type="button" className="dialog-link" onClick={openBook}>
              {t.openTheBook}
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
            {stop.period} · {stop.kind === 'work' ? stop.role : t.mentoring}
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
  } else if (personId) {
    const words = t.people[personId]
    const action = personAction(personId, errands, purse.have)
    const stage = personId === 'pharmacist' || personId === 'colleague' ? errands.parcel : personId === 'student' ? errands.notes : null
    const line = personId === 'tea' && !action ? words.poor : (stage && words[stage]) || words.text
    dialog = (
      <>
        <PixelIcon name={personId === 'tea' ? 'tea' : personId === 'grandma' ? 'kleicha' : 'bubble'} size={36} className="dialog-icon" />
        <div>
          <p className="dialog-kicker">
            {words.name}
            {personId === 'tea' ? ` · ${t.dinars}: ${purse.have}` : ''}
          </p>
          <p>{line}</p>
          {action ? (
            <button type="button" className="dialog-button" onClick={() => apiRef.current?.act()}>
              {t.actions[action]}
              {isTouch ? '' : ' (E)'}
            </button>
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
      aria-label={t.gameLabel}
      lang={lang}
      dir={t.dir}
    >
      <canvas ref={canvasRef} className="game-canvas" aria-hidden="true" />

      <div className="hud-top">
        <p className={`hud-name${started ? '' : ' is-hidden'}`}>{t.name}</p>
        <div className="hud-right">
          <p
            className={`hud-score hud-timer${run.phase === 'running' || run.phase === 'done' ? '' : ' is-hidden'}${run.phase === 'done' ? ' is-done' : ''}`}
            title={t.runTime}
          >
            <PixelIcon name="clock" size={14} />
            <span ref={timerRef} />
          </p>
          {secrets.length ? (
            <p className="hud-score hud-secrets" title={t.secretsFound}>
              <PixelIcon name="star" size={14} />
              {secrets.length}/{SECRETS.length}
            </p>
          ) : null}
          <p className="hud-score" title={t.projectsFound}>
            <PixelIcon name="tower" size={14} />
            {collected.length}/{projects.length}
          </p>
          {purse.got.length ? (
            <p className="hud-score hud-coins" title={t.dinars}>
              <PixelIcon name="coin" size={14} />
              {purse.have}
            </p>
          ) : null}
          {started ? (
            <button
              type="button"
              className="hud-sound hud-job"
              onClick={() => apiRef.current?.switchJob()}
              aria-label={t.jobSwitch(t.jobs[settings.job])}
              title={t.jobs[settings.job]}
            >
              <PixelIcon name={settings.job === 'engineer' ? 'hammer' : 'board'} size={16} />
            </button>
          ) : null}
          {started ? (
            <button
              ref={bookButtonRef}
              type="button"
              className="hud-sound hud-book"
              onClick={openBook}
              aria-label={t.openBook}
              title={t.book}
            >
              <PixelIcon name="book" size={16} />
            </button>
          ) : null}
          <ThemeButton site={site} className="hud-sound hud-theme" />
          <button
            type="button"
            className="hud-sound"
            onClick={toggleSound}
            aria-label={soundOn ? t.mute : t.unmute}
            title={soundOn ? t.soundOn : t.soundOff}
          >
            <PixelIcon name={soundOn ? 'sound' : 'mute'} size={16} />
          </button>
        </div>
      </div>

      {!started ? (
        <div className="title-card">
          {lang === 'en' ? (
            <p className="title-ar" lang="ar" dir="rtl">
              محمد نوفل
            </p>
          ) : null}
          <h1>{t.name}</h1>
          <p className="title-sub">{t.subtitle}</p>
          <p className="title-how">
            {t.intro(projects.length)}
          </p>
          <div className="title-actions">
            <button type="button" className="pixel-button" onClick={() => apiRef.current?.start()}>
              <span className="flip">▶</span> {t.start}
            </button>
            <a className="title-skip" href="#read">
              {t.justRead}
            </a>
            <SiteControls site={site} />
          </div>
          <p className="title-keys">{isTouch ? t.keysTouch : t.keys}</p>
        </div>
      ) : (
        <div className={`dialog${secret ? ' is-secret' : ''}`} aria-live="polite" key={toastId || activeId || 'hint'}>
          {dialog || (
            <p className="dialog-hint">{isTouch ? t.hintTouch : t.hintKeys}</p>
          )}
        </div>
      )}

      <div className="hud-bottom">
        <div className="timeline">
          {YEARS.map((year) => (
            <button
              key={year}
              type="button"
              style={{ insetInlineStart: `${(yearX(year) / WORLD_WIDTH) * 100}%` }}
              onClick={() => apiRef.current?.warp(yearX(year) - 24)}
              aria-label={t.jumpToYear(year)}
            >
              {String(year).slice(2)}
            </button>
          ))}
          <button
            type="button"
            className="timeline-end"
            style={{ insetInlineStart: `${(CONTACT_X / WORLD_WIDTH) * 100}%` }}
            onClick={() => apiRef.current?.warp(CONTACT_X - 20)}
            aria-label={t.jumpToContact}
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
                    style={{ insetInlineStart: `${(project.x / WORLD_WIDTH) * 100}%` }}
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
          t={t}
          site={site}
          look={look}
          settings={settings}
          purse={purse}
          hasGhost={hasGhost}
          onLook={setLook}
          onChoose={choose}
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
          onPostcard={(event) => openPostcard(event, best)}
          onClose={closeBook}
        />
      ) : null}

      {postcard ? <Postcard details={postcard} t={t} onClose={closePostcard} /> : null}

      {isTouch ? (
        <div className="touch-pad" dir="ltr">
          <div>
            <button type="button" aria-label={t.walkLeft} {...hold('left')}>
              ◀
            </button>
            <button type="button" aria-label={t.walkRight} {...hold('right')}>
              ▶
            </button>
          </div>
          <div>
            <button type="button" aria-label={t.jobUse[settings.job]} className="touch-small" {...hold('use')}>
              <PixelIcon name={settings.job === 'engineer' ? 'hammer' : 'board'} size={22} />
            </button>
            <button type="button" aria-label={t.dash} className="touch-small" {...hold('dash')}>
              »
            </button>
            <button type="button" aria-label={t.jump} className="touch-jump" {...hold('jump')}>
              ▲
            </button>
          </div>
        </div>
      ) : null}
    </section>
  )
}
