import { useQueryClient } from '@tanstack/react-query'
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { errorMessage } from '../lib/rooms'

const UNDO_MS = 5000

type Action = { key: string; message: string; run: () => Promise<unknown>; delay?: number }
type Toast = { key: string; message: string; undoable: boolean }

type UndoValue = {
  /** Runs `run` after a few seconds unless the user taps Undo first. */
  schedule: (action: Action) => void
  /** True while the action with this key waits for its undo window to close. */
  isPending: (key: string) => boolean
}

const UndoContext = createContext<UndoValue | null>(null)

export function useUndo(): UndoValue {
  const value = useContext(UndoContext)
  if (!value) throw new Error('useUndo() used outside an UndoProvider')
  return value
}

/**
 * Skip and remove don't ask "are you sure?" first: they show a toast with Undo
 * and only reach the server once it has gone. Lives in the room layout so a
 * scheduled action still fires if the user changes tab.
 */
export function UndoProvider({ roomId, children }: { roomId: number; children: ReactNode }) {
  const queryClient = useQueryClient()
  const timers = useRef(new Map<string, number>())
  const [toasts, setToasts] = useState<Toast[]>([])

  const drop = useCallback((key: string) => setToasts((all) => all.filter((t) => t.key !== key)), [])

  useEffect(() => {
    const pending = timers.current
    return () => pending.forEach((id) => window.clearTimeout(id))
  }, [])

  const schedule = useCallback(
    ({ key, message, run, delay = UNDO_MS }: Action) => {
      if (timers.current.has(key)) return
      setToasts((all) => [...all, { key, message, undoable: true }])
      timers.current.set(
        key,
        window.setTimeout(() => {
          timers.current.delete(key)
          run()
            .then(() => drop(key))
            .catch((error) => {
              setToasts((all) => all.map((t) => (t.key === key ? { key, message: errorMessage(error), undoable: false } : t)))
              window.setTimeout(() => drop(key), 4000)
            })
            .finally(() => queryClient.invalidateQueries({ queryKey: ['room', String(roomId), 'state'] }))
          // Keep the toast up while the request is in flight, but stop offering Undo.
          setToasts((all) => all.map((t) => (t.key === key ? { ...t, undoable: false } : t)))
        }, delay),
      )
    },
    [drop, queryClient, roomId],
  )

  function undo(key: string) {
    window.clearTimeout(timers.current.get(key))
    timers.current.delete(key)
    drop(key)
  }

  const isPending = useCallback((key: string) => toasts.some((t) => t.key === key), [toasts])

  return (
    <UndoContext.Provider value={{ schedule, isPending }}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-[92px] z-20 mx-auto flex max-w-md flex-col gap-2 px-3 lg:max-w-2xl">
        {toasts.map((toast) => (
          <div
            key={toast.key}
            role="status"
            className="pointer-events-auto flex items-center gap-3 rounded-xl border border-line bg-surface-2 py-1 pr-1 pl-4 shadow-lg"
          >
            <p className="min-w-0 flex-1 truncate text-[14px]">{toast.message}</p>
            {toast.undoable && (
              <button type="button" onClick={() => undo(toast.key)} className="h-11 shrink-0 px-3 text-[14px] font-bold text-accent">
                Undo
              </button>
            )}
          </div>
        ))}
      </div>
    </UndoContext.Provider>
  )
}
