import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { shortSongName } from '../lib/format'
import { isTopScore, scoreMessage } from '../lib/score'
import { useTheme } from '../lib/theme'
import Lights from './Lights'
import { Parols } from './Parol'
import { playScoringAudio, SCORING, type ScoringAudio } from '../lib/scoringAudio'
import type { QueueItem } from '../lib/types'

/** Ring width as a multiple of the number's font size, by how many digits it has. */
const RING_SCALE: Record<number, number> = { 1: 1.9, 2: 2.2, 3: 2.6 }
const RING_R = 44
const RING_C = 2 * Math.PI * RING_R
const CONFETTI = ['var(--color-accent)', 'var(--color-lilac)', 'var(--color-peach)', 'var(--color-ink)']
// Christmas: red, green, gold and white.
const CONFETTI_PASKO = ['var(--color-accent)', '#3fbf7f', 'var(--color-gold)', 'var(--color-ink)']

/** 2 to 5 stars: scores run 72 to 100, so this spreads them out. */
function starsFor(score: number): number {
  if (score >= 96) return 5
  if (score >= 90) return 4
  if (score >= 82) return 3
  return 2
}

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * The videoke moment after a song plays to the end: the build-up sound, the
 * score counting up around a filling ring, then stars and confetti when it
 * lands. Lasts SCORING.total, then `onDone`.
 * Display only: phones never render this, so they never play its sounds.
 */
export default function ScoringScreen({ item, score, volume, onDone }: {
  item: QueueItem
  score: number
  /** 0 to 100, the room's scoring volume. */
  volume: number
  onDone: () => void
}) {
  const [shown, setShown] = useState<number | null>(null)
  const [revealed, setRevealed] = useState(false)
  const audio = useRef<ScoringAudio | null>(null)

  const latest = useRef({ volume, onDone })
  useLayoutEffect(() => {
    latest.current = { volume, onDone }
  })

  useEffect(() => {
    const sound = playScoringAudio(latest.current.volume)
    audio.current = sound
    const timers: number[] = []
    let frame = 0
    const at = (seconds: number, fn: () => void) => timers.push(window.setTimeout(fn, seconds * 1000))

    if (!reducedMotion()) {
      at(SCORING.countFrom, () => {
        const start = performance.now()
        const length = (SCORING.revealAt - SCORING.countFrom) * 1000
        const tick = (now: number) => {
          const p = Math.min(1, (now - start) / length)
          // Climbs steadily with the build-up, easing off as it nears the score.
          setShown(Math.round(score * (1 - (1 - p) ** 1.6)))
          if (p < 1) frame = requestAnimationFrame(tick)
        }
        frame = requestAnimationFrame(tick)
      })
    }
    at(SCORING.revealAt, () => {
      cancelAnimationFrame(frame)
      setShown(score)
      setRevealed(true)
    })
    at(SCORING.total, () => latest.current.onDone())

    return () => {
      for (const id of timers) clearTimeout(id)
      cancelAnimationFrame(frame)
      sound.stop()
      audio.current = null
    }
  }, [score])

  useEffect(() => {
    audio.current?.setVolume(volume)
  }, [volume])

  const stars = starsFor(score)
  const festive = useTheme() === 'pasko'
  const confetti = festive ? CONFETTI_PASKO : CONFETTI
  const star = festive && isTopScore(score)
  const progress = (shown ?? 0) / 100
  const digits = Math.min(3, String(shown ?? 0).length)

  return (
    <main className="relative flex h-full flex-col items-center justify-center gap-[2.5cqh] overflow-hidden bg-screen p-[4cqw] text-center">
      {festive && (
        <div className="pointer-events-none absolute inset-x-0 top-0">
          <Lights viewW={1000} count={30} swags={6} sag={16} bright={revealed} />
        </div>
      )}
      {festive && <Parols bright={revealed} />}
      {/* A soft glow behind everything that blooms when the score lands. */}
      <div
        aria-hidden
        className={`pointer-events-none absolute inset-0 transition-opacity duration-700 ${revealed ? 'opacity-100' : 'opacity-40'}`}
        style={{ background: 'radial-gradient(60% 50% at 50% 48%, var(--color-accent-soft), transparent 70%)' }}
      />

      <div className="relative flex max-w-full animate-score-in flex-col items-center gap-[0.8cqh]">
        <p className="text-[length:max(13px,min(1.8cqw,3.2cqh))] font-semibold tracking-[0.25em] text-gold">YOUR SCORE</p>
        <p className="max-w-full truncate text-[length:max(20px,min(3.6cqw,6.5cqh))] leading-tight font-bold">
          {item.added_by.display_name}
        </p>
        <p className="max-w-full truncate text-[length:max(13px,min(1.8cqw,3.2cqh))] text-muted">{shortSongName(item)}</p>
      </div>

      {/* The ring grows as the number gets longer (1, 2, then 3 digits), so the digits always sit clear inside it. */}
      <div
        className="relative flex items-center justify-center transition-[width,height] duration-500 ease-[cubic-bezier(0.32,0.72,0,1)]"
        style={{
          ['--f' as string]: 'max(52px, min(12cqw, 19cqh))',
          width: `calc(var(--f) * ${RING_SCALE[digits]})`,
          height: `calc(var(--f) * ${RING_SCALE[digits]})`,
        }}>
        <svg viewBox="0 0 100 100" className="absolute inset-0 size-full -rotate-90 overflow-visible" aria-hidden>
          <circle cx="50" cy="50" r={RING_R} fill="none" stroke="var(--color-line)" strokeWidth="5" />
          <circle
            cx="50"
            cy="50"
            r={RING_R}
            fill="none"
            stroke="var(--color-gold)"
            strokeWidth="5"
            strokeLinecap="round"
            strokeDasharray={RING_C}
            strokeDashoffset={RING_C * (1 - progress)}
            className={revealed ? 'drop-shadow-[0_0_6px_var(--color-gold)]' : ''}
          />
        </svg>
        <p
          key={revealed ? 'landed' : 'counting'}
          style={{ fontSize: 'var(--f)' }}
          className={`relative leading-none font-extrabold tabular-nums ${
            revealed ? 'animate-score-pop text-gold motion-reduce:animate-none' : 'text-ink'
          }`}>
          {shown ?? '··'}
        </p>
      </div>

      {/* A level meter bounces while the score builds, like a videoke machine. */}
      <div className={`flex h-[4cqh] items-end gap-[0.5cqw] transition-opacity duration-500 ${revealed ? 'opacity-0' : 'opacity-100'}`} aria-hidden>
        {Array.from({ length: 14 }, (_, i) => (
          <span key={i} className="score-bar" style={{ animationDelay: `${(i * 97) % 600}ms` }} />
        ))}
      </div>

      <div className={`flex flex-col items-center gap-[1.5cqh] ${revealed ? '' : 'invisible'}`} aria-live="polite">
        <div className="flex gap-[1cqw]" aria-label={`${stars} out of 5 stars`}>
          {Array.from({ length: 5 }, (_, i) => (
            <span
              key={i}
              className={`text-[length:max(24px,min(5cqw,8cqh))] leading-none ${
                revealed && i < stars ? 'score-star text-gold' : 'text-line'
              }`}
              style={{ animationDelay: `${i * 140}ms` }}>
              ★
            </span>
          ))}
        </div>
        <p className="animate-score-in max-w-[62cqw] text-[length:max(18px,min(3.2cqw,5.6cqh))] leading-tight font-bold">
          {star && <span className="score-star mr-[0.5cqw] inline-block text-gold">★</span>}
          {scoreMessage(score, festive)}
          {star && <span className="score-star ml-[0.5cqw] inline-block text-gold">★</span>}
        </p>
      </div>

      {revealed && (
        <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden motion-reduce:hidden">
          {Array.from({ length: star ? 48 : 28 }, (_, i) => (
            <span
              key={i}
              className="score-confetti"
              style={{
                left: `${(i * 37) % 100}%`,
                animationDelay: `${(i * 53) % 700}ms`,
                animationDuration: `${2200 + ((i * 131) % 1400)}ms`,
                background: confetti[i % confetti.length],
              }}
            />
          ))}
        </div>
      )}
    </main>
  )
}
