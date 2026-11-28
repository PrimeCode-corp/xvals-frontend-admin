export interface IPaginated<T> {
  items: T[]
  /** Página efectiva (se ajusta si la pedida ya no existe tras filtrar). */
  page: number
  pageCount: number
  total: number
}

/** Paginación en el cliente de una lista ya cargada. */
export function paginate<T>(list: T[], page: number, pageSize: number): IPaginated<T> {
  const pageCount = Math.max(1, Math.ceil(list.length / pageSize))
  const current = Math.min(Math.max(1, page), pageCount)
  return {
    items: list.slice((current - 1) * pageSize, current * pageSize),
    page: current,
    pageCount,
    total: list.length,
  }
}

/** Páginas a mostrar: primera, última y vecinas de la actual; el resto se resume en "…". */
export function getPageNumbers(page: number, pageCount: number): (number | 'gap')[] {
  const pages: (number | 'gap')[] = []
  for (let p = 1; p <= pageCount; p++) {
    if (p === 1 || p === pageCount || Math.abs(p - page) <= 1) pages.push(p)
    else if (pages[pages.length - 1] !== 'gap') pages.push('gap')
  }
  return pages
}
