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

import { EVENT_ERROR_REASONS } from '../../constants/events.constants'
import { useUnlinkEvent } from '../../hooks/useEventMutations'
import {
  type EventKeeper,
  eventKeeperSchema,
  type QuinceEvent,
  type UnlinkFormValues,
  unlinkFormSchema,
} from '../../types/events.schemas'
import { hasEventReason, isOutdatedEventError } from '../../utils/event-errors'
import { toastOutdatedEvent } from '../../utils/event-toasts'
import { unlinkPeopleDialogStyles as styles } from './unlink-people-dialog.styles'

interface IUnlinkPeopleDialogProps {
  /** Con planner y anfitrión. */
  event: QuinceEvent
  onClose: () => void
}

const OTHER: Record<EventKeeper, EventKeeper> = { planner: 'anfitrion', anfitrion: 'planner' }
const ROLE_NAMES: Record<EventKeeper, string> = { planner: 'planner', anfitrion: 'anfitrión' }

/**
 * Separa al planner y al anfitrión de un quinceaños. Hay que elegir cuál de los dos lo conserva, salvo
 * que solo pueda ser el anfitrión (porque él lo pidió): entonces explica qué va a pasar.
 */
export function UnlinkPeopleDialog({ event, onClose }: IUnlinkPeopleDialogProps) {
  const unlink = useUnlinkEvent()
  const { control, handleSubmit } = useForm<UnlinkFormValues>({
    resolver: zodResolver(unlinkFormSchema),
    // Sin elección previa: quitar a uno o al otro no es lo mismo
    defaultValues: { conserva: '' },
  })
  const chosen = eventKeeperSchema.safeParse(useWatch({ control, name: 'conserva' })).data
  const canChoose = event.permisos.conservar_planner
  const keeper = canChoose ? chosen : 'anfitrion'

  const names: Record<EventKeeper, string> = {
    planner: event.planner?.name ?? 'el planner',
    anfitrion: event.anfitrion?.name ?? 'el anfitrión',
  }
  // Quien puede asignar a los dos puede volver a vincularlos
  const canUndo = event.permisos.asignar_planner && event.permisos.asignar_anfitrion

  // Con `await` y no con los callbacks de `mutate`: el planner que lo entrega sale del evento, este
  // diálogo se desmonta y esos callbacks ya no se llamarían
  const onSubmit = async () => {
    if (!keeper) return
    const kept = keeper
    try {
      await unlink.mutateAsync({ id: event.id, keeper: kept })
    } catch (error) {
      // También si el anfitrión lo pidió mientras tanto: cambia quién lo conserva, así que no se
      // reutiliza el diálogo abierto
      if (isOutdatedEventError(error)) {
        toastOutdatedEvent(error)
        onClose()
      }
      return
    }
    toast.success(
      `${names[kept]} conserva el quinceaños de ${quinceaneraFullName(event.nombre_quinceanera)}.`,
      { description: `${names[OTHER[kept]]} ya no tiene acceso.` },
    )
    onClose()
  }

  return (
    <AlertDialog open onOpenChange={(open) => !open && !unlink.isPending && onClose()}>
      <AlertDialogContent className={styles.dialog}>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {canChoose ? '¿Quién conserva el quinceaños?' : `¿Desvincular a ${names.planner}?`}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {names.planner} y {names.anfitrion} dejarán de compartir el quinceaños de{' '}
            {quinceaneraFullName(event.nombre_quinceanera)}. Los invitados y sus respuestas no
            cambian.
            {!canChoose &&
              ` ${names.anfitrion} lo conserva${event.solicitud_desvinculacion ? ' porque pidió la desvinculación' : ''}.`}
          </AlertDialogDescription>
        </AlertDialogHeader>

        <form
          id="unlink-people"
          noValidate
          onSubmit={(submitted) => void handleSubmit(onSubmit)(submitted)}
          className={styles.dialogForm}
        >
          {canChoose ? (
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
          ) : (
            <Callout
              tone="warning"
              icon={TriangleAlert}
              title={
                canUndo
                  ? `${names.planner} perderá el acceso al confirmar`
                  : 'Perderás el acceso al confirmar'
              }
            >
              {canUndo
                ? `Dejará de ver el quinceaños y sus invitados, y recupera un lugar de su cupo.`
                : `Dejarás de ver el quinceaños y sus invitados, y recuperas un lugar de tu cupo.`}{' '}
              {names.anfitrion} podrá editarlo, configurarlo y eliminarlo, pero no enviar correos a
              los invitados.{' '}
              {canUndo
                ? 'Para volver a vincularlos, usa "Asignar responsables".'
                : 'No podrás deshacerlo: para volver a vincularlos hay que pedirlo a la administración.'}
            </Callout>
          )}

          {canChoose && keeper && (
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
            <Callout tone="danger" icon={CircleAlert} title={getErrorMessage(unlink.error)}>
              {/* Sin poder elegir al planner, no le queda nada que hacer aquí */}
              {!canChoose &&
                !canUndo &&
                hasEventReason(unlink.error, EVENT_ERROR_REASONS.HOST_UNAVAILABLE) &&
                'Pide a la administración que lo resuelva.'}
            </Callout>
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
