import { useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import * as icons from '../../assets/icons'
import { useRoom, useRoomMutation } from '../../lib/roomContext'
import ThemePicker from '../../components/ThemePicker'
import ScreenCard from '../../components/ScreenCard'
import { ButtonLink, ErrorText, Icon, PageHeading, Screen, SectionHeading, Toggle } from '../../components/ui'
import { phones, plural } from '../../lib/format'
import { isAppleTouch } from '../../lib/fullscreen'
import { errorMessage, updateRoom } from '../../lib/rooms'
import type { RoomSettings } from '../../lib/types'

function Permission({
  title,
  detail,
  checked,
  onChange,
}: {
  title: string
  detail?: string
  checked: boolean
  onChange: (value: boolean) => void
}) {
  return (
    <div className="flex items-center gap-4 border-b border-line py-[15px]">
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <p className="text-[15px]">{title}</p>
        {detail && <p className="text-[14px] leading-[1.45] text-muted">{detail}</p>}
      </div>
      <Toggle checked={checked} onChange={onChange} label={title} />
    </div>
  )
}

/** "Room settings · Permissions". Every change saves immediately. */
export default function SettingsPage() {
  const { state, roomId, base } = useRoom()
  const { room } = state

  // Show the new value immediately; the server confirms on refetch.
  const [pending, setPending] = useState<RoomSettings>({})
  const save = useRoomMutation((settings: RoomSettings) => updateRoom(roomId, settings))
  const value = { ...room, ...pending }

  function change(settings: RoomSettings) {
    setPending((prev) => ({ ...prev, ...settings }))
    save.mutate(settings, { onSettled: () => setPending({}) })
  }

  // A slider sends a stream of values: save only once it settles.
  const volumeTimer = useRef<number | undefined>(undefined)
  function changeVolume(volume: number) {
    setPending((prev) => ({ ...prev, scoring_volume: volume }))
    clearTimeout(volumeTimer.current)
    volumeTimer.current = window.setTimeout(
      () => save.mutate({ scoring_volume: volume }, { onSettled: () => setPending({}) }),
      400,
    )
  }

  const [editing, setEditing] = useState(false)
  const [name, setName] = useState('')

  function onRename(e: FormEvent) {
    e.preventDefault()
    const trimmed = name.trim()
    if (trimmed && trimmed !== room.name) change({ name: trimmed })
    setEditing(false)
  }

  return (
    <Screen>
      <PageHeading eyebrow="Host" title="Room settings" />

      <section className="flex flex-col gap-[14px] rounded-2xl bg-surface p-4">
        {editing ? (
          <form onSubmit={onRename} className="flex flex-col gap-2">
            <label htmlFor="room-name" className="text-[14px] text-muted">
              Room name
            </label>
            <input
              id="room-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              onBlur={onRename}
              maxLength={40}
              autoFocus
              className="h-11 rounded-xl border border-accent bg-bg px-3 text-[17px] font-bold outline-none"
            />
          </form>
        ) : (
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 flex-col gap-[7px]">
              <p className="truncate text-[17px] font-bold">{value.name ?? 'Your room'}</p>
              <p className="text-[14px] text-muted">
                {room.code} · {plural(phones(state.participants).length, 'person', 'people')}
              </p>
            </div>
            <button
              type="button"
              aria-label="Rename the room"
              className="-m-3 flex size-11 shrink-0 items-center justify-center"
              onClick={() => {
                setName(value.name ?? '')
                setEditing(true)
              }}
            >
              <Icon src={icons.pencil} size={18} />
            </button>
          </div>
        )}
        <Link to={`${base}/invite`} className="py-3 text-[14px] text-accent">
          View QR &amp; share invitation →
        </Link>
      </section>

      <section className="flex flex-col gap-3">
        <SectionHeading title="Screen" />
        <ScreenCard />
        <p className="text-[14px] leading-[1.45] text-muted">
          Keep the screen’s browser open.
        </p>
        <Permission
          title="Side panel"
          detail={
            value.show_side_strip
              ? undefined
              : room.local_display
                ? isAppleTouch()
                  ? 'Off. A small bar of buttons (room, pause, skip) stays beside the video.'
                  : 'Off. A small bar of buttons (room, pause, skip) shows beside the video, then hides. Touch the video to bring it back.'
                : 'Off. The video fills the whole screen. The singer and join code are hidden.'
          }
          checked={value.show_side_strip}
          onChange={(show) => change({ show_side_strip: show })}
        />
        <Permission
          title="Scoring"
          detail={value.scoring_enabled ? undefined : 'Off. Songs start right away.'}
          checked={value.scoring_enabled}
          onChange={(on) => change({ scoring_enabled: on })}
        />
        {value.scoring_enabled && (
          <div className="flex flex-col gap-1.5 border-b border-line py-[15px]">
            <div className="flex items-center justify-between gap-4">
              <label htmlFor="scoring-volume" className="text-[15px]">
                Scoring sound
              </label>
              <span className="text-[14px] text-muted tabular-nums">
                {value.scoring_volume === 0 ? 'Off' : `${value.scoring_volume}%`}
              </span>
            </div>
            <input
              id="scoring-volume"
              type="range"
              min={0}
              max={100}
              step={10}
              value={value.scoring_volume}
              onChange={(e) => changeVolume(Number(e.target.value))}
              className="mt-1.5 h-6 w-full accent-accent"
            />
          </div>
        )}
      </section>

      <section className="flex flex-col">
        <SectionHeading title="Who can do what" aside={save.isPending ? 'Saving…' : null} />
        <Permission
          title="Lock the room"
          detail={value.is_locked ? 'Locked. No one new can join.' : undefined}
          checked={value.is_locked}
          onChange={(locked) => change({ is_locked: locked })}
        />
        <Permission
          title="Guests can add songs"
          detail={value.allow_song_additions ? undefined : 'Guests can’t add songs.'}
          checked={value.allow_song_additions}
          onChange={(allow) => change({ allow_song_additions: allow })}
        />
        <Permission
          title="Guests can skip songs"
          detail={value.guests_can_skip ? undefined : 'Only you and the singer can skip.'}
          checked={value.guests_can_skip}
          onChange={(allow) => change({ guests_can_skip: allow })}
        />
        <ErrorText>{save.isError && errorMessage(save.error)}</ErrorText>
      </section>

      <section className="flex flex-col gap-3">
        <SectionHeading title="Color theme" />
        <p className="text-[14px] leading-[1.45] text-muted">
          Everyone in the room sees it.
        </p>
        <ThemePicker value={value.theme} onChange={(theme) => change({ theme })} />
      </section>

      <section className="flex flex-col gap-3 rounded-2xl border border-danger-soft p-4">
        <h2 className="text-[16px] font-bold">Calling it a night?</h2>
        <p className="text-[14px] leading-[1.45] text-muted">
          Closing stops playback, clears the queue and ends the room for everyone.
        </p>
        <ButtonLink to={`${base}/close`} variant="danger" icon={icons.power}>
          Close room…
        </ButtonLink>
      </section>
    </Screen>
  )
}
