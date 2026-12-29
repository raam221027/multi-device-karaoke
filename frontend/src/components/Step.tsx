import type { ReactNode } from 'react'

/** Where a step is: the one to do now, one already done (shows a tick), or one still to come. */
export type StepStatus = 'active' | 'done' | 'todo'

const BADGE: Record<StepStatus, string> = {
  active: 'bg-accent text-accent-ink',
  done: 'bg-accent-soft text-accent ring-1 ring-accent/50',
  todo: 'bg-surface-2 text-muted',
}

/** A small numbered heading, so a form reads as steps from top to bottom. */
export default function Step({ n, status = 'active', children }: { n: number; status?: StepStatus; children: ReactNode }) {
  return (
    <p className="flex items-center gap-2 text-[15px] font-semibold">
      <span
        aria-hidden
        className={`flex size-6 shrink-0 items-center justify-center rounded-full text-[13px] font-extrabold transition-colors duration-200 ${BADGE[status]}`}>
        {status === 'done' ? '✓' : n}
      </span>
      {children}
    </p>
  )
}
