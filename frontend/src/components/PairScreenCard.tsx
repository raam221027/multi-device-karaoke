import { QRCodeSVG } from 'qrcode.react'
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ApiError } from '../lib/api'
import type { DisplaySession } from '../lib/display'
import { checkPairing, startPairing } from '../lib/pairing'
import { publicOrigin } from '../lib/share'

/** After this long without a scan the card stops asking the server and waits for a tap. */
const GIVE_UP_MS = 15 * 60_000
const POLL_MS = 2500

/**
 * "Run the party from your phone" on a computer or TV: a QR code that lets the host's phone make a room and connect
 * it to this screen. The screen waits for the phone, then moves to the video page by itself.
 */
export default function PairScreenCard({
  onPaired,
  title = 'Run the party from your phone',
  text = 'Scan with your phone, add your name, and this screen plays the videos. No code to type.',
}: {
  /** What to do once a phone connected this screen. Without it, go to the screen page. */
  onPaired?: (session: DisplaySession) => void
  title?: string
  text?: string
} = {}) {
  const navigate = useNavigate()
  // The latest callback, read when a phone connects. Keeping it in a ref means a new function on each render
  // (typing in the code box next to this card, say) never restarts the pairing.
  const paired = useRef(onPaired)
  useEffect(() => {
    paired.current = onPaired
  })
  const [token, setToken] = useState<string | null>(null)
  const [resting, setResting] = useState(false)
  const [round, setRound] = useState(0)

  useEffect(() => {
    let stopped = false
    let timer: ReturnType<typeof setTimeout> | undefined
    const started = Date.now()

    async function begin() {
      try {
        const next = await startPairing()
        if (stopped) return
        setToken(next)
        timer = setTimeout(() => void check(next), POLL_MS)
      } catch {
        if (!stopped) timer = setTimeout(() => void begin(), 5000)
      }
    }

    async function check(current: string) {
      if (stopped) return
      if (Date.now() - started > GIVE_UP_MS) {
        setToken(null)
        setResting(true)
        return
      }
      // A hidden tab has nobody to scan it: skip the question, keep the code.
      if (!document.hidden) {
        try {
          const session = await checkPairing(current)
          if (session) {
            if (stopped) return
            if (paired.current) paired.current(session)
            else navigate('/display', { replace: true, state: { paired: true } })
            return
          }
        } catch (e) {
          // The code ran out, or its room ended before it was picked up: show a new one.
          if (e instanceof ApiError && (e.status === 404 || e.status === 410)) return void begin()
        }
      }
      if (!stopped) timer = setTimeout(() => void check(current), POLL_MS)
    }

    void begin()
    return () => {
      stopped = true
      clearTimeout(timer)
    }
  }, [round, navigate])

  return (
    <div className="flex items-center gap-4 rounded-2xl border border-line bg-surface p-4">
      <div className="size-[156px] shrink-0 rounded-xl bg-white p-2.5">
        {token ? (
          <QRCodeSVG
            value={`${publicOrigin()}/pair/${token}`}
            size={136}
            marginSize={0}
            level="L"
            title="Scan with your phone to connect this screen"
          />
        ) : resting ? (
          <button
            type="button"
            onClick={() => {
              setResting(false)
              setRound((n) => n + 1)
            }}
            className="flex size-full items-center justify-center text-center text-[12px] leading-tight font-bold text-black"
          >
            Tap to show the code
          </button>
        ) : (
          <div className="size-full animate-pulse rounded-lg bg-black/10" aria-label="Getting a code" />
        )}
      </div>
      <span className="flex flex-col gap-0.5">
        <span className="text-[16px] font-bold">{title}</span>
        <span className="text-[14px] leading-[1.35] text-muted lg:text-[15px]">{text}</span>
      </span>
    </div>
  )
}
