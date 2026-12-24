/** What the card says right now. Christmas Day and the first week of January are messages, the rest a countdown. */
export type FestiveClock =
  | { kind: 'countdown'; label: string; ms: number; midnight: boolean }
  | { kind: 'christmas' }
  | { kind: 'newyear'; celebrating: boolean; year: number }

/** Fireworks play once, for a few seconds: enough to celebrate, not enough to pull a singer's eyes away. */
const CELEBRATE_MS = 7_000

export function festiveClock(now: Date): FestiveClock {
  const year = now.getFullYear()
  const month = now.getMonth() // 0 = January
  const day = now.getDate()

  // Christmas Day: a greeting instead of numbers.
  if (month === 11 && day === 25) return { kind: 'christmas' }

  // January 1 to 6: Happy New Year with the new year's number (it follows the calendar, so it is right every year),
  // with fireworks for the first few seconds after midnight.
  if (month === 0 && day <= 6) {
    const midnight = new Date(year, 0, 1).getTime()
    return { kind: 'newyear', celebrating: now.getTime() - midnight < CELEBRATE_MS, year }
  }

  // December 26 to 31: counting down to New Year.
  if (month === 11 && day >= 26) {
    return { kind: 'countdown', label: 'BAGONG TAON IN', ms: new Date(year + 1, 0, 1).getTime() - now.getTime(), midnight: true }
  }

  // Everything else: counting down to Christmas.
  return { kind: 'countdown', label: 'PASKO IN', ms: new Date(year, 11, 25).getTime() - now.getTime(), midnight: false }
}
