import { useEffect, useState } from 'react'

/** Shown while the phone is offline or the room can't be reached, so a frozen screen isn't a mystery. */
export default function ConnectionStrip({ failing }: { failing: boolean }) {
  const [online, setOnline] = useState(() => navigator.onLine)

  useEffect(() => {
    const on = () => setOnline(true)
    const off = () => setOnline(false)
    window.addEventListener('online', on)
    window.addEventListener('offline', off)
    return () => {
      window.removeEventListener('online', on)
      window.removeEventListener('offline', off)
    }
  }, [])

  if (online && !failing) return null
  return (
    <p role="status" className="fixed inset-x-0 top-0 z-40 bg-surface-2 px-4 py-2 pt-[max(8px,env(safe-area-inset-top))] text-center text-[14px] font-semibold">
      {online ? 'Reconnecting… your room will update in a moment.' : 'No internet. Reconnecting when it’s back…'}
    </p>
  )
}
