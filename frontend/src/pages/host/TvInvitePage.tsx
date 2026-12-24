import { QRCodeSVG } from 'qrcode.react'
import { useEffect, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import * as icons from '../../assets/icons'
import { useRoom, useRoomMutation } from '../../lib/roomContext'
import { Avatar, Banner, Button, ButtonLink, ErrorText, Icon, PageHeading, Screen, StatusPill } from '../../components/ui'
import { errorMessage, makeDisplay } from '../../lib/rooms'
import { displayLabel } from '../../lib/format'
import { displayUrl, publicHost } from '../../lib/share'

/**
 * "TV invitation · Browser handoff": connect the screen that plays the videos,
 * or switch to another one. Any browser works, and connecting a new screen
 * replaces the current one, so switching is just connecting.
 */
export default function TvInvitePage() {
  const { state, base } = useRoom()
  const { room } = state
  const displayAddress = `${publicHost()}/display`
  const screen = state.participants.find((p) => p.role === 'display')
  const screenName = screen ? displayLabel(screen) : ''
  const me = state.me
  const guests = state.participants.filter((p) => p.role === 'guest')
  const pick = useRoomMutation((participantId: number) => makeDisplay(room.id, participantId))

  // Setting up for the first time: once a screen is connected there is nothing left to do here.
  // Switching screens on purpose (from Settings or Guests) stays on this page.
  const navigate = useNavigate()
  const switching = Boolean((useLocation().state as { switching?: boolean } | null)?.switching)
  const [wasConnected] = useState(state.display_connected)
  const justConnected = state.display_connected && !wasConnected
  useEffect(() => {
    if (!justConnected) return
    const id = window.setTimeout(() => navigate(base, { replace: true }), 1800)
    return () => window.clearTimeout(id)
  }, [justConnected, base, navigate])
  if (wasConnected && !switching) return <Navigate to={base} replace />

  return (
    <Screen>
      {justConnected && <Banner>✓ Screen connected. Back to your room…</Banner>}
      <PageHeading title="Show on a screen" />

      <section className="flex flex-col gap-3 rounded-2xl bg-surface p-4">
        <div className="flex items-center gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-surface-2">
            <Icon src={icons.monitor} size={18} />
          </span>
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <p className="truncate text-[15px]">{screen ? screenName : 'No screen yet'}</p>
            <p className="text-[13px] text-muted">{screen ? 'Playing the videos' : 'Videos wait for a screen'}</p>
          </div>
          <StatusPill tone={screen ? 'accent' : 'danger'}>{screen ? 'Connected' : 'Not connected'}</StatusPill>
        </div>
        {room.is_locked && (
          <p className="text-[14px] leading-[1.45] text-muted">The room is locked. Unlock it to connect a screen.</p>
        )}
        {screen && (
          <Link to={`${base}/guests/${screen.id}/remove`} className="py-1 text-[14px] text-danger">
            Disconnect {screenName}
          </Link>
        )}
      </section>

      <section className="flex flex-col gap-2 rounded-2xl bg-surface p-4">
        <h2 className="text-[17px] font-bold">On a TV or laptop</h2>
        <p className="text-[15px]">
          Go to <span className="font-bold break-all text-accent">{displayAddress}</span>
        </p>
        <p className="text-[15px]">
          Type the code <span className="font-extrabold tracking-widest">{room.code}</span>
        </p>
      </section>

      <section className="flex items-center gap-4 rounded-2xl bg-surface p-4">
        <div className="shrink-0 rounded-md bg-white p-2">
          <QRCodeSVG value={displayUrl(room.code)} size={96} marginSize={0} title="Scan to use this device as the screen" />
        </div>
        <div className="flex min-w-0 flex-col gap-1">
          <h2 className="text-[17px] font-bold">On a phone or tablet</h2>
          <p className="text-[14px] leading-[1.45] text-muted">Scan this with its camera.</p>
        </div>
      </section>

      {(guests.length > 0 || me) && (
        <section className="flex flex-col">
          <p className="pb-2 text-[12px] text-muted">OR USE A PHONE ALREADY IN THE ROOM</p>
          <div className="flex items-center gap-2.5 border-b border-line py-3.5">
            <Avatar id={me.id} name={me.display_name} size={36} />
            <p className="min-w-0 flex-1 truncate text-[15px]">{me.display_name} · You</p>
            <ButtonLink to={`${base}/invite/tv/this-device`} variant="secondary" className="h-10! w-auto! shrink-0 px-5 text-[14px]!">
              Use
            </ButtonLink>
          </div>
          {guests.map((guest) => (
            <div key={guest.id} className="flex items-center gap-2.5 border-b border-line py-3.5">
              <Avatar id={guest.id} name={guest.display_name} size={36} />
              <p className="min-w-0 flex-1 truncate text-[15px]">{guest.display_name}</p>
              <Button
                variant="secondary"
                className="h-10! w-auto! shrink-0 px-5 text-[14px]!"
                onClick={() => pick.mutate(guest.id)}
                disabled={pick.isPending}
              >
                {pick.isPending && pick.variables === guest.id ? 'Switching…' : 'Use'}
              </Button>
            </div>
          ))}
          <ErrorText>{pick.isError && errorMessage(pick.error)}</ErrorText>
        </section>
      )}

      <ButtonLink to={base} icon={icons.arrowLeftOnAccent}>
        Back to my room
      </ButtonLink>
    </Screen>
  )
}
