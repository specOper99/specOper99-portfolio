// What the visitor has chosen: language, sky, weather, companion, job hat and ghost.
// Everything is checked on the way in, so old or edited storage can't break the game.

export const TIMES = ['auto', 'night', 'sunrise', 'day']
export const WEATHERS = ['clear', 'rain', 'dust']
export const JOBS = ['engineer', 'pm']
export const PET_NAME_MAX = 12

export const COATS = {
  orange: { K: '#e08a3c', S: '#b8652a', E: '#1d3b1d', P: '#ff8fa3', W: '#fff1e0' },
  black: { K: '#4a455c', S: '#322e42', E: '#b6f06a', P: '#ff8fa3', W: '#6a647e' },
  white: { K: '#f3ead8', S: '#cfc3ad', E: '#3b6fd0', P: '#ff8fa3', W: '#ffffff' },
  grey: { K: '#8f93a8', S: '#6a6e84', E: '#ffd27a', P: '#ff8fa3', W: '#dfe2ee' },
  siamese: { K: '#e6cfa8', S: '#6b4a36', E: '#4fa3e0', P: '#8a5a44', W: '#8a6248' },
}

export const DEFAULT_SETTINGS = {
  time: 'auto',
  weather: 'clear',
  job: 'engineer',
  ghost: true,
  pet: false,
  coat: 'orange',
  petName: 'Mishmish',
}

const one = (list, value, fallback) => (list.includes(value) ? value : fallback)

export const cleanSettings = (saved) => ({
  time: one(TIMES, saved?.time, DEFAULT_SETTINGS.time),
  weather: one(WEATHERS, saved?.weather, DEFAULT_SETTINGS.weather),
  job: one(JOBS, saved?.job, DEFAULT_SETTINGS.job),
  ghost: saved?.ghost !== false,
  pet: saved?.pet === true,
  coat: one(Object.keys(COATS), saved?.coat, DEFAULT_SETTINGS.coat),
  petName: typeof saved?.petName === 'string' ? saved.petName.slice(0, PET_NAME_MAX) : DEFAULT_SETTINGS.petName,
})

// Safe on the server and when storage is blocked.
export const loadJson = (key) => {
  try {
    return JSON.parse(localStorage.getItem(key))
  } catch {
    return null
  }
}
export const saveJson = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* storage can be blocked */
  }
}
