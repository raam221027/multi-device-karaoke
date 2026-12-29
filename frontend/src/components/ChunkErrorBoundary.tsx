import { Component, type ReactNode } from 'react'
import { useLocation } from 'react-router-dom'

/**
 * A page of the app is downloaded the first time it is opened. If a new version was published since this tab loaded,
 * the old file is gone and that download fails. Without this the screen would go blank (and in a one-phone room the
 * playing video would go with it). Instead it says a new version is ready and lets the person pick the moment to
 * refresh, such as after their song. Wrap only the part that may fail, so everything around it keeps running.
 */
function isChunkError(error: unknown): boolean {
  const text = `${(error as Error)?.name ?? ''} ${(error as Error)?.message ?? ''}`
  return /ChunkLoadError|dynamically imported module|Importing a module script failed|Loading chunk|error loading dynamically/i.test(text)
}

/** Sent when a page could not be shown, so other notices about the same problem can stay quiet. */
export const GUARD_EVENT = 'app:page-guard'

/** `resetKey` changes with the page (the address), so going somewhere else clears the message. */
type Props = { children: ReactNode; className?: string; resetKey?: string }
type State = { error: unknown; key?: string }

export default class ChunkErrorBoundary extends Component<Props, State> {
  state: State = { error: null, key: this.props.resetKey }

  static getDerivedStateFromError(error: unknown): State {
    return { error }
  }

  // The update banner at the top says the same thing: it steps aside while this message is up.
  componentDidCatch() {
    window.dispatchEvent(new Event(GUARD_EVENT))
  }

  // Going to another page clears the message.
  static getDerivedStateFromProps(props: Props, state: State): State | null {
    return props.resetKey !== state.key ? { error: null, key: props.resetKey } : null
  }

  render() {
    if (this.state.error === null) return this.props.children
    const update = isChunkError(this.state.error)
    return (
      <div role="alert" className={`flex flex-col gap-3 rounded-2xl border border-accent/60 bg-surface p-5 ${this.props.className ?? 'm-5'}`}>
        <h2 className="text-[18px] font-bold">{update ? 'A new version is ready' : 'Something went wrong'}</h2>
        <p className="text-[15px] leading-[1.45] text-muted">
          {update
            ? 'This page needs the new version. Finish your song first, then refresh. Your room stays open.'
            : 'Please refresh the page. Your room stays open.'}
        </p>
        <div className="flex gap-2">
          <button type="button" onClick={() => window.location.reload()} className="min-h-11 flex-1 rounded-2xl bg-accent px-4 text-[15px] font-bold text-accent-ink">
            Refresh
          </button>
          <button type="button" onClick={() => window.history.back()} className="min-h-11 rounded-2xl bg-surface-2 px-4 text-[15px] font-bold">
            Back
          </button>
        </div>
      </div>
    )
  }
}

/** The whole app's guard: it clears itself whenever the address changes. */
export function RouteGuard({ children }: { children: ReactNode }) {
  return <ChunkErrorBoundary resetKey={useLocation().pathname}>{children}</ChunkErrorBoundary>
}
