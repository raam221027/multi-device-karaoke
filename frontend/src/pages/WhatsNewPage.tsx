import { PageHeading } from '../components/ui'
import { CHANGELOG } from '../lib/changelog'

/** /whats-new: every update, newest first, in plain words. The entries live in lib/changelog.ts. */
export default function WhatsNewPage() {
  return (
    <main className="mx-auto flex max-w-xl flex-col gap-[22px] px-5 py-6 lg:max-w-2xl">
      <PageHeading back={{ to: '/', label: 'Videokehan' }} title="What’s new" />
      {CHANGELOG.map((entry) => (
        <section key={entry.id} className="flex flex-col gap-3">
          <div className="flex flex-col gap-0.5">
            <p className="text-[13px] font-semibold text-accent">{entry.date}</p>
            <h2 className="text-[22px] leading-[1.2] font-bold">{entry.title}</h2>
          </div>
          <ul className="flex flex-col gap-3">
            {entry.items.map((item) => (
              <li key={item.title} className="flex flex-col gap-1 rounded-2xl bg-surface p-4">
                <h3 className="text-[16px] font-bold">{item.title}</h3>
                <p className="text-[15px] leading-[1.5] text-muted">{item.text}</p>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </main>
  )
}
