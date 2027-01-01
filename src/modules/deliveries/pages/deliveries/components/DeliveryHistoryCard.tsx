import { Copy, History, Inbox, Layers, Mail, MessageCircle, RefreshCw, Search } from 'lucide-react'
import { toast } from 'sonner'

import { useEventReference } from '@/modules/events'
import {
  DeliveryStatusBadge,
  emailErrorMessage,
  UNCERTAIN_EMAIL_MESSAGE,
} from '@/modules/participants'
import { EmptyState } from '@/shared/components/empty-state'
import { InitialsAvatar } from '@/shared/components/initials-avatar'
import { ReferenceTag } from '@/shared/components/reference-tag'
import { SegmentedControl } from '@/shared/components/segmented-control'
import { TablePagination } from '@/shared/components/table-pagination'
import { TableSkeletonRows } from '@/shared/components/table-skeleton-rows'
import { Button } from '@/shared/components/ui/button'
import { Card, CardDescription, CardHeader, CardTitle } from '@/shared/components/ui/card'
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/shared/components/ui/input-group'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/shared/components/ui/table'
import { copyToClipboard } from '@/shared/utils/clipboard'
import { formatShortDateTime } from '@/shared/utils/format-date'
import { paginate } from '@/shared/utils/paginate'

import { DELIVERIES_PAGE_SIZE, DELIVERY_CHANNELS } from '../../../constants/deliveries.constants'
import { useDeliveries } from '../../../hooks/useDeliveries'
import {
  selectChannel,
  selectPage,
  selectResult,
  selectSearch,
  selectSetChannel,
  selectSetPage,
  selectSetResult,
  selectSetSearch,
  useDeliveriesFiltersStore,
} from '../../../stores/deliveries.store'
import type { Delivery } from '../../../types/deliveries.schemas'
import { countByChannel, filterDeliveries } from '../../../utils/deliveries-filter'
import { deliveriesStyles as styles } from '../deliveries.styles'

const COLUMNS = 6

/** Auditoría de cada mensaje emitido, con filtros por canal y resultado. */
export function DeliveryHistoryCard() {
  const { data: deliveries = [], isPending, isFetching, refetch } = useDeliveries()

  const eventReference = useEventReference()
  const search = useDeliveriesFiltersStore(selectSearch)
  const channel = useDeliveriesFiltersStore(selectChannel)
  const result = useDeliveriesFiltersStore(selectResult)
  const page = useDeliveriesFiltersStore(selectPage)
  const setSearch = useDeliveriesFiltersStore(selectSetSearch)
  const setChannel = useDeliveriesFiltersStore(selectSetChannel)
  const setResult = useDeliveriesFiltersStore(selectSetResult)
  const setPage = useDeliveriesFiltersStore(selectSetPage)

  const channelCounts = countByChannel(deliveries)
  const failedTotal = deliveries.filter((d) => d.estado === 'fallido').length
  const pagination = paginate(
    filterDeliveries(deliveries, channel, result, search, eventReference),
    page,
    DELIVERIES_PAGE_SIZE,
  )

  return (
    <Card className={styles.historyCard}>
      <CardHeader className={styles.historyHeader}>
        <CardTitle className={styles.cardTitle}>
          <History /> Historial de envíos
        </CardTitle>
        <CardDescription>
          {deliveries.length} registros · {failedTotal} fallidos
        </CardDescription>
      </CardHeader>

      <div className={styles.toolbar}>
        <InputGroup className={styles.search}>
          <InputGroupAddon>
            <Search />
          </InputGroupAddon>
          <InputGroupInput
            type="search"
            placeholder={
              deliveries.some((d) => d.invitado_referencia)
                ? 'Buscar destinatario, destino o referencia'
                : 'Buscar destinatario o destino'
            }
            aria-label="Buscar envíos"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </InputGroup>
        <SegmentedControl
          ariaLabel="Filtrar por canal"
          value={channel}
          onChange={setChannel}
          options={[
            { value: 'todos', label: 'Todos', icon: Layers, count: channelCounts.todos },
            {
              value: 'whatsapp',
              label: 'WhatsApp',
              icon: MessageCircle,
              count: channelCounts.whatsapp,
            },
            { value: 'correo', label: 'Correo', icon: Mail, count: channelCounts.correo },
          ]}
        />
        <SegmentedControl
          ariaLabel="Filtrar por resultado"
          value={result}
          onChange={setResult}
          options={[
            { value: 'todos', label: 'Todos' },
            { value: 'exitoso', label: 'Exitosos' },
            { value: 'fallido', label: 'Fallidos' },
          ]}
        />
        <div className={styles.toolbarEnd}>
          <Button variant="outline" size="sm" onClick={() => void refetch()} disabled={isFetching}>
            <RefreshCw className={isFetching ? styles.spin : undefined} /> Actualizar
          </Button>
        </div>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Destinatario</TableHead>
            <TableHead>Canal</TableHead>
            <TableHead>Estado</TableHead>
            <TableHead>ID del proveedor</TableHead>
            <TableHead>Fecha</TableHead>
            <TableHead>Detalle</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {isPending ? (
            <TableSkeletonRows rows={6} cols={COLUMNS} />
          ) : pagination.items.length === 0 ? (
            <TableRow>
              <TableCell colSpan={COLUMNS} className={styles.emptyCell}>
                <EmptyState
                  icon={Inbox}
                  title={deliveries.length === 0 ? 'Todavía no hay envíos' : 'Sin resultados'}
                  description={
                    deliveries.length === 0
                      ? 'Envía una invitación desde Participantes o lanza un envío masivo.'
                      : 'Ningún envío coincide con los filtros.'
                  }
                />
              </TableCell>
            </TableRow>
          ) : (
            pagination.items.map((delivery) => (
              <DeliveryRow key={delivery.id} delivery={delivery} />
            ))
          )}
        </TableBody>
      </Table>

      <TablePagination
        page={pagination.page}
        pageCount={pagination.pageCount}
        total={pagination.total}
        pageSize={DELIVERIES_PAGE_SIZE}
        onPageChange={setPage}
        itemLabel="envíos"
      />
    </Card>
  )
}

function DeliveryRow({ delivery: d }: { delivery: Delivery }) {
  const channel = DELIVERY_CHANNELS[d.canal]
  const Icon = channel.icon

  const copyId = async (id: string) => {
    if (await copyToClipboard(id)) toast.info('ID del proveedor copiado')
  }

  // El detalle de un correo es el texto del proveedor: se explica por su código
  const error =
    d.canal === 'correo' && d.estado === 'fallido'
      ? emailErrorMessage(d.error_codigo)
      : d.error_detalle

  return (
    <TableRow>
      <TableCell>
        <div className={styles.person}>
          <InitialsAvatar name={d.invitado_nombre || '?'} />
          <div className={styles.personText}>
            <div className={styles.recipient}>
              <span className={styles.title}>{d.invitado_nombre || 'Invitado'}</span>
              <ReferenceTag reference={d.invitado_referencia} />
            </div>
            <div className={styles.sub}>{d.destino}</div>
          </div>
        </div>
      </TableCell>
      <TableCell>
        <span className={styles.channelLine}>
          <Icon className={d.canal === 'whatsapp' ? styles.whatsappIcon : styles.emailIcon} />
          {channel.label}
        </span>
      </TableCell>
      <TableCell>
        <DeliveryStatusBadge status={d.estado} uncertain={d.dudoso} />
      </TableCell>
      <TableCell>
        {d.proveedor_id ? (
          <span className={styles.providerId}>
            <code className={styles.providerCode} title={d.proveedor_id}>
              {d.proveedor_id}
            </code>
            <Button
              variant="ghost"
              size="icon-xs"
              className={styles.copyButton}
              onClick={() => void copyId(d.proveedor_id ?? '')}
              title="Copiar ID"
              aria-label="Copiar ID"
            >
              <Copy />
            </Button>
          </span>
        ) : (
          <span className={styles.muted}>—</span>
        )}
      </TableCell>
      <TableCell>{formatShortDateTime(d.enviado_en || d.creado_en)}</TableCell>
      <TableCell>
        {d.dudoso ? (
          <span className={styles.errorText} title={UNCERTAIN_EMAIL_MESSAGE} data-tone="warning">
            {UNCERTAIN_EMAIL_MESSAGE}
          </span>
        ) : error ? (
          <span className={styles.errorText} title={error}>
            {d.error_codigo ? `[${d.error_codigo}] ` : ''}
            {error}
          </span>
        ) : (
          <span className={styles.muted}>Aceptado por el proveedor</span>
        )}
      </TableCell>
    </TableRow>
  )
}
