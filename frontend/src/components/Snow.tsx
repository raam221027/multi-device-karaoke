import { useLocation } from 'react-router-dom'
import { isLite } from '../lib/lite'
import { useTheme } from '../lib/theme'

const FLAKES = Array.from({ length: 34 }, (_, i) => ({
  left: (i * 29 + 7) % 100,
  size: 3 + ((i * 7) % 5),
  duration: 11 + ((i * 13) % 9),
  delay: -((i * 17) % 20),
  drift: ((i * 19) % 80) - 20,
  opacity: 0.35 + ((i * 11) % 5) * 0.1,
}))

/** A gentle snowfall over the page while the Christmas theme is on. Never over the TV's video. */
export default function Snow() {
  const theme = useTheme()
  const path = useLocation().pathname
  const onScreen = path.startsWith('/display') || path.startsWith('/screen')
  if (theme !== 'pasko' || onScreen || isLite()) return null
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-[5] overflow-hidden">
      {FLAKES.map((f, i) => (
        <span
          key={i}
          className="snowflake"
          style={{
            left: `${f.left}%`,
            width: f.size,
            height: f.size,
            animationDuration: `${f.duration}s`,
            animationDelay: `${f.delay}s`,
            ['--snow-x' as string]: `${f.drift}px`,
            ['--snow-o' as string]: f.opacity,
          }}
        />
      ))}
    </div>
  )
}
