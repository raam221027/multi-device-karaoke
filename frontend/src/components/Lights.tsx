import type { CSSProperties } from 'react'

const COLORS = ['#ff4d5e', '#ffd45e', '#52d68f', '#fff1cf']

/**
 * A string of Christmas lights: small bulbs hung from a wire that sags in swags. The glow
 * travels slowly along it (never a fast flash). `bright` lights it up fully, otherwise it
 * burns low, like the score screen before the score lands.
 */
export default function Lights({
  viewW = 1000,
  count = 30,
  swags = 6,
  sag = 16,
  bright = true,
  className = '',
  style,
}: {
  /** Width of the drawing; bulbs keep their size relative to it, so use a smaller number for a narrow place. */
  viewW?: number
  /** Bulbs in all. Should divide evenly by `swags`. */
  count?: number
  swags?: number
  sag?: number
  bright?: boolean
  className?: string
  style?: CSSProperties
}) {
  const height = sag + 28
  const swagW = viewW / swags
  const perSwag = Math.max(1, Math.round(count / swags))

  let wire = 'M0 3'
  for (let s = 0; s < swags; s++) wire += ` Q${s * swagW + swagW / 2} ${3 + 2 * sag} ${(s + 1) * swagW} 3`

  const bulbs: { x: number; y: number; color: string; i: number }[] = []
  for (let s = 0; s < swags; s++) {
    for (let k = 1; k <= perSwag; k++) {
      const t = k / (perSwag + 1)
      const i = bulbs.length
      bulbs.push({ x: s * swagW + t * swagW, y: 3 + 4 * sag * t * (1 - t), color: COLORS[i % COLORS.length], i })
    }
  }

  return (
    <svg
      aria-hidden
      viewBox={`0 0 ${viewW} ${height}`}
      preserveAspectRatio="xMidYMin meet"
      className={`pointer-events-none block w-full transition-opacity duration-700 ${className}`}
      style={{ opacity: bright ? 1 : 0.5, ...style }}
    >
      <path d={wire} fill="none" stroke="#2a3a30" strokeWidth="1.6" />
      {bulbs.map((b) => (
        <g key={b.i} className="bulb" style={{ animationDelay: `${(b.i * 0.28).toFixed(2)}s` }}>
          <circle cx={b.x} cy={b.y + 9} r="11" fill={b.color} opacity="0.22" />
          <rect x={b.x - 1.8} y={b.y} width="3.6" height="4.5" rx="1" fill="#33463a" />
          <ellipse cx={b.x} cy={b.y + 9} rx="4.2" ry="5.8" fill={b.color} />
          <ellipse cx={b.x - 1.2} cy={b.y + 7.2} rx="1.2" ry="1.8" fill="#fff" opacity="0.55" />
        </g>
      ))}
    </svg>
  )
}
