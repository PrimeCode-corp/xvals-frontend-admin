import * as React from 'react'

/**
 * Mismo corte que la variante `md:` de Tailwind (48rem = 768px), para que el hook y el CSS
 * coincidan siempre. Con escalas como 125%, el ancho en CSS puede ser fraccionario (767.2px):
 * con `max-width: 767px` el hook creía estar en escritorio mientras el CSS ya mostraba el móvil.
 */
const MOBILE_QUERY = '(width < 48rem)'

function subscribe(onChange: () => void) {
  const mql = window.matchMedia(MOBILE_QUERY)
  mql.addEventListener('change', onChange)
  return () => mql.removeEventListener('change', onChange)
}

const getSnapshot = () => window.matchMedia(MOBILE_QUERY).matches

const getServerSnapshot = () => false

export function useIsMobile() {
  return React.useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
}
