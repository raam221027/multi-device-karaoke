import { QRCodeSVG } from 'qrcode.react'
import { useEffect, useRef } from 'react'
// import { Link } from 'react-router-dom'
import { deviceType } from '../lib/display'
import { dismissRoomEnded, useRoomEnded } from '../lib/roomEnded'
import { publicOrigin, useShare } from '../lib/share'
import { Button } from './ui'

// A screen has nobody standing at it to tap "Maybe later".
const SCREEN_AUTO_CLOSE_MS = 90_000

/** "Did Videokehan save the party tonight?" Shown once on every device when the host closes the room. */
export default function RoomEndedModal() {
  const kind = useRoomEnded()
  if (!kind) return null
  return <Thanks kind={kind} />
}

function Thanks({ kind }: { kind: 'phone' | 'screen' }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const { status, share } = useShare()
  const wasScreen = kind === 'screen'
  // The QR code and the auto-close are for big screens (TV, laptop, tablet). A phone that was the screen can
  // tap a button, and a QR code on a phone is no use, so it gets the phone version: share button, Maybe later.
  const screen = wasScreen && deviceType() !== 'Mobile'

  useEffect(() => {
    const d = dialog.current
    if (d && !d.open) d.showModal()
  }, [])

  useEffect(() => {
    if (!screen) return
    const timer = window.setTimeout(dismissRoomEnded, SCREEN_AUTO_CLOSE_MS)
    return () => window.clearTimeout(timer)
  }, [screen])

  // Support page link hidden for now. To bring it back, restore this and the commented parts below.
  // const supportUrl = `${publicOrigin()}/support`

  return (
    <dialog
      ref={dialog}
      onClose={dismissRoomEnded}
      className={`m-auto rounded-3xl bg-surface text-center text-ink backdrop:bg-black/85 ${
        screen ? 'w-[min(92vw,34rem)] p-8' : 'w-[min(92vw,26rem)] p-6'
      }`}
    >
      <div className="flex flex-col items-center gap-4">
        {wasScreen && <p className="text-[18px] font-bold text-accent">Salamat sa pagkanta!</p>}
        <h2 className={`font-extrabold ${screen ? 'text-[30px]' : 'text-[24px]'}`}>
          Did Videokehan save the party tonight?
        </h2>
        {screen ? (
          <>
            <div className="rounded-2xl bg-white p-3">
              <QRCodeSVG value={publicOrigin()} size={168} /> {/* was supportUrl */}
            </div>
            <p className="text-[15px] text-muted">Support Videokehan by sharing with your barkada and family</p>
            <p className="text-[14px] text-muted">Create a new room anytime to sing again.</p>
            <Button variant="secondary" onClick={dismissRoomEnded}>
              Close
            </Button>
          </>
        ) : (
          <div className="flex w-full flex-col gap-2.5">
            <p className="text-[15px] text-muted">Support Videokehan by sharing with your barkada and family.</p>
            {/* Support button hidden for now — uncomment to bring it back.
            <Link
              to="/support"
              onClick={dismissRoomEnded}
              className="flex h-[52px] w-full items-center justify-center rounded-2xl bg-accent px-4 text-[15px] font-bold text-accent-ink hover:brightness-105"
            >
              Support Videokehan
            </Link>
            */}
            <Button
              variant="primary"
              onClick={() =>
                void share({
                  title: 'Videokehan',
                  text: 'Free karaoke for your phone and TV. Sing with your barkada!',
                  url: publicOrigin(),
                })
              }
            >
              {status === 'copied' ? 'Link copied' : 'Share with your barkada'}
            </Button>
            <button type="button" onClick={dismissRoomEnded} className="h-11 text-[14px] text-muted">
              Maybe later
            </button>
          </div>
        )}
      </div>
    </dialog>
  )
}
