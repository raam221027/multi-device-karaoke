// Videoke machines don't really judge the singing, and neither do we: the
// score is for fun, and generous.

/** 72 to 100, leaning high. */
export function randomScore(): number {
  return 72 + Math.round(28 * Math.sqrt(Math.random()))
}

/** The very top scores (99 and 100): the festive screens give these a gold star. */
export const isTopScore = (score: number) => score >= 99

/** December 31 to January 6 is New Year week; every other festive day is Christmas. */
export function festiveSeason(now: Date = new Date()): 'christmas' | 'newyear' {
  const month = now.getMonth() // 0 = January
  return (month === 11 && now.getDate() >= 31) || (month === 0 && now.getDate() <= 6) ? 'newyear' : 'christmas'
}

const CHRISTMAS = [
  'Ikaw ang Star ng Pasko!', // 99-100
  'Maligayang Pasko! Ang galing!', // 94-98
  'Merry Christmas, Superstar!', // 86-93
  'Maligayang Pasko at Manigong Bagong Taon!', // below 86
]
const NEW_YEAR = [
  'Ikaw ang Star ng Bagong Taon!',
  'Manigong Bagong Taon, Ang galing!',
  'Great singing, Happy New Year!',
  'New Year, New Me!',
]

export function scoreMessage(score: number, festive = false, now: Date = new Date()): string {
  if (festive) {
    const lines = festiveSeason(now) === 'newyear' ? NEW_YEAR : CHRISTMAS
    if (score >= 99) return lines[0]
    if (score >= 94) return lines[1]
    if (score >= 86) return lines[2]
    return lines[3]
  }
  if (score >= 98) return 'Perfect! Ang galing!'
  if (score >= 90) return 'Superstar! Encore!'
  if (score >= 82) return 'Great singing!'
  return 'Nice one! Sing again!'
}
