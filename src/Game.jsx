import { useEffect, useRef, useState } from 'react'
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
import { ICONS, SPRITES, art } from './pixel.js'
import PixelIcon from './PixelIcon.jsx'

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

const items = projects.map((project) => {
  const top = project.perch[project.perch.length - 1]
  return { id: project.id, icon: project.icon, x: project.x, y: top.y - 16 }
})

const loadCollected = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]')
    return Array.isArray(saved) ? saved.filter((id) => projects.some((p) => p.id === id)) : []
  } catch {
    return []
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

const drawBuilding = (ctx, stop, sx, groundY, active, time) => {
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
        ctx.fillStyle = lit ? '#ffd27a' : '#1e3440'
        ctx.fillRect(wx, wy, 5, 5)
      }
    }
  } else {
    for (let wx = x + 6; wx < x + w - 8; wx += 10) {
      for (let wy = top + 8; wy < doorTop - 12; wy += 11) {
        const lit = active || rand() < 0.4
        ctx.fillStyle = lit ? '#ffd27a' : 'rgba(10,8,30,0.55)'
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

// ---------- Component ----------

export default function Game({ contactLinks }) {
  const wrapRef = useRef(null)
  const canvasRef = useRef(null)
  const markerRef = useRef(null)
  const apiRef = useRef(null)
  const [started, setStarted] = useState(false)
  const [activeId, setActiveId] = useState(null)
  const [toastId, setToastId] = useState(null)
  const [collected, setCollected] = useState(loadCollected)
  const [isTouch] = useState(() => typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches)

  useEffect(() => {
    const wrap = wrapRef.current
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const groundTile = makeGroundTile()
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
      particles: [],
      stars: [],
      view: { scale: 3, w: 400, h: 260 },
      inView: false,
      visible: false,
      raf: 0,
      last: 0,
      acc: 0,
    }

    const begin = () => {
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

    const resize = () => {
      const rect = wrap.getBoundingClientRect()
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

      if (s.buffer > 0 && s.coyote > 0) {
        p.vy = JUMP_VELOCITY
        s.buffer = 0
        s.coyote = 0
        p.onGround = false
        if (!reduceMotion) burst(p.x + PLAYER_W / 2, p.y + PLAYER_H, ['#c9935a', '#a8774e'], 6, 0.8)
      }
      if (!k.jump && p.vy < -2) p.vy = -2
      p.vy = Math.min(p.vy + GRAVITY, 7)

      p.x = clamp(p.x + p.vx, 0, WORLD_WIDTH - PLAYER_W)
      const prevBottom = p.y + PLAYER_H
      p.y += p.vy
      p.onGround = false
      if (p.vy >= 0) {
        for (const pl of platforms) {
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
      p.anim += Math.abs(p.vx) * 0.09

      // Collect projects
      const pcx = p.x + PLAYER_W / 2
      const pcy = p.y + PLAYER_H / 2
      for (const item of items) {
        if (s.collected.has(item.id)) continue
        if (Math.abs(pcx - item.x) < 11 && Math.abs(pcy - item.y) < 13) {
          s.collected.add(item.id)
          const list = [...s.collected]
          try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(list))
          } catch {
            /* storage can be blocked */
          }
          setCollected(list)
          burst(item.x, item.y, ['#ffd27a', '#5ce1c6', '#ff9f43', '#f3ead8'], 20, 2)
          s.toastId = item.id
          s.toastUntil = s.time + 300
          setToastId(item.id)
        }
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
          burst(
            CONTACT_X - 60 + Math.random() * 140,
            -110 - Math.random() * 60,
            [['#ffd27a', '#ff9f43'], ['#5ce1c6', '#f3ead8'], ['#ff6bd6', '#ffd27a']][Math.floor(Math.random() * 3)],
            26,
            1.9,
          )
        }
      }

      s.particles = s.particles.filter((pt) => {
        pt.x += pt.vx
        pt.y += pt.vy
        pt.vy += 0.06
        pt.vx *= 0.98
        pt.life -= 1
        return pt.life > 0
      })

      // Camera eases toward the player.
      const target = clamp(p.x + PLAYER_W / 2 - s.view.w * 0.42, 0, Math.max(0, WORLD_WIDTH - s.view.w))
      s.cam += (target - s.cam) * 0.12

      if (markerRef.current) {
        markerRef.current.style.left = `${(pcx / WORLD_WIDTH) * 100}%`
      }
    }

    const render = () => {
      const { scale, w: vw, h: vh } = s.view
      ctx.setTransform(scale, 0, 0, scale, 0, 0)
      ctx.imageSmoothingEnabled = false
      const cam = Math.round(s.cam)
      const groundY = Math.round(vh - Math.max(40, vh * 0.16))
      const t = clamp(s.cam / Math.max(1, WORLD_WIDTH - vw), 0, 1)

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
      const midSpacing = 820
      const midOffset = -((cam * 0.35) % midSpacing)
      for (let mx = midOffset - midSpacing; mx < vw + 60; mx += midSpacing) {
        ctx.fillStyle = mid
        minaret(ctx, mx + 260, groundY - 8, mid, band)
      }

      // Tigris
      ctx.fillStyle = mix('#151b40', '#c9867a', t)
      ctx.fillRect(0, groundY - 9, vw, 9)
      ctx.fillStyle = mix('#2a3570', '#ffd0a0', t)
      for (let i = 0; i < 26; i += 1) {
        const rx = (((i * 53 - cam * 0.5 + s.time * (reduceMotion ? 0 : 0.15)) % vw) + vw) % vw
        ctx.fillRect(Math.round(rx), groundY - 7 + (i % 3) * 2, 4 + (i % 3) * 2, 1)
      }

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
      ctx.translate(-(cam % 16), groundY)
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
        drawBuilding(ctx, stop, sx, groundY, s.activeId === stop.id, s.time)
      }
      if (CONTACT_X - cam < vw + 40) drawContact(ctx, CONTACT_X - cam, groundY, s.activeId === 'contact', s.time)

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

      // Player
      const p = s.player
      let frame = 'idle'
      if (!p.onGround) frame = 'jump'
      else if (Math.abs(p.vx) > 0.25) frame = Math.floor(p.anim) % 2 ? 'walk' : 'idle'
      const img = art(`player-${frame}`, SPRITES[frame])
      const px = Math.round(p.x - cam)
      const py = Math.round(groundY + p.y)
      ctx.fillStyle = 'rgba(0,0,0,0.25)'
      ctx.fillRect(px + 1, groundY - 1 + (p.onGround ? p.y + PLAYER_H : 0), PLAYER_W - 2, 1)
      if (p.face < 0) {
        ctx.save()
        ctx.translate(px + PLAYER_W, py)
        ctx.scale(-1, 1)
        ctx.drawImage(img, 0, 0)
        ctx.restore()
      } else {
        ctx.drawImage(img, px, py)
      }

      // Particles
      for (const pt of s.particles) {
        ctx.globalAlpha = clamp(pt.life / 30, 0, 1)
        ctx.fillStyle = pt.color
        ctx.fillRect(Math.round(pt.x - cam), Math.round(groundY + pt.y), pt.size, pt.size)
      }
      ctx.globalAlpha = 1
    }

    const frame = (now) => {
      s.raf = requestAnimationFrame(frame)
      if (!s.last) s.last = now
      s.acc += Math.min(250, now - s.last)
      s.last = now
      while (s.acc >= STEP_MS) {
        step()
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
      if (!s.inView || event.metaKey || event.ctrlKey || event.altKey) return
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
    const onKeyDown = (event) => onKey(event, true)
    const onKeyUp = (event) => onKey(event, false)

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
      warp: (x) => {
        begin()
        const p = s.player
        p.x = clamp(x, 0, WORLD_WIDTH - PLAYER_W)
        p.y = -PLAYER_H
        p.vx = 0
        p.vy = 0
        s.cam = clamp(p.x - s.view.w * 0.42, 0, Math.max(0, WORLD_WIDTH - s.view.w))
      },
    }

    // Dev-only hook so the physics can be tested without a real-time browser.
    if (import.meta.env.DEV) window.__game = { s, step, render }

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
    ro.observe(wrap)
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('blur', releaseKeys)
    document.addEventListener('visibilitychange', onVisibility)
    document.fonts?.ready.then(render)

    return () => {
      cancelAnimationFrame(s.raf)
      io.disconnect()
      ro.disconnect()
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', releaseKeys)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [])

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

  const toast = toastId ? projects.find((p) => p.id === toastId) : null
  const stop = activeId && activeId !== 'contact' ? stops.find((s) => s.id === activeId) : null
  const allFound = collected.length === projects.length

  let dialog = null
  if (toast) {
    dialog = (
      <>
        <PixelIcon name={toast.icon} size={36} className="dialog-icon" />
        <div>
          <p className="dialog-kicker">
            Found {collected.length} of {projects.length} · {toast.status}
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
          </p>
        </div>
      </>
    )
  } else if (activeId === 'contact') {
    dialog = (
      <>
        <PixelIcon name="mail" size={36} className="dialog-icon" />
        <div>
          <p className="dialog-kicker">{allFound ? 'You found all 5 projects' : 'End of the road, for now'}</p>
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
    <section id="top" className="game" ref={wrapRef} aria-label="Career game. The same content is written out below.">
      <canvas ref={canvasRef} className="game-canvas" aria-hidden="true" />

      <div className="hud-top">
        <p className={`hud-name${started ? '' : ' is-hidden'}`}>Mohammad Nawfal</p>
        <p className="hud-score" title="Projects found">
          <PixelIcon name="tower" size={14} />
          {collected.length}/{projects.length}
        </p>
      </div>

      {!started ? (
        <div className="title-card">
          <p className="title-ar" lang="ar" dir="rtl">
            محمد نوفل
          </p>
          <h1>Mohammad Nawfal</h1>
          <p className="title-sub">Product manager and software engineer from Mosul, Iraq.</p>
          <p className="title-how">
            Walk through my career from 2017 to now. Step up to a building to read about the job, and find the 5
            projects floating along the way.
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
        <div className="dialog" aria-live="polite" key={toastId || activeId || 'hint'}>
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
          <span className="timeline-marker" ref={markerRef} aria-hidden="true" />
        </div>
      </div>

      {isTouch && started ? (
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
