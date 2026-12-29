import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useRoomTheme } from '../lib/theme'
import type { Participant, QueueItem, RoomState } from '../lib/types'
import { Invitation, NowPlaying } from './DisplayPage'

const TICK_MS = 100

function song(id: number, title: string, artist: string, singer: string): QueueItem {
  return {
    id, youtube_video_id: 'preview', title, song_title: title, artist, channel_title: null, thumbnail_url: null,
    duration_seconds: 240, video_swaps: 0, position: id, status: id === 1 ? 'playing' : 'queued', started_at: null,
    added_by: { id, display_name: singer },
  }
}

/**
 * Development only (/festive-preview): the screen with the Christmas clock set a few seconds before New Year,
 * running in real time, so the countdown and the fireworks can be watched without waiting for midnight.
 *
 *   ?lead=10        seconds before midnight when it starts
 *   ?year=2026      which New Year
 *   ?mode=panel     the side panel beside a (placeholder) video, as during a song; default is the idle screen
 *   ?device=phone   with mode=panel, the one-phone version (a Controls button, as on a phone used as the screen)
 */
export default function FestivePreviewPage() {
  useRoomTheme('pasko')
  const [params] = useSearchParams()
  const lead = Number(params.get('lead') ?? 10)
  const panel = params.get('mode') === 'panel'
  const phone = params.get('device') === 'phone'

  // Fixed when the page opens: the preview clock then runs at normal speed from there.
  const [started] = useState(() => Date.now())
  const year = Number(params.get('year') ?? new Date(started).getFullYear())
  const midnight = new Date(year + 1, 0, 1).getTime()
  const [now, setNow] = useState(() => new Date(midnight - lead * 1000))
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date(midnight - lead * 1000 + (Date.now() - started))), TICK_MS)
    return () => window.clearInterval(id)
  }, [midnight, lead, started])

  const state = useMemo<RoomState>(() => {
    const me: Participant = {
      id: 1, room_id: 1, display_name: 'Host', device: null, role: 'host', status: 'approved', can_add_songs: true, joined_at: '',
    }
    return {
      room: {
        id: 1, code: 'PASKO7', name: 'Preview', status: 'open', is_locked: false, requires_approval: false,
        allow_song_additions: true, guests_can_skip: false, show_side_strip: true, scoring_enabled: true,
        scoring_volume: 70, theme: 'pasko', local_display: false, playback_status: 'playing', paused_at: null,
        paused_seconds: 0, version: 1, closed_at: null,
      },
      participants: [me],
      me,
      queue: panel
        ? { current: song(1, 'Pasko Na Naman', 'Asin', 'Ana'), upcoming: [song(2, 'Christmas In Our Hearts', 'Jose Mari Chan', 'Ben')] }
        : { current: null, upcoming: [] },
      display_connected: true,
      host_away_minutes: null,
      server_time: new Date(started).toISOString(),
      fetchedAt: started,
    }
  }, [started, panel])

  return (
    <div className="fixed inset-0 bg-screen" style={{ containerType: 'size' }}>
      {panel ? (
        <>
          {/* A stand-in for the YouTube video, the same size and place as the real one. */}
          <div className="absolute inset-y-0 left-0 right-[max(120px,12cqw)] flex items-center justify-center bg-black text-[length:max(20px,3cqw)] text-muted">
            ♪ the song's video plays here ♪
          </div>
          <NowPlaying
            state={state}
            blocked={false}
            portrait={false}
            fullscreen={null}
            remote={phone ? { paused: false, onControls: () => {}, onPause: () => {}, onSkip: () => {} } : undefined}
            festiveAt={now}
          />
        </>
      ) : (
        <Invitation state={state} festiveAt={now} />
      )}
    </div>
  )
}
