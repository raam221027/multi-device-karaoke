import { useState } from 'react'
import { Link } from 'react-router-dom'
import * as icons from '../assets/icons'
import { LATEST } from '../lib/changelog'
import { Icon } from './ui'

const KEY = 'karaoke.whatsnew'

function seen(): boolean {
  try {
    return localStorage.getItem(KEY) === LATEST.id
  } catch {
    return false
  }
}

function markSeen() {
  try {
    localStorage.setItem(KEY, LATEST.id)
  } catch {
    // Storage unavailable: the card may come back next visit, which is harmless.
  }
}

/** One slim card on the home page after an update. It goes away for good once it is opened or closed. */
export default function WhatsNew() {
  const [open, setOpen] = useState(() => !seen())
  if (!open) return null
  return (
    <div className="flex items-center gap-2 rounded-2xl border border-accent/60 bg-surface py-1 pr-1 pl-4">
      <Icon src={icons.sparkles} size={16} />
      <Link to="/whats-new" onClick={markSeen} className="flex min-h-11 flex-1 flex-col justify-center py-1 text-[14px] leading-[1.3]">
        <span className="font-bold">{LATEST.teaser}</span>
        <span className="text-accent underline underline-offset-2">See what’s new</span>
      </Link>
      <button
        type="button"
        aria-label="Close"
        onClick={() => {
          markSeen()
          setOpen(false)
        }}
        className="flex size-11 shrink-0 items-center justify-center text-[22px] text-muted"
      >
        ×
      </button>
    </div>
  )
}
