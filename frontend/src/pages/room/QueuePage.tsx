import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import * as icons from '../../assets/icons'
import { useRoom, useRoomMutation } from '../../lib/roomContext'
import { QueueRow } from '../../components/songs'
import { useUndo } from '../../components/UndoToast'
import { ButtonLink, ErrorText, Icon, PageHeading, Screen, SectionHeading } from '../../components/ui'
import { formatWait, plural, songName, useElapsed } from '../../lib/format'
import { errorMessage, removeSong, reorderQueue } from '../../lib/rooms'
import type { QueueItem } from '../../lib/types'

function move<T>(list: T[], from: number, to: number): T[] {
  const next = [...list]
  const [item] = next.splice(from, 1)
  next.splice(to, 0, item)
  return next
}

/**
 * Host-only drag reordering. While dragging (and until the server confirms)
 * the local order wins over polled state.
 */
function useReorder(items: QueueItem[]) {
  const { roomId } = useRoom()
  const [draft, setDraft] = useState<number[] | null>(null)
  const [dragging, setDragging] = useState<number | null>(null)
  const rows = useRef(new Map<number, HTMLElement>())

  const save = useRoomMutation((ids: number[]) => reorderQueue(roomId, ids))

  const serverIds = items.map((item) => item.id)
  // Drop a stale draft if songs were added or removed meanwhile.
  const order =
    draft && draft.length === serverIds.length && draft.every((id) => serverIds.includes(id)) ? draft : serverIds
  const byId = new Map(items.map((item) => [item.id, item]))
  const ordered = order.map((id) => byId.get(id)!)

  function commit(ids: number[]) {
    if (ids.join() === serverIds.join()) {
      setDraft(null)
      return
    }
    setDraft(ids)
    save.mutate(ids, { onSettled: () => setDraft(null) })
  }

  function onPointerDown(e: PointerEvent, id: number) {
    e.currentTarget.setPointerCapture(e.pointerId)
    setDragging(id)
    setDraft(order)
  }

  function onPointerMove(e: PointerEvent) {
    if (dragging === null || !draft) return
    const from = draft.indexOf(dragging)
    // Find the row under the pointer by comparing against row midpoints.
    let to = draft.length - 1
    for (let i = 0; i < draft.length; i++) {
      const rect = rows.current.get(draft[i])?.getBoundingClientRect()
      if (rect && e.clientY < rect.top + rect.height / 2) {
        to = i
        break
      }
    }
    if (to !== from) setDraft(move(draft, from, to))
  }

  function onPointerUp() {
    if (dragging === null) return
    setDragging(null)
    commit(draft ?? order)
  }

  function onKeyDown(e: KeyboardEvent, id: number) {
    const from = order.indexOf(id)
    const to = e.key === 'ArrowUp' ? from - 1 : e.key === 'ArrowDown' ? from + 1 : from
    if (to === from || to < 0 || to >= order.length) return
    e.preventDefault()
    commit(move(order, from, to))
  }

  return { ordered, dragging, rows, save, handlers: { onPointerDown, onPointerMove, onPointerUp, onKeyDown } }
}

/** Minutes until each waiting song starts: what's left of the current one plus every song before it. */
function waitLabels(items: QueueItem[], remaining: number): (string | null)[] {
  const DEFAULT_SONG = 210 // seconds, when YouTube gave no duration
  let seconds = remaining
  return items.map((item, i) => {
    const label = i === 0 && seconds < 60 ? 'up next' : `in ${Math.max(1, Math.round(seconds / 60))} min`
    seconds += item.duration_seconds ?? DEFAULT_SONG
    return label
  })
}

export default function QueuePage() {
  const { state, roomId, base, isHost } = useRoom()
  const undo = useUndo()
  const elapsed = useElapsed(state)
  const { queue, me } = state
  const upcoming = queue.upcoming.filter((item) => !undo.isPending(`remove:${item.id}`))
  const reorder = useReorder(upcoming)
  const total = formatWait(upcoming)
  const remaining = queue.current ? Math.max(0, (queue.current.duration_seconds ?? 210) - elapsed) : 0
  const waits = waitLabels(reorder.ordered, remaining)

  function remove(item: QueueItem) {
    undo.schedule({
      key: `remove:${item.id}`,
      message: `Removed ${songName(item)}`,
      run: () => removeSong(roomId, item.id),
    })
  }

  return (
    <Screen>
      <PageHeading eyebrow="Shared queue" title="Queue" />

      <section className="flex flex-col gap-0.5">
        <SectionHeading title={`${plural(upcoming.length, 'song')} waiting`} aside={total} />
        {isHost && upcoming.length > 1 && <p className="text-[13px] text-muted">Hold ≡ and drag to reorder.</p>}

        {upcoming.length === 0 && (
          <p className="py-[13px] text-[14px] text-muted">The queue is empty. Be the first to add a song.</p>
        )}

        <ul onPointerMove={reorder.handlers.onPointerMove} onPointerUp={reorder.handlers.onPointerUp}>
          {reorder.ordered.map((item, i) => {
            const canRemove = isHost || item.added_by.id === me.id
            return (
              <li
                key={item.id}
                ref={(el) => {
                  if (el) reorder.rows.current.set(item.id, el)
                  else reorder.rows.current.delete(item.id)
                }}
                className={reorder.dragging === item.id ? 'opacity-60' : undefined}
              >
                <QueueRow
                  item={item}
                  meId={me.id}
                  wait={waits[i]}
                  leading={
                    isHost && (
                      <button
                        type="button"
                        aria-label={`Move ${songName(item)}. Use the arrow keys.`}
                        className="flex h-11 w-8 shrink-0 cursor-grab touch-none items-center justify-center"
                        onPointerDown={(e) => reorder.handlers.onPointerDown(e, item.id)}
                        onKeyDown={(e) => reorder.handlers.onKeyDown(e, item.id)}
                      >
                        <Icon src={icons.gripVertical} size={20} />
                      </button>
                    )
                  }
                  trailing={
                    canRemove && (
                      <button
                        type="button"
                        onClick={() => remove(item)}
                        aria-label={`Remove ${songName(item)}`}
                        className="flex size-11 shrink-0 items-center justify-center"
                      >
                        <Icon src={icons.circleMinus} size={19} />
                      </button>
                    )
                  }
                />
              </li>
            )
          })}
        </ul>
        <ErrorText>{reorder.save.isError && errorMessage(reorder.save.error)}</ErrorText>
      </section>

      <ButtonLink to={`${base}/search`} icon={icons.searchOnAccent}>
        Find another song
      </ButtonLink>
    </Screen>
  )
}
