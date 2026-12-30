import type { ReactNode } from 'react'
import * as icons from '../assets/icons'
import type { Setup } from '../lib/setup'
import { Icon } from './ui'
import Step, { type StepStatus } from './Step'

function Card({ selected, title, tag, pictures, detail, onSelect }: { selected: boolean; title: ReactNode; tag: string; pictures: string[]; detail: ReactNode; onSelect: () => void }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      className={`flex w-full items-center gap-3 rounded-2xl border p-3.5 text-left transition-colors ${
        selected ? 'border-accent bg-accent-soft' : 'border-line bg-surface hover:border-accent/60'
      }`}>
      {/* A round check, so it reads as "pick one". */}
      <span
        aria-hidden
        className={`flex size-5 shrink-0 items-center justify-center rounded-full border-2 ${
          selected ? 'border-accent' : 'border-muted/60'
        }`}>
        {selected && <span className="size-2.5 rounded-full bg-accent" />}
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        {/* How many devices it takes: above the title, so the title keeps the whole line (same as the home card). */}
        <span className="w-fit rounded-full bg-surface-2 px-2.5 py-0.5 text-[12px] font-semibold text-muted">{tag}</span>
        {/* One line, always: "Remote + Screen" never breaks in the middle. */}
        <span className="flex items-center gap-2 text-[16px] font-bold whitespace-nowrap">
          {/* What you'd have in your hands: a phone and a TV, or just the phone. */}
          <span aria-hidden className="flex shrink-0 items-center gap-1">
            {pictures.map((src) => (
              <Icon key={src} src={src} size={18} />
            ))}
          </span>
          {title}
        </span>
        <span className="text-[14px] leading-[1.35] text-muted">{detail}</span>
      </span>
    </button>
  )
}

/**
 * Step 2 of creating a room: how many devices will you use? Two (this one is the remote, a TV or another device is the
 * screen), or one doing both (just this phone). Nothing is ticked at first, so the choice is always deliberate: the Create
 * button waits for it. `noun` is what this device is called ("phone", "tablet", "PC").
 */
export default function SetupChoice({ value, onChange, noun, status }: { value: Setup | null; onChange: (setup: Setup) => void; noun: string; status: StepStatus }) {
  return (
    <div role="radiogroup" aria-label="How many devices will you use?" className="flex flex-col gap-2">
      <Step n={2} status={status}>
        How many devices will you use?
      </Step>
      <Card
        selected={value === 'tv'}
        title="Remote + Screen"
        tag="2 devices"
        pictures={[icons.smartphone, icons.monitor]}
        detail={`This ${noun} is the remote. A TV or another device shows the videos.`}
        onSelect={() => onChange('tv')}
      />
      <Card
        selected={value === 'device'}
        title={`Just this ${noun}`}
        tag="1 device"
        pictures={[icons.smartphone]}
        detail={`This ${noun} is the remote and the screen. No TV needed.`}
        onSelect={() => onChange('device')}
      />
    </div>
  )
}
