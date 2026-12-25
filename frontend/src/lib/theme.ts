import { useEffect, useSyncExternalStore } from 'react'

export type ThemeId = 'midnight' | 'magenta' | 'ocean' | 'sunset' | 'daylight' | 'pasko'

export const themes: { id: ThemeId; name: string; mood: string; bg: string; accent: string; seasonal?: boolean }[] = [
  { id: 'midnight', name: 'Midnight Lime', mood: 'Fresh and modern', bg: '#101115', accent: '#d4f578' },
  { id: 'magenta', name: 'Neon Magenta', mood: 'Party night', bg: '#130d17', accent: '#ff4fa3' },
  { id: 'ocean', name: 'Ocean Blue', mood: 'Calm and clean', bg: '#0c1119', accent: '#5ab0ff' },
  { id: 'sunset', name: 'Sunset Orange', mood: 'Warm and festive', bg: '#16110d', accent: '#ffa94d' },
  { id: 'daylight', name: 'Daylight', mood: 'Light, for bright rooms', bg: '#fafaf7', accent: '#4d7300' },
  { id: 'pasko', name: 'Paskong Pinoy', mood: 'Maligayang Pasko!', bg: '#0c1511', accent: '#ff4d5e', seasonal: true },
]

/** The microphone logo, recolored for each theme (files in public/logos). */
export const logoSrc = (id: ThemeId) => `/logos/mic-${id}.png`

/** Christmas season: November 1 to January 6 (the Ber months through Three Kings). */
export function isChristmasSeason(now: Date = new Date()): boolean {
  const month = now.getMonth() // 0 = January
  return month >= 10 || (month === 0 && now.getDate() <= 6)
}

/** The themes to offer: seasonal ones only in season, or when one is already chosen. */
export function visibleThemes(current?: string) {
  return themes.filter((t) => !t.seasonal || isChristmasSeason() || t.id === current)
}

const KEY = 'videokehan-theme'
const KEY_AT = 'videokehan-theme-at'

/** When this Christmas season began: November 1 of this year, or of last year if it is already January. */
function seasonStart(now: Date = new Date()): number {
  return new Date(now.getMonth() === 0 ? now.getFullYear() - 1 : now.getFullYear(), 10, 1).getTime()
}
const DEFAULT: ThemeId = 'midnight'
const listeners = new Set<() => void>()

function isTheme(v: unknown): v is ThemeId {
  return themes.some((t) => t.id === v)
}

function read(): ThemeId {
  try {
    const saved = localStorage.getItem(KEY)
    // Out of season (after January 6) a saved Paskong Pinoy is set aside, so the Christmas countdown card goes away
    // until November. Any other saved theme stays.
    if (isTheme(saved) && !(saved === 'pasko' && !isChristmasSeason())) {
      // In the Christmas season Paskong Pinoy is the default for everyone: a theme picked earlier
      // (before the season began) is set aside. A theme picked during the season stays.
      const pickedAt = Number(localStorage.getItem(KEY_AT))
      const pickedThisSeason = pickedAt >= seasonStart()
      if (!isChristmasSeason() || pickedThisSeason) return saved
    }
  } catch {
    // Storage blocked: fall through to the default.
  }
  // Nobody has chosen this season: Christmas colors in the season, otherwise follow the phone's light/dark setting.
  if (isChristmasSeason()) return 'pasko'
  return window.matchMedia?.('(prefers-color-scheme: light)').matches ? 'daylight' : DEFAULT
}

function apply(id: ThemeId) {
  document.documentElement.dataset.theme = id
  const bg = themes.find((t) => t.id === id)?.bg
  if (bg) document.querySelector('meta[name="theme-color"]')?.setAttribute('content', bg)
  document.querySelector('link[rel="icon"]')?.setAttribute('href', logoSrc(id))
}

let current = read()
// Inside a room everyone sees the host's theme; the TV never goes light.
let roomTheme: ThemeId | null = null
let darkScreen = false

function effective(): ThemeId {
  const id = roomTheme ?? current
  return darkScreen && id === 'daylight' ? DEFAULT : id
}

function refresh() {
  apply(effective())
  listeners.forEach((l) => l())
}

apply(effective())

/** Your own theme, used outside rooms. */
export function setTheme(id: ThemeId) {
  current = id
  try {
    localStorage.setItem(KEY, id)
    localStorage.setItem(KEY_AT, String(Date.now()))
  } catch {
    // Not saved, still applies for this visit.
  }
  refresh()
}

/** The theme this device is showing right now. */
export const currentTheme = () => effective()

export function useTheme(): ThemeId {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb)
      return () => listeners.delete(cb)
    },
    effective,
  )
}

/** While in a room, show the theme its host picked. Your own choice returns when you leave. */
export function useRoomTheme(id: string | undefined) {
  useEffect(() => {
    roomTheme = isTheme(id) ? id : null
    refresh()
    return () => {
      roomTheme = null
      refresh()
    }
  }, [id])
}

/** The TV screen stays dark so lyrics read well; a light theme is shown as Midnight there. */
export function useDarkScreen() {
  useEffect(() => {
    darkScreen = true
    refresh()
    return () => {
      darkScreen = false
      refresh()
    }
  }, [])
}
