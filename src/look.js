// The character maker: skin, hair, beard, glasses and shirt, applied to every player frame.
// People on the street are drawn with the same looks.

export const SKINS = ['#f3cda5', '#e2a97c', '#c98a5b', '#9a623c', '#6b4128']
export const HAIR_COLORS = ['#2b1d14', '#5a3a22', '#b5793a', '#d9b36a', '#8d8a94', '#b0413e', '#6a58c4', '#e8a0bf']
export const HAIR_STYLES = ['short', 'buzz', 'curly', 'long', 'scarf', 'bald']
export const BEARDS = ['none', 'short', 'full']
export const SHIRTS = ['#5ce1c6', '#4f8fe0', '#e0505a', '#ffb84d', '#7bc75a', '#8f7bea', '#f3ead8', '#3a3a4c']

export const DEFAULT_LOOK = {
  skin: SKINS[1],
  hair: HAIR_COLORS[0],
  style: 'short',
  beard: 'short',
  glasses: false,
  shirt: SHIRTS[0],
}

const CHOICES = { skin: SKINS, hair: HAIR_COLORS, style: HAIR_STYLES, beard: BEARDS, glasses: [true, false], shirt: SHIRTS }

// Anything missing or unknown falls back to the default.
export const cleanLook = (saved) =>
  Object.fromEntries(
    Object.entries(DEFAULT_LOOK).map(([key, fallback]) => [key, CHOICES[key].includes(saved?.[key]) ? saved[key] : fallback]),
  )

export const randomLook = () =>
  Object.fromEntries(Object.entries(CHOICES).map(([key, list]) => [key, list[Math.floor(Math.random() * list.length)]]))

export const lookKey = (look) => Object.keys(DEFAULT_LOOK).map((key) => look[key]).join('|')

const channel = (hex, i) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16)
const blend = (a, b, t) =>
  `#${[0, 1, 2].map((i) => Math.round(channel(a, i) + (channel(b, i) - channel(a, i)) * t).toString(16).padStart(2, '0')).join('')}`

// Rows laid over a 10-wide player frame. '.' keeps what's there and '_' clears it.
const STYLES = {
  short: [],
  buzz: ['__________', '..hhhhhh..', '..hSSSSh..'],
  curly: ['..HHHHHH..', '.HHHHHHHH.', '.HHSSSSHH.', '.H......H.'],
  long: ['...HHHH...', '.HHHHHHHH.', '.HHSSSSHH.', '.H......H.', '.H......H.', '.HH....HH.', '.H......H.'],
  scarf: ['...HHHH...', '.HHHHHHHH.', '.HHSSSSHH.', '.H......H.', '.H......H.', '.HHSSSSHH.', '..HHHHHH..'],
  bald: ['__________', '..SSSSSS..', '..SSSSSS..'],
}
const FACES = {
  none: {},
  short: { 4: '..FS..SF..', 5: '...FFFF...' },
  full: { 4: '..FF..FF..', 5: '..FFFFFF..' },
}
const GLASSES_ROW = '..GLGGLG..'

const lay = (row, over) =>
  over ? [...row].map((char, x) => (over[x] === '.' || !over[x] ? char : over[x] === '_' ? '.' : over[x])).join('') : row

export const applyLook = (sprite, look) => {
  const partying = sprite.grid[3].includes('K') // party sunglasses win over everyday ones
  return {
    colors: {
      ...sprite.colors,
      S: look.skin,
      H: look.hair,
      h: blend(look.hair, look.skin, 0.35),
      F: blend(look.hair, look.skin, look.beard === 'full' ? 0.08 : 0.28),
      G: partying ? sprite.colors.G : '#2a2a38',
      L: '#cdefff',
      T: look.shirt,
      t: blend(look.shirt, '#1a1020', 0.25),
    },
    grid: sprite.grid.map((row, y) => {
      let out = lay(row, STYLES[look.style][y])
      out = lay(out, FACES[look.beard][y])
      if (y === 3 && look.glasses && !partying) out = lay(out, GLASSES_ROW)
      return out
    }),
  }
}
