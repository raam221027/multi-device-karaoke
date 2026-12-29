import { QRCodeSVG } from 'qrcode.react'
import { useEffect, useRef } from 'react'
import { useRoom, useRoomMutation } from '../lib/roomContext'
import { errorMessage, setLocalDisplay } from '../lib/rooms'
import { displayUrl, publicHost } from '../lib/share'
import Sheet from './Sheet'
import { Button, ErrorText } from './ui'

/** The quick way to connect a screen: where to go, the code to type, or a QR to scan. */
export default function ConnectScreenSheet({
  open,
  onClose,
  replacing,
}: {
  open: boolean
  onClose: () => void
  /** Name of the screen that a new one would replace, when moving a screen. */
  replacing?: string
}) {
  const { state, roomId } = useRoom()
  const code = state.room.code ?? ''
  const both = useRoomMutation((enabled: boolean) => setLocalDisplay(roomId, enabled))

  // A new screen connecting (the first one, or one that takes over) means there is nothing left to do here.
  const screenId = state.participants.find((p) => p.role === 'display')?.id ?? null
  const startedWith = useRef(screenId)
  const wasOpen = useRef(false)
  useEffect(() => {
    if (open && !wasOpen.current) startedWith.current = screenId
    wasOpen.current = open
    if (open && screenId !== null && screenId !== startedWith.current) onClose()
  }, [open, screenId, onClose])

  return (
    <Sheet open={open} onClose={onClose} label="Connect a screen">
      <div className="flex flex-col gap-1 text-center">
        <h2 className="text-[24px] font-extrabold">Connect a screen</h2>
        <p className="text-[15px] text-muted">
          {replacing ? `This replaces ${replacing}. The song keeps its place.` : 'Videos play on a TV or laptop.'}
        </p>
      </div>

      <div className="flex flex-col gap-1.5 rounded-2xl bg-surface-2 p-4 text-center">
        <p className="text-[14px] text-muted">1. On the TV or laptop, go to</p>
        <p className="text-[22px] font-bold break-all text-accent">{publicHost()}/display</p>
      </div>

      <div className="flex flex-col items-center gap-3 rounded-2xl bg-surface-2 p-4">
        <p className="text-[14px] text-muted">2. Type this code</p>
        <div className="flex gap-2" aria-label={`Room code ${code.split('').join(' ')}`}>
          {code.split('').map((c, i) => (
            <span
              key={i}
              className="flex h-14 w-11 items-center justify-center rounded-xl bg-bg text-[28px] font-extrabold tabular-nums"
            >
              {c}
            </span>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-center gap-3">
        <div className="shrink-0 rounded-lg bg-white p-1.5">
          <QRCodeSVG value={displayUrl(code)} size={80} marginSize={0} title="Scan to use this device as the screen" />
        </div>
        <p className="text-[14px] leading-[1.35] text-muted">Using a phone or tablet?<br />Scan this instead.</p>
      </div>

      <div className="flex items-center gap-3 text-[13px] text-muted" aria-hidden>
        <span className="h-px flex-1 bg-line" />
        OR
        <span className="h-px flex-1 bg-line" />
      </div>

      <div className="flex flex-col gap-2 rounded-2xl border border-line p-4 text-center">
        <p className="text-[16px] font-bold">Only have one phone?</p>
        <p className="text-[14px] leading-[1.4] text-muted">
          Use this phone as the host and the screen, 2 in 1. Switch between them with one tap.
        </p>
        <Button
          variant="secondary"
          disabled={both.isPending}
          onClick={() => both.mutate(true, { onSuccess: onClose })}>
          {both.isPending ? 'Setting up…' : 'Use this phone for both'}
        </Button>
        <ErrorText>{both.isError && errorMessage(both.error)}</ErrorText>
      </div>

      <Button onClick={onClose}>Done</Button>
    </Sheet>
  )
}
