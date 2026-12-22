import type { ReactNode } from 'react'
import { Avatar, PageHeading } from '../components/ui'
import { BADGES, SUPPORT, SUPPORTERS, TOP_COUNT, type Badge } from '../lib/support'
import { CONTACT_EMAIL } from '../lib/share'

const SPENDING = [
  ['Servers', 'The app, the database and the live room connection run all night, every night.'],
  ['Closer to home', 'Moving the servers near the Philippines, so the queue and controls feel instant for you.'],
  ['Song search', 'Looking up karaoke videos, and the domain and email behind videokehan.com.'],
  ['My time', 'Fixing bugs and building what you ask for, as a solo developer. And the coffee.'],
]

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

function Way({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-4">
      <h3 className="text-[16px] font-bold">{title}</h3>
      {children}
    </div>
  )
}

const linkButton =
  'flex h-[52px] items-center justify-center rounded-2xl bg-accent px-4 text-[15px] font-bold text-accent-ink hover:brightness-105'

/** /support: why the app asks for help, where it goes, how to give, and who already did. */
export default function SupportPage() {
  const top = SUPPORTERS.slice(0, TOP_COUNT)
  const rest = SUPPORTERS.slice(TOP_COUNT)
  const hasWay = SUPPORT.coffeeUrl || SUPPORT.gcashQr || SUPPORT.wiseUrl

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col gap-7 px-5 py-6 lg:max-w-2xl">
      <PageHeading back={{ to: '/', label: 'Videokehan' }} title="Support Videokehan" />

      <p className="text-[15px] leading-[1.55] text-muted">
        Hi, I’m {SUPPORT.developer}, a Filipino developer in the USA. I built Videokehan on my own because karaoke is
        part of our life. It’s free to use and I want to keep it that way. If it made your night better, you can help
        keep it running.
      </p>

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

      <Section title="How to support">
        {!hasWay && <p className="text-[14px] text-muted">Ways to support are coming soon.</p>}

        {SUPPORT.coffeeUrl && (
          <Way title="Buy me a coffee">
            <ol className="flex flex-col gap-2.5">
              <Step n={1}>Tap the button and pick an amount. Any amount helps.</Step>
              <Step n={2}>Write the name you want shown on the supporters list in the message.</Step>
            </ol>
            <a href={SUPPORT.coffeeUrl} target="_blank" rel="noopener noreferrer" className={linkButton}>
              Buy me a coffee
            </a>
          </Way>
        )}

        {SUPPORT.gcashQr && (
          <Way title="GCash or Maya">
            <ol className="flex flex-col gap-2.5">
              <Step n={1}>Open GCash or Maya and scan this QR code.</Step>
              <Step n={2}>Send any amount.</Step>
              <Step n={3}>
                Email your name and a screenshot to{' '}
                <a href={`mailto:${CONTACT_EMAIL}`} className="text-accent">
                  {CONTACT_EMAIL}
                </a>{' '}
                so I can add you to the list.
              </Step>
            </ol>
            <img src={SUPPORT.gcashQr} alt="GCash and Maya QR code" className="mx-auto w-48 rounded-xl bg-white p-2" />
          </Way>
        )}

        {SUPPORT.wiseUrl && (
          <Way title="Wise (from abroad)">
            <ol className="flex flex-col gap-2.5">
              <Step n={1}>Open the link and choose the amount and your currency.</Step>
              <Step n={2}>Put the name you want shown in the reference.</Step>
            </ol>
            <a href={SUPPORT.wiseUrl} target="_blank" rel="noopener noreferrer" className={linkButton}>
              Send with Wise
            </a>
          </Way>
        )}

        <p className="text-[13px] leading-[1.45] text-muted">
          I add supporters to the list by hand, so it can take a day or two to show up.
        </p>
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
