import { useSyncExternalStore } from 'react'
import { api } from './api'

/**
 * The thank-you shown when the host closes a room. Closing signs every device
 * out, so a guest or the screen only sees a 401. They ask the server whether
 * the room was closed (and not, say, that they were removed) before showing it.
 */

/** 'phone' can tap buttons; 'screen' is a TV or laptop, so it shows a QR code. */
export type EndedKind = 'phone' | 'screen'

let current: EndedKind | null = null
const listeners = new Set<() => void>()

function set(next: EndedKind | null) {
  current = next
  listeners.forEach((l) => l())
}

const shownKey = (roomId: number | string) => `karaoke.thanks.${roomId}`

/** Once per room per browser tab, however many places notice the room ended. */
function claim(roomId: number | string): boolean {
  try {
    if (sessionStorage.getItem(shownKey(roomId))) return false
    sessionStorage.setItem(shownKey(roomId), '1')
  } catch {
    // Storage unavailable: worst case the thank-you shows twice.
  }
  return true
}

export function showRoomEnded(roomId: number | string, kind: EndedKind): void {
  if (claim(roomId)) set(kind)
}

/** Shows the thank-you only if the server says this room was closed. Returns whether it was. */
export async function showIfRoomClosed(roomId: number | string, kind: EndedKind): Promise<boolean> {
  try {
    const { closed } = await api<{ closed: boolean }>(`/rooms/${roomId}/closed`)
    if (closed) showRoomEnded(roomId, kind)
    return closed
  } catch {
    // Offline or throttled: skip the thank-you rather than guess.
    return false
  }
}

export function dismissRoomEnded(): void {
  set(null)
}

export function useRoomEnded(): EndedKind | null {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    () => current,
  )
}
