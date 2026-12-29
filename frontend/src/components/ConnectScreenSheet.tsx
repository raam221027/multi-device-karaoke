import { QRCodeSVG } from 'qrcode.react'
import { useEffect, useRef } from 'react'
import { useRoom } from '../lib/roomContext'
import { displayUrl, publicHost } from '../lib/share'
import Sheet from './Sheet'
import OnePhoneLink from './OnePhoneLink'
import { Button } from './ui'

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
  const { state } = useRoom()
  const code = state.room.code ?? ''
  // 2 in 1: this phone is the screen now, and a device that connects takes over from it.
  const local = state.room.local_display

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
          {replacing
            ? `This replaces ${replacing}. The song keeps its place.`
            : local
              ? 'This replaces your phone as the screen. The song keeps its place.'
              : 'Videos play on a TV or laptop.'}
        </p>
      </div>

      <div className="flex flex-col gap-1.5 rounded-2xl bg-surface-2 p-4 text-center">
        <p className="text-[14px] text-muted">1. On the TV or laptop, go to</p>
        <p className="text-[22px] font-bold break-all text-accent">{publicHost()}/screen</p>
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

      <Button onClick={onClose}>Done</Button>
      <OnePhoneLink onDone={onClose} className="-mt-2" />
    </Sheet>
  )
}
