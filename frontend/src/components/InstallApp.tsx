import { useRef, type ReactNode } from 'react'
import * as icons from '../assets/icons'
import { detectPlatform, useInstall, type InstallPlatform } from '../lib/install'
import { Button, Icon, Logo } from './ui'

function Step({ n, children }: { n: number; children: ReactNode }) {
  return (
    <li className="flex items-center gap-3 text-[15px]">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent font-bold text-accent-ink">{n}</span>
      <span className="flex flex-wrap items-center gap-x-1.5 gap-y-1">{children}</span>
    </li>
  )
}

const INSTRUCTIONS: Record<InstallPlatform, { lead: string; steps: ReactNode[] }> = {
  ios: {
    lead: 'Add Videokehan to your Home Screen in two taps (use Safari):',
    steps: [
      <>
        Tap the <Icon src={icons.shareIos} size={22} /> <strong>Share</strong> button
      </>,
      <>
        Choose <strong>Add to Home Screen</strong> <Icon src={icons.squarePlus} size={22} />
      </>,
    ],
  },
  android: {
    lead: 'Add Videokehan to your Home Screen in two taps (use Chrome):',
    steps: [
      <>
        Tap the <Icon src={icons.moreVertical} size={22} /> <strong>menu</strong> button
      </>,
      <>
        Choose <strong>Install app</strong> or <strong>Add to Home screen</strong>
      </>,
    ],
  },
  desktop: {
    lead: 'Install Videokehan on your computer in two clicks (Chrome or Edge):',
    steps: [
      <>
        Click the <Icon src={icons.downloadOnAccent} size={22} className="rounded bg-accent p-0.5" /> <strong>install</strong> icon in the address bar
      </>,
      <>
        Choose <strong>Install</strong>
      </>,
    ],
  },
}

/** "Install the app": the native prompt where the browser has one, otherwise step-by-step instructions. */
export default function InstallApp() {
  const { canPrompt, installed, prompt } = useInstall()
  const dialog = useRef<HTMLDialogElement>(null)
  const platform = detectPlatform()
  const { lead, steps } = INSTRUCTIONS[platform]

  // Phones and tablets, plus any browser that offers its own install prompt.
  if (installed || (platform === 'desktop' && !canPrompt)) return null

  return (
    <section className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-4">
      {/* The app icon, in the theme's colors, as it will look on the home screen. */}
      <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-bg">
        <Logo size={36} />
      </span>
      <span className="flex flex-1 flex-col gap-0.5">
        <span className="text-[16px] font-bold">Add Videokehan to your home screen</span>
        <span className="text-[14px] text-muted">Opens full-screen, like an app</span>
      </span>
      <Button
        icon={icons.downloadOnAccent}
        onClick={() => (canPrompt ? prompt() : dialog.current?.showModal())}
        className="!h-11 !w-auto"
      >
        Install
      </Button>

      {/* Closes on Esc (built into <dialog>), the ✕, or a click on the backdrop. */}
      <dialog
        ref={dialog}
        onClick={(e) => e.target === e.currentTarget && dialog.current?.close()}
        className="m-auto w-[min(92vw,26rem)] rounded-3xl bg-surface p-6 text-left text-ink backdrop:bg-black/85"
      >
        <div className="mb-3 flex items-center justify-between gap-3">
          <h3 className="text-[22px] font-extrabold">Install Videokehan</h3>
          <button
            type="button"
            onClick={() => dialog.current?.close()}
            aria-label="Close"
            className="flex size-11 shrink-0 items-center justify-center rounded-full bg-surface-2"
          >
            <Icon src={icons.x} size={20} />
          </button>
        </div>
        <p className="mb-4 text-[14px] leading-[1.45] text-muted">{lead}</p>
        <ol className="flex flex-col gap-4">
          {steps.map((s, i) => (
            <Step key={i} n={i + 1}>
              {s}
            </Step>
          ))}
        </ol>
      </dialog>
    </section>
  )
}
