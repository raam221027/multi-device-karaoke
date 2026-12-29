import { useEffect, useState } from 'react'
import type { RoomState } from '../lib/types'

const SHOW_MS = 9000

/** "The TV", "A phone", "Ana's phone": whichever device took over. */
function nameOf(screen: { device: string | null; display_name: string | null }): string {
  if (screen.device === 'TV') return 'A TV'
  if (screen.device === 'Mobile') return screen.display_name ? `${screen.display_name}’s phone` : 'A phone'
  return screen.device ? `A ${screen.device}` : 'Another device'
}

/**
 * 2 in 1: if another device connects as the screen, this phone stops being the screen. The host may not have done it
 * (a guest typed the room code on their own phone), so say so instead of letting the video quietly move away.
 */
export default function ScreenTookOver({ state }: { state: RoomState }) {
  const local = state.room.local_display
  const screen = state.participants.find((p) => p.role === 'display')
  const [was, setWas] = useState(local)
  const [message, setMessage] = useState<string | null>(null)

  // 2 in 1 just ended and a screen is there: someone took over.
  if (was !== local) {
    setWas(local)
    if (was && !local && screen) setMessage(`${nameOf(screen)} is now the screen. This phone is still your remote.`)
  }

  useEffect(() => {
    if (!message) return
    const timer = window.setTimeout(() => setMessage(null), SHOW_MS)
    return () => window.clearTimeout(timer)
  }, [message])

  if (!message) return null
  return (
    <div role="status" className="fixed inset-x-3 top-[max(12px,env(safe-area-inset-top))] z-50 mx-auto flex max-w-md items-center gap-2 rounded-2xl border border-accent/60 bg-surface py-1 pr-1 pl-4 shadow-lg">
      <p className="flex-1 py-2 text-[14px] leading-[1.35] font-semibold">{message}</p>
      <button type="button" aria-label="Close" onClick={() => setMessage(null)} className="flex size-11 shrink-0 items-center justify-center text-[22px] text-muted">
        ×
      </button>
    </div>
  )
}
