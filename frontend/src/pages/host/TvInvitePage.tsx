import { useEffect, useState, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import * as icons from '../../assets/icons'
import ConnectScreenSheet from '../../components/ConnectScreenSheet'
import ScreenCard from '../../components/ScreenCard'
import Sheet from '../../components/Sheet'
import { Avatar, Banner, Button, ButtonLink, ErrorText, Icon, Lead, PageHeading, Screen } from '../../components/ui'
import { displayLabel } from '../../lib/format'
import { useRoom, useRoomMutation } from '../../lib/roomContext'
import { errorMessage, makeDisplay, setLocalDisplay } from '../../lib/rooms'
import { publicHost } from '../../lib/share'

/** A big tappable choice: an icon, a title, one line, an arrow. */
function Choice({ icon, title, detail, onClick }: { icon: string; title: string; detail: ReactNode; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center gap-4 rounded-2xl border border-line bg-surface p-4 text-left hover:border-accent"
    >
      <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-surface-2">
        <Icon src={icon} size={24} />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="text-[17px] font-bold">{title}</span>
        <span className="text-[14px] leading-[1.35] text-muted">{detail}</span>
      </span>
      <Icon src={icons.chevronRight} size={20} />
    </button>
  )
}

/**
 * "Connect a screen" the first time, "Move the screen" after: two plain choices.
 * A TV, laptop or tablet (the same sheet as setup: address, code, QR), or a phone already in the room.
 * Connecting a new screen replaces the old one and the song keeps its place, so moving is just connecting.
 */
export default function TvInvitePage() {
  const { state, base } = useRoom()
  const { room, me } = state
  const navigate = useNavigate()
  const screen = state.participants.find((p) => p.role === 'display')
  // 2 in 1: this phone is the screen, so connecting another one is a move too.
  const local = room.local_display
  const guests = state.participants.filter((p) => p.role === 'guest')
  const [codeSheet, setCodeSheet] = useState(false)
  const [phoneSheet, setPhoneSheet] = useState(false)
  const pick = useRoomMutation((participantId: number) => makeDisplay(room.id, participantId))
  // No TV after all: this phone becomes the screen too (2 in 1). Any other screen is replaced.
  const both = useRoomMutation(() => setLocalDisplay(room.id, true))

  // The screen is a different one than when this page opened: say so, then back to the room.
  const [startedWith] = useState(screen?.id ?? null)
  const changed = screen !== undefined && screen.id !== startedWith
  useEffect(() => {
    if (!changed) return
    const id = window.setTimeout(() => navigate(base, { replace: true }), 1800)
    return () => window.clearTimeout(id)
  }, [changed, base, navigate])

  const others = screen ? guests.length + 1 : guests.length // someone else could host, or play

  return (
    <Screen>
      {changed && <Banner>{startedWith === null ? '✓ Screen connected. Back to your room…' : '✓ Screen moved. Back to your room…'}</Banner>}
      <PageHeading title={screen || local ? 'Move the screen' : 'Connect a screen'} />
      {(screen || local) && <ScreenCard showMove={false} />}
      <Lead>
        {screen || local ? 'Pick where the videos should play next. The song keeps its place.' : 'Pick what will play the videos.'}
        {room.is_locked && ' The room is locked. Unlock it before connecting a screen.'}
      </Lead>

      {local && (
        <p className="rounded-xl bg-surface-2 p-3 text-[14px] leading-[1.45]">
          <strong>Heads up:</strong> choosing a TV, laptop or another phone replaces this phone as the screen. This phone stays your remote.
        </p>
      )}

      <div className="flex flex-col gap-3">
        <Choice icon={icons.monitor} title="A TV, laptop or tablet" detail={<>Open {publicHost()}/screen and type the code</>} onClick={() => setCodeSheet(true)} />
        <Choice icon={icons.smartphone} title="A phone in this room" detail="Pick one of the phones already here" onClick={() => setPhoneSheet(true)} />
        {/* The way out for a host with no TV: it is a move too, so it belongs with the other places the videos can go. */}
        {!local && <Choice
          icon={icons.smartphone}
          title="Just this phone (2 in 1)"
          detail={both.isPending ? 'Setting up…' : screen ? 'No TV needed. This phone becomes the screen too, and replaces the current one.' : 'No TV needed. This phone is the remote and the screen.'}
          onClick={() => !both.isPending && both.mutate(undefined, { onSuccess: () => navigate(base) })}
        />}
        <ErrorText>{both.isError && errorMessage(both.error)}</ErrorText>
      </div>

      <ButtonLink to={base} variant="secondary">
        Back to my room
      </ButtonLink>

      <ConnectScreenSheet open={codeSheet} onClose={() => setCodeSheet(false)} replacing={screen ? displayLabel(screen) : undefined} />

      <Sheet open={phoneSheet} onClose={() => setPhoneSheet(false)} label="Play on a phone">
        <div className="flex flex-col gap-1 text-center">
          <h2 className="text-[24px] font-extrabold">Play on a phone</h2>
          <p className="text-[15px] text-muted">That phone will play the videos.</p>
        </div>
        {others === 0 ? (
          <div className="flex flex-col gap-3 text-center">
            <p className="text-[15px] text-muted">No one else is here yet. Invite a friend first.</p>
            <ButtonLink to={`${base}/invite`}>Invite a friend</ButtonLink>
          </div>
        ) : (
          <ul className="flex flex-col">
            <li className="flex items-center gap-3 border-b border-line py-3">
              <Avatar id={me.id} name={me.display_name} size={40} />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-[16px] font-bold">This phone · You</span>
                <span className="text-[13px] text-muted">Someone else becomes the host</span>
              </span>
              <ButtonLink to={`${base}/invite/tv/this-device`} variant="secondary" className="h-10! w-auto! shrink-0 px-4 text-[14px]!">
                Play here
              </ButtonLink>
            </li>
            {guests.map((guest) => (
              <li key={guest.id} className="flex items-center gap-3 border-b border-line py-3 last:border-0">
                <Avatar id={guest.id} name={guest.display_name} size={40} />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate text-[16px] font-bold">{guest.display_name}</span>
                  <span className="text-[13px] text-muted">You stay the host</span>
                </span>
                <Button
                  variant="secondary"
                  className="h-10! w-auto! shrink-0 px-4 text-[14px]!"
                  onClick={() => pick.mutate(guest.id, { onSuccess: () => setPhoneSheet(false) })}
                  disabled={pick.isPending}
                >
                  {pick.isPending && pick.variables === guest.id ? 'Moving…' : 'Play here'}
                </Button>
              </li>
            ))}
          </ul>
        )}
        <ErrorText>{pick.isError && errorMessage(pick.error)}</ErrorText>
        <Link to={`${base}/invite`} className="text-center text-[14px] text-accent">
          Invite a friend
        </Link>
      </Sheet>
    </Screen>
  )
}
