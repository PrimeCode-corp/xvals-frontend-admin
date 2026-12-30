import { useEffect } from 'react'

/** Mientras `active`, el navegador pide confirmar antes de cerrar o recargar la pestaña. */
export function useWarnBeforeUnload(active: boolean) {
  useEffect(() => {
    if (!active) return
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [active])
}
