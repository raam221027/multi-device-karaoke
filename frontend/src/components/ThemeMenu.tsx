import { useEffect, useRef, useState } from 'react'
import { themes, useTheme } from '../lib/theme'
import ThemePicker from './ThemePicker'

/** Round button for a page's top-right corner; opens the theme choices. */
export default function ThemeMenu() {
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const current = useTheme()
  const theme = themes.find((t) => t.id === current)

  useEffect(() => {
    if (!open) return
    const close = (e: Event) => {
      if (e instanceof KeyboardEvent ? e.key === 'Escape' : !box.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', close)
    document.addEventListener('keydown', close)
    return () => {
      document.removeEventListener('pointerdown', close)
      document.removeEventListener('keydown', close)
    }
  }, [open])

  return (
    <div ref={box} className="relative">
      <button
        type="button"
        aria-label="Change color theme"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="flex size-11 items-center justify-center rounded-full border border-line bg-surface hover:border-accent"
      >
        <span
          className="size-5 rounded-full border border-line"
          style={{ background: `linear-gradient(135deg, ${theme?.bg} 50%, ${theme?.accent} 50%)` }}
        />
      </button>
      {open && (
        <div className="absolute right-0 z-20 mt-2 w-[min(86vw,20rem)] rounded-2xl border border-line bg-bg p-3 shadow-2xl">
          <p className="px-1 pb-2 text-[14px] font-bold">Color theme</p>
          <ThemePicker />
        </div>
      )}
    </div>
  )
}
