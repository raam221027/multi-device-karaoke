import { useRoom, useRoomMutation } from '../lib/roomContext'
import { errorMessage, setLocalDisplay } from '../lib/rooms'
import { ErrorText } from './ui'

/**
 * A quiet way out for a host who chose two devices and has no TV after all: this phone becomes the screen too (2 in 1).
 * It is a plain text link on purpose. The choice was made when the room was created, so this is only a safety net,
 * and it must not compete with connecting a screen.
 */
export default function OnePhoneLink({ onDone, className = '' }: { onDone?: () => void; className?: string }) {
  const { roomId } = useRoom()
  const both = useRoomMutation((enabled: boolean) => setLocalDisplay(roomId, enabled))

  return (
    <div className={`flex flex-col items-center gap-1 ${className}`}>
      <button
        type="button"
        disabled={both.isPending}
        onClick={() => both.mutate(true, { onSuccess: onDone })}
        className="min-h-11 px-3 text-[14px] text-muted underline decoration-muted/40 underline-offset-4 hover:text-ink">
        {both.isPending ? 'Setting up…' : 'No TV? Use just this phone (2 in 1).'}
      </button>
      <ErrorText>{both.isError && errorMessage(both.error)}</ErrorText>
    </div>
  )
}
