// What you can do on the street besides walking: rooftop routes, dinars, people with errands, and rides.
// Positions are world pixels; y is measured up from the street, so it is negative.
import { CONTACT_X, mentoring, work } from './data.js'
import { textWidth, text } from './draw.js'
import { cleanLook } from './look.js'
import { outfitSprite, spriteKey, HAT_ROWS } from './outfits.js'
import { ICONS, art } from './pixel.js'

const buildings = [...work, ...mentoring]

// ---------- Rooftop routes ----------
// You can stand on every roof, and striped market awnings link them high above the street.
export const roofs = buildings.map((stop) => ({ x: stop.x, y: -stop.building.h, w: stop.building.w }))
export const awnings = [
  { x: 292, y: -88, w: 40 },
  { x: 362, y: -106, w: 36 },
  { x: 432, y: -94, w: 40 },
  { x: 510, y: -78, w: 36 },
  { x: 906, y: -94, w: 40 },
  { x: 976, y: -112, w: 36 },
  { x: 1046, y: -96, w: 40 },
  { x: 1560, y: -84, w: 40 },
  { x: 1630, y: -106, w: 40 },
  { x: 2716, y: -112, w: 36 },
  { x: 2846, y: -98, w: 36 },
  { x: 2984, y: -94, w: 40 },
  { x: 3048, y: -112, w: 34 },
  { x: 3656, y: -108, w: 40 },
  { x: 3726, y: -120, w: 40 },
  { x: 3800, y: -104, w: 40 },
].map((a, i) => ({ ...a, tone: i % 3 }))

// ---------- Rides ----------
// Stand on one for a moment and it sets off; it comes back by itself once you've left.
export const VEHICLES = [
  { id: 'boat', from: 348, to: 706, y: -10, w: 38, speed: 2.6 },
  { id: 'bus', from: 1236, to: 1640, y: -28, w: 48, speed: 3.6 },
]

// ---------- Dinars ----------
const row = (from, to, count, y) =>
  Array.from({ length: count }, (_, i) => ({ x: Math.round(from + ((to - from) * i) / Math.max(1, count - 1)), y }))
export const coins = [
  ...awnings.flatMap((a) => row(a.x + 8, a.x + a.w - 8, 3, a.y - 12)),
  ...roofs.flatMap((r) => row(r.x + 8, r.x + r.w - 8, 2, r.y - 12)),
  ...row(420, 690, 7, -34),
  ...row(1320, 1640, 8, -52),
].map((coin, i) => ({ ...coin, id: i }))
export const TEA_PRICE = 5
export const TEA_FRAMES = 20 * 60
export const ERRAND_REWARD = 15

// ---------- People ----------
const person = (id, x, outfit, look) => ({ id, x, outfit, look: cleanLook(look) })
export const people = [
  person('boatman', 312, 'classic', { hair: '#8d8a94', beard: 'full', shirt: '#4f8fe0' }),
  person('builder', 1012, 'hardhat', { beard: 'short', skin: '#c98a5b' }),
  person('tea', 1186, 'shemagh', { hair: '#8d8a94', beard: 'full', shirt: '#f3ead8', skin: '#c98a5b' }),
  person('kid', 1698, 'classic', { style: 'curly', beard: 'none', shirt: '#e0505a' }),
  person('student', 2052, 'classic', { style: 'scarf', beard: 'none', glasses: true, hair: '#6a58c4', shirt: '#f3ead8' }),
  person('colleague', 3074, 'classic', { style: 'short', beard: 'none', glasses: true, shirt: '#3a3a4c' }),
  person('grandma', 3372, 'classic', { style: 'scarf', beard: 'none', hair: '#e8a0bf', shirt: '#8f7bea' }),
  person('pharmacist', 3530, 'classic', { style: 'long', beard: 'none', hair: '#5a3a22', shirt: '#f3ead8' }),
]

// Two errands. Each goes: null → 'asked' → 'have' (you're carrying it) → 'done'.
export const NOTES = { x: 2108, y: -92 } // on the university roof
export const errandIcon = (errands) => (errands.notes === 'have' ? 'notes' : errands.parcel === 'have' ? 'parcel' : null)
export const cleanErrands = (saved) => ({
  notes: saved?.notes === 'done' ? 'done' : null,
  parcel: saved?.parcel === 'done' ? 'done' : null,
})

// What talking to someone would do right now, or null if they only have something to say.
export const personAction = (id, errands, wallet) => {
  if (id === 'tea') return wallet >= TEA_PRICE ? 'tea' : null
  if (id === 'student') return !errands.notes ? 'ask-notes' : errands.notes === 'have' ? 'give-notes' : null
  if (id === 'colleague') return !errands.parcel ? 'take-parcel' : null
  if (id === 'pharmacist') return errands.parcel === 'have' ? 'give-parcel' : null
  return null
}

// ---------- Drawing ----------
const TONES = [
  ['#e0505a', '#f3ead8'],
  ['#3aa892', '#f3ead8'],
  ['#ff9f43', '#f3ead8'],
]
export const drawAwning = (ctx, sx, groundY, a) => {
  const x = Math.round(sx)
  const y = groundY + a.y
  const [dark, light] = TONES[a.tone]
  ctx.fillStyle = '#4f3529'
  ctx.fillRect(x, y, a.w, 1)
  for (let i = 0; i < a.w; i += 5) {
    ctx.fillStyle = (i / 5) % 2 ? light : dark
    const w = Math.min(5, a.w - i)
    ctx.fillRect(x + i, y + 1, w, 5)
    ctx.fillRect(x + i + 1, y + 6, Math.max(1, w - 2), 1) // scalloped edge
  }
  // Ropes going up out of sight
  ctx.fillStyle = 'rgba(243,234,216,0.35)'
  ctx.fillRect(x + 1, y - 9, 1, 9)
  ctx.fillRect(x + a.w - 2, y - 9, 1, 9)
}

export const drawCoin = (ctx, sx, sy, time) => {
  // Spins by getting narrower and wider
  const w = [6, 4, 2, 4][Math.floor(time / 8) % 4]
  const x = Math.round(sx - w / 2)
  const y = Math.round(sy - 3)
  ctx.fillStyle = '#e09a3c'
  ctx.fillRect(x, y, w, 6)
  ctx.fillStyle = '#ffd27a'
  ctx.fillRect(x + (w > 2 ? 1 : 0), y + 1, Math.max(1, w - 2), 4)
  if (w === 6) {
    ctx.fillStyle = '#fff3c4'
    ctx.fillRect(x + 1, y + 1, 1, 2)
  }
}

export const drawPerson = (ctx, who, sx, groundY, { faceLeft, time, bubble }) => {
  const frame = (time + who.x) % 260 < 8 ? 'idle-blink' : 'idle'
  const img = art(`person-${spriteKey(who.outfit, frame, who.look)}`, outfitSprite(who.outfit, frame, who.look))
  const x = Math.round(sx - 5)
  const y = groundY - 14 - HAT_ROWS
  ctx.fillStyle = 'rgba(0,0,0,0.25)'
  ctx.fillRect(x + 1, groundY - 1, 8, 1)
  if (who.id === 'tea') drawTeaCart(ctx, x - 20, groundY, time)
  if (faceLeft) {
    ctx.save()
    ctx.translate(x + 10, y)
    ctx.scale(-1, 1)
    ctx.drawImage(img, 0, 0)
    ctx.restore()
  } else ctx.drawImage(img, x, y)
  if (bubble) {
    const by = y - 9 + (Math.floor(time / 20) % 2)
    ctx.fillStyle = '#f3ead8'
    ctx.fillRect(x + 1, by, 8, 7)
    ctx.fillRect(x + 4, by + 7, 2, 2)
    ctx.fillStyle = '#c2414b'
    ctx.fillRect(x + 4, by + 1, 2, 3)
    ctx.fillRect(x + 4, by + 5, 2, 1)
  }
}

const drawTeaCart = (ctx, x, groundY, time) => {
  ctx.fillStyle = '#7a4f3a'
  ctx.fillRect(x, groundY - 10, 18, 7)
  ctx.fillStyle = '#c9935a'
  ctx.fillRect(x - 1, groundY - 11, 20, 1)
  ctx.fillStyle = '#2a2a38'
  ctx.fillRect(x + 2, groundY - 3, 3, 3)
  ctx.fillRect(x + 13, groundY - 3, 3, 3)
  // Kettle and two glasses
  ctx.fillStyle = '#c9c2dc'
  ctx.fillRect(x + 3, groundY - 16, 6, 5)
  ctx.fillRect(x + 9, groundY - 15, 2, 1)
  ctx.fillStyle = '#b5462a'
  ctx.fillRect(x + 12, groundY - 13, 2, 2)
  ctx.fillRect(x + 15, groundY - 13, 2, 2)
  ctx.fillStyle = 'rgba(243,234,216,0.5)'
  for (let i = 0; i < 3; i += 1) ctx.fillRect(x + 5 + ((Math.floor(time / 14) + i) % 2), groundY - 19 - i * 2, 1, 1)
}

const drawBus = (ctx, x, groundY, moving, time, label) => {
  const y = groundY - 28
  ctx.fillStyle = '#e8dcc0'
  ctx.fillRect(x, y, 48, 22)
  ctx.fillStyle = '#fff6e0'
  ctx.fillRect(x, y, 48, 2)
  ctx.fillStyle = '#3aa892'
  ctx.fillRect(x, y + 14, 48, 5)
  ctx.fillStyle = '#243a4a'
  for (let i = 0; i < 4; i += 1) ctx.fillRect(x + 3 + i * 9, y + 5, 7, 7)
  ctx.fillStyle = '#8fd0e8'
  ctx.fillRect(x + 40, y + 5, 7, 8)
  ctx.fillStyle = '#ffd27a'
  ctx.fillRect(x + 46, y + 16, 2, 2)
  const bounce = moving && Math.floor(time / 5) % 2 ? 1 : 0
  for (const wx of [x + 7, x + 34]) {
    ctx.fillStyle = '#15151f'
    ctx.fillRect(wx, groundY - 8, 8, 8)
    ctx.fillStyle = '#8a84a0'
    ctx.fillRect(wx + 3, groundY - 5 - bounce, 2, 2)
  }
  text(ctx, label, x + 21 - textWidth(ctx, label, 6) / 2, y + 13, '#fff6e0', 6)
}

const drawRowboat = (ctx, x, groundY, moving, time) => {
  const bob = Math.floor(time / 40) % 2
  const y = groundY - 10
  ctx.fillStyle = '#8a5a32'
  ctx.fillRect(x, y, 38, 3)
  ctx.fillStyle = '#6b4128'
  ctx.fillRect(x + 2, y + 3, 34, 3)
  ctx.fillRect(x + 5, y + 6, 28, 2)
  ctx.fillStyle = '#ffd27a'
  ctx.fillRect(x, y, 38, 1)
  // Pole with a pennant
  ctx.fillStyle = '#c9935a'
  ctx.fillRect(x + 33, y - 16, 1, 16)
  ctx.fillStyle = '#e0505a'
  ctx.fillRect(x + 27, y - 16 + bob, 6, 4)
  if (moving) {
    ctx.fillStyle = 'rgba(243,234,216,0.6)'
    for (let i = 0; i < 4; i += 1) ctx.fillRect(x - 4 - i * 5 - (Math.floor(time / 4) % 4), y + 6 + (i % 2) * 2, 3, 1)
  }
}

export const drawVehicle = (ctx, v, sx, groundY, time, label) => {
  const x = Math.round(sx)
  if (v.id === 'bus') drawBus(ctx, x, groundY, v.vx !== 0, time, label)
  else drawRowboat(ctx, x, groundY, v.vx !== 0, time)
}

// A little sign where each ride starts and ends.
export const drawStopSign = (ctx, sx, groundY) => {
  const x = Math.round(sx)
  ctx.fillStyle = '#c9c2dc'
  ctx.fillRect(x, groundY - 24, 1, 24)
  ctx.fillStyle = '#3aa892'
  ctx.fillRect(x - 4, groundY - 30, 9, 8)
  ctx.fillStyle = '#f3ead8'
  ctx.fillRect(x - 2, groundY - 28, 5, 3)
  ctx.fillRect(x - 2, groundY - 24, 1, 1)
  ctx.fillRect(x + 2, groundY - 24, 1, 1)
}

// A plank the engineer has put up; it flickers before it goes.
export const drawLedge = (ctx, sx, groundY, ledge, left) => {
  if (left < 90 && Math.floor(left / 8) % 2) return
  const x = Math.round(sx)
  const y = groundY + ledge.y
  ctx.fillStyle = '#ffcf4a'
  ctx.fillRect(x, y, ledge.w, 2)
  for (let i = 0; i < ledge.w; i += 1) {
    ctx.fillStyle = Math.floor(i / 3) % 2 ? '#2a2a38' : '#ffcf4a'
    ctx.fillRect(x + i, y + 2, 1, 2)
  }
}

export const drawCarried = (ctx, sx, sy, icon) => ctx.drawImage(art(`icon-${icon}`, ICONS[icon]), Math.round(sx - 6), Math.round(sy))

// Clear of every building, so nobody stands in a doorway.
if (import.meta.env?.DEV) {
  for (const who of people) {
    const hit = buildings.find((stop) => who.x > stop.x - 10 && who.x < stop.x + stop.building.w + 10)
    if (hit || who.x > CONTACT_X - 34) console.warn(`${who.id} stands inside ${hit?.id ?? 'contact'}`)
  }
}
