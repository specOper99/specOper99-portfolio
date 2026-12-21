// Rain and dust storms, drawn over the street but under the player.

const wrap = (value, size) => ((value % size) + size) % size

export const drawWeather = (ctx, kind, { vw, vh, groundY, cam, time, still }) => {
  const t = still ? 0 : time
  if (kind === 'rain') {
    ctx.fillStyle = 'rgba(18,24,52,0.22)'
    ctx.fillRect(0, 0, vw, vh)
    ctx.fillStyle = 'rgba(190,215,255,0.5)'
    const drops = Math.round(vw / 4)
    for (let i = 0; i < drops; i += 1) {
      const speed = 5 + (i % 3)
      const y = wrap(i * 71 + t * speed, groundY + 10) - 5
      const x = wrap(i * 37 - cam * 0.8 - t * 1.2, vw)
      ctx.fillRect(Math.round(x), Math.round(y), 1, 4)
    }
    // Splashes on the ground
    ctx.fillStyle = 'rgba(220,235,255,0.55)'
    for (let i = 0; i < drops / 4; i += 1) {
      const beat = Math.floor(t / 7) + i
      const x = Math.round(wrap(i * 53 + beat * 97 - cam, vw))
      const wide = (Math.floor(t / 3) + i) % 2
      ctx.fillRect(x - wide, groundY - 1, 1 + wide * 2, 1)
    }
  } else if (kind === 'dust') {
    ctx.fillStyle = 'rgba(214,140,72,0.30)'
    ctx.fillRect(0, 0, vw, vh)
    for (let i = 0; i < 5; i += 1) {
      const w = 90 + i * 24
      const x = wrap(i * 131 + t * (0.7 + i * 0.15) - cam * 0.4, vw + w * 2) - w
      ctx.fillStyle = `rgba(232,176,110,${0.1 + (i % 3) * 0.03})`
      for (let j = 0; j < 4; j += 1) ctx.fillRect(Math.round(x + j * 9), groundY - 24 - i * 26 + j * 7, w - j * 18, 7)
    }
    ctx.fillStyle = 'rgba(255,222,170,0.6)'
    for (let i = 0; i < vw / 6; i += 1) {
      const x = wrap(i * 47 + t * (2.4 + (i % 4) * 0.5) - cam, vw)
      const y = wrap(i * 29, groundY - 4)
      ctx.fillRect(Math.round(x), Math.round(y + Math.sin((t + i * 20) * 0.05) * 3), 2 + (i % 3), 1)
    }
  }
}
