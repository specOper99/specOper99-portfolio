// Hand-drawn pixel art. Each grid is a list of rows; each character picks a colour from
// the matching palette, and '.' is transparent.

const playerColors = {
  H: '#2b1d14',
  S: '#e2a97c',
  E: '#1a1020',
  T: '#5ce1c6',
  t: '#3aa892',
  P: '#34406e',
  B: '#15151f',
}

export const SPRITES = {
  idle: {
    colors: playerColors,
    grid: [
      '...HHHH...',
      '..HHHHHH..',
      '..HSSSSH..',
      '..SESSES..',
      '..SSSSSS..',
      '...SSSS...',
      '..TTTTTT..',
      '.TTTTTTTT.',
      '.STttttTS.',
      '.STTTTTTS.',
      '..PPPPPP..',
      '..PP..PP..',
      '..PP..PP..',
      '..BB..BB..',
    ],
  },
  walk: {
    colors: playerColors,
    grid: [
      '...HHHH...',
      '..HHHHHH..',
      '..HSSSSH..',
      '..SESSES..',
      '..SSSSSS..',
      '...SSSS...',
      '..TTTTTT..',
      '.TTTTTTTT.',
      'STTttttTTS',
      '..TTTTTT..',
      '..PPPPPP..',
      '.PP....PP.',
      '.PP....PP.',
      'BB......BB',
    ],
  },
  jump: {
    colors: playerColors,
    grid: [
      '...HHHH...',
      '..HHHHHH..',
      '..HSSSSH..',
      '..SESSES..',
      'S.SSSSSS.S',
      'S..SSSS..S',
      'STTTTTTTTS',
      '.TTTTTTTT.',
      '..TttttT..',
      '..TTTTTT..',
      '..PPPPPP..',
      '.PP...PP..',
      '.BB....PP.',
      '.......BB.',
    ],
  },
}

export const ICONS = {
  phone: {
    colors: { K: '#1b1b2a', W: '#f3ead8', O: '#ff7a59' },
    grid: [
      '...KKKKKK...',
      '..KWWWWWWK..',
      '..KWOOOOWK..',
      '..KWOOOOWK..',
      '..KWWWWWWK..',
      '..KWOOWWWK..',
      '..KWWWWWWK..',
      '..KWOOOOWK..',
      '..KWWWWWWK..',
      '..KWWWWWWK..',
      '..KWWKKWWK..',
      '...KKKKKK...',
    ],
  },
  tower: {
    colors: { A: '#ff9f43', K: '#f3ead8', Y: '#ffd27a' },
    grid: [
      '............',
      '.A........A.',
      'A..A....A..A',
      'A.A..KK..A.A',
      'A.A.KYYK.A.A',
      'A..A.KK.A..A',
      '.A...KK...A.',
      '.....KK.....',
      '....K..K....',
      '....K..K....',
      '...KKKKKK...',
      '..K......K..',
    ],
  },
  house: {
    colors: { R: '#e0675a', W: '#f3ead8', B: '#5ab0e0', D: '#7a4f3a', G: '#5ce1c6' },
    grid: [
      '.....RR.....',
      '....RRRR....',
      '...RRRRRR...',
      '..RRRRRRRR..',
      '.RRRRRRRRRR.',
      '..WWWWWWWW..',
      '..WBBWWWWW..',
      '..WBBWWDDW..',
      '..WWWWWDDW..',
      '..WWWWWDDW..',
      '..WWWWWDDW..',
      'GGGGGGGGGGGG',
    ],
  },
  box: {
    colors: { T: '#5a3a22', t: '#e0b07a', b: '#c9935a', Y: '#f3ead8' },
    grid: [
      '............',
      '..TTTTTTTT..',
      '.TttttttttT.',
      'TTTTTTTTTTTT',
      'TbbbbYYbbbbT',
      'TbbbbYYbbbbT',
      'TbbbbbbbbbbT',
      'TbbbbbbbbbbT',
      'TbbbbbbbbbbT',
      'TbbbbbbbbbbT',
      'TTTTTTTTTTTT',
      '............',
    ],
  },
  cap: {
    colors: { P: '#8f7bea', Y: '#ffd27a', B: '#3d3a6b', W: '#f3ead8' },
    grid: [
      '............',
      '.....PP.....',
      '...PPPPPP...',
      '.PPPPPPPPPP.',
      '...PPPPPP.Y.',
      '....PPPP..Y.',
      '..........Y.',
      'BBBBBBBBBBBB',
      'BWWWWBBWWWWB',
      'BWWWWBBWWWWB',
      'BWWWWBBWWWWB',
      'BBBBBBBBBBBB',
    ],
  },
  briefcase: {
    colors: { K: '#4a2f1d', b: '#a8693d', Y: '#ffd27a' },
    grid: [
      '............',
      '....KKKK....',
      '....K..K....',
      'KKKKKKKKKKKK',
      'KbbbbbbbbbbK',
      'KbbbbbbbbbbK',
      'KKKKKYYKKKKK',
      'KbbbbYYbbbbK',
      'KbbbbbbbbbbK',
      'KbbbbbbbbbbK',
      'KKKKKKKKKKKK',
      '............',
    ],
  },
  heart: {
    colors: { R: '#ff6b81', W: '#ffd1d8' },
    grid: [
      '............',
      '..RRR..RRR..',
      '.RRRRRRRRRR.',
      '.RWRRRRRRRR.',
      '.RRRRRRRRRR.',
      '..RRRRRRRR..',
      '...RRRRRR...',
      '....RRRR....',
      '.....RR.....',
      '............',
      '............',
      '............',
    ],
  },
  trophy: {
    colors: { Y: '#ffcf4a', W: '#fff3c4', K: '#6b4a2a' },
    grid: [
      '............',
      '..YYYYYYYY..',
      'Y.YYYYYYYY.Y',
      'Y.YYWYYYYY.Y',
      '.YYYYYYYYYY.',
      '...YYYYYY...',
      '....YYYY....',
      '.....YY.....',
      '.....YY.....',
      '....KKKK....',
      '...KKKKKK...',
      '............',
    ],
  },
  mail: {
    colors: { K: '#1b1b2a', W: '#f3ead8' },
    grid: [
      '............',
      '............',
      'KKKKKKKKKKKK',
      'KWKWWWWWWKWK',
      'KWWKWWWWKWWK',
      'KWWWKWWKWWWK',
      'KWWWWKKWWWWK',
      'KWWWWWWWWWWK',
      'KWWWWWWWWWWK',
      'KKKKKKKKKKKK',
      '............',
      '............',
    ],
  },
  call: {
    colors: { K: '#5ce1c6' },
    grid: [
      '............',
      '.KK.........',
      'KKKK........',
      'KKKK........',
      '.KK.........',
      '..KK........',
      '...KK.......',
      '....KK...KK.',
      '.....KKKKKKK',
      '........KKKK',
      '.........KK.',
      '............',
    ],
  },
  code: {
    colors: { K: '#f3ead8', A: '#ff9f43' },
    grid: [
      '............',
      '............',
      '...K....A.K.',
      '..K....A...K',
      '.K....A.....',
      'K....A......',
      '.K..A.......',
      '..KA......K.',
      '..AK.....K..',
      '.A..K...K...',
      '............',
      '............',
    ],
  },
  linkedin: {
    colors: { K: '#2f6fb3', W: '#f3ead8' },
    grid: [
      '............',
      '.KKKKKKKKKK.',
      '.KWKKKKKKKK.',
      '.KKKKKKKKKK.',
      '.KWKWWWKKKK.',
      '.KWKWKKWKKK.',
      '.KWKWKKWKKK.',
      '.KWKWKKWKKK.',
      '.KWKWKKWKKK.',
      '.KKKKKKKKKK.',
      '............',
      '............',
    ],
  },
  flag: {
    colors: { K: '#f3ead8', R: '#ff9f43' },
    grid: [
      '............',
      '.KRRRRRRR...',
      '.KRRRRRRRR..',
      '.KRRRRRRR...',
      '.KRRRRRRRR..',
      '.K..........',
      '.K..........',
      '.K..........',
      '.K..........',
      '.K..........',
      'KKK.........',
      '............',
    ],
  },
}

// Rendered pixel art is cached as small canvases so the game can draw it with one call.
const cache = new Map()

export function art(key, source) {
  if (cache.has(key)) return cache.get(key)
  const { grid, colors } = source
  const canvas = document.createElement('canvas')
  canvas.width = grid[0].length
  canvas.height = grid.length
  const ctx = canvas.getContext('2d')
  grid.forEach((row, y) => {
    for (let x = 0; x < row.length; x += 1) {
      const color = colors[row[x]]
      if (!color) continue
      ctx.fillStyle = color
      ctx.fillRect(x, y, 1, 1)
    }
  })
  cache.set(key, canvas)
  return canvas
}

// Merge horizontal runs of the same colour into rects, for the SVG version.
export function gridToRects({ grid, colors }) {
  const rects = []
  grid.forEach((row, y) => {
    let x = 0
    while (x < row.length) {
      const char = row[x]
      let end = x + 1
      while (end < row.length && row[end] === char) end += 1
      if (colors[char]) rects.push({ x, y, w: end - x, fill: colors[char] })
      x = end
    }
  })
  return rects
}
