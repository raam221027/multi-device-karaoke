import { useEffect, useRef, useState, type ReactNode } from 'react'

/**
 * iOS-style bottom sheet: slides up with a soft spring-like curve, fades the backdrop,
 * and closes by swiping down, tapping outside, pressing Esc or `open` turning false.
 */
export default function Sheet({
  open,
  onClose,
  label,
  children,
}: {
  open: boolean
  onClose: () => void
  label: string
  children: ReactNode
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [closing, setClosing] = useState(false)
  const drag = useRef<{ startY: number; dy: number } | null>(null)

  useEffect(() => {
    const d = dialog.current
    if (!d) return
    if (open && !d.open) {
      setClosing(false)
      d.showModal()
    } else if (!open && d.open) {
      setClosing(true)
    }
  }, [open])

  function dismiss() {
    if (!closing) setClosing(true)
  }

  function onAnimationEnd(e: React.AnimationEvent) {
    if (e.target !== dialog.current || !closing) return
    dialog.current?.close()
    setClosing(false)
    onClose()
  }

  // Swipe down from the handle area.
  function onPointerDown(e: React.PointerEvent) {
    drag.current = { startY: e.clientY, dy: 0 }
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  function onPointerMove(e: React.PointerEvent) {
    const d = drag.current
    if (!d || !dialog.current) return
    d.dy = Math.max(0, e.clientY - d.startY)
    dialog.current.style.transition = 'none'
    dialog.current.style.transform = `translateY(${d.dy}px)`
  }
  function onPointerUp() {
    const d = drag.current
    drag.current = null
    const el = dialog.current
    if (!d || !el) return
    el.style.transition = ''
    if (d.dy > 110) dismiss()
    else el.style.transform = ''
  }

  return (
    <dialog
      ref={dialog}
      aria-label={label}
      data-closing={closing || undefined}
      onAnimationEnd={onAnimationEnd}
      onCancel={(e) => {
        e.preventDefault()
        dismiss()
      }}
      onClick={(e) => e.target === e.currentTarget && dismiss()}
      className="sheet bg-surface text-ink"
    >
      <div
        className="touch-none pt-2.5 pb-1"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        <div className="mx-auto h-[5px] w-10 rounded-full bg-line" aria-hidden />
      </div>
      <div className="flex flex-col gap-4 px-6 pt-2 pb-[max(1.5rem,env(safe-area-inset-bottom))]">{children}</div>
    </dialog>
  )
}
