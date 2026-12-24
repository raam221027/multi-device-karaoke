import { useState } from 'react'
import { Link } from 'react-router-dom'
import * as icons from '../../assets/icons'
import { useRoom, useRoomMutation } from '../../lib/roomContext'
import { Avatar, Button, ErrorText, Icon, PageHeading, Screen, StatusPill, TextLink, Toggle } from '../../components/ui'
import { displayLabel, phones, plural, singerStatus } from '../../lib/format'
import { errorMessage, setCanAddSongs } from '../../lib/rooms'
import { joinUrl, useShare } from '../../lib/share'
import type { Participant } from '../../lib/types'

/** Guests: one row each; the "⋯" button opens that guest's actions. */
export default function GuestsPage() {
  const { state, roomId, base } = useRoom()
  const { room, me, participants } = state
  const { status, share } = useShare()
  const [open, setOpen] = useState<number | null>(null)

  // Show the switch's new position immediately; the server confirms on refetch.
  const [pending, setPending] = useState<Record<number, boolean>>({})
  const toggle = useRoomMutation(({ id, value }: { id: number; value: boolean }) => setCanAddSongs(roomId, id, value))

  function onToggle(p: Participant, value: boolean) {
    setPending((prev) => ({ ...prev, [p.id]: value }))
    toggle.mutate(
      { id: p.id, value },
      {
        onSettled: () =>
          setPending((prev) => {
            const { [p.id]: _, ...rest } = prev
            return rest
          }),
      },
    )
  }

  const people = phones(participants)
  const host = people.find((p) => p.role === 'host')
  const guests = people.filter((p) => p.role === 'guest')
  const display = participants.find((p) => p.role === 'display')

  return (
    <Screen>
      <PageHeading
        eyebrow={`${plural(people.length, 'person', 'people')} · Room ${room.code}`}
        title="Guests"
        action={<TextLink to={`${base}/invite`}>Invite +</TextLink>}
      />

      <section>
        {host && (
          <div className="flex items-center gap-2.5 border-b border-line py-3.5">
            <Avatar id={host.id} name={host.display_name} size={36} />
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
              <p className="truncate text-[15px]">{host.id === me.id ? `${host.display_name} · You` : host.display_name}</p>
              <p className="text-[12px] text-muted">{singerStatus(state, host.id) ?? 'Host'}</p>
            </div>
            <StatusPill>Host</StatusPill>
          </div>
        )}

        {guests.map((guest) => {
          const canAdd = pending[guest.id] ?? guest.can_add_songs
          const expanded = open === guest.id
          return (
            <div key={guest.id} className="border-b border-line">
              <div className="flex items-center gap-2.5 py-3.5">
                <Avatar id={guest.id} name={guest.display_name} size={36} />
                <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                  <p className="truncate text-[15px]">{guest.display_name}</p>
                  <p className={`truncate text-[12px] ${canAdd ? 'text-muted' : 'text-danger'}`}>
                    {canAdd ? (singerStatus(state, guest.id) ?? 'Joined') : 'Can’t add songs'}
                  </p>
                </div>
                <button
                  type="button"
                  aria-label={`Actions for ${guest.display_name}`}
                  aria-expanded={expanded}
                  onClick={() => setOpen(expanded ? null : guest.id)}
                  className={`flex size-11 shrink-0 items-center justify-center rounded-full ${expanded ? 'bg-surface-2' : ''}`}
                >
                  <Icon src={icons.moreHorizontal} size={22} />
                </button>
              </div>

              {expanded && (
                <div className="mb-3 flex flex-col rounded-2xl bg-surface px-4">
                  <div className="flex items-center justify-between border-b border-line py-1.5">
                    <span className="text-[15px]">Can add songs</span>
                    <Toggle checked={canAdd} onChange={(value) => onToggle(guest, value)} label={`${guest.display_name} can add songs`} />
                  </div>
                  <Link
                    to={`${base}/guests/${guest.id}/make-host`}
                    className="flex h-12 items-center text-[15px] text-accent"
                  >
                    Make host
                  </Link>
                  <Link
                    to={`${base}/guests/${guest.id}/remove`}
                    className="flex h-12 items-center border-t border-line text-[15px] text-danger"
                  >
                    Remove from room
                  </Link>
                </div>
              )}
            </div>
          )
        })}

        {display && (
          <div className="flex items-center gap-2.5 border-b border-line py-3.5">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-surface-2">
              <Icon src={icons.monitor} size={18} />
            </span>
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
              <p className="truncate text-[15px]">{displayLabel(display)}</p>
              <p className="text-[12px]">
                <span className="text-muted">Plays the videos · </span>
                <Link to={`${base}/invite/tv`} state={{ switching: true }} className="font-semibold text-accent">
                  Switch screen
                </Link>
              </p>
            </div>
            <Link
              to={`${base}/guests/${display.id}/remove`}
              aria-label="Disconnect the screen"
              className="flex size-11 shrink-0 items-center justify-center"
            >
              <Icon src={icons.userMinus} size={19} />
            </Link>
          </div>
        )}

        {guests.length === 0 && (
          <p className="py-3.5 text-[14px] text-muted">No guests yet. Share the invite and they’ll show up here.</p>
        )}
        <ErrorText>{toggle.isError && errorMessage(toggle.error)}</ErrorText>
      </section>

      <Button
        variant="secondary"
        icon={icons.share}
        onClick={() =>
          share({ title: room.name ?? 'Karaoke', text: `Join ${room.name ?? 'my karaoke room'} with code ${room.code}`, url: joinUrl(room.code) })
        }
      >
        {status === 'copied' ? 'Link copied' : 'Share room invitation'}
      </Button>
    </Screen>
  )
}
