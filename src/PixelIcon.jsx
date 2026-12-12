import { ICONS, gridToRects } from './pixel.js'

const rectCache = new Map()

export default function PixelIcon({ name, size = 24, className }) {
  const icon = ICONS[name]
  if (!icon) return null
  if (!rectCache.has(name)) rectCache.set(name, gridToRects(icon))
  const rects = rectCache.get(name)
  const width = icon.grid[0].length
  const height = icon.grid.length

  return (
    <svg
      className={className}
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
