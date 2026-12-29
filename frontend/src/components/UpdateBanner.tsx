import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { Button } from './ui'

const CHECK_EVERY_MS = 10 * 60_000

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
  const [later, setLater] = useState(false)
  const { pathname } = useLocation()
  const onScreen = pathname.startsWith('/display') || pathname.startsWith('/screen')

  if (!found || later || onScreen) return null
  return (
    <div role="status" className="fixed inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+92px)] z-50 mx-auto flex max-w-md items-center gap-3 rounded-2xl border border-accent/60 bg-surface p-3 shadow-lg">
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
