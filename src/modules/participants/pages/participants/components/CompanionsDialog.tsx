import { zodResolver } from '@hookform/resolvers/zod'
import {
  CircleAlert,
  CircleCheck,
  DoorOpen,
  RefreshCw,
  TriangleAlert,
  Users,
  X,
} from 'lucide-react'
import { useState } from 'react'
import { type SubmitHandler, useFieldArray, useForm, useWatch } from 'react-hook-form'
import { toast } from 'sonner'

import { useParticipantFields } from '@/modules/settings'
import { getErrorMessage } from '@/shared/api-client'
import { Callout } from '@/shared/components/callout'
import { ToneBadge } from '@/shared/components/tone-badge'
import { Button } from '@/shared/components/ui/button'
import { Dialog, DialogClose, DialogContent, DialogFooter } from '@/shared/components/ui/dialog'
import { Field, FieldError, FieldLabel } from '@/shared/components/ui/field'
import { Input } from '@/shared/components/ui/input'
import { Spinner } from '@/shared/components/ui/spinner'
import { countLabel } from '@/shared/utils/count-label'

import { useSaveCompanions } from '../../../hooks/useSaveCompanions'
import {
  getBirthDateRange,
  getCompanionsFormSchema,
  type ICompanionsFormValues,
} from '../../../types/companions.schemas'
import type { Participant } from '../../../types/participants.schemas'
import {
  buildCompanionsRequest,
  companionErrors,
  emptyRow,
  hasUnsplitName,
  isBlankRow,
  mergeRows,
  outdatedMessage,
  repeatedDnis,
  savedCompanions,
  toRows,
} from '../../../utils/companions'
import { participantsStyles as styles } from '../participants.styles'
import { DialogHeading } from './DialogHeading'

interface ICompanionsDialogProps {
  /** El de la lista, siempre actualizado. */
  participant: Participant | null
  onClose: () => void
}

/** Datos de los acompañantes de un invitado: un bloque por pase extra, sin nada obligatorio. */
export function CompanionsDialog({ participant, onClose }: ICompanionsDialogProps) {
  return (
    <Dialog open={participant !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className={styles.dialogWide}>
        {participant && (
          <CompanionsForm key={participant.id} participant={participant} onDone={onClose} />
        )}
      </DialogContent>
    </Dialog>
  )
}

interface ICompanionsFormProps {
  participant: Participant
  onDone: () => void
}

function CompanionsForm({ participant, onDone }: ICompanionsFormProps) {
  const save = useSaveCompanions()
  const dniActive = useParticipantFields().dni.active
  const birthDate = getBirthDateRange()
  // Con lo que se compara lo escrito: no cambia aunque la lista se refresque mientras se edita
  const [saved, setSaved] = useState(() => savedCompanions(participant))
  const [outdated, setOutdated] = useState<string | null>(null)
  const capacity = participant.pases_asignados

  const {
    control,
    register,
    handleSubmit,
    setError,
    getValues,
    reset,
    formState: { errors },
  } = useForm<ICompanionsFormValues>({
    resolver: zodResolver(getCompanionsFormSchema(saved, dniActive)),
    defaultValues: { rows: toRows(saved, capacity) },
  })
  const { fields, update, remove } = useFieldArray({ control, name: 'rows' })
  const rows = useWatch({ control, name: 'rows' })

  const removed = saved.filter((pass) => !rows.some((row) => row.companionId === pass.id))
  const filledCount = rows.filter((row) => row.companionId !== null || !isBlankRow(row)).length
  const repeated = dniActive ? repeatedDnis(rows, participant.dni) : []

  // Si caben, su bloque queda libre para otra persona
  const clearRow = (index: number) =>
    fields.length > capacity ? remove(index) : update(index, emptyRow())

  const refresh = () => {
    const latest = savedCompanions(participant)
    reset({ rows: mergeRows(getValues('rows'), saved, latest, capacity) })
    setSaved(latest)
    setOutdated(null)
  }

  const onSubmit: SubmitHandler<ICompanionsFormValues> = async (values) => {
    const { payload, rowIndexes, hasChanges } = buildCompanionsRequest(values.rows, saved)
    if (!hasChanges) {
      onDone()
      return
    }
    try {
      await save.mutateAsync({ id: participant.id, companions: payload })
      onDone()
    } catch (error) {
      const message = outdatedMessage(error)
      if (message) {
        setOutdated(message)
        return
      }
      const fieldErrors = companionErrors(error, rowIndexes)
      if (fieldErrors.length === 0) toast.error(getErrorMessage(error))
      let shouldFocus = true
      for (const { rowIndex, field, message: text } of fieldErrors) {
        if (field && (field !== 'dni' || dniActive)) {
          setError(`rows.${rowIndex}.${field}`, { message: text }, { shouldFocus })
          shouldFocus = false
        } else {
          toast.error(`Acompañante ${rowIndex + 1}: ${text}`)
        }
      }
    }
  }

  return (
    <>
      <DialogHeading icon={Users} title="Acompañantes" description={participant.nombre_visible} />
      <form noValidate onSubmit={(event) => void handleSubmit(onSubmit)(event)}>
        <div className={styles.companions}>
          <div className={styles.companionsScroll}>
            <p className={styles.companionsIntro}>
              Tiene {countLabel(capacity, 'pase extra', 'pases extra')}: uno por acompañante. Todos
              los datos son opcionales. La cantidad de pases se cambia en "Editar datos".
            </p>

            {filledCount > capacity && (
              <Callout
                tone="warning"
                icon={TriangleAlert}
                title={`Hay ${countLabel(filledCount, 'acompañante', 'acompañantes')} y ${countLabel(capacity, 'pase extra', 'pases extra')}`}
              >
                Puedes corregir sus datos o quitar a los que sobran. Para añadir a alguien más,
                primero dale más pases en "Editar datos".
              </Callout>
            )}

            <ul className={styles.companionList} aria-label="Acompañantes">
              {fields.map((item, index) => {
                const pass = saved.find(({ id }) => id === item.companionId)
                const rowErrors = errors.rows?.[index]
                const id = (field: string) => `companion_${index}_${field}`
                const title = `Acompañante ${index + 1}`
                const canRemove = pass ? !pass.ingreso_en : fields.length > capacity
                return (
                  <li key={item.id} className={styles.companion}>
                    <fieldset className={styles.companionFields} aria-label={title}>
                      <div className={styles.companionHead}>
                        <span className={styles.title}>{title}</span>
                        {pass?.ingreso_en && (
                          <ToneBadge tone="success" size="sm" icon={DoorOpen}>
                            Pase con ingreso
                          </ToneBadge>
                        )}
                        {canRemove && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className={styles.companionRemove}
                            aria-label={`Quitar al acompañante ${index + 1}`}
                            onClick={() => clearRow(index)}
                          >
                            <X /> Quitar
                          </Button>
                        )}
                      </div>

                      {pass?.ingreso_en && (
                        <p className={styles.companionNote}>
                          Este pase tiene un ingreso registrado y no se puede quitar. En la puerta
                          se anota cuántos acompañantes entran, no quiénes: puede que haya entrado
                          otra persona del grupo. Sus datos sí se pueden corregir.
                        </p>
                      )}
                      {pass && hasUnsplitName(pass) && (
                        <p className={styles.companionNote}>
                          Registrado como <strong>{pass.nombre_completo}</strong>. Si escribes sus
                          nombres o apellidos, reemplazarán a ese nombre.
                        </p>
                      )}

                      <div className={styles.formGrid}>
                        <Field data-invalid={!!rowErrors?.nombres}>
                          <FieldLabel htmlFor={id('nombres')}>Nombres</FieldLabel>
                          <Input
                            id={id('nombres')}
                            autoComplete="off"
                            aria-invalid={!!rowErrors?.nombres}
                            {...register(`rows.${index}.nombres`)}
                          />
                          <FieldError errors={[rowErrors?.nombres]} />
                        </Field>
                        <Field data-invalid={!!rowErrors?.apellidos}>
                          <FieldLabel htmlFor={id('apellidos')}>Apellidos</FieldLabel>
                          <Input
                            id={id('apellidos')}
                            autoComplete="off"
                            aria-invalid={!!rowErrors?.apellidos}
                            {...register(`rows.${index}.apellidos`)}
                          />
                          <FieldError errors={[rowErrors?.apellidos]} />
                        </Field>
                        {dniActive && (
                          <Field data-invalid={!!rowErrors?.dni}>
                            <FieldLabel htmlFor={id('dni')}>DNI</FieldLabel>
                            <Input
                              id={id('dni')}
                              inputMode="numeric"
                              autoComplete="off"
                              aria-invalid={!!rowErrors?.dni}
                              {...register(`rows.${index}.dni`)}
                            />
                            <FieldError errors={[rowErrors?.dni]} />
                          </Field>
                        )}
                        <Field data-invalid={!!rowErrors?.fecha_nacimiento}>
                          <FieldLabel htmlFor={id('fecha')}>Nacimiento</FieldLabel>
                          <Input
                            id={id('fecha')}
                            type="date"
                            min={birthDate.min}
                            max={birthDate.max}
                            aria-invalid={!!rowErrors?.fecha_nacimiento}
                            {...register(`rows.${index}.fecha_nacimiento`)}
                          />
                          <FieldError errors={[rowErrors?.fecha_nacimiento]} />
                        </Field>
                      </div>
                    </fieldset>
                  </li>
                )
              })}
            </ul>
          </div>

          {/* Fuera del desplazamiento: se ven aunque se esté editando otro bloque */}

          {repeated.length > 0 && (
            <Callout tone="warning" icon={TriangleAlert} title="DNI repetido en el grupo">
              {repeated.join(', ')}. Puedes guardarlo igual; revisa si es un error.
            </Callout>
          )}
          {removed.length > 0 && (
            <Callout tone="warning" icon={TriangleAlert} title="Al guardar se quitará a:">
              {removed.map((pass) => pass.nombre_completo || `Pase ${pass.numero}`).join(', ')}
            </Callout>
          )}
          {outdated && (
            <Callout tone="danger" icon={CircleAlert} title={outdated}>
              No se guardó nada. Actualiza la lista y revisa: lo que escribiste se conserva.
              <div className={styles.companionRefresh}>
                <Button type="button" variant="outline" size="sm" onClick={refresh}>
                  <RefreshCw /> Actualizar la lista
                </Button>
              </div>
            </Callout>
          )}
        </div>

        <DialogFooter className={styles.dialogFooter}>
          <DialogClose render={<Button type="button" variant="outline" />}>Cancelar</DialogClose>
          <Button type="submit" disabled={save.isPending || outdated !== null}>
            {save.isPending ? <Spinner /> : <CircleCheck />} Guardar acompañantes
          </Button>
        </DialogFooter>
      </form>
    </>
  )
}
