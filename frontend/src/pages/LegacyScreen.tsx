import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { QRCodeSVG } from 'qrcode.react'
import { useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import YouTubePlayer from '../components/YouTubePlayer'
import { ApiError } from '../lib/api'
import {
  connectDisplay,
  disconnectDisplay,
  displayBecomesPhone,
  getDisplayState,
  reportEnded,
  reportStarted,
  type DisplaySession,
} from '../lib/display'
import { shortSongName } from '../lib/format'
import { errorMessage, normalizeCode } from '../lib/rooms'
import { showIfRoomClosed } from '../lib/roomEnded'
import { unlockAudio } from '../lib/scoringAudio'
import { joinUrl } from '../lib/share'
import type { RoomState } from '../lib/types'
import { useRoomChannel } from '../lib/useRoomChannel'

/**
 * The TV screen for old browsers (see lib/legacy.ts). Everything here is styled inline with plain, long-supported CSS
 * (no Tailwind classes, no flex gap, no grid, no container units), because on those browsers the app's stylesheet may
 * not apply at all. It plays the videos, shows who is singing and what is next, and keeps a QR code for joining. The
 * scoring screen, the festive idle screen and the fireworks are left out.
 */

const C = { bg: '#101115', panel: '#181a21', ink: '#f4f4f6', muted: '#a6a9b7', accent: '#d4f578', accentInk: '#171d0e' }

const page: CSSProperties = {
  position: 'fixed',
  top: 0,
  left: 0,
  right: 0,
  bottom: 0,
  overflow: 'hidden',
  background: C.bg,
  color: C.ink,
  fontFamily: 'Inter, Roboto, Arial, sans-serif',
  boxSizing: 'border-box',
}

/** One line, cut off with … when it is too long (a song name in a narrow panel). */
const oneLine: CSSProperties = { overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis' }

const centered: CSSProperties = { ...page, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', padding: '3vw' }

const POLL_MS = 4000
const LIVE_POLL_MS = 30_000

/** The screen's size in pixels, kept current. The full design sizes the side panel in container units; this is the same. */
function useScreenSize() {
  const [size, setSize] = useState({ w: window.innerWidth, h: window.innerHeight })
  useEffect(() => {
    const on = () => setSize({ w: window.innerWidth, h: window.innerHeight })
    window.addEventListener('resize', on)
    return () => window.removeEventListener('resize', on)
  }, [])
  return size
}

/** The player's own wrappers rely on Tailwind sizes, which this browser may not have: give them a size by hand. */
const PLAYER_CSS = '.legacy-video, .legacy-video div, .legacy-video iframe { width: 100%; height: 100%; }'

function Button({ children, onClick, disabled, strong }: { children: ReactNode; onClick: () => void; disabled?: boolean; strong?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      style={{
        margin: '0.4vw',
        padding: '1.1vw 2vw',
        fontSize: '2vw',
        fontWeight: 700,
        fontFamily: 'inherit',
        borderRadius: '1vw',
        border: strong ? 'none' : '2px solid #3a3d48',
        background: strong ? C.accent : C.panel,
        color: strong ? C.accentInk : C.ink,
        opacity: disabled ? 0.5 : 1,
        cursor: 'pointer',
      }}
    >
      {children}
    </button>
  )
}

function Qr({ state, width }: { state: RoomState; width: string }) {
  if (state.room.is_locked) {
    return <p style={{ fontSize: '1.6vw', color: C.muted, margin: 0 }}>This room is locked.</p>
  }
  return (
    <div style={{ display: 'inline-block', background: '#fff', padding: '1vw', borderRadius: '1.5vw', lineHeight: 0 }}>
      <QRCodeSVG value={joinUrl(state.room.code)} size={512} marginSize={0} title={`Scan to join room ${state.room.code}`} style={{ width, height: width }} />
    </div>
  )
}

// The letters and digits a room code can use (never 0, 1, O or I).
const KEYS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'.split('')

/** Connect by typing the code with on-screen keys: a TV's own keyboard tends to close as soon as it opens. */
export function LegacyConnect({ notice, onConnected }: { notice?: string; onConnected: (s: DisplaySession, options?: { armed: boolean }) => void }) {
  const [params] = useSearchParams()
  const [code, setCode] = useState(normalizeCode(params.get('code') ?? ''))
  const connect = useMutation({ mutationFn: () => connectDisplay(normalizeCode(code)), onSuccess: (s) => onConnected(s, { armed: true }) })
  const ready = normalizeCode(code).length === 6

  function submit() {
    if (!ready || connect.isPending) return
    unlockAudio()
    connect.mutate()
  }

  // A remote with number keys, or a keyboard, types straight into the code.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Backspace') setCode((c) => c.slice(0, -1))
      else if (e.key.length === 1 && KEYS.indexOf(e.key.toUpperCase()) >= 0) setCode((c) => (c.length < 6 ? c + e.key.toUpperCase() : c))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const slots = [0, 1, 2, 3, 4, 5]
  return (
    <main style={centered}>
      <h1 style={{ fontSize: '4vw', margin: '0 0 1vw' }}>Connect this TV</h1>
      <p style={{ fontSize: '1.9vw', color: C.muted, margin: '0 0 2vw' }}>
        {notice ?? 'On your phone, open Videokehan, create a room, then type its code here.'}
      </p>
      <div style={{ marginBottom: '1.6vw' }}>
        {slots.map((i) => (
          <span
            key={i}
            style={{
              display: 'inline-block',
              width: '5.6vw',
              height: '7vw',
              lineHeight: '7vw',
              margin: '0 0.5vw',
              fontSize: '4.2vw',
              fontWeight: 800,
              background: C.panel,
              border: '2px solid ' + (i === normalizeCode(code).length ? C.accent : '#2c2f3a'),
              borderRadius: '1vw',
            }}
          >
            {normalizeCode(code).charAt(i)}
          </span>
        ))}
      </div>
      <div style={{ maxWidth: '78vw' }}>
        {KEYS.map((k) => (
          <Button key={k} onClick={() => setCode((c) => (c.length < 6 ? c + k : c))}>
            {k}
          </Button>
        ))}
      </div>
      <div style={{ marginTop: '1.4vw' }}>
        <Button onClick={() => setCode((c) => c.slice(0, -1))}>Delete</Button>
        <Button strong disabled={!ready || connect.isPending} onClick={submit}>
          {connect.isPending ? 'Connecting…' : 'Connect'}
        </Button>
      </div>
      {connect.isError && <p style={{ fontSize: '1.8vw', color: '#ff8f8f', marginTop: '1vw' }}>{errorMessage(connect.error)}</p>}
    </main>
  )
}

/** The room on an old TV: the video, who is singing, what is next, and the QR code for joining. */
export function LegacyRoom({ session, armed, onArm, onEnd }: { session: DisplaySession; armed: boolean; onArm: () => void; onEnd: (notice: string) => void }) {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const queryKey = ['display', session.roomId, session.token]
  const live = useRoomChannel(session.roomId, session.token, (version) => {
    const cached = queryClient.getQueryData<RoomState>(queryKey)
    if (version !== undefined && cached && cached.room.version >= version) return
    void queryClient.invalidateQueries({ queryKey })
  })
  const state = useQuery({
    queryKey,
    queryFn: () => getDisplayState(session),
    refetchInterval: live ? LIVE_POLL_MS : POLL_MS,
    refetchIntervalInBackground: true,
    retry: (count, error) => !(error instanceof ApiError && error.status < 500) && count < 3,
    gcTime: 0,
  })

  // The same endings as the full screen: the room closed, or this device became a phone.
  const fresh = state.isFetchedAfterMount
  const gone = fresh && state.error instanceof ApiError && [401, 403, 404].indexOf(state.error.status) >= 0
  useEffect(() => {
    if (!gone) return
    void showIfRoomClosed(session.roomId, 'screen')
    onEnd('This screen was disconnected.')
  }, [gone, onEnd, session.roomId])
  const role = state.data?.me.role
  const becamePhone = fresh && role !== undefined && role !== 'display'
  useEffect(() => {
    if (!becamePhone) return
    displayBecomesPhone(session)
    queryClient.removeQueries({ queryKey: ['room', String(session.roomId)] })
    navigate(`/${role === 'host' ? 'host' : 'room'}/${session.roomId}`, { replace: true })
  }, [becamePhone, role, session, navigate, queryClient])

  // Any key (the remote's OK too) or a click turns the sound on.
  useEffect(() => {
    if (armed) return
    const start = () => {
      unlockAudio()
      onArm()
    }
    window.addEventListener('keydown', start)
    return () => window.removeEventListener('keydown', start)
  }, [armed, onArm])

  const data = state.data
  const current = data?.queue.current ?? null
  // The same measures as the full design (its `cqw` is one hundredth of the width, `cqh` of the height), each with
  // the same minimum size.
  const { w, h } = useScreenSize()
  const u = w / 100
  const v = h / 100
  const atLeast = (min: number, value: number) => Math.max(min, Math.round(value))
  const strip = atLeast(120, 12 * u)
  // The player keeps the last song while waiting for the next, so it is never torn down between songs.
  const [song, setSong] = useState(current)
  if (current && (current.id !== song?.id || current.youtube_video_id !== song.youtube_video_id)) setSong(current)

  if (gone || becamePhone || !fresh || !data) {
    return (
      <main style={centered}>
        <p style={{ fontSize: '2vw', color: C.muted }}>{state.isError ? 'Can’t reach the room. Trying again…' : 'Connecting…'}</p>
        <Button onClick={() => { void disconnectDisplay(session).catch(() => {}); onEnd('Disconnected. Enter the code to connect again.') }}>Disconnect this screen</Button>
      </main>
    )
  }

  if (!armed) {
    return (
      <main style={centered}>
        <button
          type="button"
          autoFocus
          onClick={() => { unlockAudio(); onArm() }}
          style={{ padding: '2vw 4vw', fontSize: '3vw', fontWeight: 800, fontFamily: 'inherit', borderRadius: '1.6vw', border: 'none', background: C.accent, color: C.accentInk, cursor: 'pointer' }}
        >
          Press OK to start the show
        </button>
        <p style={{ fontSize: '1.8vw', color: C.muted, marginTop: '1.6vw' }}>This turns on the sound.</p>
      </main>
    )
  }

  const paused = data.room.playback_status === 'paused'
  const next = data.queue.upcoming
  return (
    <main style={page}>
      <style>{PLAYER_CSS}</style>
      {song && (
        <div style={{ position: 'absolute', top: 0, left: 0, bottom: 0, right: strip, background: '#000', visibility: current ? 'visible' : 'hidden' }}>
          <div className="legacy-video" style={{ width: '100%', height: '100%' }}>
            <YouTubePlayer
              key={`${song.id}:${song.youtube_video_id}`}
              itemId={song.id}
              videoId={song.youtube_video_id}
              paused={paused}
              idle={!current}
              onStarted={(id) => void reportStarted(session, id).catch(() => {})}
              onEnded={(id, reason, error) => {
                void reportEnded(session, id, reason, error)
                  .then(() => queryClient.invalidateQueries({ queryKey }))
                  .catch(() => {})
              }}
              onBlocked={() => {}}
            />
          </div>
        </div>
      )}

      {current ? (
        <aside style={{ position: 'absolute', top: 0, right: 0, bottom: 0, width: strip, padding: u, boxSizing: 'border-box', background: '#0d0f13', textAlign: 'center', overflow: 'hidden' }}>
          {!data.room.is_locked && (
            <div style={{ marginBottom: 2 * v }}>
              <Qr state={data} width={Math.min(atLeast(84, 8 * u), 20 * v) + 'px'} />
              <p style={{ fontSize: atLeast(11, 0.9 * u), lineHeight: 1.2, color: C.muted, margin: 0.8 * v + 'px 0 0' }}>
                Scan to join
                <br />
                <strong style={{ fontSize: atLeast(13, 1.2 * u), letterSpacing: '0.08em', color: C.ink }}>{data.room.code}</strong>
              </p>
            </div>
          )}
          {data.room.is_locked && <Qr state={data} width="0" />}
          {paused && (
            <p style={{ fontSize: atLeast(12, u), fontWeight: 700, background: '#22252e', borderRadius: 10, padding: '6px 8px', margin: '0 0 ' + 2 * v + 'px' }}>Paused by the host</p>
          )}
          <div style={{ minWidth: 0, marginBottom: 2 * v }}>
            <p style={{ fontSize: atLeast(11, 0.9 * u), fontWeight: 600, color: C.accent, margin: '0 0 ' + 0.5 * v + 'px' }}>ON THE MIC</p>
            <p style={{ ...oneLine, fontSize: atLeast(16, 1.6 * u), fontWeight: 700, lineHeight: 1.2, margin: '0 0 ' + 0.5 * v + 'px' }}>{current.added_by.display_name}</p>
            <p style={{ ...oneLine, fontSize: atLeast(11, u), color: C.muted, margin: 0 }}>{shortSongName(current)}</p>
          </div>
          {next[0] && (
            <div style={{ minWidth: 0, borderTop: '1px solid #2c2f3a', paddingTop: 2 * v }}>
              <p style={{ fontSize: atLeast(11, 0.9 * u), fontWeight: 600, color: C.accent, margin: '0 0 ' + 0.5 * v + 'px' }}>UP NEXT</p>
              <p style={{ ...oneLine, fontSize: atLeast(14, 1.3 * u), fontWeight: 700, lineHeight: 1.2, margin: '0 0 ' + 0.5 * v + 'px' }}>{next[0].added_by.display_name}</p>
              <p style={{ ...oneLine, fontSize: atLeast(11, u), color: C.muted, margin: 0 }}>{shortSongName(next[0])}</p>
            </div>
          )}
        </aside>
      ) : (
        <div style={{ ...page, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
          <p style={{ fontSize: '3.4vw', fontWeight: 800, margin: '0 0 0.6vw' }}>The mic is free</p>
          <p style={{ fontSize: '1.9vw', color: C.muted, margin: '0 0 2vw' }}>Scan the code, then pick a song on your phone.</p>
          <Qr state={data} width="20vw" />
          <p style={{ fontSize: '2.4vw', margin: '1vw 0 0', fontWeight: 800, letterSpacing: '0.1em' }}>{data.room.code}</p>
        </div>
      )}
    </main>
  )
}
