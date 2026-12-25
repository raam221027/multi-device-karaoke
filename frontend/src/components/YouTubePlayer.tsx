import { useEffect, useLayoutEffect, useRef, useState } from 'react'

/** True with ?debug=1 on the address; remembered for the tab so it survives page changes. */
function debugOn(): boolean {
  try {
    if (new URLSearchParams(window.location.search).has('debug')) sessionStorage.setItem('karaoke.debug', '1')
    return sessionStorage.getItem('karaoke.debug') === '1'
  } catch {
    return false
  }
}

// Minimal typings for the YouTube IFrame Player API.
type YTPlayer = {
  loadVideoById(id: string, startSeconds?: number): void
  playVideo(): void
  pauseVideo(): void
  getCurrentTime(): number
  getDuration(): number
  destroy(): void
  /** Undocumented, but the only way to beat captions the uploader or viewer forces on. */
  unloadModule?(name: string): void
}

type YTNamespace = {
  Player: new (
    el: HTMLElement,
    options: {
      videoId: string
      width?: string
      height?: string
      playerVars?: Record<string, number | string>
      events?: {
        onReady?: (e: { target: YTPlayer }) => void
        onStateChange?: (e: { data: number; target: YTPlayer }) => void
        onError?: (e: { data: number }) => void
      }
    },
  ) => YTPlayer
}

declare global {
  interface Window {
    YT?: YTNamespace
    onYouTubeIframeAPIReady?: () => void
  }
}

const PLAYING = 1
const PAUSED = 2
const ENDED = 0
const BUFFERING = 3

// How long a play request may go unanswered before we assume the browser blocked it.
const BLOCKED_MS = 2500

// How often a player that should be playing but is not gets another play request.
const RESUME_MS = 4000

// Errors that mean "this upload can't play here"; the server swaps to another upload for these.
const UNPLAYABLE = [100, 101, 150]
// Weak TV browsers sometimes report "ended" or a playback error mid-song. Before the song is
// given up on, the same video gets a few tries from where it stopped.
const MAX_RECOVERIES = 3
// "Ended" this far from the real end is a glitch, not the end of the song.
const END_SLACK_S = 5

/**
 * Karaoke videos have the lyrics burned in, so captions only cover them.
 * `cc_load_policy: 0` alone doesn't override the uploader's or viewer's
 * setting, and the module comes back with each video.
 */
function hideCaptions(p: YTPlayer) {
  for (const name of ['captions', 'cc']) {
    try {
      p.unloadModule?.(name)
    } catch {
      // YouTube changed something; captions just stay as they are.
    }
  }
}

let loading: Promise<YTNamespace> | null = null

function loadYouTube(): Promise<YTNamespace> {
  if (window.YT?.Player) return Promise.resolve(window.YT)
  loading ??= new Promise((resolve) => {
    const previous = window.onYouTubeIframeAPIReady
    window.onYouTubeIframeAPIReady = () => {
      previous?.()
      resolve(window.YT!)
    }
    const script = document.createElement('script')
    script.src = 'https://www.youtube.com/iframe_api'
    document.head.append(script)
  })
  return loading
}

/**
 * Plays one queue item at a time and reports what actually happened. Reports
 * carry the item id, so the server ignores anything about an old song.
 *
 * iPhones only play sound after a tap inside the video itself, and that permission
 * belongs to this one player. So keep it mounted between songs (`idle`) rather
 * than making a new one, and say when a play request goes nowhere (`onBlocked`).
 */
export default function YouTubePlayer({
  itemId,
  videoId,
  paused,
  idle = false,
  onStarted,
  onEnded,
  onBlocked,
}: {
  itemId: number
  videoId: string
  paused: boolean
  /** No song is current: stay paused on the last one, ready for the next. */
  idle?: boolean
  onStarted: (itemId: number) => void
  /** On an error, `code` is the player's error and `videoId` the upload that failed. */
  onEnded: (itemId: number, reason: 'ended' | 'error', error?: { code: number; videoId: string }) => void
  /** True when the browser won't start the video until someone taps it. */
  onBlocked?: (blocked: boolean) => void
}) {
  const host = useRef<HTMLDivElement>(null)
  // Set once the player is ready; its methods don't exist before that.
  const player = useRef<YTPlayer | null>(null)

  // Latest props for the player's event callbacks, which are bound once.
  const latest = useRef({ itemId, videoId, paused, idle, onStarted, onEnded, onBlocked })
  useLayoutEffect(() => {
    latest.current = { itemId, videoId, paused, idle, onStarted, onEnded, onBlocked }
  })
  const loadedItem = useRef(itemId)
  // The server can swap in another upload of the same song, so the video can change under one item.
  const loadedVideo = useRef(videoId)
  const reportedStart = useRef<string | null>(null)
  const playerState = useRef<number | null>(null)
  const blockedTimer = useRef<number | undefined>(undefined)

  // With ?debug=1 on the address, the last few player events show over the video, so a
  // photo of a TV screen says what its browser's player reported. Off for everyone else.
  const debug = useRef(debugOn())
  const [debugLines, setDebugLines] = useState<string[]>([])
  function note(message: string) {
    if (!debug.current) return
    setDebugLines((lines) => [...lines.slice(-7), `${Math.round(performance.now() / 1000)}s ${message}`])
  }

  const recoveries = useRef({ key: '', count: 0 })

  /** Try the same video again from `at` seconds. False once it has been tried enough times. */
  function recover(p: YTPlayer | null, at: number): boolean {
    const key = `${loadedItem.current}:${loadedVideo.current}`
    if (recoveries.current.key !== key) recoveries.current = { key, count: 0 }
    if (!p || recoveries.current.count >= MAX_RECOVERIES) return false
    recoveries.current.count++
    note(`retry ${recoveries.current.count} from ${Math.round(at)}s`)
    // Reloading from `at` also revives a player that is stuck in its error state.
    p.loadVideoById(loadedVideo.current, at)
    return true
  }

  /** Play or pause to match the props, and watch whether a play actually starts. */
  function sync(p: YTPlayer) {
    clearTimeout(blockedTimer.current)
    if (latest.current.paused || latest.current.idle) {
      p.pauseVideo()
      latest.current.onBlocked?.(false)
      return
    }
    p.playVideo()
    blockedTimer.current = window.setTimeout(() => {
      const { paused, idle } = latest.current
      if (!paused && !idle && playerState.current !== PLAYING && playerState.current !== BUFFERING) {
        latest.current.onBlocked?.(true)
      }
    }, BLOCKED_MS)
  }

  useEffect(() => {
    let cancelled = false
    // YouTube replaces its element with an iframe, so give it one React doesn't own.
    const el = document.createElement('div')
    host.current?.append(el)

    loadYouTube().then((YT) => {
      if (cancelled) return
      new YT.Player(el, {
        videoId: latest.current.videoId,
        width: '100%',
        height: '100%',
        playerVars: { autoplay: 1, controls: 1, rel: 0, playsinline: 1, modestbranding: 1, iv_load_policy: 3, cc_load_policy: 0 },
        events: {
          onReady: (e) => {
            if (cancelled) return
            player.current = e.target
            // The song may have changed while the player was loading.
            if (loadedItem.current !== latest.current.itemId || loadedVideo.current !== latest.current.videoId) {
              loadedItem.current = latest.current.itemId
              loadedVideo.current = latest.current.videoId
              e.target.loadVideoById(latest.current.videoId)
            }
            sync(e.target)
          },
          onStateChange: (e) => {
            playerState.current = e.data
            note(`state ${e.data} at ${Math.round(e.target.getCurrentTime?.() ?? 0)}/${Math.round(e.target.getDuration?.() ?? 0)}s`)
            if (e.data === PLAYING) {
              hideCaptions(e.target)
              clearTimeout(blockedTimer.current)
              latest.current.onBlocked?.(false)
            }
            // Nothing covers the video, so a tap on the screen can pause or play it.
            // The host's pause button is in charge: undo anything else.
            const shouldPlay = !latest.current.paused && !latest.current.idle
            if (e.data === PAUSED && shouldPlay) e.target.playVideo()
            if (e.data === PLAYING && !shouldPlay) e.target.pauseVideo()
            const id = loadedItem.current
            const key = `${id}:${loadedVideo.current}`
            if (e.data === PLAYING && reportedStart.current !== key) {
              reportedStart.current = key
              latest.current.onStarted(id)
            }
            if (e.data === ENDED) {
              const at = e.target.getCurrentTime?.() ?? 0
              const total = e.target.getDuration?.() ?? 0
              if (total > 0 && at < total - END_SLACK_S && recover(e.target, at)) return
              latest.current.onEnded(id, 'ended')
            }
          },
          // Embedding disabled, removed video, etc.: the server tries another upload or moves on.
          onError: (e) => {
            note(`ERROR code ${e.data} at ${Math.round(player.current?.getCurrentTime?.() ?? 0)}s`)
            if (!UNPLAYABLE.includes(e.data) && recover(player.current, player.current?.getCurrentTime?.() ?? 0)) return
            latest.current.onEnded(loadedItem.current, 'error', { code: e.data, videoId: loadedVideo.current })
          },
        },
      })
    })

    return () => {
      cancelled = true
      clearTimeout(blockedTimer.current)
      player.current?.destroy()
      player.current = null
      el.remove()
    }
  }, [])

  useEffect(() => {
    if ((loadedItem.current === itemId && loadedVideo.current === videoId) || !player.current) return
    loadedItem.current = itemId
    loadedVideo.current = videoId
    player.current.loadVideoById(videoId)
    sync(player.current)
  }, [itemId, videoId])

  useEffect(() => {
    if (player.current) sync(player.current)
  }, [paused, idle])

  // A TV browser may suspend the player (not just pause it) with no event we act on:
  // while the song should be playing, keep nudging it until it plays again.
  useEffect(() => {
    const timer = window.setInterval(() => {
      const p = player.current
      const { paused, idle } = latest.current
      const state = playerState.current
      if (!p || paused || idle) return
      if (state === PLAYING || state === BUFFERING || state === ENDED) return
      p.playVideo()
    }, RESUME_MS)
    return () => clearInterval(timer)
  }, [])

  return (
    <div className="relative size-full">
      <div ref={host} className="size-full [&>iframe]:size-full" />
      {debug.current && (
        <pre className="pointer-events-none absolute bottom-2 left-2 z-50 max-w-[96%] rounded bg-black/80 p-2 text-[14px] leading-tight text-lime-300">
          {[navigator.userAgent.slice(0, 90), ...debugLines].join('\n')}
        </pre>
      )}
    </div>
  )
}
