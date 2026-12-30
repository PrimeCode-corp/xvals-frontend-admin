import { zodResolver } from '@hookform/resolvers/zod'
import { CircleAlert, TriangleAlert } from 'lucide-react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { toast } from 'sonner'

import { getErrorMessage } from '@/shared/api-client'
import { Callout } from '@/shared/components/callout'
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/shared/components/ui/alert-dialog'
import { Button } from '@/shared/components/ui/button'
import { RadioGroup, RadioGroupItem } from '@/shared/components/ui/radio-group'
import { Spinner } from '@/shared/components/ui/spinner'
import { quinceaneraFullName } from '@/shared/utils/event-info'

import { useUnlinkEvent } from '../../../hooks/useEventMutations'
import {
  type EventKeeper,
  eventKeeperSchema,
  type QuinceEvent,
  type UnlinkFormValues,
  unlinkFormSchema,
} from '../../../types/events.schemas'
import { eventsStyles as styles } from '../events.styles'

interface IUnlinkPeopleDialogProps {
  /** Con planner y anfitrión. */
  event: QuinceEvent
  onClose: () => void
}

const OTHER: Record<EventKeeper, EventKeeper> = { planner: 'anfitrion', anfitrion: 'planner' }
const ROLE_NAMES: Record<EventKeeper, string> = { planner: 'planner', anfitrion: 'anfitrión' }

/** Separa al planner y al anfitrión de un quinceaños: hay que elegir cuál de los dos lo conserva. */
export function UnlinkPeopleDialog({ event, onClose }: IUnlinkPeopleDialogProps) {
  const unlink = useUnlinkEvent()
  const { control, handleSubmit } = useForm<UnlinkFormValues>({
    resolver: zodResolver(unlinkFormSchema),
    // Sin elección previa: quitar a uno o al otro no es lo mismo
    defaultValues: { conserva: '' },
  })
  const keeper = eventKeeperSchema.safeParse(useWatch({ control, name: 'conserva' })).data

  const names: Record<EventKeeper, string> = {
    planner: event.planner?.name ?? 'el planner',
    anfitrion: event.anfitrion?.name ?? 'el anfitrión',
  }
  // Quien puede asignar a los dos puede volver a vincularlos
  const canUndo = event.permisos.asignar_planner && event.permisos.asignar_anfitrion

  const onSubmit = ({ conserva }: UnlinkFormValues) => {
    const kept = eventKeeperSchema.parse(conserva)
    unlink.mutate(
      { id: event.id, keeper: kept },
      {
        onSuccess: () => {
          toast.success(
            `${names[kept]} conserva el quinceaños de ${quinceaneraFullName(event.nombre_quinceanera)}.`,
            { description: `${names[OTHER[kept]]} ya no tiene acceso.` },
          )
          onClose()
        },
      },
    )
  }

  return (
    <AlertDialog open onOpenChange={(open) => !open && !unlink.isPending && onClose()}>
      <AlertDialogContent className={styles.dialog}>
        <AlertDialogHeader>
          <AlertDialogTitle>¿Quién conserva el quinceaños?</AlertDialogTitle>
          <AlertDialogDescription>
            {names.planner} y {names.anfitrion} dejarán de compartir el quinceaños de{' '}
            {quinceaneraFullName(event.nombre_quinceanera)}. Los invitados y sus respuestas no
            cambian.
          </AlertDialogDescription>
        </AlertDialogHeader>

        <form
          id="unlink-people"
          noValidate
          onSubmit={handleSubmit(onSubmit)}
          className={styles.dialogForm}
        >
          <Controller
            control={control}
            name="conserva"
            render={({ field }) => (
              <RadioGroup
                aria-label="Quién conserva el quinceaños"
                value={field.value}
                onValueChange={(value) => field.onChange(value)}
              >
                {eventKeeperSchema.options.map((option) => (
                  <label key={option} className={styles.option}>
                    <RadioGroupItem value={option} className={styles.optionRadio} />
                    <span className={styles.optionText}>
                      <span className={styles.optionTitle}>
                        {names[option]} ({ROLE_NAMES[option]})
                      </span>
                      <span className={styles.optionHint}>
                        {option === 'planner'
                          ? `${names.anfitrion} deja de ver el quinceaños y sus invitados.`
                          : `${names.planner} deja de ver el quinceaños y sus invitados. ${names.anfitrion} queda a cargo: además de lo que ya hacía, podrá editarlo y eliminarlo.`}
                      </span>
                    </span>
                  </label>
                ))}
              </RadioGroup>
            )}
          />

          {keeper && (
            <Callout
              tone="warning"
              icon={TriangleAlert}
              title={`${names[OTHER[keeper]]} perderá el acceso al confirmar`}
            >
              Su cuenta no se elimina.{' '}
              {canUndo
                ? 'Para volver a vincularlos, usa "Asignar responsables".'
                : 'No podrás deshacerlo: para volver a vincularlos hay que pedirlo a la administración.'}
            </Callout>
          )}

          {unlink.isError && (
            <Callout tone="danger" icon={CircleAlert} title={getErrorMessage(unlink.error)} />
          )}
        </form>

        <AlertDialogFooter>
          <AlertDialogCancel disabled={unlink.isPending}>Cancelar</AlertDialogCancel>
          <Button
            type="submit"
            form="unlink-people"
            variant="destructive"
            disabled={!keeper || unlink.isPending}
          >
            {unlink.isPending && <Spinner aria-hidden />}
            {keeper ? `Desvincular a ${names[OTHER[keeper]]}` : 'Desvincular'}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
