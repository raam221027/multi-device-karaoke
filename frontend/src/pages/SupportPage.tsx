import { useState, type ReactNode } from 'react'
import * as icons from '../assets/icons'
import { Avatar, Icon, PageHeading } from '../components/ui'
import { BADGES, SUPPORT, SUPPORTERS, TOP_COUNT, type Badge } from '../lib/support'

const SPENDING = [
  ['Servers', 'The app, the database, and the live room run smoothly all night, every night.'],
  ['Domain', 'Keeping the videokehan.com domain name and email up and running.'],
  ['New features & bug fixes', 'Helping me squash bugs faster and build the features you request—fueled by late-night coffee.'],
]

type MethodId = 'gcash' | 'coffee' | 'wise'

/** Filipino visitors get GCash open first; everyone else gets the card option. */
function inPhilippines(): boolean {
  try {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone
    const languages = navigator.languages?.length ? navigator.languages : [navigator.language]
    return zone === 'Asia/Manila' || languages.some((l) => /^(fil|tl)\b/i.test(l))
  } catch {
    return false
  }
}

function BadgePill({ badge }: { badge: Badge }) {
  const { label, className } = BADGES[badge]
  return <span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ${className}`}>{label}</span>
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-[19px] font-bold">{title}</h2>
      {children}
    </section>
  )
}

function Step({ n, children }: { n: number; children: ReactNode }) {
  return (
    <li className="flex items-start gap-3 text-[14px] leading-[1.45] text-muted">
      <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-surface-2 text-[12px] font-bold text-ink">
        {n}
      </span>
      <span className="pt-0.5">{children}</span>
    </li>
  )
}

/** One way to give: a tappable row that opens its steps. Only one is open at a time. */
function Method({
  id,
  title,
  hint,
  open,
  onToggle,
  children,
}: {
  id: MethodId
  title: string
  hint: string
  open: boolean
  onToggle: (id: MethodId) => void
  children: ReactNode
}) {
  return (
    <div className={`rounded-2xl border bg-surface hover:border-accent ${open ? 'border-accent' : 'border-line'}`}>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={`method-${id}`}
        onClick={() => onToggle(id)}
        className="relative flex min-h-14 w-full items-center justify-center p-4 text-center"
      >
        <span className="flex min-w-0 flex-col px-8">
          <span className="text-[16px] font-bold">{title}</span>
          <span className="text-[13px] text-muted">{hint}</span>
        </span>
        <span className={`absolute right-4 shrink-0 transition-transform ${open ? 'rotate-90' : ''}`}>
          <Icon src={icons.chevronRight} size={18} />
        </span>
      </button>
      {open && (
        <div id={`method-${id}`} className="flex flex-col gap-4 px-4 pb-4">
          {children}
        </div>
      )}
    </div>
  )
}

const linkButton =
  'flex h-[52px] items-center justify-center rounded-2xl bg-accent px-4 text-[15px] font-bold text-accent-ink hover:brightness-105'

/** /support: why the app asks for help, how to give, where it goes, and who already did. */
export default function SupportPage() {
  const top = SUPPORTERS.slice(0, TOP_COUNT)
  const rest = SUPPORTERS.slice(TOP_COUNT)

  // Rows in a fixed order (GCash, card, Wise); only the one that starts open depends on the visitor.
  const available: MethodId[] = [
    ...(SUPPORT.gcashQr ? (['gcash'] as const) : []),
    ...(SUPPORT.coffeeUrl ? (['coffee'] as const) : []),
    ...(SUPPORT.wiseUrl ? (['wise'] as const) : []),
  ]
  const first: MethodId | null =
    inPhilippines() && available.includes('gcash')
      ? 'gcash'
      : available.includes('coffee')
        ? 'coffee'
        : (available[0] ?? null)
  const [open, setOpen] = useState<MethodId | null>(first)
  const toggle = (id: MethodId) => setOpen((current) => (current === id ? null : id))

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col gap-7 px-5 py-6 lg:max-w-2xl">
      <PageHeading back={{ to: '/', label: 'Videokehan' }} title="Support Videokehan" />

      <p className="text-[15px] leading-[1.55] text-muted">
        Hi, I’m {SUPPORT.developer}, a solo Filipino developer. I built Videokehan on my own because karaoke is part
        of our life. It’s free to use and I want to keep it that way. If it made your night better, you can help keep
        the servers running, or just share it with your next barkada or family party.
      </p>

      <Section title="Choose how to support">
        {available.length === 0 && <p className="text-[14px] text-muted">Ways to support are coming soon.</p>}

        {SUPPORT.gcashQr && (
          <Method id="gcash" title="GCash or Maya" hint="Scan a QR code" open={open === 'gcash'} onToggle={toggle}>
            <ol className="flex flex-col gap-2.5">
              <Step n={1}>Open GCash, Maya or a bank app and scan this QR code.</Step>
              <Step n={2}>Send any amount, and write the name you want on the supporters list in the message.</Step>
              <Step n={3}>I check my GCash and add you to the list.</Step>
            </ol>
            <img src={SUPPORT.gcashQr} alt="GCash and Maya QR code" className="mx-auto w-64 rounded-2xl" />
            <p className="text-[13px] leading-[1.45] text-muted">
              On your phone? You can’t scan your own screen.{' '}
              <a href={SUPPORT.gcashQr} download="videokehan-gcash-qr.jpg" className="text-accent">
                Save the QR
              </a>
              , then in GCash tap <span className="font-bold text-ink">Scan QR</span> and upload it from your photos.
            </p>
          </Method>
        )}

        {SUPPORT.coffeeUrl && (
          <Method id="coffee" title="Buy me a coffee" hint="Card or PayPal" open={open === 'coffee'} onToggle={toggle}>
            <ol className="flex flex-col gap-2.5">
              <Step n={1}>Tap the button and pick an amount. Any amount helps.</Step>
              <Step n={2}>Write the name you want shown on the supporters list in the message.</Step>
            </ol>
            <a href={SUPPORT.coffeeUrl} target="_blank" rel="noopener noreferrer" className={linkButton}>
              Buy me a coffee
            </a>
          </Method>
        )}

        {SUPPORT.wiseUrl && (
          <Method id="wise" title="Wise" hint="Send from abroad" open={open === 'wise'} onToggle={toggle}>
            <ol className="flex flex-col gap-2.5">
              <Step n={1}>Open the link and choose the amount and your currency.</Step>
              <Step n={2}>Put the name you want shown in the reference.</Step>
            </ol>
            <a href={SUPPORT.wiseUrl} target="_blank" rel="noopener noreferrer" className={linkButton}>
              Send with Wise
            </a>
          </Method>
        )}

        <p className="text-[13px] leading-[1.45] text-muted">
          I add supporters to the list by hand, so it can take a day or two to show up.
        </p>
      </Section>

      <Section title="Where your support goes">
        <ul className="flex flex-col gap-3">
          {SPENDING.map(([title, text]) => (
            <li key={title} className="flex flex-col gap-0.5">
              <span className="text-[15px] font-bold">{title}</span>
              <span className="text-[14px] leading-[1.45] text-muted">{text}</span>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Top supporters">
        {top.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-line p-4 text-center text-[14px] leading-[1.45] text-muted">
            No supporters yet. Be the first, and your name goes here.
          </p>
        ) : (
          <ol>
            {top.map((s, i) => (
              <li key={s.name} className="flex items-center gap-3 border-b border-line py-3">
                <span className="w-5 text-center text-[14px] font-bold text-muted">{i + 1}</span>
                <Avatar id={i + 1} name={s.name} size={36} />
                <span className="min-w-0 flex-1 truncate text-[15px] font-bold">{s.name}</span>
                <BadgePill badge={s.badge} />
              </li>
            ))}
          </ol>
        )}
        {rest.length > 0 && (
          <p className="text-[14px] leading-[1.6] text-muted">
            Also thank you: {rest.map((s) => s.name).join(' · ')}
          </p>
        )}
      </Section>

      <p className="text-center text-[14px] leading-[1.45] text-muted">
        Can’t give right now? Sharing Videokehan with your family and friends helps just as much. Salamat!
      </p>
    </main>
  )
}
