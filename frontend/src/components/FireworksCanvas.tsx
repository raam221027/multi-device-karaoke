import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { FireworksOptions } from 'fireworks-js'

/**
 * A fireworks show drawn by fireworks-js on a canvas that fills this box. The library is only fetched when a show
 * starts, so nobody downloads it the rest of the year. If it can't load, or reduced motion is on, nothing is drawn
 * by the library and `fallback` (the CSS bursts) is shown instead, except for reduced motion, which shows nothing.
 *
 * Put it only where no YouTube video is: the box must never sit in front of the player. Pass `options` as a
 * constant so the show isn't restarted on every render.
 */
export default function FireworksCanvas({ options, className, fallback }: {
  options: FireworksOptions
  className: string
  fallback?: ReactNode
}) {
  const host = useRef<HTMLDivElement>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let cancelled = false
    let show: { stop: (dispose?: boolean) => void } | undefined
    import('fireworks-js')
      .then(({ Fireworks }) => {
        if (cancelled || !host.current) return
        const fireworks = new Fireworks(host.current, options)
        fireworks.start()
        show = fireworks
      })
      .catch(() => {
        if (!cancelled) setFailed(true)
      })
    return () => {
      cancelled = true
      show?.stop(true)
    }
  }, [options])

  if (failed) return <>{fallback}</>
  return <div ref={host} aria-hidden className={className} />
}
