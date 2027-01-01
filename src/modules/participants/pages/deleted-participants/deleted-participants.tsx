import { ArrowLeft, CircleAlert, RotateCcw, Search, Trash2, X } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'

import { useEventHref, useEventReference } from '@/modules/events'
import { getErrorMessage } from '@/shared/api-client'
import { Callout } from '@/shared/components/callout'
import { EmptyState } from '@/shared/components/empty-state'
import { PageHeader } from '@/shared/components/page-header'
import { TablePagination } from '@/shared/components/table-pagination'
import { Button } from '@/shared/components/ui/button'
import { Card } from '@/shared/components/ui/card'
import { Checkbox } from '@/shared/components/ui/checkbox'
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/shared/components/ui/input-group'
import { Spinner } from '@/shared/components/ui/spinner'
import { countLabel } from '@/shared/utils/count-label'
import { paginate } from '@/shared/utils/paginate'
import { fullReference } from '@/shared/utils/reference'

import { PARTICIPANTS_ROUTES } from '../../constants/participants.routes'
import { PARTICIPANTS_PAGE_SIZE } from '../../constants/participants.status'
import { isAccessLost, useDeletedParticipants } from '../../hooks/useDeletedParticipants'
import type {
  DeletedParticipant,
  DeletedParticipantList,
} from '../../types/deleted-participants.schemas'
import { searchDeleted } from '../../utils/deleted-participants'
import { DeletedParticipantRow } from './components/DeletedParticipantRow'
import { RestoreParticipantsDialog } from './components/RestoreParticipantsDialog'
import { deletedParticipantsStyles as styles } from './deleted-participants.styles'

interface IDeletedParticipantsPageProps {
  /** Página de envíos del mismo evento (`participants` no depende de `deliveries`). */
  deliveriesHref: string
}

/** Invitados eliminados del quinceaños: quién y cuándo, y restaurarlos. */
export function DeletedParticipantsPage({ deliveriesHref }: IDeletedParticipantsPageProps) {
  const href = useEventHref()
  const { data, isPending, error, refetch } = useDeletedParticipants()
  // Aquí y no en la lista: al restaurar al último, la lista queda vacía y el resultado sigue abierto
  const [restoring, setRestoring] = useState<DeletedParticipant[] | null>(null)

  return (
    <section className={styles.page}>
      <PageHeader
        icon={Trash2}
        title="Invitados eliminados"
        description="Revisa quién los eliminó y restaura a los que deban volver a la lista."
        actions={
          <Button
            variant="outline"
            nativeButton={false}
            render={<Link to={href(PARTICIPANTS_ROUTES.LIST)} />}
          >
            <ArrowLeft /> Volver a Participantes
          </Button>
        }
      />

      {isPending ? (
        <p className={styles.loading}>
          <Spinner aria-hidden /> Cargando eliminados…
        </p>
      ) : error && (!data || isAccessLost(error)) ? (
        <Callout tone="danger" icon={CircleAlert} title="No pudimos cargar los eliminados.">
          {getErrorMessage(error)}
          <div className={styles.calloutAction}>
            <Button variant="outline" size="sm" onClick={() => void refetch()}>
              Reintentar
            </Button>
          </div>
        </Callout>
      ) : data && data.invitados.length > 0 ? (
        <DeletedParticipantsList data={data} onRestore={setRestoring} />
      ) : (
        <EmptyState
          icon={Trash2}
          title="No hay invitados eliminados"
          description="Cuando alguien elimine a un invitado, podrás restaurarlo desde aquí."
        />
      )}

      {restoring && (
        <RestoreParticipantsDialog
          participants={restoring}
          deliveriesHref={deliveriesHref}
          onClose={() => setRestoring(null)}
        />
      )}
    </section>
  )
}

interface IDeletedParticipantsListProps {
  data: DeletedParticipantList
  onRestore: (participants: DeletedParticipant[]) => void
}

/** La lista con búsqueda, selección y páginas. */
function DeletedParticipantsList({ data, onRestore }: IDeletedParticipantsListProps) {
  const { total, invitados: all } = data
  const eventReference = useEventReference()
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [selected, setSelected] = useState<ReadonlySet<number>>(new Set())

  const found = searchDeleted(all, search, eventReference)
  const hasReferences = all.some((p) => p.referencia)
  const pagination = paginate(found, page, PARTICIPANTS_PAGE_SIZE)
  // Solo cuentan los que siguen eliminados
  const chosen = all.filter(({ id }) => selected.has(id))
  const allFound = found.length > 0 && found.every(({ id }) => selected.has(id))

  const select = (list: DeletedParticipant[], checked: boolean) =>
    setSelected((previous) => {
      const next = new Set(previous)
      for (const { id } of list) {
        if (checked) next.add(id)
        else next.delete(id)
      }
      return next
    })

  return (
    <>
      {total > all.length && (
        <Callout
          tone="info"
          title={`Mostramos los ${all.length} eliminados más recientes de ${total}.`}
        >
          La búsqueda solo encuentra entre ellos.
        </Callout>
      )}

      <Card className={styles.card}>
        <div className={styles.toolbar}>
          <InputGroup className={styles.search}>
            <InputGroupAddon>
              <Search />
            </InputGroupAddon>
            <InputGroupInput
              type="search"
              // Todos los campos no caben: van en el título
              placeholder={
                hasReferences
                  ? 'Buscar por nombre, ref. o contacto'
                  : 'Buscar por nombre, celular o correo'
              }
              title={hasReferences ? 'Buscar por nombre, referencia, celular o correo' : undefined}
              aria-label="Buscar eliminados"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value)
                setPage(1)
              }}
            />
          </InputGroup>
          {found.length > 0 && (
            <label className={styles.selectAll}>
              <Checkbox
                checked={allFound}
                onCheckedChange={(checked) => select(found, checked)}
                aria-label={
                  search.trim() ? 'Seleccionar los encontrados' : 'Seleccionar todos los eliminados'
                }
              />
              {search.trim() ? `Los ${found.length} encontrados` : `Todos (${found.length})`}
            </label>
          )}
          {chosen.length > 0 && (
            <div className={styles.toolbarEnd}>
              <Button variant="ghost" size="sm" onClick={() => setSelected(new Set())}>
                <X /> Quitar selección
              </Button>
              <Button size="sm" onClick={() => onRestore(chosen)}>
                <RotateCcw /> Restaurar {countLabel(chosen.length, 'seleccionado', 'seleccionados')}
              </Button>
            </div>
          )}
        </div>

        {found.length === 0 ? (
          <EmptyState
            icon={Search}
            title="Sin resultados"
            description="Ningún invitado eliminado coincide con la búsqueda."
          />
        ) : (
          <ul aria-label="Invitados eliminados">
            {pagination.items.map((participant) => (
              <DeletedParticipantRow
                key={participant.id}
                participant={participant}
                reference={fullReference(eventReference, participant.referencia)}
                selected={selected.has(participant.id)}
                onSelectedChange={(checked) => select([participant], checked)}
                onRestore={() => onRestore([participant])}
              />
            ))}
          </ul>
        )}

        <TablePagination
          page={pagination.page}
          pageCount={pagination.pageCount}
          total={pagination.total}
          pageSize={PARTICIPANTS_PAGE_SIZE}
          onPageChange={setPage}
          itemLabel="eliminados"
        />
      </Card>
    </>
  )
}
