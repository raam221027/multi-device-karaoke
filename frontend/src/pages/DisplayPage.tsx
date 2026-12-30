import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { QRCodeSVG } from 'qrcode.react'
import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import * as icons from '../assets/icons'
import BackArrow from '../components/BackArrow'
import CodeKeypad from '../components/CodeKeypad'
import Padlock from '../components/Padlock'
import PairScreenCard from '../components/PairScreenCard'
import FestiveCountdown from '../components/FestiveCountdown'
import FestiveIdle from '../components/FestiveIdle'
import ScoringScreen from '../components/ScoringScreen'
import YouTubePlayer from '../components/YouTubePlayer'
import { Button, ButtonLink, ErrorText, Icon, Logo, TextInput } from '../components/ui'
import { ApiError, getToken } from '../lib/api'
import {
  clearDisplayEnded,
  connectDisplay,
  currentPhone,
  displayBecomesPhone,
  disconnectDisplay,
  displayEnded,
  getDisplaySession,
  getDisplayState,
  deviceNoun,
  deviceType,
  isTv,
  markDisplayEnded,
  reportEnded,
  reportStarted,
  setDisplaySession,
  type DisplaySession,
} from '../lib/display'
import { shortSongName } from '../lib/format'
import { isLegacyBrowser } from '../lib/legacy'
import { exitFullscreen, fillTouchScreen, fullscreenElement, fullscreenSupported, isAppleTouch, isTouchScreen } from '../lib/fullscreen'
import { showIfRoomClosed } from '../lib/roomEnded'
import { randomScore } from '../lib/score'
import { unlockAudio } from '../lib/scoringAudio'
import { errorMessage, getMe, normalizeCode, setPaused, skipSong } from '../lib/rooms'
import { joinUrl, publicHost } from '../lib/share'
import { useDarkScreen, useRoomTheme, useTheme } from '../lib/theme'
import type { QueueItem, RoomState } from '../lib/types'
import { useRoomChannel } from '../lib/useRoomChannel'
import { LegacyConnect, LegacyRoom } from './LegacyScreen'

// The TV reacts to pause/skip from phones, so without Reverb it polls faster than phones do.
const POLL_MS = 2000
const LIVE_POLL_MS = 30_000

/** Opened from a Home Screen icon: already full screen, with no browser bars. */
const isStandalone = () =>
  window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true

// How long the fullscreen toggle stays up after a tap.
const TOGGLE_MS = 3000
// The Home Screen tip is longer, so it stays up long enough to read.
const TIP_MS = 8000

const SIDEWAYS_KEY = 'karaoke.displaySideways'

function readSideways(): boolean {
  try {
    return localStorage.getItem(SIDEWAYS_KEY) === '1'
  } catch {
    return false
  }
}

function saveSideways(on: boolean) {
  try {
    if (on) localStorage.setItem(SIDEWAYS_KEY, '1')
    else localStorage.removeItem(SIDEWAYS_KEY)
  } catch {
    // Storage unavailable; the choice just won't survive a reload.
  }
}

function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(() => window.matchMedia(query).matches)
  useEffect(() => {
    const list = window.matchMedia(query)
    const onChange = () => setMatches(list.matches)
    onChange()
    list.addEventListener('change', onChange)
    return () => list.removeEventListener('change', onChange)
  }, [query])
  return matches
}

/**
 * Holds the whole screen. An iPhone can't go fullscreen or rotate for a web page,
 * so in Home Screen mode "full screen" turns the stage itself sideways: hold the
 * phone sideways and it fills the screen. Skipped when the phone is already in
 * landscape. Children size with cqw/cqh, never vw/vh, so they fit either way.
 */
function Stage({ sideways, children }: { sideways: boolean; children: ReactNode }) {
  const portrait = useMediaQuery('(orientation: portrait)')
  const rotated = sideways && portrait
  return (
    <div
      className={rotated ? 'fixed top-0 left-0 overflow-hidden' : 'fixed inset-0 overflow-hidden'}
      style={{
        containerType: 'size',
        ...(rotated && {
          width: '100dvh',
          height: '100dvw',
          transformOrigin: 'top left',
          transform: 'translateX(100dvw) rotate(90deg)',
        }),
      }}>
      {children}
    </div>
  )
}

type Sideways = { on: boolean; toggle: () => void }

type Fullscreen = {
  /** False when there's nothing to do (already sideways for real). */
  available: boolean
  isFull: boolean
  /** The Home Screen tip, shown for a while where a page can't go full screen. */
  tip: string | null
  label: string
  toggle: () => void
}

const HOME_SCREEN_TIP =
  'iPhone browsers can’t go full screen. Tap Share → Add to Home Screen, then open Videokehan from there.'

/**
 * Full screen for a phone or tablet screen. With `sideways`, it turns the
 * stage instead (iPhone Home Screen mode); where neither works it explains
 * the Home Screen route.
 */
function useFullscreen(sideways?: Sideways): Fullscreen {
  const [realFull, setRealFull] = useState(() => !!fullscreenElement())
  const landscape = useMediaQuery('(orientation: landscape)')
  const [tip, setTip] = useState(false)
  const tipTimer = useRef<number | undefined>(undefined)

  useEffect(() => {
    const onFullscreen = () => setRealFull(!!fullscreenElement())
    for (const type of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(type, onFullscreen)
    return () => {
      clearTimeout(tipTimer.current)
      for (const type of ['fullscreenchange', 'webkitfullscreenchange'])
        document.removeEventListener(type, onFullscreen)
    }
  }, [])

  const isFull = sideways ? sideways.on : realFull

  function toggle() {
    if (sideways) sideways.toggle()
    else if (isFull) exitFullscreen()
    else if (fullscreenSupported()) fillTouchScreen()
    else {
      setTip(true)
      clearTimeout(tipTimer.current)
      tipTimer.current = window.setTimeout(() => setTip(false), TIP_MS)
    }
  }

  return {
    // Already sideways for real: there's nothing to turn.
    available: !(sideways && landscape),
    isFull,
    tip: tip ? HOME_SCREEN_TIP : null,
    label: isFull ? 'Exit full screen' : sideways || fullscreenSupported() ? 'Full screen' : 'How to go full screen',
    toggle,
  }
}

/** The always-there button in the info area beside or under the video. */
function FullscreenButton({ fullscreen, compact }: { fullscreen: Fullscreen; compact?: boolean }) {
  if (!fullscreen.available) return null
  return (
    <div className="flex w-full flex-col gap-1.5">
      <button
        type="button"
        onClick={fullscreen.toggle}
        className={`flex w-full items-center justify-center gap-2 rounded-xl bg-surface font-semibold ${
          compact ? 'min-h-10 px-2 text-[length:max(12px,1cqw)]' : 'min-h-12 px-4 text-[15px]'
        }`}>
        <Icon src={fullscreen.isFull ? icons.minimize : icons.maximize} size={16} />
        {fullscreen.label}
      </button>
      {fullscreen.tip && <p className="text-center text-[13px] leading-snug text-muted">{fullscreen.tip}</p>}
    </div>
  )
}

/**
 * Between songs: a floating toggle, hidden until someone taps. A call or a
 * trip to the home screen drops fullscreen, so coming back shows it too.
 * Never shown while a video plays: nothing may sit on top of the player.
 */
function FullscreenToggle({ fullscreen }: { fullscreen: Fullscreen }) {
  const [shown, setShown] = useState(false)
  const hideTimer = useRef<number | undefined>(undefined)

  useEffect(() => {
    const reveal = () => {
      setShown(true)
      clearTimeout(hideTimer.current)
      hideTimer.current = window.setTimeout(() => setShown(false), TOGGLE_MS)
    }
    const onVisible = () => {
      if (document.visibilityState === 'visible') reveal()
    }

    // touchstart too: some in-app browsers don't send pointer events.
    for (const type of ['pointerdown', 'touchstart']) document.addEventListener(type, reveal, { passive: true })
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      clearTimeout(hideTimer.current)
      for (const type of ['pointerdown', 'touchstart']) document.removeEventListener(type, reveal)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [])

  if (!fullscreen.available) return null

  return (
    <button
      type="button"
      onClick={fullscreen.toggle}
      className={`fixed top-3 left-3 z-50 flex min-h-11 max-w-[calc(100cqw-24px)] items-center gap-2 rounded-full bg-bg/90 px-4 py-2 text-left text-[14px] font-semibold transition-opacity duration-300 ${
        shown || fullscreen.tip ? 'opacity-100' : 'pointer-events-none opacity-0'
      }`}>
      <Icon src={fullscreen.isFull ? icons.minimize : icons.maximize} size={16} />
      {fullscreen.tip ?? fullscreen.label}
    </button>
  )
}

/**
 * For browsers without the Wake Lock API (many TV browsers): a hidden, muted video that
 * keeps playing counts as activity, so the TV's screensaver does not start mid-song.
 * Silently does nothing where the browser cannot make a video from a canvas.
 */
function startKeepAwakeVideo(): () => void {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 16
  const ctx = canvas.getContext('2d')
  if (!ctx || typeof canvas.captureStream !== 'function') return () => {}

  const video = document.createElement('video')
  video.muted = true
  video.loop = true
  video.setAttribute('playsinline', '')
  video.setAttribute('aria-hidden', 'true')
  video.style.cssText = 'position:fixed;left:0;top:0;width:2px;height:2px;opacity:0.01;pointer-events:none'
  video.srcObject = canvas.captureStream(5)
  document.body.append(video)

  // A new frame every second keeps the stream from looking idle.
  let tick = 0
  const draw = () => {
    ctx.fillStyle = tick++ % 2 ? '#000' : '#010101'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    if (video.paused) void video.play().catch(() => {})
  }
  draw()
  const timer = window.setInterval(draw, 1000)

  return () => {
    window.clearInterval(timer)
    video.pause()
    video.srcObject = null
    video.remove()
  }
}

/** Keeps a screen from sleeping mid-song: the Wake Lock API, or a hidden video where it is missing. */
function useWakeLock(active: boolean) {
  useEffect(() => {
    if (!active) return
    if (!('wakeLock' in navigator)) return startKeepAwakeVideo()

    let lock: WakeLockSentinel | null = null
    let stopped = false
    let stopVideo: (() => void) | null = null

    const acquire = () => {
      if (document.visibilityState !== 'visible') return
      navigator.wakeLock
        .request('screen')
        .then((sentinel) => {
          if (stopped) void sentinel.release()
          else lock = sentinel
        })
        // The browser says it has the API but refuses: fall back to the video.
        .catch(() => {
          if (!stopped && !stopVideo) stopVideo = startKeepAwakeVideo()
        })
    }

    // The browser drops the lock whenever the tab is hidden, so take it again on return.
    acquire()
    document.addEventListener('visibilitychange', acquire)
    return () => {
      stopped = true
      document.removeEventListener('visibilitychange', acquire)
      void lock?.release().catch(() => {})
      stopVideo?.()
    }
  }, [active])
}

function ConnectScreen({ notice: endNotice, onConnected }: { notice?: string; onConnected: (s: DisplaySession, options?: { armed: boolean }) => void }) {
  // This device was the screen until recently (maybe before a reload).
  const ended = displayEnded()
  // Picked "Use this device as the screen" on the home page: no need to ask again.
  const asScreen = (useLocation().state as { asScreen?: boolean } | null)?.asScreen === true
  const notice =
    endNotice ??
    (ended && !asScreen ? 'Disconnected. Enter the code to join again.' : undefined)
  // The host's display QR opens /display?code=…, so a phone only has to tap Connect.
  const [params] = useSearchParams()
  const prefilled = normalizeCode(params.get('code') ?? '')
  const [code, setCode] = useState(prefilled)
  const connect = useMutation({ mutationFn: () => connectDisplay(normalizeCode(code)), onSuccess: onConnected })
  const navigate = useNavigate()
  // A screen that was replaced may only want back in as a singer, so ask
  // before taking the screen back. Fresh setups, and anyone who chose
  // "Use this device as the screen", connect directly.
  const [choosing, setChoosing] = useState(false)

  // A phone that's hosting can't also be the screen, or the room would lose
  // its remote. It hands off hosting first, from its own screen page.
  // Keyed by token so an answer cached for an earlier session never applies to this one.
  const phoneToken = getToken()
  const phone = useQuery({ queryKey: ['me', phoneToken], queryFn: getMe, enabled: phoneToken !== null, retry: false })
  const hosting = phoneToken && phone.data?.participant.role === 'host' ? phone.data.room : null

  // A TV remote picks the code from on-screen keys: the TV's own keyboard tends
  // to close as soon as it opens. Everything else types it as usual.
  const tv = isTv()
  const [keypad, setKeypad] = useState(tv)

  function submit() {
    if (ended && !asScreen) return setChoosing(true)
    fillTouchScreen()
    unlockAudio()
    connect.mutate()
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    submit()
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-[22px] px-5 py-6 lg:max-w-2xl">
      <div className="flex items-center gap-2">
        <Link to="/" aria-label="Back to the home page" className="-ml-2 flex size-12 items-center justify-center rounded-full text-accent hover:bg-surface">
          <BackArrow />
        </Link>
        <Logo size={34} />
        <span className="text-[25px] font-extrabold">Videokehan</span>
      </div>
      {/* The same words as the card on the home page that led here. */}
      <h1 className="text-[29px] leading-[1.15] font-bold">
        {isTv() ? 'Connect this TV.' : `Use this ${deviceNoun()} as the screen.`}
      </h1>
      <p className="text-[15px] leading-[1.45] text-muted">Connect to the host’s phone to play the videos here.</p>
      {notice && <p className="rounded-xl bg-surface p-3 text-[14px] text-muted">{notice}</p>}
      {hosting ? (
        <>
          <p className="rounded-xl bg-surface p-3 text-[14px] leading-[1.45] text-muted">
            This phone is hosting {hosting.name ?? 'a room'}. Hand off hosting to a guest before using it as the
            screen, so the room always has a host.
          </p>
          <ButtonLink to={`/host/${hosting.id}/invite/tv/this-device`}>Hand off hosting</ButtonLink>
          <ButtonLink to={`/host/${hosting.id}`} variant="secondary">
            Back to my room
          </ButtonLink>
        </>
      ) : choosing ? (
        <div className="flex flex-col gap-2.5">
          <p className="text-[15px] font-semibold">
            How do you want to join room <span className="tracking-[0.08em]">{normalizeCode(code)}</span>?
          </p>
          <Button onClick={() => navigate(`/join/${normalizeCode(code)}`)} disabled={connect.isPending}>
            Join as a singer
          </Button>
          <Button
            variant="secondary"
            icon={icons.monitor}
            onClick={() => {
              fillTouchScreen()
              unlockAudio()
              connect.mutate()
            }}
            disabled={connect.isPending}
          >
            {connect.isPending ? 'Connecting…' : 'Use as the screen'}
          </Button>
          <p className="text-center text-[14px] text-muted">This replaces the current screen.</p>
          <ErrorText>{connect.isError && errorMessage(connect.error)}</ErrorText>
          <button type="button" onClick={() => setChoosing(false)} className="py-2 text-[14px] text-accent">
            Change code
          </button>
        </div>
      ) : (
        <>
          {prefilled && !notice && (
            <p className="rounded-xl bg-surface p-3 text-[14px] text-muted">
              Connecting will replace the room’s current screen, even the host’s phone.
            </p>
          )}
          {/* No code in the link: offer the scan, where the host's phone connects this screen by itself. */}
          {!prefilled && (
            <>
              <PairScreenCard
                title="Scan to connect"
                text="On the host’s phone, scan this QR code. This screen connects by itself."
                onPaired={(session) => onConnected(session, { armed: false })}
              />
              <p className="text-center text-[14px] text-muted">Or enter the room code</p>
            </>
          )}
          {keypad ? (
            <div className="flex flex-col gap-2.5">
              <p
                aria-label="Room code"
                aria-live="polite"
                className="flex h-[54px] items-center justify-center rounded-2xl border border-line bg-surface text-[24px] font-bold tracking-[0.3em]"
              >
                {normalizeCode(code) || <span className="text-[16px] font-normal tracking-normal text-muted">Room code</span>}
              </p>
              <ErrorText>{connect.isError && errorMessage(connect.error)}</ErrorText>
              <CodeKeypad
                value={normalizeCode(code)}
                onChange={setCode}
                onSubmit={submit}
                disabled={connect.isPending}
                submitLabel={connect.isPending ? 'Connecting…' : 'Connect'}
              />
            </div>
          ) : (
            <form onSubmit={onSubmit} className="flex flex-col gap-2.5">
              <TextInput
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="Room code"
                aria-label="Room code"
                autoCapitalize="characters"
                autoComplete="off"
                maxLength={8}
                // Not on a phone or tablet: the keyboard would pop up over the QR code, which is the easier way in.
                autoFocus={!window.matchMedia('(pointer: coarse)').matches}
                className="text-center font-bold tracking-[0.3em] uppercase"
              />
              <ErrorText>{connect.isError && errorMessage(connect.error)}</ErrorText>
              <Button type="submit" icon={icons.plusOnAccent} disabled={normalizeCode(code).length !== 6 || connect.isPending}>
                {connect.isPending ? 'Connecting…' : 'Connect'}
              </Button>
            </form>
          )}
          {tv && (
            <button type="button" onClick={() => setKeypad(!keypad)} className="py-2 text-[14px] text-accent">
              {keypad ? 'Type with a keyboard instead' : 'Use the on-screen keys'}
            </button>
          )}
        </>
      )}
      {/* Last, because the person who needs it has already looked through the options above: with a single phone,
          this page is the wrong one. */}
      {!isTv() && !hosting && !choosing && (
        <p className="py-2 text-center text-[14px] leading-[1.45] text-muted">
          Only have one {deviceNoun()}?{' '}
          <Link to="/" state={{ create: true }} className="font-semibold text-accent underline underline-offset-2">
            Create a room
          </Link>{' '}
          and choose “Just this phone”.
        </p>
      )}
    </main>
  )
}

/**
 * The join QR. Shown big between songs and in a corner while someone sings,
 * so late arrivals can always scan in. A locked room shows why scanning won't work.
 */
function JoinCode({ state, size }: { state: RoomState; size: string }) {
  const { room } = state
  if (room.is_locked) {
    // As wide as the QR code's whole box, white border included, so swapping one for the other keeps the size.
    return (
      <div className="shrink-0 p-[1cqw]">
        <div className={size}>
          <Padlock className="-mx-[1cqw]" />
        </div>
      </div>
    )
  }
  return (
    <div className="shrink-0 rounded-[1.5cqw] bg-white p-[1cqw]">
      <QRCodeSVG
        value={joinUrl(room.code)}
        size={512}
        marginSize={0}
        title={`Scan to join room ${room.code}`}
        className={`h-auto ${size}`}
      />
    </div>
  )
}

// A host phone that goes quiet this long is probably gone (a locked phone also stops checking in, so it's only a hint).
const HOST_AWAY_MINUTES = 30

export function Invitation({ state, onDisconnect, onShowControls, festiveAt, portrait = false }: {
  state: RoomState
  /** A screen of its own can let go of the room. */
  onDisconnect?: () => void
  /** One-device mode: the way back to the host controls. */
  onShowControls?: () => void
  /** Preview only: the time the Christmas card shows instead of the real clock. */
  festiveAt?: Date
  /** A phone held upright: everything stacks in a column, with a much bigger QR code. */
  portrait?: boolean
}) {
  const { room } = state
  const hostGone = (state.host_away_minutes ?? 0) >= HOST_AWAY_MINUTES && state.queue.upcoming.length === 0
  // Between songs there is no video to cover, so the Pasko theme gets the big countdown and the fireworks here.
  const festive = useTheme() === 'pasko'

  const hint = hostGone
    ? 'The host is away. They can rejoin with the code.'
    : state.queue.upcoming.length > 0
      ? 'Starting the next song…'
      : 'Scan to join, then add a song.'

  // The QR code is what guests scan from across the room, so it takes as much of the screen as it can.
  const qrSize = portrait
    ? festive
      ? 'w-[min(52cqw,28cqh)]'
      : 'w-[min(64cqw,40cqh)]'
    : festive
      ? 'w-[17cqw] max-w-[36cqh]'
      : onShowControls
        ? 'w-[min(34cqw,46cqh)]'
        : 'w-[min(34cqw,66cqh)]'
  const qr = <JoinCode state={state} size={qrSize} />
  // The button sits under the QR code and is as wide as it (the code's white frame adds 2cqw), so the two line up
  // and nothing touches the edge of the screen. It has the same look as the Screen button on the controls side.
  const qrOuter = portrait
    ? festive
      ? 'w-[calc(min(52cqw,28cqh)+2cqw)]'
      : 'w-[calc(min(64cqw,40cqh)+2cqw)]'
    : 'self-stretch'
  const back = onShowControls && (
    <button
      type="button"
      onClick={onShowControls}
      className={`flex min-h-11 shrink-0 items-center justify-center rounded-full bg-accent-soft px-5 text-[15px] font-bold text-accent shadow-lg ring-1 ring-accent/40 transition-transform active:scale-[0.97] ${qrOuter}`}>
      Back to controls
    </button>
  )

  const head = (
    <>
      <p className={`${portrait ? 'text-[length:max(20px,5.5cqw)]' : 'text-[length:max(22px,3cqw)]'} font-extrabold text-accent`}>
        Videokehan
      </p>
      <p
        className={`${
          portrait ? 'text-[length:max(28px,9cqw)]' : festive ? 'text-[length:max(24px,min(4.4cqw,9cqh))]' : 'text-[length:max(32px,6cqw)]'
        } leading-[1.1]`}>
        The mic is for everyone.
      </p>
    </>
  )

  const foot = portrait ? (
    <>
      <p className="text-[length:max(13px,3.6cqw)] text-muted">{publicHost()}</p>
      {/* Guests type this when they can't scan, so it is large and spaced out. */}
      <p className="text-[length:max(30px,11cqw)] leading-none font-extrabold tracking-[0.16em] text-ink">{room.code}</p>
      <p className="text-[length:max(14px,3.8cqw)] text-muted">{hint}</p>
    </>
  ) : (
    <>
      <p className="text-[length:max(14px,2cqw)] text-muted">
        {publicHost()} · <span className="font-bold text-ink">{room.code}</span>
      </p>
      <p className="text-[length:max(13px,1.6cqw)] text-muted">{hint}</p>
    </>
  )

  return (
    <main
      className={`relative flex h-full flex-col overflow-y-auto bg-screen ${
        portrait
          ? 'items-center justify-center gap-[5cqw] px-[7cqw] pt-[7cqw] pb-[calc(5cqw_+_env(safe-area-inset-bottom,0px))] text-center'
          : festive
            ? // The festive screen leaves room at the top for the string of lights.
              'justify-center px-[4cqw] pt-[min(7cqw,11cqh)] pb-[min(1.5cqw,2cqh)]'
            : 'justify-center px-[6cqw] py-[4cqw]'
      }`}>
      {/* Not positioned: the festive lights and fireworks inside it are placed against the whole screen. */}
      {portrait ? (
        <>
          <div className="flex flex-col items-center gap-[2cqw]">{head}</div>
          {qr}
          <div className="flex flex-col items-center gap-[2.5cqw]">{foot}</div>
          {festive && <FestiveIdle at={festiveAt} />}
          {back}
        </>
      ) : (
        <div className={`flex flex-col ${festive ? 'gap-[min(2.4cqw,4cqh)]' : ''}`}>
          {/* The QR code starts level with "Videokehan" (festive), and sits in the middle of the text otherwise. */}
          <div className={`flex gap-[4cqw] ${festive ? 'items-start' : 'items-center'}`}>
            <div className={`flex min-w-0 flex-1 flex-col ${festive ? 'gap-[1cqw]' : 'gap-[2cqw]'}`}>
              {head}
              {foot}
            </div>
            <div className="flex shrink-0 flex-col gap-[1.6cqw]">
              {qr}
              {back}
            </div>
          </div>
          {/* The countdown and its fireworks take the whole width below. */}
          {festive && <FestiveIdle at={festiveAt} />}
        </div>
      )}
      {onDisconnect && (
        <button type="button" onClick={onDisconnect} className="fixed right-4 bottom-4 text-[14px] text-muted/60 hover:text-muted">
          Disconnect this screen
        </button>
      )}
    </main>
  )
}

/** True for a few seconds after the server swaps in another upload of the current song. */
function useSwapNotice(current: QueueItem): boolean {
  // Track the swap whose notice has run out, so a new swap shows on its first render.
  const [expired, setExpired] = useState<string | null>(null)
  const key = current.video_swaps > 0 ? `${current.id}:${current.youtube_video_id}` : null

  useEffect(() => {
    if (!key) return
    const timer = setTimeout(() => setExpired(key), 8000)
    return () => clearTimeout(timer)
  }, [key])

  return key !== null && expired !== key
}

// The strip beside the video while a song plays (a panel below it on a phone
// held upright). YouTube's policies don't allow drawing over the player, so
// the video and the strip never overlap.
const STRIP = 'w-[max(120px,12cqw)]'
const BESIDE_STRIP = 'right-[max(120px,12cqw)]'
// With the strip hidden in one-device mode: just room for the remote rail, never over the video. The rail and its
// handle sit clear of the iPhone's home bar and notch (the safe-area insets), where taps can be unreliable.
const BAR_BELOW = 'bottom-[calc(48px_+_env(safe-area-inset-bottom,0px))]'
const BAR_BESIDE = 'right-[calc(56px_+_env(safe-area-inset-right,0px))]'
// While the rail is away a thin handle keeps its edge: the one place a touch can bring it back without
// anything in front of the player. 32px is enough for a thumb; the grip drawn in it is thinner.
const HANDLE_BELOW = 'bottom-[calc(32px_+_env(safe-area-inset-bottom,0px))]'
const HANDLE_BESIDE = 'right-[calc(32px_+_env(safe-area-inset-right,0px))]'
// How long the rail stays up after a touch.
const RAIL_MS = 8000

// The first time the rail hides on a device, its handle also says what it is for, for this long.
const RAIL_TIP_KEY = 'karaoke.railTip'
const RAIL_TIP_MS = 6000

function railTipSeen(): boolean {
  try {
    return localStorage.getItem(RAIL_TIP_KEY) !== null
  } catch {
    return false
  }
}

function markRailTipSeen() {
  try {
    localStorage.setItem(RAIL_TIP_KEY, '1')
  } catch {
    // Storage unavailable; the tip may show again.
  }
}

/** The video, one player for the whole session (see YouTubePlayer). Hidden between songs. */
function VideoLayer({ song, playing, paused, portrait, full, bar, handle, mini, session, queryKey, onBlocked, onFinished }: {
  song: QueueItem
  playing: boolean
  paused: boolean
  portrait: boolean
  /** The host hid the strip: the video takes the whole screen. */
  full: boolean
  /** One-device mode with the strip hidden: leave a slim bar free for the way back to the controls. */
  bar: boolean
  /** The rail is away: only its thin handle is left beside the video. */
  handle: boolean
  /** One-device mode shrunk to a mini player: the video is all there is, and it fills its 16:9 box. */
  mini: boolean
  session: DisplaySession
  /** The room state this screen reads, refreshed once a report lands. */
  queryKey: readonly unknown[]
  onBlocked: (blocked: boolean) => void
  /** The song played to the end (not skipped, not failed). */
  onFinished: (itemId: number) => void
}) {
  const queryClient = useQueryClient()
  // The edges slide, so the video grows and shrinks smoothly when the rail comes and goes.
  const slide = 'transition-[top,right,bottom,left] duration-300 ease-out'
  const area = mini
    ? 'inset-0'
    : full
      ? bar
        ? portrait
          ? `inset-x-0 top-0 ${BAR_BELOW}`
          : `inset-y-0 left-0 ${BAR_BESIDE}`
        : handle
          ? portrait
            ? `inset-x-0 top-0 ${HANDLE_BELOW}`
            : `inset-y-0 left-0 ${HANDLE_BESIDE}`
          : 'inset-0'
      : portrait
        ? 'inset-x-0 top-0 aspect-video'
        : `inset-y-0 left-0 ${BESIDE_STRIP}`
  return (
    <div className={`absolute ${area} ${slide} bg-black ${playing ? '' : 'invisible'}`}>
      {/* iPhones only play sound in the player someone tapped, and a PC tab in the background
          won't start a new player, so both keep one for the whole session. Android gets a
          fresh player per song: a reused one keeps YouTube's buttons over the next video
          until someone touches the screen. */}
      <YouTubePlayer
        key={isAppleTouch() || !isTouchScreen() ? 'session' : `${song.id}:${song.youtube_video_id}`}
        itemId={song.id}
        videoId={song.youtube_video_id}
        paused={paused}
        idle={!playing}
        onStarted={(id) => void reportStarted(session, id).catch(() => {})}
        // Fetch the next song now: a silent background tab may poll only once a minute.
        onEnded={(id, reason, error) => {
          if (reason === 'ended') onFinished(id)
          void reportEnded(session, id, reason, error)
            .then(() => queryClient.invalidateQueries({ queryKey }))
            .catch(() => {})
        }}
        onBlocked={onBlocked}
      />
    </div>
  )
}

/** The strip beside the video: how to join, who's singing, who's next. */
/**
 * iPhones won't start a video until someone taps the video itself: say so loudly, outside the player
 * (nothing is drawn over it), with an arrow that points at it.
 */
function TapHint({ portrait }: { portrait: boolean }) {
  return (
    <p
      className={`flex w-full items-center justify-center gap-[0.8cqw] rounded-xl bg-accent text-center font-extrabold text-accent-ink ${
        portrait ? 'px-3 py-2.5 text-[length:max(14px,4cqw)]' : 'flex-col px-2 py-2 text-[length:max(12px,1.05cqw)]'
      }`}>
      <span aria-hidden className={`${portrait ? 'nudge-up' : 'nudge-left'} text-[1.5em] leading-none`}>
        {portrait ? '↑' : '←'}
      </span>
      Tap the video to start the song
    </p>
  )
}

/**
 * One-device mode with the side panel hidden: a slim remote beside the video (never over it) with the way back
 * to the controls, pause and skip. After a few seconds it fades away and the video grows to the full screen
 * (see `railAwake` in DisplayRoom). A hidden rail has no buttons to hit, so a stray tap can't skip a song.
 */
function RemoteRail({ portrait, paused, awake, onWake, onControls, onPause, onSkip }: {
  portrait: boolean
  paused: boolean
  /** The room owns this: the video grows to full screen while the rail is away. */
  awake: boolean
  onWake: () => void
  onControls: () => void
  onPause: () => void
  onSkip: () => void
}) {
  // Every press shows the rail again for another stretch.
  const act = (run: () => void) => () => {
    onWake()
    run()
  }
  const button = 'flex size-11 items-center justify-center rounded-xl bg-surface'

  return (
    <div
      onPointerDown={onWake}
      className={`absolute flex bg-screen transition-opacity duration-300 ${
        awake ? 'opacity-100' : 'pointer-events-none opacity-0'
      } ${
        portrait
          ? 'inset-x-0 bottom-0 h-[calc(48px_+_env(safe-area-inset-bottom,0px))] flex-row items-center justify-around px-3 pb-[env(safe-area-inset-bottom,0px)]'
          : 'inset-y-0 right-0 w-[calc(56px_+_env(safe-area-inset-right,0px))] flex-col items-center justify-around py-3 pr-[env(safe-area-inset-right,0px)]'
      }`}>
      <button
        type="button"
        aria-label="Back to controls"
        onClick={act(onControls)}
        className="flex h-11 items-center justify-center gap-2 rounded-xl border border-accent/50 bg-accent-soft px-3 text-[14px] font-bold text-accent">
        <Icon src={icons.navSliders} size={20} />
        {portrait && 'Controls'}
      </button>
      <button type="button" aria-label={paused ? 'Resume' : 'Pause'} onClick={act(onPause)} className={button}>
        <Icon src={paused ? icons.playSmall : icons.pauseSmall} size={20} />
      </button>
      <button type="button" aria-label="Skip this song" onClick={act(onSkip)} className={button}>
        <Icon src={icons.skipForward} size={20} />
      </button>
    </div>
  )
}

/** The one-device remote: back to the host controls, pause or resume, skip. */
type Remote = { paused: boolean; onControls: () => void; onPause: () => void; onSkip: () => void }

/**
 * The remote's three buttons as a row of icons, for the side panel. The same three as the rail beside a full-screen
 * video, so the phone looks the same whether or not the panel is shown. In the info area, never over the video.
 */
function RemoteIcons({ remote, large }: { remote: Remote; large?: boolean }) {
  const button = `flex w-full items-center justify-center rounded-xl transition-transform active:scale-[0.95] ${large ? 'h-12' : 'h-10'}`
  return (
    <div className="grid w-full grid-cols-3 gap-1.5">
      <button type="button" aria-label="Back to controls" onClick={remote.onControls} className={`${button} border border-accent/50 bg-accent-soft`}>
        <Icon src={icons.navSliders} size={20} />
      </button>
      <button type="button" aria-label={remote.paused ? 'Resume' : 'Pause'} onClick={remote.onPause} className={`${button} bg-surface`}>
        <Icon src={remote.paused ? icons.playSmall : icons.pauseSmall} size={20} />
      </button>
      <button type="button" aria-label="Skip this song" onClick={remote.onSkip} className={`${button} bg-surface`}>
        <Icon src={icons.skipForward} size={20} />
      </button>
    </div>
  )
}

export function NowPlaying({ state, blocked, portrait, fullscreen, remote, festiveAt }: {
  state: RoomState
  blocked: boolean
  portrait: boolean
  /** Phones and tablets only. */
  fullscreen: Fullscreen | null
  /** One-device mode only: the remote's three buttons replace a separate Controls button. */
  remote?: Remote
  /** Preview only: the time the Christmas card shows instead of the real clock. */
  festiveAt?: Date
}) {
  const current = state.queue.current!
  const next = state.queue.upcoming[0]
  const paused = state.room.playback_status === 'paused'
  const swapNotice = useSwapNotice(current)
  const festive = useTheme() === 'pasko'
  // A phone is the screen: it is the only kind of screen too short for the QR code plus everything else.
  const smallScreen = deviceType() === 'Mobile'

  // A phone held upright: the video keeps the full width and this sits below it.
  if (portrait) {
    return (
      <aside className="absolute inset-x-0 top-[56.25cqw] bottom-0 flex flex-col gap-[5cqw] overflow-y-auto bg-screen p-[5cqw]">
        <div className="flex items-start gap-[5cqw]">
          <div className="flex shrink-0 flex-col items-center gap-[2cqw] text-center">
            <JoinCode state={state} size="w-[max(96px,28cqw)]" />
            {!state.room.is_locked && (
              <p className="text-[length:max(12px,3.2cqw)] leading-tight text-muted">
                Scan to join
                <br />
                <span className="text-[length:max(14px,4cqw)] font-bold tracking-[0.08em] text-ink">
                  {state.room.code}
                </span>
              </p>
            )}
          </div>

          <div className="flex min-w-0 flex-1 flex-col gap-[3cqw]">
            {paused ? (
              <p className="rounded-xl bg-surface px-3 py-2 text-[length:max(13px,3.6cqw)] font-bold">Paused by the host</p>
            ) : (
              blocked && <TapHint portrait />
            )}
            <div className="flex min-w-0 flex-col gap-[1cqw]">
              <p className="text-[length:max(12px,3.2cqw)] font-semibold text-accent">ON THE MIC</p>
              <p className="text-[length:max(18px,5.5cqw)] leading-tight font-bold break-words">
                {current.added_by.display_name}
              </p>
              <p className="truncate text-[length:max(13px,3.6cqw)] text-muted">{shortSongName(current)}</p>
              {swapNotice && (
                <p className="text-[length:max(12px,3.2cqw)] text-muted">
                  The chosen video can’t play here, so this is another version.
                </p>
              )}
            </div>
            {next && (
              <div className="flex min-w-0 flex-col gap-[1cqw] border-t border-line pt-[3cqw]">
                <p className="text-[length:max(12px,3.2cqw)] font-semibold text-accent">UP NEXT</p>
                <p className="text-[length:max(16px,4.6cqw)] leading-tight font-bold break-words">
                  {next.added_by.display_name}
                </p>
                <p className="truncate text-[length:max(13px,3.6cqw)] text-muted">{shortSongName(next)}</p>
              </div>
            )}
          </div>
        </div>
        {remote && <RemoteIcons remote={remote} large />}
        {fullscreen && <FullscreenButton fullscreen={fullscreen} />}
      </aside>
    )
  }

  return (
    <aside
      className={`absolute inset-y-0 right-0 ${STRIP} flex flex-col items-center gap-[2cqh] overflow-hidden bg-screen p-[1cqw] text-center`}>
      {/* A phone used sideways as the screen is short: no QR code there, so the singer and the Christmas card fit.
          TVs, laptops and tablets keep it. */}
      {!smallScreen && (
        <div className="flex flex-col items-center gap-[0.8cqh]">
          <JoinCode
            state={state}
            size="w-[max(84px,8cqw)] max-w-[20cqh]"
          />
          {!state.room.is_locked && (
            <p className="text-[length:max(11px,0.9cqw)] leading-tight text-muted">
              Scan to join
              <br />
              <span className="text-[length:max(13px,1.2cqw)] font-bold tracking-[0.08em] text-ink">
                {state.room.code}
              </span>
            </p>
          )}
        </div>
      )}

      {paused ? (
        <p className="w-full rounded-xl bg-surface px-2 py-1.5 text-[length:max(12px,1cqw)] font-bold">Paused by the host</p>
      ) : (
        blocked && <TapHint portrait={false} />
      )}

      <div className="flex w-full min-w-0 flex-col gap-[0.5cqh]">
        <p className="text-[length:max(11px,0.9cqw)] font-semibold text-accent">ON THE MIC</p>
        <p className="truncate text-[length:max(16px,1.6cqw)] leading-tight font-bold">
          {current.added_by.display_name}
        </p>
        <p className="truncate text-[length:max(11px,1cqw)] text-muted">{shortSongName(current)}</p>
        {swapNotice && (
          <p className="text-[length:max(11px,0.9cqw)] text-muted">
            The chosen video can’t play here, so this is another version.
          </p>
        )}
      </div>

      {next && (
        <div className="flex w-full min-w-0 flex-col gap-[0.5cqh] border-t border-line pt-[2cqh]">
          <p className="text-[length:max(11px,0.9cqw)] font-semibold text-accent">UP NEXT</p>
          <p className="truncate text-[length:max(14px,1.3cqw)] leading-tight font-bold text-ink">
            {next.added_by.display_name}
          </p>
          <p className="truncate text-[length:max(11px,1cqw)] text-muted">{shortSongName(next)}</p>
        </div>
      )}

      {/* Everything at the bottom of the panel stays together, so the buttons sit right on top of the Christmas card
          instead of floating in the middle of the free space. */}
      <div className="mt-auto flex w-full flex-col items-center gap-[1cqh]">
        {remote && <RemoteIcons remote={remote} />}
        {fullscreen && <FullscreenButton fullscreen={fullscreen} compact />}
        {/* Christmas: a countdown and parols fill the empty bottom of the panel. */}
        {festive && <FestiveCountdown at={festiveAt} />}
      </div>
    </aside>
  )
}

/**
 * `local`: one-device mode. This is the host's own phone, so the session is the
 * host's token and the room layout above already owns the session's end and
 * role changes. It reads the layout's room state instead of a second one, and
 * `onShowControls` is the way back to the host controls. `active` is false
 * while the screen is shrunk to a mini player, so its tap-to-reveal toggle stays quiet.
 */
export function DisplayRoom({ session, armed, onArm, onEnd, local = false, active = true, fullRequest = 0, onShowControls }: {
  session: DisplaySession
  armed: boolean
  onArm: () => void
  onEnd: (notice: string) => void
  local?: boolean
  active?: boolean
  /** Counts taps that ask for the full screen (one-device mode). */
  fullRequest?: number
  onShowControls?: () => void
}) {
  const queryClient = useQueryClient()
  // Keyed by token: a screen replaced earlier in this room leaves a cached
  // 401 behind, which would otherwise end the new connection straight away.
  const queryKey = local ? ['room', String(session.roomId), 'state'] : ['display', session.roomId, session.token]
  const live = useRoomChannel(session.roomId, session.token, (version) => {
    const cached = queryClient.getQueryData<RoomState>(queryKey)
    if (version !== undefined && cached && cached.room.version >= version) return
    void queryClient.invalidateQueries({ queryKey })
  })

  const state = useQuery({
    queryKey,
    queryFn: () => getDisplayState(session),
    refetchInterval: live ? LIVE_POLL_MS : POLL_MS,
    // A PC screen often sits behind other tabs; the next song must still start.
    refetchIntervalInBackground: true,
    retry: (count, error) => !(error instanceof ApiError && error.status < 500) && count < 3,
    // A device keeps its token through role changes, so an answer cached from
    // an earlier stint as the screen ("you're a guest now") must never be reused.
    // (The room layout shares this query in one-device mode, so it keeps its default.)
    gcTime: local ? undefined : 0,
  })

  useWakeLock(armed)

  // One-device mode with the side panel hidden: the remote rail shows for a while after a touch, then the video
  // takes the whole screen.
  const [railAwake, setRailAwake] = useState(true)
  const railTimer = useRef<number | undefined>(undefined)
  const wakeRail = useCallback(() => {
    setRailAwake(true)
    clearTimeout(railTimer.current)
    railTimer.current = window.setTimeout(() => setRailAwake(false), RAIL_MS)
  }, [])
  useEffect(() => {
    railTimer.current = window.setTimeout(() => setRailAwake(false), RAIL_MS)
    // A touch inside the YouTube player never reaches the page, but where the player takes focus the page's
    // window loses it (desktop and Android). Treat that as a tap. It gives the focus back so the next tap counts.
    const onBlur = () =>
      window.setTimeout(() => {
        if (document.activeElement instanceof HTMLIFrameElement) {
          document.activeElement.blur()
          wakeRail()
        }
      }, 0)
    if (local) window.addEventListener('blur', onBlur)
    return () => {
      clearTimeout(railTimer.current)
      window.removeEventListener('blur', onBlur)
    }
  }, [local, wakeRail])
  // iPhones and iPads can't be asked to bring the rail back by touching the video (Android and desktop can, see
  // above), so there the rail stays up for good: the icons are always on screen and nothing has to be found.
  const railUp = railAwake || isAppleTouch()

  // On a computer or TV, any key (a remote's OK too) starts the show, as well as a click.
  useEffect(() => {
    if (armed) return
    const start = () => {
      unlockAudio()
      onArm()
    }
    window.addEventListener('keydown', start)
    return () => window.removeEventListener('keydown', start)
  }, [armed, onArm])

  // Only a fresh answer may end or redirect the screen, never a cached one.
  const fresh = local || state.isFetchedAfterMount
  const gone = !local && fresh && state.error instanceof ApiError && [401, 403, 404].includes(state.error.status)
  useEffect(() => {
    if (!gone) return
    void showIfRoomClosed(session.roomId, 'screen')
    onEnd('This screen was disconnected.')
  }, [gone, onEnd, session.roomId])

  useRoomTheme(state.data?.room.theme)

  // The host handed this screen the host role (a swap): same token, now a phone.
  const navigate = useNavigate()
  const role = state.data?.me.role
  const becamePhone = !local && fresh && role !== undefined && role !== 'display'
  useEffect(() => {
    if (!becamePhone) return
    displayBecomesPhone(session)
    // If this browser was a phone in this room before, its cached state still
    // says "display" and would bounce it straight back here.
    queryClient.removeQueries({ queryKey: ['room', String(session.roomId)] })
    if (fullscreenElement()) exitFullscreen()
    navigate(`/${role === 'host' ? 'host' : 'room'}/${session.roomId}`, { replace: true })
  }, [becamePhone, role, session, navigate, queryClient])

  // A song that played to the end gets a score before the next one starts.
  // Only this screen pauses for it: the server has already moved on.
  const [scoring, setScoring] = useState<{ item: QueueItem; score: number } | null>(null)
  // The song that just finished, which the server may still call current for a moment.
  const [finishedId, setFinishedId] = useState<number | null>(null)

  // The song the player holds: the current one, or the last one while waiting for the next.
  // It stays on the finished song during the score, so the next video doesn't load (or sound) early.
  const reported = state.data?.queue.current ?? null
  const current = reported?.id === finishedId ? null : reported
  const [song, setSong] = useState<QueueItem | null>(null)
  if (current && !scoring && (current.id !== song?.id || current.youtube_video_id !== song.youtube_video_id))
    setSong(current)
  // The host can turn scoring off; a score already on screen goes with it.
  const scoringEnabled = state.data?.room.scoring_enabled !== false
  if (scoring && !scoringEnabled) setScoring(null)
  const [blocked, setBlocked] = useState(false)

  // One-device mode with the side panel hidden: the first time the rail hides on this device, its handle says what
  // it is for, then goes back to the plain grip. Counted only while the handle is really on screen.
  const [railTip, setRailTip] = useState(() => !railTipSeen())
  const handleUp =
    local && armed && active && state.data?.room.show_side_strip === false && current !== null && !scoring && !railUp
  useEffect(() => {
    if (!handleUp || !railTip) return
    const id = window.setTimeout(() => {
      markRailTipSeen()
      setRailTip(false)
    }, RAIL_TIP_MS)
    return () => window.clearTimeout(id)
  }, [handleUp, railTip])
  const endScoring = useCallback(() => setScoring(null), [])
  const onFinished = (itemId: number) => {
    setFinishedId(itemId)
    if (scoringEnabled && song?.id === itemId) setScoring({ item: song, score: randomScore() })
  }

  // iPhone Home Screen mode can't go fullscreen for real, so the toggle turns the stage instead.
  const [sideways, setSideways] = useState(readSideways)
  const canTurn = (isStandalone() || local) && !fullscreenSupported()

  // One-device mode. Tapping the mini player (a new `fullRequest`) opens the screen full screen: where a page can go
  // fullscreen the tap already did (see LocalScreen); on an iPhone Home Screen app, turn the stage sideways instead.
  const [seenRequest, setSeenRequest] = useState(fullRequest)
  if (fullRequest !== seenRequest) {
    setSeenRequest(fullRequest)
    if (local && canTurn) {
      saveSideways(true)
      setSideways(true)
    }
  }
  // Shrunk to the mini player over the controls the stage is upright, whatever was chosen.
  const turned = canTurn && sideways && (active || !local)

  // A phone held upright (and not turned by sideways mode) stacks the info under the video.
  const portrait = useMediaQuery('(orientation: portrait)') && !turned
  const toggleSideways = () => {
    saveSideways(!sideways)
    setSideways(!sideways)
  }
  const fullscreen = useFullscreen(canTurn ? { on: turned, toggle: toggleSideways } : undefined)
  const touch = isTouchScreen()

  const disconnect = () => {
    void disconnectDisplay(session).catch(() => {})
    onEnd('Disconnected. Enter the code to connect again.')
  }

  // Never a dead end: if the room can't be reached, this screen can still let go of it.
  if (gone || becamePhone || !fresh || !state.data) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-screen p-6 text-center">
        <p className="text-muted">{state.isError ? 'Can’t reach the room. Trying again…' : 'Connecting…'}</p>
        <button type="button" onClick={local ? onShowControls : disconnect} className="h-11 px-4 text-[14px] text-accent">
          {local ? 'Back to controls' : 'Disconnect this screen'}
        </button>
      </main>
    )
  }

  // Browsers block sound until someone interacts with the page.
  if (!armed) {
    const touch = isTouchScreen()
    return (
      <Stage sideways={turned}>
        <button
          type="button"
          autoFocus
          onClick={() => {
            // The tap that turns on the sound also fills the screen, sideways: real fullscreen with a landscape lock
            // where the browser allows it (Android), and the turned stage where it does not (iPhone).
            fillTouchScreen()
            if (local && canTurn) {
              saveSideways(true)
              setSideways(true)
            }
            unlockAudio()
            onArm()
          }}
          className="flex h-full w-full flex-col items-center justify-center gap-4 bg-screen">
          <Icon src={icons.playBadge} size={48} />
          <span className="text-[length:max(22px,3cqw)] font-bold">
            {touch ? (local ? 'Your song is ready. Tap to start.' : 'Tap to start the show') : 'Press any key to start the show'}
          </span>
          <span className="text-[length:max(13px,1.6cqw)] text-muted">
            {touch ? 'Tap once to turn on sound.' : 'Or click anywhere. This turns on the sound.'}
          </span>
          {isAppleTouch() && (
            <span className="max-w-[80cqw] text-[length:max(13px,1.6cqw)] text-muted">
              {local && canTurn ? 'Then turn your phone sideways. ' : ''}
              On iPhone, tap the video once when the first song appears. The next songs play by themselves.
            </span>
          )}
        </button>
        {/* One phone: the song is already queued, so going back to the controls loses nothing. */}
        {local && onShowControls && (
          <button
            type="button"
            onClick={onShowControls}
            className="absolute bottom-[calc(24px_+_env(safe-area-inset-bottom,0px))] left-1/2 z-10 min-h-11 -translate-x-1/2 rounded-full bg-accent-soft px-6 text-[15px] font-bold whitespace-nowrap text-accent ring-1 ring-accent/40">
            Not yet, back to controls
          </button>
        )}
      </Stage>
    )
  }

  // With the strip hidden, nothing shows during a song: not even the full
  // screen button, which may not sit on the video. It's back between songs.
  const strip = state.data.room.show_side_strip
  // One phone is the remote too: with the strip hidden it still needs a way back, beside the video.
  const bar = local && !strip && onShowControls !== undefined
  // One phone is the remote too: the same three buttons in the side panel and in the rail beside a full-screen video.
  const remote: Remote | undefined =
    onShowControls && current
      ? {
          paused: state.data.room.playback_status === 'paused',
          onControls: onShowControls,
          onPause: () =>
            void setPaused(session.roomId, state.data.room.playback_status !== 'paused')
              .then(() => queryClient.invalidateQueries({ queryKey }))
              .catch(() => {}),
          onSkip: () =>
            void skipSong(session.roomId, current.id)
              .then(() => queryClient.invalidateQueries({ queryKey }))
              .catch(() => {}),
        }
      : undefined
  // Shrunk to the mini player over the host controls: just the video (the score still runs, it ends the song's turn).
  const mini = !active

  return (
    <Stage sideways={turned}>
      {song && (
        <VideoLayer
          song={song}
          playing={current !== null && !scoring}
          paused={state.data.room.playback_status === 'paused'}
          portrait={portrait}
          full={!strip}
          bar={bar && railUp}
          handle={bar && !railUp}
          mini={mini}
          session={session}
          queryKey={queryKey}
          onBlocked={setBlocked}
          onFinished={onFinished}
        />
      )}
      {scoring ? (
        <ScoringScreen
          item={scoring.item}
          score={scoring.score}
          volume={state.data.room.scoring_volume}
          onDone={endScoring}
        />
      ) : current ? (
        strip &&
        !mini && (
          <NowPlaying
            state={state.data}
            blocked={blocked}
            portrait={portrait}
            // One phone enters full screen from the mini player and leaves with "Back to controls".
            fullscreen={touch && !local ? fullscreen : null}
            remote={remote}
          />
        )
      ) : (
        !mini && (
          <Invitation
            state={state.data}
            onDisconnect={local ? undefined : disconnect}
            onShowControls={onShowControls}
            portrait={portrait}
          />
        )
      )}
      {bar && !mini && current && !scoring && remote && (
        <RemoteRail
          portrait={portrait}
          paused={remote.paused}
          awake={railUp}
          onWake={wakeRail}
          onControls={remote.onControls}
          onPause={remote.onPause}
          onSkip={remote.onSkip}
        />
      )}
      {/* The rail is away. A touch on the video never reaches the page, and nothing may sit in front of the player
          to catch it, so a thin handle keeps the rail's edge, beside the video, to bring it back on any phone. */}
      {bar && !mini && current && !scoring && !railUp && (
        <button
          type="button"
          aria-label="Show the remote"
          onPointerDown={wakeRail}
          className={`absolute flex items-center justify-center gap-3 bg-screen ${
            portrait
              ? 'inset-x-0 bottom-0 h-[calc(32px_+_env(safe-area-inset-bottom,0px))] flex-row pb-[env(safe-area-inset-bottom,0px)]'
              : 'inset-y-0 right-0 w-[calc(32px_+_env(safe-area-inset-right,0px))] flex-col pr-[env(safe-area-inset-right,0px)]'
          }`}>
          {/* The grip breathes for a couple of seconds as the rail goes, so the eye finds it. */}
          <span aria-hidden className={`handle-grip rounded-full bg-white/40 ${portrait ? 'h-1.5 w-14' : 'h-14 w-1.5'}`} />
          {railTip && (
            <span
              className={`text-[12px] font-semibold whitespace-nowrap text-ink/80 ${portrait ? '' : '[writing-mode:vertical-rl]'}`}>
              Tap for controls
            </span>
          )}
        </button>
      )}
      {/* While a song plays the button lives in the info area: nothing may sit on the video. */}
      {active && touch && !local && !current && !scoring && <FullscreenToggle fullscreen={fullscreen} />}
    </Stage>
  )
}

/** The TV / laptop screen: plays the room's videos and shows the invite between songs. */
export default function DisplayPage() {
  useDarkScreen()
  const [session, setSession] = useState(getDisplaySession)
  const [, setSearchParams] = useSearchParams()
  const navigate = useNavigate()
  // Connecting by typing a code is a tap, so a fresh connection can play sound right away. A screen connected by a
  // QR scan on someone else's phone had no tap here: it can start by itself only if the browser already counts a
  // click or key press on this page (a TV remote's OK is a key press); otherwise it asks for one.
  const paired = (useLocation().state as { paired?: boolean } | null)?.paired === true
  const [armed, setArmed] = useState(
    () => paired && !isTouchScreen() && !!(navigator as Navigator & { userActivation?: { hasBeenActive: boolean } }).userActivation?.hasBeenActive,
  )
  useEffect(() => {
    if (armed && paired) unlockAudio()
    // Only the first render decides this.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const [notice, setNotice] = useState<string>()
  // An old TV browser can't draw the full design: it gets the plain screen instead (see lib/legacy.ts).
  const legacy = isLegacyBrowser()
  const Connect = legacy ? LegacyConnect : ConnectScreen
  const Room = legacy ? LegacyRoom : DisplayRoom

  if (!session) {
    return (
      <Connect
        notice={notice}
        onConnected={(s, options) => {
          // A typed code is a tap, so sound can start right away. A scan has no tap on this screen: ask for one.
          setArmed(options?.armed ?? true)
          setSession(s)
        }}
      />
    )
  }

  return (
    <Room
      session={session}
      armed={armed}
      onArm={() => setArmed(true)}
      onEnd={(message) => {
        // Show the connect screen straight away; never leave a blank page.
        const ended = session
        setDisplaySession(null)
        markDisplayEnded()
        // The QR's ?code= would otherwise come back prefilled and invite reconnecting.
        setSearchParams({}, { replace: true })
        setSession(null)
        setNotice(message)

        // Still a phone in this same room (it was a guest and the screen at
        // once)? Go back to that instead. A session from another room is ignored.
        void currentPhone().then((phone) => {
          if (!phone || phone.room.id !== ended.roomId || phone.room.status !== 'open') return
          if (phone.participant.role === 'display') return
          clearDisplayEnded()
          navigate(`/${phone.participant.role === 'host' ? 'host' : 'room'}/${phone.room.id}`, { replace: true })
        })
      }}
    />
  )
}
