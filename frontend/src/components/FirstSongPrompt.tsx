import { useState } from 'react'
import { useRoom } from '../lib/roomContext'
import ConnectScreenSheet from './ConnectScreenSheet'

const key = (roomId: number) => `karaoke.screenPrompt.${roomId}`

/**
 * Once the host's first song is in and no screen is connected, slide up the
 * "Connect a screen" sheet: that's when they want to see it play. Once per room,
 * remembered after they close it.
 */
export default function FirstSongPrompt() {
  const { state, roomId, isHost } = useRoom()
  const [seen, setSeen] = useState(() => {
    try {
      return sessionStorage.getItem(key(roomId)) !== null
    } catch {
      return false
    }
  })
  const hasSongs = !!state.queue.current || state.queue.upcoming.length > 0
  const open = isHost && hasSongs && !state.display_connected && !seen

  function close() {
    try {
      sessionStorage.setItem(key(roomId), '1')
    } catch {
      // Storage blocked: it may show again after a reload, which is fine.
    }
    setSeen(true)
  }

  return <ConnectScreenSheet open={open} onClose={close} />
}
