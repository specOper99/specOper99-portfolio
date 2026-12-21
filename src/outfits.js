// Outfits for the player, unlocked by finding projects and secrets.
// Each outfit recolours the shirt and/or adds a hat. Hats are drawn on a sprite with
// HAT_ROWS of empty space added on top, so they can rise above the hair.
import { DEFAULT_LOOK, applyLook, lookKey } from './look.js'
import { SPRITES } from './pixel.js'

export const HAT_ROWS = 4

// Hat grids use that padded sprite's rows: rows 0–3 are the space above the head,
// row 4 is the top of the hair, row 7 the eyes. Digits are the hat's colours; '.' leaves the sprite alone.
export const OUTFITS = [
  {
    id: 'classic',
    name: 'Classic',
    unlock: null,
  },
  {
    id: 'grad',
    name: 'Graduate',
    unlock: { projects: 5 },
    hatColors: { 1: '#2b2b3d', 2: '#ffd27a', 3: '#4a4670' },
    hat: ['..........', '..........', '.33333333.', '..111111.2', '...1111..2', '.........2'],
  },
  {
    id: 'hardhat',
    name: 'Site lead',
    unlock: { projects: 11 },
    colors: { T: '#ff9f43', t: '#e07a1f' },
    hatColors: { 1: '#ffcf4a', 2: '#fff1b0' },
    hat: ['..........', '..........', '...1111...', '..121111..', '.11111111.'],
  },
  {
    id: 'royal',
    name: 'Royal',
    unlock: { projects: 'all' },
    colors: { T: '#8f7bea', t: '#6a58c4' },
    hatColors: { 1: '#ffd27a', 2: '#ff6b81' },
    hat: ['..........', '..1.11.1..', '..111111..', '..121121..', '..111111..'],
  },
  {
    id: 'headphones',
    name: 'Headphones',
    unlock: { secret: 'before' },
    hatColors: { 1: '#2a2a38', 2: '#ff6b5e' },
    hat: ['..........', '..........', '..........', '..111111..', '.1......1.', '.1......1.', '.2......2.', '.2......2.'],
  },
  {
    id: 'catears',
    name: 'Cat ears',
    unlock: { secret: 'cat' },
    hatColors: { 1: '#e08a3c', 2: '#ff8fa3' },
    hat: ['..........', '..........', '..........', '..1....1..', '..12..21..'],
  },
  {
    id: 'shemagh',
    name: 'Shemagh',
    unlock: { secret: 'hadba' },
    hatColors: { 1: '#f3ead8', 2: '#d6404a', 3: '#15151f' },
    hat: [
      '..........',
      '..........',
      '..........',
      '...1212...',
      '..333333..',
      '.12121212.',
      '.2......1.',
      '.1......2.',
      '.2......1.',
    ],
  },
  {
    id: 'baker',
    name: 'Baker',
    unlock: { secret: 'kleicha' },
    hatColors: { 1: '#fffaf0', 2: '#d9cdb8' },
    hat: ['...1111...', '..111111..', '..111111..', '...1111...', '..222222..'],
  },
  {
    id: 'pajamas',
    name: 'Pajamas',
    unlock: { secret: 'nap' },
    colors: { T: '#bcd0ff', t: '#8fa6e8' },
    hatColors: { 1: '#5a6fd6', 2: '#f3ead8' },
    hat: ['..........', '........2.', '......11..', '....1111..', '..111111..'],
  },
  {
    id: 'partyhat',
    name: 'Party hat',
    unlock: { secret: 'party' },
    hatColors: { 1: '#ff6bd6', 2: '#ffd27a', 3: '#5ce1c6' },
    hat: ['....33....', '....12....', '...2121...', '...1212...', '..212121..'],
  },
]

export const DEFAULT_OUTFIT = 'classic'

export const findOutfit = (id) => OUTFITS.find((outfit) => outfit.id === id) || OUTFITS[0]

export const isUnlocked = (outfit, collectedCount, totalProjects, secretIds) => {
  const rule = outfit.unlock
  if (!rule) return true
  if (rule.secret) return secretIds.includes(rule.secret)
  const need = rule.projects === 'all' ? totalProjects : rule.projects
  return collectedCount >= need
}

// A frame (e.g. 'walk' or 'jump-party') of someone with this look, wearing an outfit: { grid, colors }, 10×18.
// Outfits that come with their own shirt keep it.
const spriteCache = new Map()
export const spriteKey = (outfitId, frameKey, look = DEFAULT_LOOK) => `${outfitId}:${frameKey}:${lookKey(look)}`
export const outfitSprite = (outfitId, frameKey, look = DEFAULT_LOOK) => {
  const cacheKey = spriteKey(outfitId, frameKey, look)
  if (spriteCache.has(cacheKey)) return spriteCache.get(cacheKey)
  const outfit = findOutfit(outfitId)
  const base = applyLook(SPRITES[frameKey], look)
  const width = base.grid[0].length
  const grid = [...Array.from({ length: HAT_ROWS }, () => '.'.repeat(width)), ...base.grid].map((row, y) => {
    const hatRow = outfit.hat?.[y]
    if (!hatRow) return row
    return [...row].map((char, x) => (hatRow[x] && hatRow[x] !== '.' ? hatRow[x] : char)).join('')
  })
  const sprite = { grid, colors: { ...base.colors, ...outfit.colors, ...outfit.hatColors } }
  spriteCache.set(cacheKey, sprite)
  return sprite
}

// Same shape, one flat colour: how a locked outfit looks in the book.
export const silhouette = (sprite, color) => ({
  grid: sprite.grid,
  colors: Object.fromEntries(Object.keys(sprite.colors).map((key) => [key, color])),
})
