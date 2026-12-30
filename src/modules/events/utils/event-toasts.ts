import { toast } from 'sonner'

import { getErrorMessage } from '@/shared/api-client'

import { isEventNotFound } from './event-errors'

/** Otra persona actuó antes: qué pasó, según el backend, y que la pantalla ya está al día. */
export const toastOutdatedEvent = (error: unknown, nothingDone = 'No se guardó nada.') =>
  toast.warning(getErrorMessage(error), {
    description: isEventNotFound(error)
      ? `${nothingDone} Puede que otra persona te haya quitado el acceso o lo haya eliminado.`
      : `${nothingDone} Actualizamos el quinceaños: revisa cómo quedó.`,
  })
