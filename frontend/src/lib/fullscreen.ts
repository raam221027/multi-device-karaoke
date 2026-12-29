// Safari on iPad (before 16.4) only has the webkit-prefixed fullscreen API.
type WebkitDocument = Document & {
  webkitFullscreenElement?: Element | null
  webkitFullscreenEnabled?: boolean
  webkitExitFullscreen?: () => void
}
const webkitDoc = document as WebkitDocument

/** iPhone or iPad (iPadOS reports itself as a Mac; only the touch screen gives it away). */
export const isAppleTouch = () =>
  /iPhone|iPod|iPad/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)
export const isTouchScreen = () => navigator.maxTouchPoints > 0 || window.matchMedia('(any-pointer: coarse)').matches
export const fullscreenElement = () => document.fullscreenElement ?? webkitDoc.webkitFullscreenElement ?? null
/** False on iPhones: their browsers never let a page go fullscreen. */
export const fullscreenSupported = () => !!(document.fullscreenEnabled || webkitDoc.webkitFullscreenEnabled)

/**
 * On a phone or tablet used as the screen, go fullscreen and sideways. Must run
 * inside a tap. Desktop browsers are left alone.
 */
export function fillTouchScreen() {
  if (!isTouchScreen() || fullscreenElement()) return
  const root = document.documentElement as HTMLElement & { webkitRequestFullscreen?: () => void }
  const entered = root.requestFullscreen ? root.requestFullscreen() : Promise.resolve(root.webkitRequestFullscreen?.())
  entered
    .then(() => (screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> }).lock?.('landscape'))
    .catch(() => {})
}

/** Leaves fullscreen, which also lets go of the landscape lock. */
export function exitFullscreen() {
  if (document.exitFullscreen) void document.exitFullscreen().catch(() => {})
  else webkitDoc.webkitExitFullscreen?.()
}
