import { useMutation } from '@tanstack/react-query'
import { useEffect, useState, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import * as icons from '../../assets/icons'
import { useRoom, useRoomMutation } from '../../lib/roomContext'
import ConnectScreenSheet from '../../components/ConnectScreenSheet'
import { NowSinging, QueueRow } from '../../components/songs'
import { useUndo } from '../../components/UndoToast'
import { Avatar, Button, ButtonLink, ErrorText, Icon, Logo, PageHeading, Screen, SectionHeading } from '../../components/ui'
import { setToken } from '../../lib/api'
import { phones, plural, singerStatus, songName, useElapsed } from '../../lib/format'
import { errorMessage, leaveRoom, setPaused, skipSong } from '../../lib/rooms'

function Row({ to, onClick, className, children }: { to?: string; onClick?: () => void; className: string; children: ReactNode }) {
  return to ? (
    <Link to={to} className={className}>
      {children}
    </Link>
  ) : (
    <button type="button" onClick={onClick} className={className}>
      {children}
    </button>
  )
}

/** The host's first-night checklist. Disappears once the room is set up. */
function SetupChecklist() {
  const { state, base } = useRoom()
  const { queue } = state
  const [sheet, setSheet] = useState(false)

  // Singing alone? "Skip" counts the invite step as done. Remembered for this room, on this device.
  const skipKey = `karaoke.skipInvite.${state.room.id}`
  const [skipped, setSkipped] = useState(() => {
    try {
      return localStorage.getItem(skipKey) !== null
    } catch {
      return false
    }
  })
  function skipInvite() {
    try {
      localStorage.setItem(skipKey, '1')
    } catch {
      // Not remembered after a reload, which is fine.
    }
    setSkipped(true)
  }
  const invited = phones(state.participants).length > 1

  // The first song counts for good: when the queue runs empty later, the checklist must not come back.
  const songKey = `karaoke.firstSong.${state.room.id}`
  const songNow = !!queue.current || queue.upcoming.length > 0
  const [hadSong, setHadSong] = useState(() => {
    try {
      return localStorage.getItem(songKey) !== null
    } catch {
      return false
    }
  })
  // Adjusting state while rendering is React's way to follow a prop without an extra effect pass.
  if (songNow && !hadSong) setHadSong(true)
  useEffect(() => {
    if (!hadSong) return
    try {
      localStorage.setItem(songKey, '1')
    } catch {
      // Not remembered after a reload, which is fine.
    }
  }, [hadSong, songKey])

  const steps = [
    { label: 'Connect a screen', hint: queue.current || queue.upcoming.length > 0 ? 'Your song is waiting to play' : 'Play the videos on a TV or laptop', to: '', done: state.display_connected },
    { label: 'Invite your friends', hint: 'Optional. Share the QR or code', to: `${base}/invite`, done: invited || skipped, note: invited ? null : 'Skipped' },
    { label: 'Add the first song', hint: 'Pick a song to start', to: `${base}/search`, done: songNow || hadSong },
  ]
  // 2 in 1: this phone is already the screen, and the first song is what the room is waiting for. No steps to read.
  if (state.room.local_display) {
    if (songNow || hadSong) return null
    return (
      <p className="text-[14px] leading-[1.45] text-muted">
        This phone is the remote and the screen.{' '}
        <Link to={`${base}/invite`} className="font-semibold text-accent">
          Invite friends (optional)
        </Link>
      </p>
    )
  }
  // Friends are optional: a screen and a first song are all it takes to start.
  if (steps[0].done && steps[2].done) return null
  // Singing solo: the next thing is the first song (a screen can be connected right after, the app offers it).
  const order = skipped ? [2, 0, 1] : [0, 1, 2]
  const active = order.find((i) => !steps[i].done) ?? -1

  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-[17px] font-bold">Get your room ready</h2>
      <ol className="flex flex-col gap-2">
        {steps.map((step, i) => (
          <li key={step.label}>
            <Row
              // The screen step opens a sheet; the others go to their page.
              to={step.to || undefined}
              onClick={step.to ? undefined : () => setSheet(true)}
              className={`flex w-full items-center gap-3 rounded-2xl border bg-surface p-3.5 text-left ${
                i === active ? 'border-accent' : 'border-line'
              } ${step.done ? 'opacity-60' : ''}`}
            >
              <span
                className={`flex size-8 shrink-0 items-center justify-center rounded-full text-[14px] font-bold ${
                  step.done ? 'bg-accent-soft text-accent' : 'bg-accent text-accent-ink'
                }`}
              >
                {step.done ? '✓' : i + 1}
              </span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="text-[15px] font-bold">{step.label}</span>
                {!step.done && <span className="text-[13px] text-muted">{step.hint}</span>}
                {step.done && 'note' in step && step.note && <span className="text-[13px] text-muted">{step.note}</span>}
              </span>
              {!step.done &&
                (i === active ? (
                  // Points at the step to do next, and nudges until all three are done.
                  <span aria-hidden className="nudge-x text-[30px] leading-none font-extrabold text-accent">
                    →
                  </span>
                ) : (
                  <Icon src={icons.chevronRight} size={18} />
                ))}
            </Row>
            {i === 1 && !step.done && (
            <div className="mt-2 flex items-center gap-3 rounded-2xl border border-dashed border-accent/60 bg-accent-soft p-3.5">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-bg">
                <Logo size={30} />
              </span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="text-[15px] font-bold">Singing solo?</span>
                <span className="text-[13px] leading-[1.35] text-muted">No friends needed. You can skip inviting.</span>
              </span>
              <button
                type="button"
                onClick={skipInvite}
                className="h-10 shrink-0 rounded-xl bg-accent px-4 text-[14px] font-bold text-accent-ink hover:brightness-105"
              >
                Skip
              </button>
            </div>
            )}
          </li>
        ))}
      </ol>
      {skipped && !steps[2].done && (
        <ButtonLink to={`${base}/search`} icon={icons.searchOnAccent}>
          Add your first song
        </ButtonLink>
      )}
      <ConnectScreenSheet open={sheet} onClose={() => setSheet(false)} />
    </section>
  )
}

/** Guests have no separate "Room" tab: who's here and leaving live at the bottom of Live. */
function GuestFooter() {
  const { state, roomId } = useRoom()
  const navigate = useNavigate()
  const people = phones(state.participants)

  const leave = useMutation({
    mutationFn: () => leaveRoom(roomId),
    onSuccess: () => {
      navigate('/', { replace: true, state: { notice: 'You left the room.' } })
      setToken(null)
    },
  })

  return (
    <>
      <section className="flex flex-col gap-0.5">
        <SectionHeading title={`In the room · ${people.length}`} />
        {people.map((p) => (
          <div key={p.id} className="flex items-center gap-2.5 border-b border-line py-3">
            <Avatar id={p.id} name={p.display_name} size={32} />
            <p className="min-w-0 flex-1 truncate text-[15px]">{p.id === state.me.id ? `${p.display_name} · You` : p.display_name}</p>
            <span className="text-[12px] text-muted">{singerStatus(state, p.id) ?? (p.role === 'host' ? 'Host' : '')}</span>
          </div>
        ))}
      </section>
      <ErrorText>{leave.isError && errorMessage(leave.error)}</ErrorText>
      <button
        type="button"
        onClick={() => leave.mutate()}
        disabled={leave.isPending}
        className="mx-auto h-11 px-4 text-[14px] text-danger disabled:opacity-50"
      >
        {leave.isPending ? 'Leaving…' : 'Leave room'}
      </button>
    </>
  )
}

export default function LivePage() {
  const { state, roomId, base, isHost } = useRoom()
  const undo = useUndo()
  const elapsed = useElapsed(state)
  const { room, queue, me } = state

  const paused = room.playback_status === 'paused'
  const togglePause = useRoomMutation(() => setPaused(roomId, !paused))
  const current = queue.current
  const canSkip = current && (isHost || room.guests_can_skip || current.added_by.id === me.id)
  const skipping = !!current && undo.isPending(`skip:${current.id}`)

  // The item id means the server ignores a stale skip if the song changed meanwhile.
  function skip() {
    if (!current) return
    undo.schedule({
      key: `skip:${current.id}`,
      message: `Skipping ${songName(current)}`,
      run: () => skipSong(roomId, current.id),
      delay: 3000,
    })
  }

  return (
    <Screen>
      <PageHeading
        eyebrow={isHost ? 'Host' : undefined}
        title={room.name ?? 'Videokehan'}
        action={
          <Link
            to={isHost ? `${base}/invite` : base}
            aria-label={isHost ? `Room code ${room.code}. Invite people` : `Room code ${room.code}`}
            className="flex min-h-11 shrink-0 items-center gap-2 rounded-full bg-surface-2 py-1.5 pr-3 pl-3.5 text-[15px] font-bold tracking-[0.08em]"
          >
            {room.code}
            {isHost && <span className="text-[13px] font-semibold tracking-normal text-accent">Invite +</span>}
          </Link>
        }
      />

      {isHost && <SetupChecklist />}

      <p className="text-[14px] text-muted">
        {plural(phones(state.participants).length, 'person', 'people')} · {plural(queue.upcoming.length, 'song')} waiting
      </p>

      {!isHost && !state.display_connected && (current || queue.upcoming.length > 0) && (
        <p className="rounded-xl bg-surface p-3 text-center text-[14px] text-muted">
          Waiting for the host to connect a screen.
        </p>
      )}

      {current ? (
        <NowSinging state={state} elapsed={elapsed} />
      ) : (
        <section className="flex flex-col items-center gap-4 rounded-2xl bg-surface p-6 text-center">
          <Logo size={48} />
          <div className="flex flex-col gap-2">
            <h2 className="text-[22px] font-bold">The mic is free.</h2>
            <p className="text-[15px] leading-[1.45] text-muted">
              Pick a song and it plays right away.
            </p>
          </div>
          <ButtonLink to={`${base}/search`} icon={icons.searchOnAccent}>
            Find a song
          </ButtonLink>
        </section>
      )}

      {current && (isHost || canSkip) && (
        <section className="flex flex-col gap-2">
          <div className="flex gap-2.5">
            {isHost && (
              <Button
                className="flex-1"
                icon={paused ? icons.playOnAccent : icons.pauseOnAccent}
                onClick={() => togglePause.mutate()}
                disabled={togglePause.isPending}
              >
                {paused ? 'Resume' : 'Pause'}
              </Button>
            )}
            {canSkip && (
              <Button className="flex-1" variant="secondary" icon={icons.skipForward} onClick={skip} disabled={skipping}>
                {skipping ? 'Skipping…' : 'Skip song'}
              </Button>
            )}
          </div>
          <ErrorText>{togglePause.isError && errorMessage(togglePause.error)}</ErrorText>
        </section>
      )}

      <section className="flex flex-col gap-0.5">
        <SectionHeading
          title="Up next"
          aside={
            <Link to={`${base}/queue`} className="-my-3 inline-block py-3 text-accent">
              Full queue →
            </Link>
          }
        />
        {queue.upcoming.length === 0 ? (
          <p className="py-[13px] text-[14px] text-muted">Nothing queued yet. Add a song to keep the night going.</p>
        ) : (
          queue.upcoming.slice(0, 2).map((item, i) => (
            <QueueRow
              key={item.id}
              item={item}
              meId={me.id}
              leading={<span className="w-[15px] shrink-0 text-[14px] text-muted">{i + 1}</span>}
            />
          ))
        )}
      </section>

      {!isHost && <GuestFooter />}
    </Screen>
  )
}
