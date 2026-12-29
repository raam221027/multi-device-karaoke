import { deviceType } from './display'

// Lite mode is for weak devices, mostly low-end Android TVs: it drops the decoration that costs a slow CPU or GPU
// the most (snow, the glowing lights, the swinging lanterns and their blurred glows, the fireworks) and keeps
// everything that is needed to sing. It is picked automatically, and can be forced either way with
// ?lite=1 or ?lite=0 on any page (remembered on that device), or ?lite=auto to go back to automatic.
const KEY = 'karaoke.lite'

function stored(): boolean | null {
  try {
    const value = localStorage.getItem(KEY)
    return value === '1' ? true : value === '0' ? false : null
  } catch {
    return null
  }
}

function remember(value: string | null) {
  try {
    if (value === '1' || value === '0') localStorage.setItem(KEY, value)
    else if (value === 'auto') localStorage.removeItem(KEY)
  } catch {
    // Storage unavailable; the choice only lasts for this page.
  }
}

function detect(): boolean {
  const nav = navigator as Navigator & { deviceMemory?: number }
  const memory = nav.deviceMemory // GB, rounded down to a power of two; missing in some browsers
  const cores = navigator.hardwareConcurrency
  if (memory !== undefined && memory <= 2) return true
  if (cores !== undefined && cores <= 2) return true
  // A TV with few cores, or one that won't say how much memory it has, is treated as weak.
  return deviceType() === 'TV' && (memory === undefined || (cores !== undefined && cores <= 4))
}

function decide(): boolean {
  const asked = new URLSearchParams(window.location.search).get('lite')
  if (asked !== null) remember(asked)
  return stored() ?? detect()
}

const lite = decide()
if (lite) document.documentElement.setAttribute('data-lite', '')

/** True on a weak device (or when forced). Decided once, when the page loads. */
export const isLite = () => lite
