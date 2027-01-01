import {
  Hand,
  Inbox,
  Link,
  Lock,
  RefreshCw,
  Search,
  Send,
  Trash2,
  TriangleAlert,
  UserPlus,
  X,
} from 'lucide-react'

import { useEventReference } from '@/modules/events'
import {
  formatFieldNames,
  type ParticipantFieldsConfig,
  useParticipantFields,
} from '@/modules/settings'
import { EmptyState } from '@/shared/components/empty-state'
import { InitialsAvatar } from '@/shared/components/initials-avatar'
import { ReferenceTag } from '@/shared/components/reference-tag'
import { SegmentedControl } from '@/shared/components/segmented-control'
import { TablePagination } from '@/shared/components/table-pagination'
import { TableSkeletonRows } from '@/shared/components/table-skeleton-rows'
import { ToneBadge } from '@/shared/components/tone-badge'
import { Button } from '@/shared/components/ui/button'
import { Card } from '@/shared/components/ui/card'
import { Checkbox } from '@/shared/components/ui/checkbox'
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/shared/components/ui/input-group'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/shared/components/ui/table'
import { useIsMobile } from '@/shared/hooks/use-mobile'
import { countLabel } from '@/shared/utils/count-label'
import { formatDateTime } from '@/shared/utils/format-date'
import { paginate } from '@/shared/utils/paginate'

import { AnonymizedBadge } from '../../../components/AnonymizedBadge'
import { ParticipantStatusBadge } from '../../../components/ParticipantStatusBadge'
import { RevokedLinkBadge } from '../../../components/RevokedLinkBadge'
import { PARTICIPANTS_PAGE_SIZE } from '../../../constants/participants.status'
import {
  selectFilter,
  selectOnlyIncomplete,
  selectPage,
  selectSearch,
  selectSetFilter,
  selectSetOnlyIncomplete,
  selectSetPage,
  selectSetSearch,
  useParticipantsFiltersStore,
} from '../../../stores/participants.store'
import type { Participant } from '../../../types/participants.schemas'
import { BLOCKED_INVITATION_HINT } from '../../../utils/blocked-invitation'
import { isInvitationClosed } from '../../../utils/invitation-link'
import { describeManualInvitation } from '../../../utils/manual-invitation'
import {
  confirmedExtraPasses,
  filterParticipants,
  hasMissingData,
  type ParticipantFilter,
} from '../../../utils/participants-stats'
import { participantsStyles as styles } from '../participants.styles'
import { ManualInvitationButton } from './ManualInvitationButton'
import { ParticipantDeliveries } from './ParticipantDeliveries'
import { type IParticipantActions, ParticipantRowActions } from './ParticipantRowActions'

/** Columnas con selección (la selección solo existe con `participants.write`). */
const COLUMNS = 8

interface IParticipantsTableProps extends IParticipantActions {
  participants: Participant[]
  /** Invitados por estado. */
  counts: Record<ParticipantFilter, number>
  /** Pases (titular + extra) por estado: el número que muestran los filtros. */
  passCounts: Record<ParticipantFilter, number>
  isLoading: boolean
  isFetching: boolean
  onRefresh: () => void
  onCreate: () => void
  /** Abre "Pedir datos faltantes" (selección o todos). */
  onRequestMissingData: () => void
  /** Ids seleccionados para eliminar en bloque. */
  selectedIds: ReadonlySet<number>
  onSelectionChange: (ids: number[], selected: boolean) => void
  onClearSelection: () => void
  onDeleteSelected: () => void
}

/** Ej.: "5 pases · 2 invitados". */
function passesTitle(passes: number, guests: number): string {
  return `${countLabel(passes, 'pase', 'pases')} · ${countLabel(guests, 'invitado', 'invitados')}`
}

/** Tabla de invitados con búsqueda, filtro por estado y paginación. */
export function ParticipantsTable({
  participants,
  counts,
  passCounts,
  isLoading,
  isFetching,
  onRefresh,
  onCreate,
  onRequestMissingData,
  selectedIds,
  onSelectionChange,
  onClearSelection,
  onDeleteSelected,
  ...actions
}: IParticipantsTableProps) {
  const fields = useParticipantFields()
  const eventReference = useEventReference()
  const search = useParticipantsFiltersStore(selectSearch)
  const filter = useParticipantsFiltersStore(selectFilter)
  const page = useParticipantsFiltersStore(selectPage)
  const setSearch = useParticipantsFiltersStore(selectSetSearch)
  const setFilter = useParticipantsFiltersStore(selectSetFilter)
  const setPage = useParticipantsFiltersStore(selectSetPage)
  const onlyIncomplete = useParticipantsFiltersStore(selectOnlyIncomplete)
  const setOnlyIncomplete = useParticipantsFiltersStore(selectSetOnlyIncomplete)

  const hasReferences = participants.some((p) => p.referencia)
  const searchFields = describeSearch(fields, hasReferences)
  const incompleteCount = participants.filter(hasMissingData).length
  const filtered = filterParticipants(participants, filter, search, onlyIncomplete, eventReference)
  const pagination = paginate(filtered, page, PARTICIPANTS_PAGE_SIZE)
  const pageIds = pagination.items.map((p) => p.id)
  const selectedOnPage = pageIds.filter((id) => selectedIds.has(id)).length
  const allOnPage = pageIds.length > 0 && selectedOnPage === pageIds.length
  const { canWrite } = actions
  const columns = canWrite ? COLUMNS : COLUMNS - 1

  /** El número son pases; el `title` aclara cuántos invitados (filas) hay detrás. */
  const statusOption = (value: ParticipantFilter, label: string) => ({
    value,
    label,
    count: passCounts[value],
    title: passesTitle(passCounts[value], counts[value]),
  })

  return (
    <Card className={styles.card}>
      <div className={styles.toolbar}>
        <InputGroup className={styles.search}>
          <InputGroupAddon>
            <Search />
          </InputGroupAddon>
          <InputGroupInput
            type="search"
            // Todos los campos no caben: van en el título
            placeholder={hasReferences ? 'Buscar por nombre, ref. o contacto' : searchFields}
            title={searchFields}
            aria-label="Buscar participantes"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </InputGroup>
        <SegmentedControl
          ariaLabel="Filtrar por estado"
          value={filter}
          onChange={setFilter}
          options={[
            statusOption('todos', 'Todos'),
            statusOption('confirmado', 'Confirmados'),
            statusOption('pendiente', 'Pendientes'),
            statusOption('rechazado', 'No asistirán'),
            // Solo si hay alguno (o si el filtro quedó puesto)
            ...(counts.cancelado > 0 || filter === 'cancelado'
              ? [statusOption('cancelado', 'Cancelados')]
              : []),
          ]}
        />
        {(incompleteCount > 0 || onlyIncomplete) && (
          <Button
            variant={onlyIncomplete ? 'secondary' : 'outline'}
            size="sm"
            className={styles.incompleteToggle}
            aria-pressed={onlyIncomplete}
            title="Participantes a los que les falta un dato que hoy es obligatorio"
            onClick={() => setOnlyIncomplete(!onlyIncomplete)}
          >
            <TriangleAlert /> Datos incompletos
            <span className={styles.incompleteCount}>{incompleteCount}</span>
          </Button>
        )}
        {canWrite && actions.canSend && onlyIncomplete && incompleteCount > 0 && (
          <Button
            size="sm"
            disabled={actions.unavailableReason !== null}
            title={actions.unavailableReason ?? undefined}
            onClick={onRequestMissingData}
          >
            <Send /> Pedir datos faltantes
          </Button>
        )}
        <div className={styles.toolbarEnd}>
          {canWrite && selectedIds.size > 0 && (
            <>
              <span className={styles.selectionCount}>
                {selectedIds.size === 1 ? '1 seleccionado' : `${selectedIds.size} seleccionados`}
              </span>
              <Button variant="ghost" size="sm" onClick={onClearSelection}>
                <X /> Quitar selección
              </Button>
              <Button variant="destructive" size="sm" onClick={onDeleteSelected}>
                <Trash2 /> Eliminar seleccionados
              </Button>
            </>
          )}
          <Button variant="outline" size="sm" onClick={onRefresh} disabled={isFetching}>
            <RefreshCw className={isFetching ? styles.spin : undefined} /> Actualizar
          </Button>
        </div>
      </div>

      <Table className={styles.table}>
        <TableHeader>
          <TableRow>
            {canWrite && (
              <TableHead className={styles.selectCell}>
                <Checkbox
                  aria-label="Seleccionar los participantes de esta página"
                  checked={allOnPage}
                  indeterminate={selectedOnPage > 0 && !allOnPage}
                  disabled={pageIds.length === 0}
                  onCheckedChange={(checked) => onSelectionChange(pageIds, checked)}
                />
              </TableHead>
            )}
            <TableHead>Invitado</TableHead>
            <TableHead>Contacto</TableHead>
            <TableHead title="Pases extra">Pases +</TableHead>
            <TableHead title="Mesa donde se sienta (se asigna en Mesas)">Mesa</TableHead>
            <TableHead>Confirmación</TableHead>
            <TableHead>Envíos</TableHead>
            <TableHead className={styles.actionsCell}>Acciones</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {isLoading ? (
            <TableSkeletonRows rows={6} cols={columns} />
          ) : pagination.items.length === 0 ? (
            <TableRow>
              <TableCell colSpan={columns} className={styles.emptyCell}>
                {participants.length === 0 ? (
                  <EmptyState
                    icon={Inbox}
                    title="Aún no hay participantes"
                    description={
                      canWrite
                        ? 'Registra al primer invitado para generar su enlace único de confirmación.'
                        : 'Cuando se registren invitados, aparecerán aquí.'
                    }
                    action={
                      canWrite && (
                        <Button onClick={onCreate}>
                          <UserPlus /> Nuevo participante
                        </Button>
                      )
                    }
                  />
                ) : (
                  <EmptyState
                    icon={Search}
                    title="Sin resultados"
                    description="Ningún participante coincide con la búsqueda o el filtro."
                  />
                )}
              </TableCell>
            </TableRow>
          ) : (
            pagination.items.map((p) => (
              <ParticipantRow
                key={p.id}
                participant={p}
                actions={actions}
                fields={fields}
                selected={selectedIds.has(p.id)}
                onSelectedChange={(checked) => onSelectionChange([p.id], checked)}
              />
            ))
          )}
        </TableBody>
      </Table>

      <TablePagination
        page={pagination.page}
        pageCount={pagination.pageCount}
        total={pagination.total}
        pageSize={PARTICIPANTS_PAGE_SIZE}
        onPageChange={setPage}
        itemLabel="participantes"
      />
    </Card>
  )
}

/** Buscador: solo menciona los campos activos, y la referencia si el backend la envía. */
function describeSearch(fields: ParticipantFieldsConfig, hasReferences: boolean) {
  // Correo y celular siempre están activos; el DNI se puede desactivar
  const parts = ['nombre', ...(hasReferences ? ['referencia'] : []), 'teléfono', 'correo']
  if (fields.dni.active) parts.push('DNI')
  const last = parts.pop()
  return `Buscar por ${parts.length ? `${parts.join(', ')} o ${last}` : last}`
}

interface IParticipantRowProps {
  participant: Participant
  actions: IParticipantActions
  /** Ajustes: los campos inactivos no se muestran. */
  fields: ParticipantFieldsConfig
  selected: boolean
  onSelectedChange: (selected: boolean) => void
}

function ParticipantRow({
  participant: p,
  actions,
  fields,
  selected,
  onSelectedChange,
}: IParticipantRowProps) {
  const confirmed = confirmedExtraPasses(p)
  const missingContact = p.contacto_faltante ?? []
  const missingContactBadge = missingContact.length > 0 && (
    <ToneBadge
      size="sm"
      icon={TriangleAlert}
      title="El correo y el celular son obligatorios. No bloquea su invitación: complétalos al editarlo."
    >
      Falta {formatFieldNames(missingContact)}
    </ToneBadge>
  )
  // En un teléfono la tabla se desliza: invitar a mano y sus marcas van bajo el nombre, a la vista
  const isMobile = useIsMobile()
  // Con los datos retirados no hay a quién escribir: su etiqueta ya lo dice
  const canInvite = actions.canInviteManually && !isInvitationClosed(p) && !p.anonimizado
  const showMobileLine =
    isMobile && (canInvite || missingContact.length > 0 || Boolean(p.invitacion_manual))
  // Notas o DNI bajo el nombre. Sin solicitar DNI (o con los datos retirados) y sin notas, nada.
  const subtitle =
    p.notas_internas ||
    (fields.dni.active && !p.anonimizado ? (p.dni ? `DNI ${p.dni}` : 'Sin notas') : null)
  // Con los datos retirados va junto a su etiqueta: es lo que distingue a uno de otro
  const subtitleReference = p.anonimizado ? '' : p.referencia

  return (
    <TableRow data-state={selected ? 'selected' : undefined}>
      {actions.canWrite && (
        <TableCell className={styles.selectCell}>
          <Checkbox
            aria-label={`Seleccionar a ${p.nombre_visible}`}
            checked={selected}
            onCheckedChange={onSelectedChange}
          />
        </TableCell>
      )}
      <TableCell>
        <div className={styles.person}>
          <div className={styles.avatarWrap}>
            <InitialsAvatar name={p.nombre_completo} />
            {/* El enlace del invitado permite responder por él: solo con permiso de envío (el de un cancelado o anulado no abre, ni con los datos retirados) */}
            {actions.canSend && !isInvitationClosed(p) && !p.anonimizado && (
              <Button
                variant="ghost"
                size="icon-xs"
                className={styles.copyLinkButton}
                disabled={actions.linkBlockedReason !== null}
                title={
                  actions.linkBlockedReason ??
                  'Copiar enlace de invitación (Ctrl + clic: abrir en otra pestaña)'
                }
                aria-label={`Copiar enlace de invitación de ${p.nombre_visible}`}
                onClick={(event) => {
                  // Ctrl/Cmd + clic abre la página del invitado en otra pestaña y la enfoca.
                  // Fuera del evento, el navegador no aplica el Ctrl (que la abriría en segundo plano).
                  if (event.ctrlKey || event.metaKey) {
                    const url = p.enlace_invitacion
                    setTimeout(() => window.open(url, '_blank', 'noopener,noreferrer'))
                  } else {
                    actions.onCopyLink(p)
                  }
                }}
              >
                <Link />
              </Button>
            )}
          </div>
          <div className={styles.personText}>
            <div className={styles.title}>
              {p.nombre_visible}
              {hasMissingData(p) && (
                <span className={styles.missingBadge}>
                  <ToneBadge
                    tone="warning"
                    size="sm"
                    icon={p.invitacion_bloqueada ? Lock : TriangleAlert}
                    title={p.invitacion_bloqueada ? BLOCKED_INVITATION_HINT : undefined}
                  >
                    Faltan datos: {formatFieldNames(p.datos_faltantes)}
                    {p.invitacion_bloqueada && (
                      <span className={styles.srOnly}>. {BLOCKED_INVITATION_HINT}</span>
                    )}
                  </ToneBadge>
                </span>
              )}
            </div>
            {(subtitle || subtitleReference) && (
              <div className={styles.sub}>
                <ReferenceTag reference={subtitleReference} />
                {subtitleReference && subtitle && ' · '}
                {subtitle && <span>{subtitle}</span>}
              </div>
            )}
            {/* En su línea: junto al nombre ensancharía la tabla y taparía las acciones */}
            <div className={styles.linkBadges}>
              <AnonymizedBadge participant={p} />
              {p.anonimizado && <ReferenceTag reference={p.referencia} />}
              <RevokedLinkBadge participant={p} />
            </div>
            {showMobileLine && (
              <div className={styles.mobileLine}>
                {canInvite && (
                  <ManualInvitationButton
                    participant={p}
                    onClick={actions.onInviteManually}
                    unavailableReason={actions.unavailableReason}
                    labeled
                  />
                )}
                {missingContactBadge}
                {p.invitacion_manual && (
                  <ToneBadge
                    size="sm"
                    icon={Hand}
                    title={describeManualInvitation(p.invitacion_manual)}
                  >
                    Marcada como enviada a mano
                  </ToneBadge>
                )}
              </div>
            )}
          </div>
        </div>
      </TableCell>
      <TableCell>
        {p.anonimizado && !p.telefono && !p.correo ? (
          <span className={styles.muted}>
            <span aria-hidden="true">—</span>
            <span className={styles.srOnly}>Contacto retirado</span>
          </span>
        ) : (
          <div className={styles.stack}>
            {p.telefono ? (
              <span className={styles.mono}>{p.telefono}</span>
            ) : (
              <span className={styles.muted}>Sin teléfono</span>
            )}
            <span className={styles.sub}>{p.correo || 'Sin correo'}</span>
            {!isMobile && missingContactBadge}
          </div>
        )}
      </TableCell>
      <TableCell className={styles.passes}>
        <div
          className={styles.passesNumbers}
          title={`${confirmed} de ${p.pases_asignados} pases extra confirmados`}
        >
          {confirmed} / <span className={styles.passesTotal}>{p.pases_asignados}</span>
        </div>
      </TableCell>
      <TableCell className={styles.tableNumber}>
        {p.mesa ? (
          <span title={p.mesa.nombre ? `Mesa ${p.mesa.numero} · ${p.mesa.nombre}` : undefined}>
            <span className={styles.srOnly}>Mesa </span>
            {p.mesa.numero}
          </span>
        ) : (
          <span className={styles.muted} title="Sin mesa asignada">
            <span aria-hidden="true">—</span>
            <span className={styles.srOnly}>Sin mesa</span>
          </span>
        )}
      </TableCell>
      <TableCell>
        <div className={styles.stack}>
          <ParticipantStatusBadge status={p.estado} />
          {p.respondido_en && <span className={styles.sub}>{formatDateTime(p.respondido_en)}</span>}
        </div>
      </TableCell>
      <TableCell>
        <ParticipantDeliveries
          participant={isMobile ? { ...p, invitacion_manual: null } : p}
          {...actions}
          canInviteManually={actions.canInviteManually && !isMobile}
        />
      </TableCell>
      <TableCell className={styles.actionsCell}>
        <ParticipantRowActions participant={p} {...actions} />
      </TableCell>
    </TableRow>
  )
}
