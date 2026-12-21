// Tiny chiptune sound effects, synthesised with Web Audio (no audio files).
// Nothing is created until unlock() runs from a click or key press, as browsers require.

const NOTE = { C5: 523, E5: 659, G5: 784, A5: 880, C6: 1047, E6: 1319, G4: 392 }

export function createSound() {
  let ctx = null
  let master = null
  let noiseBuffer = null
  let enabled = true

  const ensure = () => {
    if (ctx) return ctx
    const AudioCtx = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext)
    if (!AudioCtx) return null
    ctx = new AudioCtx()
    master = ctx.createGain()
    master.gain.value = 0.07
    master.connect(ctx.destination)
    noiseBuffer = ctx.createBuffer(1, ctx.sampleRate * 0.3, ctx.sampleRate)
    const data = noiseBuffer.getChannelData(0)
    for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1
    return ctx
  }

  const tone = (freq, duration, { type = 'square', at = 0, slide = 1, volume = 1 } = {}) => {
    const start = ctx.currentTime + at
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = type
    osc.frequency.setValueAtTime(freq, start)
    if (slide !== 1) osc.frequency.exponentialRampToValueAtTime(freq * slide, start + duration)
    gain.gain.setValueAtTime(volume, start)
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration)
    osc.connect(gain)
    gain.connect(master)
    osc.start(start)
    osc.stop(start + duration + 0.02)
  }

  const noise = (duration, { at = 0, volume = 0.5, cutoff = 1200 } = {}) => {
    const start = ctx.currentTime + at
    const src = ctx.createBufferSource()
    const filter = ctx.createBiquadFilter()
    const gain = ctx.createGain()
    src.buffer = noiseBuffer
    filter.type = 'lowpass'
    filter.frequency.value = cutoff
    gain.gain.setValueAtTime(volume, start)
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration)
    src.connect(filter)
    filter.connect(gain)
    gain.connect(master)
    src.start(start)
    src.stop(start + duration + 0.02)
  }

  const arpeggio = (notes, gap, length, type = 'square') =>
    notes.forEach((freq, i) => tone(freq, length, { type, at: i * gap, volume: 0.8 }))

  const effects = {
    jump: () => tone(300, 0.14, { slide: 2.2, volume: 0.6 }),
    jump2: () => tone(420, 0.12, { slide: 2.1, volume: 0.5 }),
    dash: () => noise(0.14, { volume: 0.45, cutoff: 3200 }),
    coin: () => arpeggio([NOTE.E6, NOTE.C6 * 1.5], 0.05, 0.07),
    build: () => {
      noise(0.05, { volume: 0.6, cutoff: 1800 })
      noise(0.05, { at: 0.09, volume: 0.6, cutoff: 1800 })
    },
    tea: () => arpeggio([NOTE.G4, NOTE.C5, NOTE.G5], 0.08, 0.12, 'triangle'),
    ping: () => arpeggio([NOTE.A5, NOTE.E6], 0.07, 0.12, 'triangle'),
    land: () => noise(0.07, { volume: 0.5, cutoff: 600 }),
    collect: () => arpeggio([NOTE.C5, NOTE.E5, NOTE.G5, NOTE.C6], 0.06, 0.1),
    door: () => {
      tone(NOTE.A5, 0.08, { type: 'triangle', volume: 0.7 })
      tone(NOTE.E6, 0.14, { type: 'triangle', at: 0.07, volume: 0.6 })
    },
    secret: () => arpeggio([NOTE.G4, NOTE.C5, NOTE.E5, NOTE.G5, NOTE.E5, NOTE.G5, NOTE.C6], 0.075, 0.12, 'triangle'),
    fanfare: () => arpeggio([NOTE.C5, NOTE.C5, NOTE.C5, NOTE.G5, NOTE.E5, NOTE.G5, NOTE.C6, NOTE.E6], 0.09, 0.14),
    meow: () => {
      tone(620, 0.12, { type: 'sawtooth', slide: 1.35, volume: 0.35 })
      tone(840, 0.22, { type: 'sawtooth', at: 0.11, slide: 0.55, volume: 0.35 })
    },
    pop: () => noise(0.25, { volume: 0.35, cutoff: 2400 }),
    bell: () => {
      tone(NOTE.G4, 0.6, { type: 'triangle', volume: 0.7 })
      tone(NOTE.G4 * 2.01, 0.4, { type: 'sine', volume: 0.3 })
    },
  }

  return {
    unlock() {
      const c = ensure()
      if (c && c.state === 'suspended') c.resume().catch(() => {})
    },
    play(name) {
      if (!enabled || !ctx || ctx.state !== 'running') return
      effects[name]?.()
    },
    setEnabled(value) {
      enabled = value
    },
    close() {
      ctx?.close().catch(() => {})
    },
  }
}
