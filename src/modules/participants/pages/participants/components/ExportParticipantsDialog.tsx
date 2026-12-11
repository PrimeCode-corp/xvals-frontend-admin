import { zodResolver } from '@hookform/resolvers/zod'
import { Download, FileSpreadsheet, RotateCw } from 'lucide-react'
import { useId } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'

import { getErrorMessage } from '@/shared/api-client'
import { Callout } from '@/shared/components/callout'
import { Button } from '@/shared/components/ui/button'
import { Checkbox } from '@/shared/components/ui/checkbox'
import { Dialog, DialogClose, DialogContent, DialogFooter } from '@/shared/components/ui/dialog'
import { RadioGroup, RadioGroupItem } from '@/shared/components/ui/radio-group'
import { Spinner } from '@/shared/components/ui/spinner'

import { EXTRA_PASSES_COLUMN_KEY } from '../../../constants/participants.export'
import { PARTICIPANT_STATUS } from '../../../constants/participants.status'
import { useExportColumns } from '../../../hooks/useExportColumns'
import { useExportParticipants } from '../../../hooks/useExportParticipants'
import { selectFilter, useParticipantsFiltersStore } from '../../../stores/participants.store'
import {
  type ExportColumn,
  type ExportFormValues,
  exportFormSchema,
  exportScopeSchema,
  type Participant,
} from '../../../types/participants.schemas'
import { groupExportColumns } from '../../../utils/export-columns'
import { filterParticipants, type IParticipantsSummary } from '../../../utils/participants-stats'
import { participantsStyles as styles } from '../participants.styles'
import { DialogHeading } from './DialogHeading'

interface IExportParticipantsDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  participants: Participant[]
  /** Participantes por estado, como en las pestañas de la tabla. */
  counts: IParticipantsSummary['counts']
}

/**
 * Exporta a Excel los participantes de la pestaña de estado activa en la tabla (la búsqueda y
 * "Datos incompletos" no influyen), con las columnas que se elijan entre las que ofrece el backend.
 */
export function ExportParticipantsDialog({
  open,
  onOpenChange,
  participants,
  counts,
}: IExportParticipantsDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={styles.dialogWide}>
        <DialogHeading
          icon={FileSpreadsheet}
          title="Exportar Excel"
          description="Elige a quiénes exportar y qué datos incluir."
        />
        {/* Se desmonta al cerrar: cada vez arranca con las columnas preseleccionadas */}
        <ExportContent
          participants={participants}
          counts={counts}
          onExported={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  )
}

interface IExportContentProps extends Pick<
  IExportParticipantsDialogProps,
  'participants' | 'counts'
> {
  onExported: () => void
}

function ExportContent(props: IExportContentProps) {
  const catalog = useExportColumns()

  if (catalog.data) {
    return <ExportForm {...props} columns={catalog.data} refreshing={catalog.isFetching} />
  }
  if (catalog.isError) {
    return (
      <>
        <Callout tone="warning" title="No se pudieron cargar las columnas">
          {getErrorMessage(catalog.error)}
        </Callout>
        <DialogFooter className={styles.dialogFooter}>
          <DialogClose render={<Button type="button" variant="outline" />}>Cancelar</DialogClose>
          <Button type="button" onClick={() => void catalog.refetch()}>
            <RotateCw /> Reintentar
          </Button>
        </DialogFooter>
      </>
    )
  }
  return (
    <p className={styles.exportStatus} role="status">
      <Spinner /> Cargando las columnas…
    </p>
  )
}

interface IExportFormProps extends IExportContentProps {
  columns: ExportColumn[]
  /** El catálogo se está volviendo a pedir (el backend rechazó alguna columna). */
  refreshing: boolean
}

function ExportForm({ columns, refreshing, participants, counts, onExported }: IExportFormProps) {
  const id = useId()
  const filter = useParticipantsFiltersStore(selectFilter)
  const status = filter === 'todos' ? undefined : filter
  const group = status ? PARTICIPANT_STATUS[status].group : 'los participantes'
  const total = counts[filter]
  const incomplete = filterParticipants(participants, filter, '', true).length
  const exportExcel = useExportParticipants()
  const { control, handleSubmit, setValue } = useForm<ExportFormValues>({
    resolver: zodResolver(exportFormSchema),
    defaultValues: {
      alcance: 'todos',
      columnas: columns.filter((c) => c.preseleccionada).map((c) => c.clave),
    },
  })
  const scope = useWatch({ control, name: 'alcance' })
  const checked = new Set(useWatch({ control, name: 'columnas' }))
  // Solo cuentan las que siguen en el catálogo: puede cambiar con el diálogo abierto
  const selected = columns.filter((c) => checked.has(c.clave))
  const groups = groupExportColumns(columns)

  // Por qué no se puede exportar todavía
  let blockedReason: string | null = null
  if (total === 0) {
    blockedReason = `No hay nadie entre ${group}. Elige otro estado en la tabla para exportar.`
  } else if (scope === 'incompletos' && incomplete === 0) {
    blockedReason = `Nadie entre ${group} tiene datos faltantes.`
  } else if (selected.length === 0) {
    blockedReason = 'Marca al menos una columna para poder exportar.'
  }

  // Con algo que impide exportar, manda ese motivo
  const includesBalance =
    blockedReason === null && selected.some((c) => c.clave === EXTRA_PASSES_COLUMN_KEY)

  const toggle = (targets: ExportColumn[], value: boolean) => {
    const keys = new Set(targets.map((c) => c.clave))
    setValue(
      'columnas',
      columns.filter((c) => (keys.has(c.clave) ? value : checked.has(c.clave))).map((c) => c.clave),
    )
  }

  const onSubmit = ({ alcance }: ExportFormValues) =>
    exportExcel.mutate(
      {
        columns: selected.map((c) => c.clave),
        onlyIncomplete: alcance === 'incompletos',
        status,
      },
      { onSuccess: onExported },
    )

  return (
    <form noValidate onSubmit={handleSubmit(onSubmit)}>
      <Controller
        control={control}
        name="alcance"
        render={({ field }) => (
          <RadioGroup
            aria-label="Participantes a exportar"
            className={styles.exportScopes}
            value={field.value}
            onValueChange={(value) => {
              const parsed = exportScopeSchema.safeParse(value)
              if (parsed.success) field.onChange(parsed.data)
            }}
          >
            <label className={styles.exportScope}>
              <RadioGroupItem value="todos" />
              <span>{`Todos ${group} (${total})`}</span>
            </label>
            <label className={styles.exportScope}>
              <RadioGroupItem value="incompletos" disabled={incomplete === 0} />
              <span>{`Solo con datos faltantes (${incomplete})`}</span>
            </label>
          </RadioGroup>
        )}
      />

      <div className={styles.exportSummary}>
        <span aria-live="polite">{`${selected.length} de ${columns.length} columnas`}</span>
        {groups.length > 1 && (
          <ToggleAllButton
            columns={columns}
            selected={selected}
            onToggle={toggle}
            label="todas las columnas"
          />
        )}
      </div>

      <div className={styles.exportGroups}>
        {groups.map(({ name, columns: groupColumns }, index) => (
          <div key={name} role="group" aria-labelledby={`${id}-${index}`}>
            <div className={styles.exportGroupHead}>
              <span id={`${id}-${index}`} className={styles.title}>
                {name}
              </span>
              <ToggleAllButton
                columns={groupColumns}
                selected={selected}
                onToggle={toggle}
                label={name}
              />
            </div>
            <div className={styles.exportColumns}>
              {groupColumns.map((column) => (
                <label key={column.clave} className={styles.exportColumn}>
                  <Checkbox
                    checked={checked.has(column.clave)}
                    onCheckedChange={(value) => toggle([column], value)}
                  />
                  {column.etiqueta}
                </label>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Siempre montado: así el lector de pantalla anuncia la línea cuando aparece */}
      <div aria-live="polite">
        {includesBalance && (
          <p className={styles.exportNote}>
            El archivo incluirá una hoja «Balance» con el total de pases por estado.
          </p>
        )}
      </div>

      {blockedReason && (
        <p id={`${id}-blocked`} role="status" className={styles.exportBlocked}>
          {blockedReason}
        </p>
      )}

      <DialogFooter className={styles.dialogFooter}>
        <DialogClose render={<Button type="button" variant="outline" />}>Cancelar</DialogClose>
        <Button
          type="submit"
          disabled={blockedReason !== null || exportExcel.isPending || refreshing}
          aria-describedby={blockedReason ? `${id}-blocked` : undefined}
        >
          {exportExcel.isPending ? <Spinner /> : <Download />}
          {exportExcel.isPending ? 'Generando…' : 'Exportar'}
        </Button>
      </DialogFooter>
    </form>
  )
}

interface IToggleAllButtonProps {
  columns: ExportColumn[]
  selected: ExportColumn[]
  onToggle: (columns: ExportColumn[], value: boolean) => void
  /** Sobre qué actúa, para lectores de pantalla (hay un botón por grupo). */
  label: string
}

/** Marca todas las columnas indicadas o, si ya lo están, las desmarca. */
function ToggleAllButton({ columns, selected, onToggle, label }: IToggleAllButtonProps) {
  const allChecked = columns.every((c) => selected.includes(c))
  const action = allChecked ? 'Desmarcar todo' : 'Marcar todo'
  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      aria-label={`${action}: ${label}`}
      onClick={() => onToggle(columns, !allChecked)}
    >
      {action}
    </Button>
  )
}
