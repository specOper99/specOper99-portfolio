// Mosul rebuilds as you walk: the city starts in 2017 just after the battle and is rebuilt year by year.
// Everything here is drawn from "cityYear", a fractional year read from the middle of the screen.

import { FIRST_YEAR, yearX } from './data.js'

const clamp = (value, min, max) => Math.min(max, Math.max(min, value))

// 0 before `from`, 1 after `to`, a straight ramp between.
export const ramp = (from, to, value) => clamp((value - from) / (to - from), 0, 1)

// The year at the middle of the screen, e.g. 2019.4.
export const cityYear = (cam, vw) =>
  FIRST_YEAR + (cam + vw / 2 - yearX(FIRST_YEAR)) / (yearX(FIRST_YEAR + 1) - yearX(FIRST_YEAR))

// A small deterministic hash, so ruins look the same on every visit.
const hash = (n) => {
  let x = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b)
  x ^= x >>> 13
  x = Math.imul(x, 0xc2b2ae35)
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296
}

// Give each far building a year it is finished by, and how much of it stood after 2017.
export const withRebuild = (shapes) =>
  shapes.map((b, i) => ({
    ...b,
    done: 2018.2 + hash(i + 17) * 6.2,
    standing: 0.2 + hash(i + 71) * 0.3,
  }))

// Height a far building has reached, and how far along its rebuild is (0 = ruin, 1 = finished).
export const farBuilding = (b, year) => {
  const grow = ramp(b.done - 1.4, b.done, year)
  return { grow, h: Math.round(b.h * (b.standing + (1 - b.standing) * grow)) }
}

// A broken top: uneven teeth of wall over a ruin.
export const brokenTop = (ctx, x, top, w, seed, depth = 5) => {
  for (let c = 0; c < w; c += 2) {
    const tooth = Math.floor(hash(seed * 31 + c) * depth)
    if (tooth) ctx.fillRect(x + c, top - tooth, 2, tooth)
  }
}

// A far building still in ruins: a broken top, a wall fragment left standing, and gutted openings.
export const ruin = (ctx, x, top, b, color, holeColor) => {
  ctx.fillStyle = color
  brokenTop(ctx, x, top, b.w, b.x, 7)
  if (hash(b.x + 5) < 0.55) {
    const side = hash(b.x + 9) < 0.5 ? x : x + b.w - 4
    const wallTop = top - Math.round((b.h * (1 - b.standing)) * 0.7)
    ctx.fillRect(side, wallTop, 4, top - wallTop)
    brokenTop(ctx, side, wallTop, 4, b.x + 3, 4)
  }
  ctx.fillStyle = holeColor
  for (let wx = x + 3; wx < x + b.w - 4; wx += 6) {
    for (let wy = top + 4; wy < top + 22; wy += 7) {
      if (hash(wx * 7 + wy) < 0.45) ctx.fillRect(wx, wy, 3, 3)
    }
  }
}

// Scaffolding over the part of a building that is still to be built.
export const scaffold = (ctx, x, top, w, fullTop, color) => {
  if (top - fullTop < 2) return
  ctx.fillStyle = color
  ctx.fillRect(x - 1, fullTop, 1, top - fullTop)
  ctx.fillRect(x + w, fullTop, 1, top - fullTop)
  for (let y = top - 4; y >= fullTop; y -= 4) ctx.fillRect(x - 1, y, w + 2, 1)
  for (let y = top - 4, k = 0; y > fullTop + 1; y -= 4, k += 1) {
    ctx.fillRect(x + (k % 2 ? w - 3 : 2), y - 2, 1, 2)
  }
}

// A tower crane. `hook` swings slowly unless reduced motion is on.
export const crane = (ctx, x, baseY, { h, jib, dir }, color, time, lightOn) => {
  const top = baseY - h
  ctx.fillStyle = color
  // Lattice mast
  ctx.fillRect(x, top, 1, h)
  ctx.fillRect(x + 3, top, 1, h)
  for (let y = top + 3; y < baseY; y += 4) {
    ctx.fillRect(x, y, 4, 1)
    ctx.fillRect(x + ((y >> 2) % 2 ? 1 : 2), y + 2, 1, 1)
  }
  // Peak, jib and counter-jib
  ctx.fillRect(x + 1, top - 7, 2, 7)
  const jibEnd = x + 2 + dir * jib
  const counterEnd = x + 2 - dir * 14
  ctx.fillRect(Math.min(x + 2, jibEnd), top, Math.abs(jib), 2)
  ctx.fillRect(Math.min(x + 2, counterEnd), top, 14, 2)
  ctx.fillRect(Math.min(counterEnd, counterEnd + dir * 5), top + 2, 5, 3)
  for (let i = 1; i < 8; i += 1) {
    ctx.fillRect(Math.round(x + 2 + dir * (jib * i) / 8), top - 7 + Math.round((7 * i) / 8), 1, 1)
    ctx.fillRect(Math.round(x + 2 - dir * (14 * i) / 8), top - 7 + Math.round((7 * i) / 8), 1, 1)
  }
  ctx.fillRect(x - 1, top + 3, 6, 4) // cab
  // Trolley, cable and a hanging beam
  const reach = 0.55 + Math.sin(time * 0.006 + x) * 0.25
  const tx = Math.round(x + 2 + dir * jib * reach)
  const drop = Math.round(h * 0.45 + Math.sin(time * 0.009 + x * 3) * 6)
  ctx.fillRect(tx - 1, top + 2, 3, 1)
  ctx.fillRect(tx, top + 3, 1, drop)
  ctx.fillRect(tx - 5, top + 3 + drop, 11, 2)
  // Warning light on the jib tip, blinking at night
  if (lightOn && Math.floor(time / 40) % 2 === 0) {
    ctx.fillStyle = '#ff5e5e'
    ctx.fillRect(jibEnd - (dir > 0 ? 2 : 0), top - 1, 2, 2)
  }
}

// Cranes in the skyline, each standing only for the years its site is busy.
export const CRANE_TILE = 960
export const CRANES = [
  { x: 60, h: 74, jib: 40, dir: 1, from: 2017.6, to: 2020.8 },
  { x: 250, h: 60, jib: 34, dir: -1, from: 2018.2, to: 2022.4 },
  { x: 430, h: 86, jib: 48, dir: 1, from: 2018.9, to: 2023.6 },
  { x: 640, h: 66, jib: 36, dir: -1, from: 2019.6, to: 2024.6 },
  { x: 820, h: 80, jib: 44, dir: 1, from: 2020.8, to: 2025.3 },
]

// How visible a crane is this year: fades in as its site opens and out when it's done.
export const craneAlpha = (c, year) => Math.min(ramp(c.from - 0.4, c.from, year), 1 - ramp(c.to, c.to + 0.4, year))

// The al-Hadba minaret's state: a stump after 2017, rising under scaffolding, then whole again in 2025.
// The minaret passes the screen around 2017–2019 and again from about 2023 (sooner on wide screens),
// so the rebuild is timed to happen while you can see it.
export const minaretState = (year) => {
  const rise = ramp(2022.8, 2025, year)
  return {
    rows: Math.round(12 + rise * 50),
    domeRows: Math.round(7 + ramp(2022.8, 2024.2, year) * 8),
    whole: year >= 2025,
    building: year >= 2022.8 && year < 2025,
  }
}

// A bridge over the Tigris: broken in the middle at first, patched in late 2019, then lit.
export const BRIDGE_TILE = 1400
export const bridge = (ctx, x, groundY, year, color, lightOn) => {
  const bx = Math.round(x)
  const deckY = groundY - 15
  const gapFrom = bx + 62
  const gapTo = bx + 94
  const broken = year < 2019.8
  const patched = year >= 2019.8 && year < 2020.6
  ctx.fillStyle = color
  // Piers and arches
  for (const px of [0, 30, 58, 98, 126, 156]) {
    ctx.fillRect(bx + px, deckY + 2, 3, 13)
  }
  for (const [a, b] of [[3, 30], [33, 58], [101, 126], [129, 156]]) {
    const span = b - a
    for (let i = 0; i < span; i += 1) {
      const lift = Math.round(Math.sin((i / span) * Math.PI) * 4)
      ctx.fillRect(bx + a + i, deckY + 2 + (4 - lift), 1, 1)
    }
  }
  // Deck and railing, with a gap while it's broken
  const deck = (from, to) => {
    ctx.fillRect(from, deckY, to - from, 2)
    ctx.fillRect(from, deckY - 3, to - from, 1)
    for (let p = from; p < to; p += 6) ctx.fillRect(p, deckY - 3, 1, 3)
  }
  if (broken) {
    deck(bx - 4, gapFrom)
    deck(gapTo, bx + 162)
    ctx.fillRect(gapFrom, deckY + 2, 2, 3)
    ctx.fillRect(gapTo - 2, deckY + 2, 2, 4)
  } else {
    deck(bx - 4, bx + 162)
    if (patched) {
      for (let p = gapFrom; p < gapTo; p += 4) ctx.fillRect(p, deckY + 2, 1, 10)
      for (let p = gapFrom; p < gapTo; p += 4) ctx.fillRect(p + 1, deckY + 6, 2, 1)
    }
  }
  // Lamps along the finished bridge
  if (!broken && !patched && lightOn) {
    ctx.fillStyle = '#ffd27a'
    for (let p = bx + 8; p < bx + 160; p += 26) ctx.fillRect(p, deckY - 6, 2, 2)
  }
}

// ---------- Street-level props, placed in the world ----------

// Rubble piles on the 2017–2018 street, cleared over the next year.
export const RUBBLE = [330, 470, 690, 960, 1080]
export const rubble = (ctx, x, groundY, seed) => {
  const bx = Math.round(x)
  const colors = ['#5a4a58', '#7a6670', '#4a3c48']
  for (let i = 0; i < 9; i += 1) {
    const w = 3 + Math.floor(hash(seed + i) * 4)
    const h = 2 + Math.floor(hash(seed + i * 7) * 3)
    const dx = Math.floor(hash(seed + i * 13) * 14)
    const lift = Math.max(0, 5 - Math.abs(dx + w / 2 - 9) / 2)
    ctx.fillStyle = colors[i % 3]
    ctx.fillRect(bx + dx, Math.round(groundY - h - lift), w, h + lift)
  }
  ctx.fillStyle = '#9a8a80'
  ctx.fillRect(bx + 6, groundY - 12, 1, 5) // bent rebar
  ctx.fillRect(bx + 7, groundY - 13, 2, 1)
}

// Road barriers where work is still going on, 2019–2021.
export const BARRIERS = [1240, 1380, 1660, 1900]
export const barrier = (ctx, x, groundY, time, lightOn) => {
  const bx = Math.round(x)
  ctx.fillStyle = '#3a3040'
  ctx.fillRect(bx + 1, groundY - 8, 1, 8)
  ctx.fillRect(bx + 12, groundY - 8, 1, 8)
  for (let i = 0; i < 14; i += 1) {
    ctx.fillStyle = Math.floor(i / 3) % 2 ? '#f3ead8' : '#ff9f43'
    ctx.fillRect(bx + i, groundY - 10, 1, 3)
  }
  if (lightOn && Math.floor(time / 30) % 2) {
    ctx.fillStyle = '#ffd27a'
    ctx.fillRect(bx + 6, groundY - 12, 2, 2)
  }
}

// Street lamps once the street is finished, from 2022 on.
export const LAMP_FROM = 2021.6
export const lamp = (ctx, x, groundY, glow) => {
  const bx = Math.round(x)
  ctx.fillStyle = '#2e2a44'
  ctx.fillRect(bx, groundY - 26, 1, 26)
  ctx.fillRect(bx - 1, groundY - 2, 3, 2)
  ctx.fillRect(bx, groundY - 26, 5, 1)
  ctx.fillStyle = glow > 0 ? '#ffd27a' : '#b9a98a'
  ctx.fillRect(bx + 4, groundY - 25, 3, 2)
  if (glow > 0) {
    ctx.globalAlpha = 0.18 * glow
    ctx.fillRect(bx + 1, groundY - 23, 9, 23)
    ctx.globalAlpha = 1
  }
}

// Flower boxes on the newest stretch, from 2024 on.
export const PLANTER_FROM = 2023.6
export const planter = (ctx, x, groundY, seed) => {
  const bx = Math.round(x)
  ctx.fillStyle = '#7a4f3a'
  ctx.fillRect(bx, groundY - 5, 12, 5)
  ctx.fillStyle = '#c9935a'
  ctx.fillRect(bx, groundY - 5, 12, 1)
  ctx.fillStyle = '#3f8f5a'
  ctx.fillRect(bx + 1, groundY - 8, 10, 3)
  const petals = ['#ff6bd6', '#ffd27a', '#f3ead8']
  for (let i = 0; i < 4; i += 1) {
    ctx.fillStyle = petals[(seed + i) % 3]
    ctx.fillRect(bx + 1 + i * 3, groundY - 9 - (i % 2), 1, 1)
  }
}

// World positions for lamps and planters, kept clear of the buildings.
export const streetSpots = (from, to, step, offset, blocked) => {
  const spots = []
  for (let x = from + offset; x < to; x += step) {
    if (!blocked.some(([a, b]) => x > a - 10 && x < b + 6)) spots.push(x)
  }
  return spots
}
