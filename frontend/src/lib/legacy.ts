// Old TV browsers (a VIDAA TV, an old Android TV) can run this app's scripts but not its styles: the stylesheet relies
// on `@layer` (Chrome 99) and container size units (Chrome 105). Without them the page loses nearly all of its styling.
// Those browsers get the plain TV screen (LegacyScreen), which is styled inline and uses only long-supported CSS.
// It is picked by testing the browser, and can be forced either way with ?legacy=1 or ?legacy=0 (remembered on that
// device), or ?legacy=auto to go back to automatic.
const KEY = 'karaoke.legacy'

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

/** Does this browser really apply rules written inside `@layer`? Ask it, rather than guess from a version number. */
function understandsLayers(): boolean {
  const style = document.createElement('style')
  style.textContent = '@layer probe { #legacy-probe { width: 7px; display: block } }'
  const el = document.createElement('div')
  el.id = 'legacy-probe'
  document.head.appendChild(style)
  document.body.appendChild(el)
  const works = el.offsetWidth === 7
  document.body.removeChild(el)
  document.head.removeChild(style)
  return works
}

function detect(): boolean {
  if (typeof CSS === 'undefined' || typeof CSS.supports !== 'function') return true
  if (!CSS.supports('width', '1cqw')) return true
  try {
    return !understandsLayers()
  } catch {
    return true
  }
}

let cached: boolean | null = null

/** True when this browser is too old for the full design. Decided once per page load. */
export function isLegacyBrowser(): boolean {
  if (cached !== null) return cached
  const asked = new URLSearchParams(window.location.search).get('legacy')
  if (asked !== null) remember(asked)
  cached = stored() ?? detect()
  return cached
}
