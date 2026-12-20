import { zodResolver } from '@hookform/resolvers/zod'
import { CircleAlert, Save } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'

import { getErrorMessage, getNestedFieldErrors } from '@/shared/api-client'
import { Callout } from '@/shared/components/callout'
import { Button } from '@/shared/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/shared/components/ui/dialog'
import { Field, FieldError, FieldGroup, FieldLabel } from '@/shared/components/ui/field'
import { Input } from '@/shared/components/ui/input'
import { Spinner } from '@/shared/components/ui/spinner'

import { useCreateTable, useUpdateTable } from '../../../hooks/useTableMutations'
import {
  DEFAULT_TABLE_CAPACITY,
  MAX_TABLE_CAPACITY,
  MAX_TABLE_NAME_LENGTH,
  MAX_TABLE_NUMBER,
  type SeatingTable,
  type TableFormValues,
  tableFormSchema,
} from '../../../types/seating.schemas'
import { seatingStyles as styles } from '../seating.styles'

const FIELDS = ['numero', 'nombre', 'capacidad'] as const

/** Qué mesa edita el formulario; `null` en `table` es una mesa nueva. */
export interface ITableFormTarget {
  table: SeatingTable | null
  /** Número sugerido para una mesa nueva (el siguiente al mayor). */
  suggestedNumber: number
}

interface ITableFormDialogProps {
  target: ITableFormTarget | null
  onClose: () => void
}

const toValues = ({ table, suggestedNumber }: ITableFormTarget): TableFormValues => ({
  numero: table?.numero ?? suggestedNumber,
  nombre: table?.nombre ?? '',
  capacidad: table?.capacidad ?? DEFAULT_TABLE_CAPACITY,
})

/** Alta y edición de una mesa. Se monta un formulario por apertura. */
export function TableFormDialog({ target, onClose }: ITableFormDialogProps) {
  return (
    <Dialog open={target !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        {target && <TableForm key={target.table?.id ?? 'new'} target={target} onDone={onClose} />}
      </DialogContent>
    </Dialog>
  )
}

interface ITableFormProps {
  target: ITableFormTarget
  onDone: () => void
}

/** Número, nombre opcional y capacidad (asientos). */
function TableForm({ target, onDone }: ITableFormProps) {
  const create = useCreateTable()
  const update = useUpdateTable()
  // Error del servidor que no corresponde a un campo
  const [generalError, setGeneralError] = useState<string | null>(null)
  const editing = target.table
  const isPending = create.isPending || update.isPending

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<TableFormValues>({
    resolver: zodResolver(tableFormSchema),
    defaultValues: toValues(target),
  })

  const onError = (error: unknown) => {
    const fieldErrors = getNestedFieldErrors(error)
    let applied = false
    for (const field of FIELDS) {
      if (!fieldErrors[field]) continue
      setError(field, { message: fieldErrors[field] }, { shouldFocus: !applied })
      applied = true
    }
    if (!applied) setGeneralError(getErrorMessage(error))
  }

  const onSubmit = (values: TableFormValues) => {
    setGeneralError(null)
    if (editing) {
      update.mutate(
        { id: editing.id, changes: values },
        {
          onSuccess: (table) => {
            toast.success(`Mesa ${table.numero} actualizada.`)
            onDone()
          },
          onError,
        },
      )
    } else {
      create.mutate(values, {
        onSuccess: (table) => {
          toast.success(`Mesa ${table.numero} creada.`)
          onDone()
        },
        onError,
      })
    }
  }

  return (
    <form noValidate className={styles.dialogForm} onSubmit={handleSubmit(onSubmit)}>
      <DialogHeader>
        <DialogTitle>{editing ? `Editar mesa ${editing.numero}` : 'Nueva mesa'}</DialogTitle>
        <DialogDescription>
          La capacidad son los asientos de la mesa. Cada invitado ocupa uno; sus pases extra no
          cuentan.
        </DialogDescription>
      </DialogHeader>

      {generalError && <Callout tone="danger" icon={CircleAlert} title={generalError} />}

      <FieldGroup>
        <div className={styles.formRow}>
          <Field data-invalid={!!errors.numero}>
            <FieldLabel htmlFor="table-numero">Número de mesa</FieldLabel>
            <Input
              id="table-numero"
              type="number"
              inputMode="numeric"
              min={1}
              max={MAX_TABLE_NUMBER}
              step={1}
              autoFocus
              aria-invalid={!!errors.numero}
              {...register('numero', { valueAsNumber: true })}
            />
            <FieldError errors={[errors.numero]} />
          </Field>
          <Field data-invalid={!!errors.capacidad}>
            <FieldLabel htmlFor="table-capacidad">Capacidad (asientos)</FieldLabel>
            <Input
              id="table-capacidad"
              type="number"
              inputMode="numeric"
              min={1}
              max={MAX_TABLE_CAPACITY}
              step={1}
              aria-invalid={!!errors.capacidad}
              {...register('capacidad', { valueAsNumber: true })}
            />
            <FieldError errors={[errors.capacidad]} />
          </Field>
        </div>
        <Field data-invalid={!!errors.nombre}>
          <FieldLabel htmlFor="table-nombre">Nombre (opcional)</FieldLabel>
          <Input
            id="table-nombre"
            maxLength={MAX_TABLE_NAME_LENGTH}
            placeholder="Familia, amigos del colegio…"
            aria-invalid={!!errors.nombre}
            {...register('nombre')}
          />
          <FieldError errors={[errors.nombre]} />
        </Field>
      </FieldGroup>

      <DialogFooter>
        <DialogClose render={<Button variant="outline" disabled={isPending} />}>
          Cancelar
        </DialogClose>
        <Button type="submit" disabled={isPending}>
          {isPending ? <Spinner aria-hidden /> : <Save />}
          {editing ? 'Guardar cambios' : 'Crear mesa'}
        </Button>
      </DialogFooter>
    </form>
  )
}
