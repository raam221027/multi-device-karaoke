import { festiveClock } from '../lib/festiveClock'
import { isLite } from '../lib/lite'
import { useNow } from '../lib/useNow'
import FireworksCanvas from './FireworksCanvas'
import Lights from './Lights'
import Parol from './Parol'

const two = (n: number) => String(n).padStart(2, '0')

function Tile({ value, label }: { value: string; label: string }) {
  return (
    <div className="flex flex-col items-center rounded-[0.6cqw] bg-white/5 py-[0.7cqh]">
      <span className="text-[length:max(18px,1.8cqw)] leading-none font-extrabold tabular-nums text-ink">{value}</span>
      <span className="mt-[0.4cqh] text-[length:max(9px,0.7cqw)] tracking-[0.12em] text-muted">{label}</span>
    </div>
  )
}

// The show for the small card (fireworks-js): the same rockets and bursts as the idle screen, but small and few.
const CARD_SHOW = {
  hue: { min: 0, max: 360 },
  delay: { min: 14, max: 32 },
  rocketsPoint: { min: 30, max: 70 },
  intensity: 22,
  particles: 34,
  explosion: 3,
  flickering: 50,
  traceLength: 2,
  traceSpeed: 7,
  gravity: 1.2,
  lineStyle: 'round',
  lineWidth: { explosion: { min: 1, max: 2.4 }, trace: { min: 1, max: 1.6 } },
  mouse: { click: false, move: false, max: 1 },
  sound: { enabled: false },
} as const

/**
 * Fireworks inside the card. The canvas fills the card, and the card clips it, so it is never over the video.
 * If the library can't load, the CSS bursts below (a flash and streaking sparks) take over.
 */
function Fireworks() {
  return (
    <FireworksCanvas
      options={CARD_SHOW}
      className="pointer-events-none absolute inset-0 overflow-hidden motion-reduce:hidden"
      fallback={<CssFireworks />}
    />
  )
}

/** A few small bursts one after another, each with a flash and streaking sparks, sized to fit the card. */
function CssFireworks() {
  const bursts = [
    { x: '24%', y: '36%', c: '#ffd45e', d: 0, r: '2.4cqw' },
    { x: '76%', y: '26%', c: '#ff4d5e', d: 0.8, r: '2.1cqw' },
    { x: '50%', y: '58%', c: '#52d68f', d: 1.6, r: '2.6cqw' },
    { x: '22%', y: '72%', c: '#6ec1ff', d: 2.3, r: '2.1cqw' },
    { x: '78%', y: '66%', c: '#ff8fd1', d: 3, r: '2.4cqw' },
  ]
  const rings = [
    { count: 8, scale: 0.6, turn: 0 },
    { count: 14, scale: 1, turn: 6 },
  ]
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden motion-reduce:hidden">
      {bursts.map((b, i) => (
        <div key={i} className="fw-burst fw-big fw-card" style={{ left: b.x, top: b.y, ['--fw' as string]: b.c, ['--d' as string]: `${b.d}s` }}>
          <span className="fw-flash" />
          {rings.flatMap((ring, ri) =>
            Array.from({ length: ring.count }, (_, k) => (
              <span
                key={`${ri}-${k}`}
                className="fw-particle"
                style={{
                  ['--r' as string]: `calc(${b.r} * ${ring.scale})`,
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

/**
 * The Christmas card at the bottom of the TV's side panel: parols hanging over a countdown to
 * Christmas (then New Year), a greeting on the big days, and fireworks at midnight on New Year.
 * `at` is for testing; normally it follows the clock.
 */
export default function FestiveCountdown({ at }: { at?: Date }) {
  const ticking = useNow()
  const now = at ?? ticking
  const clock = festiveClock(now)

  let body
  let fireworks = false
  if (clock.kind === 'countdown') {
    const total = Math.max(0, Math.floor(clock.ms / 1000))
    const days = Math.floor(total / 86400)
    const hours = Math.floor((total % 86400) / 3600)
    const minutes = Math.floor((total % 3600) / 60)
    const seconds = total % 60
    // The final minute: one big seconds number that beats every second, so a singer can read it from across the room.
    // It turns gold for the last ten.
    const finalMinute = total <= 59
    const lastTen = total <= 10
    body = (
      <>
        {/* The card is its own container, so the text is sized from the card's width (cqi) and always fits it:
            "BAGONG TAON" on one line, the "IN" on a line of its own below. */}
        <p className="w-full [container-type:inline-size] text-center leading-tight font-bold whitespace-nowrap text-gold">
          <span className="block text-[length:12.5cqi] tracking-[0.03em]">{clock.label.slice(0, clock.label.lastIndexOf(' '))}</span>
          <span className="block text-[length:12.5cqi] tracking-[0.03em]">{clock.label.slice(clock.label.lastIndexOf(' ') + 1)}</span>
        </p>
        {finalMinute ? (
          <div className="flex w-full [container-type:inline-size] flex-col items-center rounded-[0.8cqw] bg-white/5 py-[1.2cqh]">
            <span key={seconds} className={`tick-beat text-[length:42cqi] leading-none font-extrabold tabular-nums ${lastTen ? 'text-gold' : 'text-ink'}`}>
              {seconds}
            </span>
            <span className="mt-[0.6cqh] text-[length:max(9px,0.75cqw)] tracking-[0.2em] text-muted">SECONDS</span>
          </div>
        ) : (
          <>
            <div className="festive-tiles grid w-full grid-cols-2 gap-[0.5cqw]">
              <Tile value={String(days)} label="DAYS" />
              <Tile value={two(hours)} label="HRS" />
              <Tile value={two(minutes)} label="MIN" />
              <Tile value={two(seconds)} label="SEC" />
            </div>
            {/* On a short screen the tiles give way to two plain lines, with room to breathe inside the card. */}
            <p className="festive-line hidden leading-tight font-extrabold tabular-nums text-ink">
              <span className="block text-[15px]">{days} {days === 1 ? 'day' : 'days'}</span>
              <span className="block text-[13px] text-muted">{two(hours)}:{two(minutes)}:{two(seconds)}</span>
            </p>
          </>
        )}
      </>
    )
  } else if (clock.kind === 'christmas') {
    body = (
      <p className="w-full [container-type:inline-size] py-[1cqh] text-center leading-tight font-extrabold text-balance text-gold">
        <span className="block text-[length:15cqi]">Maligayang Pasko!</span>
      </p>
    )
  } else {
    fireworks = clock.celebrating
    // Sized from the card's width (cqi), so "2027!" never breaks across two lines.
    body = (
      <p className="w-full [container-type:inline-size] py-[0.6cqh] text-center leading-tight font-extrabold text-balance text-gold">
        <span className="block text-[length:15cqi]">Happy New Year</span>
        <span className="block text-[length:30cqi]">{clock.year}!</span>
      </p>
    )
  }

  return (
    <section
      aria-label={clock.kind === 'countdown' ? `${clock.label.toLowerCase()} countdown` : 'Season greeting'}
      className="festive-card relative mb-[1cqh] flex w-[calc(100%-1.6cqw)] shrink-0 flex-col items-center gap-[1cqh] overflow-hidden rounded-[1.2cqw] border border-[#ffd45e]/20 bg-gradient-to-b from-[#1a2a21] to-[#0f1914] px-[1.2cqw] pt-[9.5cqh] pb-[1.6cqh] text-center">
      {/* On a short screen (a phone held sideways) the string of lights and the twinkles are dropped so the card fits,
          but the lanterns stay; see index.css. */}
      <div className="contents">
        {/* Lights along the top edge, with the parols hanging from them */}
        <div className="festive-lights pointer-events-none absolute inset-x-0 top-0">
          <Lights viewW={200} count={6} swags={2} sag={7} />
        </div>
        {/* Parols hanging from the top edge of the card */}
        <Parol color="red" width="min(3cqw, 7cqh)" side="left" offset="6%" top="-0.5cqh" delay={0} />
        <Parol color="gold" width="min(2.4cqw, 5.6cqh)" side="left" offset="calc(50% - 1.2cqw)" top="-1.5cqh" delay={0.9} />
        <Parol color="green" width="min(3cqw, 7cqh)" side="right" offset="6%" top="-0.5cqh" delay={1.6} />
        <p aria-hidden className="festive-twinkle twinkle text-[length:max(10px,0.8cqw)] tracking-[0.5em] text-gold">
          ✦ ★ ✦
        </p>
      </div>
      {body}
      {fireworks && !isLite() && <Fireworks />}
    </section>
  )
}
