import { api } from './api'
import { clearDisplayEnded, deviceType, setDisplaySession, type DisplaySession } from './display'
import type { Session } from './types'

/** A pairing code is 24 letters and digits; anything else in a link is not one. */
export function isPairToken(value: string | undefined): value is string {
  return !!value && /^[A-Za-z0-9]{24}$/.test(value)
}

/** The pairing code from a computer or TV's "connect this screen" QR (`/pair/…`), or null for anything else. */
export function pairTokenFromQr(text: string): string | null {
  const match = text.trim().match(/^https?:\/\/[^/]+\/pair\/([A-Za-z0-9]+)\/?(?:[?#].*)?$/i)?.[1]
  return isPairToken(match) ? match : null
}

/** The screen asks for a code to show as a QR. */
export async function startPairing(): Promise<string> {
  return (await api<{ token: string }>('/screens/pair', { method: 'POST' })).token
}

/**
 * The screen asks whether a phone claimed its code. Once one has, this keeps the screen's session and returns it;
 * until then it returns null. A 404 (expired) or 410 (the room ended) means: ask for a new code.
 */
export async function checkPairing(token: string): Promise<DisplaySession | null> {
  const answer = await api<Session | { waiting: true }>(`/screens/pair/${token}`, {
    method: 'POST',
    body: JSON.stringify({ device: deviceType() }),
  })
  if ('waiting' in answer) return null

  const display = { roomId: answer.room.id, token: answer.token }
  setDisplaySession(display)
  clearDisplayEnded()
  return display
}

/** The host's phone connects its room to the screen showing this code. */
export function claimPairing(roomId: number, token: string): Promise<null> {
  return api<null>(`/rooms/${roomId}/pair-screen`, { method: 'POST', body: JSON.stringify({ token }) })
}
