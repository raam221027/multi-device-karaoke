import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { getToken } from '../lib/api'
import { exitFullscreen, fillTouchScreen } from '../lib/fullscreen'
import type { RoomState } from '../lib/types'
import { DisplayRoom } from '../pages/DisplayPage'

type View = 'controls' | 'screen'

// The mini player shown over the host controls while a song plays.
const MINI_W = 148
const MINI_H = Math.round((MINI_W * 9) / 16)
const MINI_GAP = 12
// Clears the bottom nav.
const MINI_ABOVE_NAV = 84

const MOVE = 'left 300ms ease, top 300ms ease, width 300ms ease, height 300ms ease, border-radius 300ms ease'
const noop = () => {}

function useViewportWidth(): number {
  const [width, setWidth] = useState(() => window.innerWidth)
  useEffect(() => {
    const onResize = () => setWidth(window.innerWidth)
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])
  return width
}

/**
 * One-device mode: this phone is the host and the screen. The screen is mounted
 * once, for as long as the mode is on, and only moves and shrinks between the
 * two views. The video never changes size or parent, so the iframe is never
 * reloaded and iOS keeps the tap that unlocked its sound.
 *
 * Screen: fills the display. Controls: a small player above the bottom nav
 * (only while a song is on), tap it to go back.
 */
export default function LocalScreen({ state }: { state: RoomState }) {
  const token = getToken()
  const roomId = state.room.id
  const session = useMemo(() => (token ? { roomId, token } : null), [roomId, token])
  const [armed, setArmed] = useState(false)
  // A new room starts on the controls, so the first thing to do is pick a song. The start screen ("your song is
  // ready, tap to start") comes up by itself the moment a song is queued, since that tap turns the sound on.
  const queued = state.queue.current !== null || state.queue.upcoming.length > 0
  const [wanted, setWanted] = useState<View>(queued ? 'screen' : 'controls')
  const [hadSong, setHadSong] = useState(queued)
  if (queued !== hadSong) {
    setHadSong(queued)
    if (queued && !armed) setWanted('screen')
  }
  const arm = useCallback(() => setArmed(true), [])
  const [fullRequest, setFullRequest] = useState(0)
  const vw = useViewportWidth()

  // Opening the screen adds a history entry, so the phone's back button or gesture returns to the controls.
  const pushed = useRef(false)
  useEffect(() => {
    const onBack = () => {
      if (!pushed.current) return
      pushed.current = false
      exitFullscreen()
      setWanted('controls')
    }
    window.addEventListener('popstate', onBack)
    return () => window.removeEventListener('popstate', onBack)
  }, [])

  // Both run inside a tap, which the browser needs before it will go fullscreen.
  // Opening the screen goes full screen and landscape; going back to the controls leaves it.
  const openScreen = () => {
    if (!pushed.current) {
      // Keep the router's own state on the new entry, so it still finds its place.
      window.history.pushState({ ...window.history.state, localScreen: true }, '')
      pushed.current = true
    }
    setWanted('screen')
    fillTouchScreen()
    setFullRequest((n) => n + 1)
  }
  const openControls = () => {
    exitFullscreen()
    setWanted('controls')
    if (pushed.current) {
      pushed.current = false
      window.history.back()
    }
  }

  if (!session) return null

  const view: View = wanted
  const showScreen = view === 'screen'
  const hasSong = state.queue.current !== null
  const miniShown = !showScreen && armed && hasSong

  return (
    <>
      <div
        aria-hidden={!showScreen && !miniShown}
        className={`fixed z-40 overflow-hidden bg-screen ${
          showScreen ? '' : miniShown ? 'rounded-xl shadow-lg ring-1 ring-line' : 'pointer-events-none opacity-0'
        }`}
        style={
          showScreen
            ? { left: 0, top: 0, width: '100vw', height: '100dvh', transition: MOVE }
            : {
                left: `calc(100vw - ${MINI_W + MINI_GAP}px)`,
                top: `calc(100dvh - ${MINI_H + MINI_ABOVE_NAV}px - env(safe-area-inset-bottom))`,
                width: MINI_W,
                height: MINI_H,
                transition: MOVE,
              }
        }>
        <div
          style={{
            width: vw,
            // The mini player is only the video: a 16:9 box as wide as the phone, then scaled down.
            height: showScreen ? '100dvh' : (vw * 9) / 16,
            transformOrigin: 'top left',
            // Always a transform: it is what keeps the screen's own fixed layers inside this box.
            transform: `scale(${showScreen ? 1 : MINI_W / vw})`,
            transition: 'transform 300ms ease, height 300ms ease',
          }}>
          <DisplayRoom
            local
            session={session}
            armed={armed}
            onArm={arm}
            onEnd={noop}
            active={showScreen}
            fullRequest={fullRequest}
            onShowControls={openControls}
          />
        </div>
        {miniShown && (
          <button
            type="button"
            aria-label="Open the screen"
            onClick={openScreen}
            className="absolute inset-0"
          />
        )}
      </div>

      {/* No song, so no mini player: a button takes its place, in the same corner above the bottom nav, never over
          the page's headings. (With a song, tapping the mini player opens the screen.) */}
      {!showScreen && !miniShown && (
        <button
          type="button"
          onClick={openScreen}
          className="fixed right-3 bottom-[calc(84px_+_env(safe-area-inset-bottom,0px))] z-30 flex min-h-11 items-center gap-2 rounded-full bg-accent-soft px-5 text-[14px] font-bold text-accent shadow-lg ring-1 ring-accent/40 transition-transform active:scale-[0.97]">
          <span aria-hidden>▶</span>
          Screen
        </button>
      )}
    </>
  )
}
