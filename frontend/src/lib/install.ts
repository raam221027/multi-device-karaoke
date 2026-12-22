import { useSyncExternalStore } from 'react'

/** Chrome's install event; Safari and Firefox never fire it. */
type InstallPromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> }

let deferred: InstallPromptEvent | null = null
let installed = false
const listeners = new Set<() => void>()

function emit() {
  listeners.forEach((l) => l())
}

// Registered at import time: the event can fire before the home page mounts.
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault()
    deferred = e as InstallPromptEvent
    emit()
  })
  window.addEventListener('appinstalled', () => {
    deferred = null
    installed = true
    emit()
  })
}

export type InstallPlatform = 'ios' | 'android' | 'desktop'

export function detectPlatform(): InstallPlatform {
  const ua = navigator.userAgent
  // iPadOS 13+ reports itself as a Mac, with a touch screen.
  if (/iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) return 'ios'
  if (/Android/.test(ua)) return 'android'
  return 'desktop'
}

function isStandalone() {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  )
}

function subscribe(l: () => void) {
  listeners.add(l)
  return () => listeners.delete(l)
}

/** What the install card needs: hide it once installed, and use the native prompt when there is one. */
export function useInstall() {
  const canPrompt = useSyncExternalStore(subscribe, () => deferred !== null)
  const done = useSyncExternalStore(subscribe, () => installed || isStandalone())

  async function prompt() {
    if (!deferred) return
    const event = deferred
    deferred = null
    emit()
    await event.prompt()
  }

  return { canPrompt, installed: done, prompt }
}
