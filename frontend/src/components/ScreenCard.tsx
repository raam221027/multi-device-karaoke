import * as icons from '../assets/icons'
import { displayLabel } from '../lib/format'
import { useRoom, useRoomMutation } from '../lib/roomContext'
import { setLocalDisplay } from '../lib/rooms'
import OnePhoneLink from './OnePhoneLink'
import { Button, ButtonLink, Icon, StatusPill } from './ui'

/**
 * The room's screen at a glance, the same on every page that shows it (Room settings, Guests):
 * what is playing the videos now, and two plainly named buttons. With no screen, one button to connect one.
 * `showMove` is off on the Move page itself, where moving is the whole page.
 */
export default function ScreenCard({ showMove = true }: { showMove?: boolean }) {
  const { state, base, roomId } = useRoom()
  const display = state.participants.find((p) => p.role === 'display')
  const local = state.room.local_display
  const off = useRoomMutation(() => setLocalDisplay(roomId, false))

  // One-device mode: this phone is the host and the screen.
  if (local) {
    return (
      <div className="flex flex-col gap-3 rounded-2xl bg-surface p-4">
        <div className="flex items-center gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-surface-2">
            <Icon src={icons.smartphone} size={20} />
          </span>
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            {/* Wraps instead of cutting off: on a narrow phone the Connected tag drops under the title. */}
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <p className="text-[15px] font-bold">Just this phone</p>
              <StatusPill tone="accent">Connected</StatusPill>
            </div>
            <p className="text-[13px] leading-[1.4] text-muted">Remote and screen in one. Tap Screen to switch.</p>
          </div>
        </div>
        <div className="flex gap-2">
          {/* On the Move page itself the way to a TV is the list below: a button back to this page would do nothing. */}
          {showMove && (
            <ButtonLink to={`${base}/invite/tv`} variant="secondary" className="h-11! flex-1 text-[14px]!">
              Use a TV instead
            </ButtonLink>
          )}
          <Button variant="secondary" className={`h-11! text-[14px]! ${showMove ? 'w-auto! px-5' : 'flex-1'}`} disabled={off.isPending} onClick={() => off.mutate()}>
            {showMove ? 'Turn off' : 'Stop using this phone as the screen'}
          </Button>
        </div>
      </div>
    )
  }

  if (!display && !showMove) return null

  return (
    <div className="flex flex-col gap-3 rounded-2xl bg-surface p-4">
      <div className="flex items-center gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-surface-2">
          <Icon src={icons.monitor} size={20} />
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <p className="truncate text-[15px] font-bold">{display ? displayLabel(display) : 'No screen yet'}</p>
          <p className="text-[13px] text-muted">{display ? 'Playing the videos' : 'Videos wait until a TV or laptop connects.'}</p>
        </div>
        {display && <StatusPill tone="accent">Connected</StatusPill>}
      </div>
      {display ? (
        <div className="flex gap-2">
          {showMove && (
            <ButtonLink to={`${base}/invite/tv`} variant="secondary" className="h-11! flex-1 text-[14px]!">
              Move the screen
            </ButtonLink>
          )}
          <ButtonLink
            to={`${base}/guests/${display.id}/remove`}
            variant="danger"
            className={showMove ? 'h-11! w-auto! px-5 text-[14px]!' : 'h-11! flex-1 text-[14px]!'}
          >
            Disconnect
          </ButtonLink>
        </div>
      ) : (
        <>
          <ButtonLink to={`${base}/invite/tv`} className="h-11! text-[14px]!">
            Connect a screen
          </ButtonLink>
          <OnePhoneLink className="-mb-2" />
        </>
      )}
    </div>
  )
}
