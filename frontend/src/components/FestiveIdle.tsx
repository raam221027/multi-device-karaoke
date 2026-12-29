import { useEffect, useState } from 'react'
import { festiveClock, type FestiveClock } from '../lib/festiveClock'
import { isLite } from '../lib/lite'
import { useNow } from '../lib/useNow'
import FireworksCanvas from './FireworksCanvas'
import Lights from './Lights'
import Parol from './Parol'

// The big show is only for the idle screen, where there is no video to cover: YouTube does not allow anything
// in front of its player. During a song only the small card in the side panel celebrates (FestiveCountdown).
const SHOW_MS = 30_000
// Midnight passed while a song was playing? The show still plays the first time the screen goes idle, for this long.
const CATCHUP_MS = 10 * 60_000

const COLORS = ['#ffd45e', '#ff4d5e', '#52d68f', '#ffffff', '#6ec1ff', '#ff8fd1']

// One burst every couple of seconds for the whole show, spread across the screen so no spot stays dark.
const BURSTS = Array.from({ length: 14 }, (_, i) => ({
  x: `${[18, 78, 48, 12, 66, 32, 88, 54, 24, 72, 40, 90, 8, 60][i]}%`,
  y: `${[30, 24, 42, 64, 62, 18, 52, 76, 46, 40, 70, 30, 34, 22][i]}%`,
  color: COLORS[i % COLORS.length],
  delay: `${(i * 2.05).toFixed(2)}s`,
  radius: `${9 + (i % 4) * 2.2}cqw`,
}))

const two = (n: number) => String(n).padStart(2, '0')

function shownKey(year: number) {
  return `karaoke.festive.fireworks.${year}`
}

function alreadyShown(year: number): boolean {
  try {
    return localStorage.getItem(shownKey(year)) !== null
  } catch {
    return false
  }
}

function markShown(year: number) {
  try {
    localStorage.setItem(shownKey(year), '1')
  } catch {
    // Storage unavailable; the show may play again on a reload.
  }
}

/**
 * True for SHOW_MS once, within CATCHUP_MS after midnight on New Year, starting the moment this screen is idle.
 * A preview (`at` given) always plays and never remembers it.
 */
function useFireworksShow(clock: FestiveClock, now: Date, preview: boolean): boolean {
  const [playing, setPlaying] = useState(false)
  const year = now.getFullYear()
  const sinceMidnight = now.getTime() - new Date(year, 0, 1).getTime()
  const eligible = clock.kind === 'newyear' && sinceMidnight < CATCHUP_MS && (preview || !alreadyShown(year))

  useEffect(() => {
    if (!eligible) return
    const start = window.setTimeout(() => setPlaying(true), 0)
    const end = window.setTimeout(() => {
      setPlaying(false)
      if (!preview) markShown(year)
    }, SHOW_MS)
    return () => {
      window.clearTimeout(start)
      window.clearTimeout(end)
    }
  }, [eligible, preview, year])

  return playing
}

// Three rings of sparks per burst, so it blooms like a firework rather than a single circle.
const RINGS = [
  { count: 12, scale: 0.55, turn: 0, white: true },
  { count: 18, scale: 0.8, turn: 10, white: false },
  { count: 24, scale: 1, turn: 5, white: false },
]

// The look of the show (fireworks-js): rockets that rise, burst, and fall with gravity, in every color.
const SHOW_OPTIONS = {
  hue: { min: 0, max: 360 },
  delay: { min: 24, max: 50 },
  rocketsPoint: { min: 25, max: 75 },
  intensity: 36,
  particles: 80,
  explosion: 6,
  flickering: 55,
  traceLength: 3,
  traceSpeed: 9,
  lineStyle: 'round',
  lineWidth: { explosion: { min: 1.5, max: 4 }, trace: { min: 1, max: 2.5 } },
  mouse: { click: false, move: false, max: 1 },
  sound: { enabled: false },
} as const

/**
 * The show itself, over the whole screen. Above the card so the show isn't hidden behind it. Safe here: this
 * screen has no video, and nothing can be touched. If the library can't load, the CSS bursts below take over.
 */
function BigFireworks() {
  return (
    <FireworksCanvas
      options={SHOW_OPTIONS}
      className="pointer-events-none absolute inset-0 z-[25] overflow-hidden motion-reduce:hidden"
      fallback={<CssFireworks />}
    />
  )
}

function CssFireworks() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 z-[25] overflow-hidden motion-reduce:hidden">
      {BURSTS.map((b, i) => (
        <div key={i} className="fw-burst fw-big" style={{ left: b.x, top: b.y, ['--d' as string]: b.delay, ['--fw' as string]: b.color }}>
          <span className="fw-flash" />
          {RINGS.flatMap((ring, ri) =>
            Array.from({ length: ring.count }, (_, k) => (
              <span
                key={`${ri}-${k}`}
                className="fw-particle"
                style={{
                  ['--fw' as string]: ring.white ? '#ffffff' : b.color,
                  ['--r' as string]: `calc(${b.radius} * ${ring.scale})`,
                  ['--a' as string]: `${ring.turn + k * (360 / ring.count)}deg`,
                }}
              />
            )),
          )}
        </div>
      ))}
    </div>
  )
}

function Tile({ value, label }: { value: string; label: string }) {
  return (
    <div className="flex min-w-[10cqw] flex-col items-center rounded-[1.2cqw] bg-white/5 px-[1.6cqw] py-[min(1.2cqw,1.8cqh)]">
      <span className="text-[length:max(26px,min(5.4cqw,10cqh))] leading-none font-extrabold tabular-nums text-ink">{value}</span>
      <span className="mt-[min(0.8cqw,1cqh)] text-[length:max(10px,min(1.2cqw,2.2cqh))] tracking-[0.18em] text-muted">{label}</span>
    </div>
  )
}

/**
 * The idle screen's Christmas card, big: lights and parols over a countdown to Christmas (then New Year), a greeting
 * on the big days, and a full-screen fireworks show at midnight on New Year. Lives in the invitation, so it only
 * ever shows when no video is playing. `at` is for previews; normally it follows the clock.
 */
export default function FestiveIdle({ at }: { at?: Date }) {
  const ticking = useNow()
  const now = at ?? ticking
  const clock = festiveClock(now)
  const show = useFireworksShow(clock, now, at !== undefined)

  let body
  if (clock.kind === 'countdown') {
    const total = Math.max(0, Math.floor(clock.ms / 1000))
    const days = Math.floor(total / 86400)
    const hours = Math.floor((total % 86400) / 3600)
    const minutes = Math.floor((total % 3600) / 60)
    const seconds = total % 60
    // The last minute is one big number, readable from across the room. It turns gold for the last ten.
    const finalMinute = total <= 59
    const lastTen = total <= 10
    body = (
      <>
        <p className="text-[length:max(14px,min(2.1cqw,4cqh))] font-bold tracking-[0.22em] text-gold">{clock.label}</p>
        {finalMinute ? (
          <div className="flex flex-col items-center">
            <span
              key={seconds}
              className={`tick-beat text-[length:max(48px,min(11cqw,16cqh))] leading-none font-extrabold tabular-nums ${lastTen ? 'text-gold' : 'text-ink'}`}>
              {seconds}
            </span>
            <span className="mt-[1cqw] text-[length:max(11px,1.4cqw)] tracking-[0.3em] text-muted">SECONDS</span>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-center gap-[1.4cqw]">
            <Tile value={String(days)} label="DAYS" />
            <Tile value={two(hours)} label="HRS" />
            <Tile value={two(minutes)} label="MIN" />
            <Tile value={two(seconds)} label="SEC" />
          </div>
        )}
      </>
    )
  } else if (clock.kind === 'christmas') {
    body = <p className="text-[length:max(30px,6cqw)] leading-tight font-extrabold text-gold">Maligayang Pasko!</p>
  } else {
    body = (
      <p className="leading-tight font-extrabold text-gold">
        <span className="block text-[length:max(18px,3cqw)]">Happy New Year</span>
        <span className="block text-[length:max(44px,8cqw)]">{clock.year}!</span>
      </p>
    )
  }

  return (
    <>
      {/* A weak device keeps the countdown and the greeting but skips the show. */}
      {show && !isLite() && <BigFireworks />}
      {/* Lights along the top, with the parols hanging from them */}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 z-10">
        <Lights viewW={1000} count={24} swags={6} sag={14} />
      </div>
      <Parol color="red" width="min(4cqw, 8cqh)" side="right" offset="24%" top="1.2cqh" delay={0} />
      <Parol color="gold" width="min(3.4cqw, 7cqh)" side="right" offset="46%" top="0cqh" delay={0.9} />
      <Parol color="green" width="min(4cqw, 8cqh)" side="right" offset="68%" top="1.2cqh" delay={1.6} />
      <section
        aria-label={clock.kind === 'countdown' ? `${clock.label.toLowerCase()} countdown` : 'Season greeting'}
        className="relative z-10 flex flex-col items-center gap-[min(1.2cqw,1.8cqh)] self-stretch rounded-[2cqw] border border-[#ffd45e]/20 bg-gradient-to-b from-[#1a2a21] to-[#0f1914] px-[3cqw] py-[min(1.6cqw,2.4cqh)] text-center">
        {body}
      </section>
    </>
  )
}
