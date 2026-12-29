import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { GUARD_EVENT } from './ChunkErrorBoundary'
import { Button } from './ui'

const CHECK_EVERY_MS = 10 * 60_000
/** After "Not now", ask again this much later. */
const REMIND_MS = 15 * 60_000

/** True when a newer build than the one running has been published. */
function useNewVersion(): boolean {
  const [found, setFound] = useState(false)

  useEffect(() => {
    if (import.meta.env.DEV) return
    let stopped = false
    const check = async () => {
      try {
        const res = await fetch(`/version.json?t=${Date.now()}`, { cache: 'no-store' })
        const data = (await res.json()) as { id?: string }
        if (!stopped && data.id && data.id !== __BUILD_ID__) setFound(true)
      } catch {
        // Offline, or no version file: nothing to say.
      }
    }
    const onVisible = () => document.visibilityState === 'visible' && void check()
    void check()
    const timer = window.setInterval(check, CHECK_EVERY_MS)
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      stopped = true
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [])

  return found
}

/**
 * "A new version is ready." Never reloads by itself: someone may be mid-song or typing. The TV screen never shows it
 * (nobody is holding that remote); it picks the update up the next time it is opened.
 */
export default function UpdateBanner() {
  const found = useNewVersion()
  // "Not now" is for now only: it comes back later, once the song is surely over.
  const [later, setLater] = useState(false)
  useEffect(() => {
    if (!later) return
    const id = window.setTimeout(() => setLater(false), REMIND_MS)
    return () => window.clearTimeout(id)
  }, [later])
  const { pathname } = useLocation()
  // A page that could not be shown already tells the person about the new version: no second notice on top of it.
  const [guarded, setGuarded] = useState<string | null>(null)
  useEffect(() => {
    const on = () => setGuarded(window.location.pathname)
    window.addEventListener(GUARD_EVENT, on)
    return () => window.removeEventListener(GUARD_EVENT, on)
  }, [])
  const pageMessage = guarded === pathname
  const onScreen = pathname.startsWith('/display') || pathname.startsWith('/screen')

  if (!found || later || onScreen || pageMessage) return null
  return (
    <div role="status" className="fixed inset-x-3 top-[max(12px,env(safe-area-inset-top))] z-50 mx-auto flex max-w-md items-center gap-3 rounded-2xl border border-accent/60 bg-surface p-3 shadow-lg">
      <p className="flex-1 text-[14px] leading-[1.35]">
        <strong className="block text-[15px]">A new version is ready</strong>
        Refresh to get the latest. Your room stays open.
      </p>
      <Button className="h-11! w-auto! px-4 text-[14px]!" onClick={() => window.location.reload()}>
        Refresh
      </Button>
      <button type="button" aria-label="Not now" onClick={() => setLater(true)} className="flex size-11 items-center justify-center text-[20px] text-muted">
        ×
      </button>
    </div>
  )
}
