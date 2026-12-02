import { useCallback, useEffect, useState } from 'react'

/**
 * Cuenta regresiva en segundos. `start(n)` la (re)inicia; `remaining` llega a 0 y se detiene.
 * Se calcula contra el reloj, así que no se atrasa si la pestaña queda en segundo plano.
 */
export function useCountdown(initialSeconds = 0) {
  const [endsAt, setEndsAt] = useState(() =>
    initialSeconds > 0 ? Date.now() + initialSeconds * 1000 : 0,
  )
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    if (endsAt <= Date.now()) return
    const id = window.setInterval(() => {
      const current = Date.now()
      setNow(current)
      if (current >= endsAt) window.clearInterval(id)
    }, 250)
    return () => window.clearInterval(id)
  }, [endsAt])

  const start = useCallback((seconds: number) => {
    const current = Date.now()
    setNow(current)
    setEndsAt(current + seconds * 1000)
  }, [])

  const remaining = Math.max(0, Math.ceil((endsAt - now) / 1000))
  return { remaining, isRunning: remaining > 0, start }
}
