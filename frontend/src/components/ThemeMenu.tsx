import { useState } from 'react'
import { themes, useTheme } from '../lib/theme'
import Sheet from './Sheet'
import ThemePicker from './ThemePicker'
import { Button } from './ui'

/** Round button for a page's top-right corner. Opens a sheet: pick a color, it applies at once, then tap Done. */
export default function ThemeMenu() {
  const [open, setOpen] = useState(false)
  const current = useTheme()
  const theme = themes.find((t) => t.id === current)

  return (
    <>
      <button
        type="button"
        aria-label="Change color theme"
        onClick={() => setOpen(true)}
        className="flex size-11 items-center justify-center rounded-full border border-line bg-surface hover:border-accent"
      >
        <span
          className="size-5 rounded-full border border-line"
          style={{ background: `linear-gradient(135deg, ${theme?.bg} 50%, ${theme?.accent} 50%)` }}
        />
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} label="Color theme">
        <div className="flex flex-col gap-1 text-center">
          <h2 className="text-[24px] font-extrabold">Pick a color</h2>
          <p className="text-[15px] text-muted">The app changes as you choose.</p>
        </div>
        <ThemePicker />
        <Button onClick={() => setOpen(false)}>Done</Button>
      </Sheet>
    </>
  )
}
