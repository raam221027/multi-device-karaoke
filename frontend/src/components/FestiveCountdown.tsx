import { useEffect, useState } from 'react'
import { festiveClock } from '../lib/festiveClock'
import Lights from './Lights'
import Parol from './Parol'

/** A clock that ticks once a second. */
function useNow(): Date {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000)
    return () => window.clearInterval(id)
  }, [])
  return now
}

const two = (n: number) => String(n).padStart(2, '0')

function Tile({ value, label }: { value: string; label: string }) {
  return (
    <div className="flex flex-col items-center rounded-[0.6cqw] bg-white/5 py-[0.7cqh]">
      <span className="text-[length:max(18px,1.8cqw)] leading-none font-extrabold tabular-nums text-ink">{value}</span>
      <span className="mt-[0.4cqh] text-[length:max(9px,0.7cqw)] tracking-[0.12em] text-muted">{label}</span>
    </div>
  )
}

/** Fireworks inside the card: a few bursts of dots, one after another. */
function Fireworks() {
  const bursts = [
    { x: '26%', y: '38%', c: '#ffd45e', d: 0 },
    { x: '74%', y: '28%', c: '#ff4d5e', d: 0.8 },
    { x: '50%', y: '56%', c: '#52d68f', d: 1.6 },
    { x: '22%', y: '70%', c: '#ffffff', d: 2.3 },
    { x: '78%', y: '64%', c: '#ffd45e', d: 3 },
  ]
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden motion-reduce:hidden">
      {bursts.map((b, i) => (
        <div key={i} className="fw-burst" style={{ left: b.x, top: b.y, ['--fw' as string]: b.c, ['--d' as string]: `${b.d}s` }}>
          {Array.from({ length: 14 }, (_, k) => (
            <span key={k} className="fw-particle" style={{ ['--a' as string]: `${k * (360 / 14)}deg` }} />
          ))}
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
        <p className="text-[length:max(10px,0.75cqw)] font-bold tracking-[0.12em] whitespace-nowrap text-gold">{clock.label}</p>
        {finalMinute ? (
          <div className="flex w-full flex-col items-center rounded-[0.8cqw] bg-white/5 py-[1.2cqh]">
            <span key={seconds} className={`tick-beat text-[length:max(40px,5.2cqw)] leading-none font-extrabold tabular-nums ${lastTen ? 'text-gold' : 'text-ink'}`}>
              {seconds}
            </span>
            <span className="mt-[0.6cqh] text-[length:max(9px,0.75cqw)] tracking-[0.2em] text-muted">SECONDS</span>
          </div>
        ) : (
          <div className="grid w-full grid-cols-2 gap-[0.5cqw]">
            <Tile value={String(days)} label="DAYS" />
            <Tile value={two(hours)} label="HRS" />
            <Tile value={two(minutes)} label="MIN" />
            <Tile value={two(seconds)} label="SEC" />
          </div>
        )}
      </>
    )
  } else if (clock.kind === 'christmas') {
    body = <p className="py-[1cqh] text-[length:max(15px,1.5cqw)] leading-tight font-extrabold text-gold">Maligayang Pasko!</p>
  } else {
    fireworks = clock.celebrating
    body = (
      <p className="py-[0.6cqh] leading-tight font-extrabold text-gold">
        <span className="block text-[length:max(12px,1.05cqw)] whitespace-nowrap">Happy New Year</span>
        <span className="block text-[length:max(24px,2.6cqw)]">{clock.year}!</span>
      </p>
    )
  }

  return (
    <section
      aria-label={clock.kind === 'countdown' ? `${clock.label.toLowerCase()} countdown` : 'Season greeting'}
      className="relative mt-auto flex w-full shrink-0 flex-col items-center gap-[1cqh] overflow-hidden rounded-[1.2cqw] border border-[#ffd45e]/20 bg-gradient-to-b from-[#1a2a21] to-[#0f1914] px-[0.7cqw] pt-[9.5cqh] pb-[1.6cqh] text-center">
      {/* Lights along the top edge, with the parols hanging from them */}
      <div className="pointer-events-none absolute inset-x-0 top-0">
        <Lights viewW={200} count={6} swags={2} sag={7} />
      </div>
      {/* Parols hanging from the top edge of the card */}
      <Parol color="red" width="min(3cqw, 7cqh)" side="left" offset="6%" top="-0.5cqh" delay={0} />
      <Parol color="gold" width="min(2.4cqw, 5.6cqh)" side="left" offset="calc(50% - 1.2cqw)" top="-1.5cqh" delay={0.9} />
      <Parol color="green" width="min(3cqw, 7cqh)" side="right" offset="6%" top="-0.5cqh" delay={1.6} />
      <p aria-hidden className="twinkle text-[length:max(10px,0.8cqw)] tracking-[0.5em] text-gold">
        ✦ ★ ✦
      </p>
      {body}
      {fireworks && <Fireworks />}
    </section>
  )
}
