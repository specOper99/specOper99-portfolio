import { ICONS, gridToRects } from './pixel.js'

const rectCache = new Map()

// Draws a named icon from ICONS, or any { grid, colors } passed as `source` (give it a unique `cacheKey`).
export default function PixelIcon({ name, source, cacheKey, size = 24, className }) {
  const icon = source || ICONS[name]
  if (!icon) return null
  const key = cacheKey || name
  if (!rectCache.has(key)) rectCache.set(key, gridToRects(icon))
  const rects = rectCache.get(key)
  const width = icon.grid[0].length
  const height = icon.grid.length

  return (
    <svg
      className={className ? `pixel-icon ${className}` : 'pixel-icon'}
      width={size}
      height={(size * height) / width}
      viewBox={`0 0 ${width} ${height}`}
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      {rects.map((rect, index) => (
        <rect key={index} x={rect.x} y={rect.y} width={rect.w} height={1} fill={rect.fill} />
      ))}
    </svg>
  )
}
