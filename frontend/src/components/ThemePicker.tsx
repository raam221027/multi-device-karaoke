import { setTheme, useTheme, visibleThemes, type ThemeId } from '../lib/theme'

/** Color theme choices. Saved on this device only. */
export default function ThemePicker({
  value,
  onChange = setTheme,
}: {
  value?: string
  onChange?: (id: ThemeId) => void
}) {
  const own = useTheme()
  const current = value ?? own
  return (
    <div role="radiogroup" aria-label="Color theme" className="grid grid-cols-1 gap-2">
      {visibleThemes(current).map((t) => {
        const selected = t.id === current
        return (
          <button
            key={t.id}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(t.id)}
            className={`flex items-center gap-3 rounded-xl border bg-surface p-3 text-left ${
              selected ? 'border-accent' : 'border-line hover:border-accent'
            }`}
          >
            <span
              className="flex size-9 shrink-0 items-center justify-center rounded-full border border-line"
              style={{ background: t.bg }}
              aria-hidden
            >
              <span className="size-4 rounded-full" style={{ background: t.accent }} />
            </span>
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="flex items-center gap-2 text-[15px] font-bold">
                {t.name}
                {t.seasonal && (
                  <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[11px] font-bold tracking-wide text-accent uppercase">
                    Seasonal
                  </span>
                )}
              </span>
              <span className="text-[13px] text-muted">{t.mood}</span>
            </span>
            {selected && <span className="text-[14px] font-bold text-accent">✓</span>}
          </button>
        )
      })}
    </div>
  )
}
