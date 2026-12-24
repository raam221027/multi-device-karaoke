import { useMutation, useQuery } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Button, Card, ErrorText, Logo, Page, TextInput } from '../components/ui'
import { getToken } from '../lib/api'
import { claimPairing, isPairToken } from '../lib/pairing'
import { createRoom, errorMessage, getMe } from '../lib/rooms'

/**
 * Where the QR on a computer or TV lands. The phone makes a room (or uses the one it already hosts) and
 * connects it to that screen, so the person never types a code.
 */
export default function PairPage() {
  const token = useParams().token
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [fresh, setFresh] = useState(false)

  const phoneToken = getToken()
  const me = useQuery({ queryKey: ['me', phoneToken], queryFn: getMe, enabled: phoneToken !== null, retry: false })
  const hosted = me.data && me.data.participant.role === 'host' && me.data.room.status === 'open' ? me.data.room : null

  const useExisting = useMutation({
    mutationFn: () => claimPairing(hosted!.id, token!),
    onSuccess: () => navigate(`/host/${hosted!.id}`, { replace: true }),
  })

  // A new room is made first, then connected. If the code ran out in between, the room still exists.
  const [roomId, setRoomId] = useState<number>()
  const create = useMutation({
    mutationFn: async () => {
      const session = await createRoom(name.trim())
      setRoomId(session.room.id)
      await claimPairing(session.room.id, token!)
      return session
    },
    onSuccess: (session) => navigate(`/host/${session.room.id}`, { replace: true }),
  })

  if (!isPairToken(token)) {
    return (
      <Page>
        <Card>
          <h1 className="text-xl font-bold">That code doesn’t work</h1>
          <p className="text-muted">Scan the code on the screen again.</p>
        </Card>
        <Link to="/" className="text-center text-accent">
          Back to start
        </Link>
      </Page>
    )
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    create.mutate()
  }

  // With no saved login the query never runs, and a query that never runs stays "pending".
  const checking = phoneToken !== null && me.isPending
  const showForm = fresh || (!hosted && !checking)

  return (
    <Page>
      <div className="flex items-center gap-2">
        <Logo size={34} />
        <span className="text-[25px] font-extrabold">Videokehan</span>
      </div>
      <Card>
        <h1 className="text-xl font-bold">Play the videos on that screen</h1>
        <p className="text-muted">
          {showForm
            ? 'Add your name. We’ll make your room and connect the screen you scanned.'
            : `Your room “${hosted?.name ?? hosted?.code}” is open. Connect it to the screen you scanned?`}
        </p>
      </Card>

      {showForm ? (
        <form onSubmit={onSubmit} className="flex flex-col gap-2.5">
          <TextInput
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your name"
            aria-label="Your name"
            maxLength={30}
            autoComplete="nickname"
            autoFocus
          />
          <ErrorText>
            {create.isError &&
              (roomId
                ? 'Your room is ready, but that screen’s code ran out. Open your room, then tap Connect a screen.'
                : errorMessage(create.error))}
          </ErrorText>
          {create.isError && roomId ? (
            <Button type="button" onClick={() => navigate(`/host/${roomId}`, { replace: true })}>
              Go to my room
            </Button>
          ) : (
            <Button type="submit" disabled={!name.trim() || create.isPending}>
              {create.isPending ? 'Connecting…' : 'Make my room and connect'}
            </Button>
          )}
        </form>
      ) : (
        <div className="flex flex-col gap-2.5">
          <ErrorText>{useExisting.isError && errorMessage(useExisting.error)}</ErrorText>
          <Button onClick={() => useExisting.mutate()} disabled={useExisting.isPending || checking}>
            {useExisting.isPending ? 'Connecting…' : 'Connect my room to that screen'}
          </Button>
          <Button variant="secondary" onClick={() => setFresh(true)}>
            Start a new room instead
          </Button>
        </div>
      )}
    </Page>
  )
}
