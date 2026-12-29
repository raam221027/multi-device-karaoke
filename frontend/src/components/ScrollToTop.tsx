import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

/**
 * A new screen always opens at its top. Without this the page keeps the scroll position of the one before: a host who
 * tapped Create room far down the home page would land halfway down the Live page, past the setup steps.
 */
export default function ScrollToTop() {
  const { pathname } = useLocation()

  useEffect(() => {
    window.scrollTo(0, 0)
    // Once more after the next paint: a closing keyboard or a page that is still loading can move the scroll again.
    const frame = requestAnimationFrame(() => window.scrollTo(0, 0))
    return () => cancelAnimationFrame(frame)
  }, [pathname])

  return null
}
