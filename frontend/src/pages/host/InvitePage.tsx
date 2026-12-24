import { QRCodeSVG } from 'qrcode.react'
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import * as icons from '../../assets/icons'
import Padlock from '../../components/Padlock'
import { useRoom } from '../../lib/roomContext'
import { Banner, Button, ButtonLink, Icon, Lead, PageHeading, Screen, StatusPill } from '../../components/ui'
import { isLocalhost, joinUrl, publicHost, useShare } from '../../lib/share'

/** "Room created · Invitation": the host's QR, code and share actions. */
export default function InvitePage() {
  const { state, base } = useRoom()
  const { room } = state
  const { status, share } = useShare()
  const url = joinUrl(room.code)

  // The first friend to join while the host is here: say so, then take the host to Live to add a song.
  const navigate = useNavigate()
  const guests = state.participants.filter((p) => p.role === 'guest')
  const [alreadyHere] = useState(guests.length)
  const [stay, setStay] = useState(false)
  const newcomer = guests.length > alreadyHere ? guests[guests.length - 1] : null
  const newcomerId = newcomer?.id
  useEffect(() => {
    if (newcomerId === undefined || stay) return
    const id = window.setTimeout(() => navigate(base), 3500)
    return () => window.clearTimeout(id)
  }, [newcomerId, stay, base, navigate])

  return (
    <Screen>
      {newcomer && !stay && (
        <Banner
          action={
            <button type="button" onClick={() => setStay(true)} className="shrink-0 text-[14px] text-ink underline">
              Stay here
            </button>
          }>
          ✓ {newcomer.display_name ?? 'A friend'} joined. Back to your room…
        </Banner>
      )}
      <PageHeading eyebrow="Room created" title="Invite people" />
      <Lead className="text-[15px]">One room. Everyone’s phone. Invite your people and make the first song happen.</Lead>

      <section className="flex flex-col items-center gap-[14px] rounded-[20px] bg-surface p-5 text-center">
        <StatusPill>{room.name ?? 'Your room'}</StatusPill>
        {room.is_locked ? (
          // The QR's 164px plus its white border.
          <Padlock className="mb-3 w-[188px]" />
        ) : (
          <div className="rounded-xl bg-white p-3">
            <QRCodeSVG value={url} size={164} marginSize={0} title={`Join link for room ${room.code}`} />
          </div>
        )}
        {/* Locked, the code can't get anyone in, so it's hidden along with the QR. */}
        {!room.is_locked && <p className="font-bold tracking-[0.08em] text-[38px]">{room.code}</p>}
        {room.is_locked ? (
          <p className="text-[14px] leading-[1.45] text-muted">
            Locked. No one new can join. Unlock in{' '}
            <Link to={`${base}/settings`} className="text-accent">
              Room settings
            </Link>
            .
          </p>
        ) : (
          <p className="text-[14px] leading-[1.45] text-muted">
            Scan to join, or enter the code at {publicHost()}
          </p>
        )}
        {isLocalhost && (
          <p className="text-[12px] leading-[1.45] text-danger">
            Phones can’t open this QR. Use your PC’s network address instead.
          </p>
        )}
      </section>

      <div className="flex flex-col gap-2.5">
        <Button
          icon={icons.shareOnAccent}
          onClick={() =>
            share({ title: room.name ?? 'Karaoke', text: `Join ${room.name ?? 'my karaoke room'} with code ${room.code}`, url })
          }
        >
          {status === 'copied' ? 'Link copied' : status === 'failed' ? 'Couldn’t copy' : 'Share invite link'}
        </Button>
        {!state.display_connected && (
        <ButtonLink to={`${base}/invite/tv`} variant="secondary" icon={icons.monitor}>
          Connect a screen
        </ButtonLink>
        )}
      </div>

      <Link to={`${base}/search`} className="text-center text-[15px] font-bold text-accent">
        Just me? Pick a song now →
      </Link>

      <div className="flex items-center gap-2.5">
        <Icon src={icons.smartphone} size={20} />
        <p className="flex-1 text-[14px] leading-[1.45] text-muted">
          Guests just type a name. No sign-up.
        </p>
      </div>
    </Screen>
  )
}
