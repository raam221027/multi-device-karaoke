import type { CSSProperties } from 'react'

/** Light and shade of each lantern: the two sides of every point of the star. */
const PALETTES = {
  red: ['#ff5a67', '#c81d2e'],
  gold: ['#ffe27a', '#e0a923'],
  green: ['#52d68f', '#1f9a5c'],
} as const

const CX = 60
const CY = 80
const OUTER = 56
const INNER = 23

// The ten corners of a five-point star, starting at the top tip.
const CORNERS = Array.from({ length: 10 }, (_, i) => {
  const angle = ((-90 + i * 36) * Math.PI) / 180
  const r = i % 2 === 0 ? OUTER : INNER
  return [CX + r * Math.cos(angle), CY + r * Math.sin(angle)] as const
})

// Each point of the star is split down the middle into a light and a dark wedge (ten in all),
// like the lit panels of a San Fernando lantern.
const WEDGES = [0, 2, 4, 6, 8].flatMap((tip) => {
  const left = CORNERS[(tip + 9) % 10]
  const right = CORNERS[(tip + 1) % 10]
  const top = CORNERS[tip]
  return [
    { points: `${CX},${CY} ${top[0]},${top[1]} ${left[0]},${left[1]}`, shade: 0 },
    { points: `${CX},${CY} ${top[0]},${top[1]} ${right[0]},${right[1]}`, shade: 1 },
  ]
})

/**
 * One parol: a five-point star lantern on a string, with a ribbon tail. Its panels light up
 * in turn, it sways a little, and it burns brighter when `bright` is on (the score has landed).
 */
export default function Parol({
  color,
  width,
  top = '0px',
  side,
  offset,
  delay = 0,
  bright = false,
}: {
  color: keyof typeof PALETTES
  /** CSS length, e.g. "min(14cqw, 24cqh)". */
  width: string
  /** How far down it hangs, CSS length. */
  top?: string
  side: 'left' | 'right'
  /** Distance from that side, CSS length. */
  offset: string
  delay?: number
  bright?: boolean
}) {
  const [light, dark] = PALETTES[color]
  const style: CSSProperties = {
    position: 'absolute',
    top,
    [side]: offset,
    width,
    animationDelay: `${delay}s`,
    ['--parol' as string]: light,
  }
  return (
    <div className={`parol-sway pointer-events-none ${bright ? 'parol-bright' : ''}`} style={style} aria-hidden>
      <svg viewBox="0 0 120 200" overflow="visible" className="block w-full">
        {/* The string, long enough to reach the top edge */}
        <line x1={CX} y1={-500} x2={CX} y2={26} stroke="#d9c27a" strokeWidth="1.6" />
        <ellipse cx={CX} cy={26} rx="7" ry="4.5" fill="#ffd45e" />
        <defs>
          <radialGradient id={`core-${color}`}>
            <stop offset="0%" stopColor="#fffbe0" />
            <stop offset="60%" stopColor="#ffe9a0" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#ffe9a0" stopOpacity="0" />
          </radialGradient>
        </defs>
        {/* Ribbon tail */}
        {[
          { x: -9, c: '#ff5a67', d: 0 },
          { x: 0, c: '#ffd45e', d: 0.2 },
          { x: 9, c: '#52d68f', d: 0.4 },
        ].map((r, i) => (
          <g key={i} className="parol-ribbon" style={{ animationDelay: `${delay + r.d}s` }}>
            <path d={`M${CX + r.x * 0.4} 112 q${r.x - 8} 22 ${r.x} 42 t${-r.x * 0.5} 40`} stroke={r.c} strokeWidth="4.5" strokeLinecap="round" fill="none" />
            <circle cx={CX + r.x * 0.5 + (i === 1 ? 0 : r.x > 0 ? -4 : 4)} cy="197" r="4" fill={r.c} />
          </g>
        ))}
        {/* The star */}
        <g className="parol-body">
          {WEDGES.map((w, k) => (
            <polygon
              key={k}
              points={w.points}
              fill={w.shade === 0 ? light : dark}
              className="parol-wedge"
              style={{ animationDelay: `${delay + k * 0.16}s` }}
            />
          ))}
          <polygon points={CORNERS.map((c) => c.join(',')).join(' ')} fill="none" stroke="#ffd45e" strokeWidth="2.4" strokeLinejoin="round" />
          <circle cx={CX} cy={CY} r="26" fill={`url(#core-${color})`} />
        </g>
      </svg>
    </div>
  )
}

/** The lanterns hung along the top of the Christmas scoring screen: clear of the score in the middle. */
export function Parols({ bright }: { bright: boolean }) {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden motion-reduce:[&_*]:!animation-none">
      <Parol color="red" width="min(15cqw, 26cqh)" side="left" offset="3cqw" top="0cqh" delay={0} bright={bright} />
      <Parol color="gold" width="min(11cqw, 19cqh)" side="left" offset="19cqw" top="-6cqh" delay={0.7} bright={bright} />
      <Parol color="green" width="min(11cqw, 19cqh)" side="right" offset="19cqw" top="-4cqh" delay={1.3} bright={bright} />
      <Parol color="red" width="min(15cqw, 26cqh)" side="right" offset="3cqw" top="1cqh" delay={0.4} bright={bright} />
    </div>
  )
}
