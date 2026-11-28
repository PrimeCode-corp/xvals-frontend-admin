import { ChevronLeft, ChevronRight } from 'lucide-react'

import { Button } from '@/shared/components/ui/button'
import { cn } from '@/shared/utils/cn'
import { getPageNumbers } from '@/shared/utils/paginate'

import { tablePaginationStyles as styles } from './table-pagination.styles'

interface ITablePaginationProps {
  page: number
  pageCount: number
  total: number
  pageSize: number
  onPageChange: (page: number) => void
  /** Nombre en plural de lo que se lista ("participantes", "envíos"). */
  itemLabel?: string
}

/** Pie de tabla: rango mostrado y navegación entre páginas. */
export function TablePagination({
  page,
  pageCount,
  total,
  pageSize,
  onPageChange,
  itemLabel = 'registros',
}: ITablePaginationProps) {
  if (total === 0) return null
  const from = (page - 1) * pageSize + 1
  const to = Math.min(page * pageSize, total)

  return (
    <div className={styles.root}>
      <span>
        Mostrando{' '}
        <strong className={styles.strong}>
          {from}–{to}
        </strong>{' '}
        de <strong className={styles.strong}>{total}</strong> {itemLabel}
      </span>
      {pageCount > 1 && (
        <nav className={styles.pages} aria-label="Paginación">
          <Button
            variant="ghost"
            size="icon-sm"
            disabled={page === 1}
            onClick={() => onPageChange(page - 1)}
            aria-label="Página anterior"
          >
            <ChevronLeft />
          </Button>
          {getPageNumbers(page, pageCount).map((p, i) =>
            p === 'gap' ? (
              <span key={`gap-${i}`} className={styles.gap}>
                …
              </span>
            ) : (
              <Button
                key={p}
                variant="ghost"
                size="icon-sm"
                className={cn(styles.page, p === page && styles.pageActive)}
                onClick={() => onPageChange(p)}
                aria-current={p === page ? 'page' : undefined}
              >
                {p}
              </Button>
            ),
          )}
          <Button
            variant="ghost"
            size="icon-sm"
            disabled={page === pageCount}
            onClick={() => onPageChange(page + 1)}
            aria-label="Página siguiente"
          >
            <ChevronRight />
          </Button>
        </nav>
      )}
    </div>
  )
}
