import type { ReactNode } from 'react'
import * as icons from '../assets/icons'
import { formatDuration, labelFor, parseSongTitle, songArtist, songMeta, songName } from '../lib/format'
import type { QueueItem, RoomState } from '../lib/types'
import { Avatar, Icon } from './ui'



/** One row of the shared queue: [leading] avatar, song, artist · time, singer, [trailing]. */
export function QueueRow({
  item,
  meId,
  leading,
  trailing,
  wait,
}: {
  item: QueueItem
  meId: number
  leading?: ReactNode
  trailing?: ReactNode
  /** "in 8 min": when this song should start. */
  wait?: string | null
}) {
  return (
    <div className="flex items-center gap-[11px] border-b border-line py-[13px]">
      {leading}
      <Avatar id={item.added_by.id} name={item.added_by.display_name} />
      <div className="flex min-w-0 flex-1 flex-col gap-[5px]">
        <p className="truncate text-[15px]">{songName(item)}</p>
        <p className="truncate text-[13px] text-muted">{songMeta(item)}</p>
        <p className="text-[13px] text-accent">
          {labelFor(item.added_by, meId)}
          {wait && <span className="text-muted"> · {wait}</span>}
        </p>
      </div>
      {trailing}
    </div>
  )
}

/** Shared layout for the confirmation screens (skip, remove song, remove guest, close). */
export function ConfirmCard({
  tile,
  title,
  children,
  actions,
}: {
  tile: ReactNode
  title: ReactNode
  children: ReactNode
  actions: ReactNode
}) {
  return (
    <section className="flex flex-col gap-6 rounded-3xl bg-surface p-6">
      {tile}
      <h2 className="text-[28px] leading-[1.1] font-bold">{title}</h2>
      {children}
      <div className="flex flex-col gap-2.5">{actions}</div>
    </section>
  )
}

export function DangerTile({ icon }: { icon: string }) {
  return (
    <span className="flex size-16 items-center justify-center rounded-[20px] bg-danger-soft">
      <Icon src={icon} size={30} />
    </span>
  )
}


/** The YouTube thumbnail stands in for the video, which plays on the TV display. */
function thumbnail(item: QueueItem): string {
  return item.thumbnail_url ?? `https://i.ytimg.com/vi/${item.youtube_video_id}/mqdefault.jpg`
}

/**
 * The live song as a "now playing" card: who is on the mic, the song with its
 * thumbnail, and progress. It is a status readout, not a player: the video
 * plays on the TV display.
 */
export function NowSinging({ state, elapsed }: { state: RoomState; elapsed: number }) {
  const current = state.queue.current!
  const paused = state.room.playback_status === 'paused'
  const duration = current.duration_seconds ?? 0
  const progress = duration > 0 ? Math.min(1, elapsed / duration) : 0
  const { isKaraoke } = parseSongTitle(current.title)
  const artist = songArtist(current)

  return (
    <section className="flex flex-col gap-4 rounded-2xl bg-surface p-4">
      <div className="flex items-center gap-3">
        <Avatar id={current.added_by.id} name={current.added_by.display_name} size={44} />
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <p className="text-[12px] font-bold tracking-[0.08em] text-accent">{paused ? 'PAUSED' : 'ON THE MIC'}</p>
          <p className="truncate text-[20px] font-bold">{labelFor(current.added_by, state.me.id)}</p>
        </div>
        <Icon src={icons.micVocal} size={25} />
      </div>

      <div className="flex items-center gap-3.5">
        <img src={thumbnail(current)} alt="" className="size-[72px] shrink-0 rounded-xl bg-screen object-cover" />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <h2 className="line-clamp-2 text-[18px] leading-[1.2] font-bold">{songName(current)}</h2>
          <p className="truncate text-[14px] text-muted">
            {[artist ?? current.channel_title, isKaraoke && 'Karaoke version'].filter(Boolean).join(' · ')}
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <div className="h-1 overflow-hidden rounded-full bg-surface-2" role="progressbar" aria-label="Song progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress * 100)}>
          <div className="h-full rounded-full bg-accent" style={{ width: `${progress * 100}%` }} />
        </div>
        <div className="flex items-center justify-between text-[12px] text-muted tabular-nums">
          <span>{formatDuration(elapsed)}</span>
          <span className="flex items-center gap-1.5">
            <span className={`size-1.5 rounded-full ${state.display_connected ? 'bg-accent' : 'bg-danger'}`} />
            {state.display_connected ? 'Playing on the screen' : 'No screen connected'}
          </span>
          <span>{formatDuration(current.duration_seconds)}</span>
        </div>
      </div>
    </section>
  )
}
