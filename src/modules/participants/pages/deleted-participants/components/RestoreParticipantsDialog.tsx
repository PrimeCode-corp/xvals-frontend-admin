import { Armchair, CircleAlert, CircleCheck, CirclePause, MailX, RotateCcw } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { toast } from 'sonner'

import { getErrorMessage, getErrorStatus } from '@/shared/api-client'
import { Callout } from '@/shared/components/callout'
import { Button } from '@/shared/components/ui/button'
import { Checkbox } from '@/shared/components/ui/checkbox'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/shared/components/ui/dialog'
import { Spinner } from '@/shared/components/ui/spinner'
import { countLabel } from '@/shared/utils/count-label'

import { isAccessLost, useRestoreParticipants } from '../../../hooks/useDeletedParticipants'
import {
  type CancellationNotice,
  type DeletedParticipant,
  POSSIBLE_DUPLICATE,
  type RestoreResult,
} from '../../../types/deleted-participants.schemas'
import { mergeRestoreResults, wasToldCancelled } from '../../../utils/deleted-participants'
import { deletedParticipantsStyles as styles } from '../deleted-participants.styles'

const guests = (count: number) => countLabel(count, 'invitado', 'invitados')

const MATCH_LABEL = {
  datos: 'mismo nombre, correo y celular',
  documento: 'mismo documento',
} as const

/** Qué correo le llegaría de un envío sin terminar. */
const PENDING_EMAIL_LABEL: Partial<Record<string, string>> = {
  invitacion: 'la invitación',
  pedir_datos: 'el pedido de datos faltantes',
  avisar_datos: 'el aviso de datos actualizados',
}

interface INamed {
  id: number
  name: string
}

const NameList = ({ items }: { items: INamed[] }) => (
  <ul className={styles.names}>
    {items.map(({ id, name }) => (
      <li key={id}>{name}</li>
    ))}
  </ul>
)

/** Los que creen que ya no están invitados; al que quizá no le llegó, se le marca. */
const toldCancelled = (
  list: { id: number; aviso_cancelacion: CancellationNotice }[],
  nameOf: (id: number) => string,
): INamed[] =>
  list
    .filter((p) => wasToldCancelled(p.aviso_cancelacion))
    .map((p) => ({
      id: p.id,
      name: `${nameOf(p.id)}${p.aviso_cancelacion === 'dudoso' ? ' (no se sabe si le llegó)' : ''}`,
    }))

interface IRestoreParticipantsDialogProps {
  /** Como estaban al abrirlo: al restaurarlos salen de la lista. */
  participants: DeletedParticipant[]
  /** Donde se continúan los envíos sin terminar. */
  deliveriesHref: string
  onClose: () => void
}

/** Confirma, restaura y dice cómo quedó cada uno. Los posibles duplicados se confirman aparte. */
export function RestoreParticipantsDialog({
  participants,
  deliveriesHref,
  onClose,
}: IRestoreParticipantsDialogProps) {
  const restore = useRestoreParticipants()
  const [result, setResult] = useState<RestoreResult | null>(null)
  const [marked, setMarked] = useState<ReadonlySet<number>>(new Set())

  const names = new Map(participants.map((p) => [p.id, p.nombre_visible]))
  const nameOf = (id: number) => names.get(id) ?? 'Sin nombre'
  const count = participants.length
  const isBusy = restore.isPending

  const send = (ids: number[], confirmDuplicate = false) =>
    restore.mutate(
      { ids, confirmDuplicate },
      {
        onSuccess: (next) => {
          setResult((previous) => mergeRestoreResults(previous, ids, next))
          setMarked(new Set())
        },
        onError: (error) => {
          if (!isAccessLost(error)) return
          toast.error(getErrorMessage(error))
          onClose()
        },
      },
    )

  const toggle = (id: number, checked: boolean) =>
    setMarked((previous) => {
      const next = new Set(previous)
      if (checked) next.add(id)
      else next.delete(id)
      return next
    })

  const errorNotice = restore.isError && (
    <Callout tone="danger" icon={CircleAlert} title={getErrorMessage(restore.error)}>
      {/* Sin respuesta no se sabe qué alcanzó a hacer */}
      {getErrorStatus(restore.error) == null &&
        'Puede que alguno sí haya vuelto. Puedes intentarlo otra vez: nadie se restaura dos veces.'}
    </Callout>
  )

  return (
    <Dialog open onOpenChange={(open) => !open && !isBusy && onClose()}>
      <DialogContent>
        {result ? (
          <RestoreOutcome
            result={result}
            nameOf={nameOf}
            deliveriesHref={deliveriesHref}
            marked={marked}
            onToggle={toggle}
            isBusy={isBusy}
            errorNotice={errorNotice}
            onConfirmDuplicates={() => send([...marked], true)}
            onClose={onClose}
          />
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>
                {count === 1
                  ? `¿Restaurar a ${nameOf(participants[0].id)}?`
                  : `¿Restaurar ${guests(count)}?`}
              </DialogTitle>
              <DialogDescription>
                {count === 1 ? 'Vuelve' : 'Vuelven'} a la lista con los datos, el estado, las
                respuestas, los pases y los acompañantes que {count === 1 ? 'tenía' : 'tenían'}.
              </DialogDescription>
            </DialogHeader>
            <div className={styles.dialogBody}>
              <ToldCancelledNotice items={toldCancelled(participants, nameOf)} />
              <ul className={styles.points}>
                <li>No se envía ningún correo.</li>
                <li>
                  {count === 1 ? 'Vuelve' : 'Vuelven'} sin mesa, aunque antes{' '}
                  {count === 1 ? 'tuviera' : 'tuvieran'} una.
                </li>
                <li>
                  Los enlaces de invitación vuelven a funcionar, salvo los cancelados, anulados o
                  vencidos
                  {participants.some((p) => p.anonimizado) &&
                    ', y los de quienes tienen los datos retirados'}
                  .
                </li>
              </ul>
              {errorNotice}
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={onClose} disabled={isBusy}>
                Cancelar
              </Button>
              <Button onClick={() => send(participants.map(({ id }) => id))} disabled={isBusy}>
                {isBusy ? <Spinner aria-hidden /> : <RotateCcw />}
                {count === 1 ? 'Restaurar' : `Restaurar ${count}`}
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}

function ToldCancelledNotice({ items }: { items: INamed[] }) {
  if (items.length === 0) return null
  return (
    <Callout
      tone="warning"
      icon={MailX}
      title={`A ${guests(items.length)} se le${items.length === 1 ? '' : 's'} avisó de la cancelación`}
    >
      {items.length === 1 ? 'Cree que ya no está invitado' : 'Creen que ya no están invitados'} y
      restaurar no le{items.length === 1 ? '' : 's'} avisa. Decide si le
      {items.length === 1 ? '' : 's'} envías otra vez la invitación.
      <NameList items={items} />
    </Callout>
  )
}

interface IRestoreOutcomeProps {
  result: RestoreResult
  nameOf: (id: number) => string
  deliveriesHref: string
  marked: ReadonlySet<number>
  onToggle: (id: number, checked: boolean) => void
  isBusy: boolean
  errorNotice: React.ReactNode
  onConfirmDuplicates: () => void
  onClose: () => void
}

/** Cuántos volvieron, qué hay que hacer con ellos y quiénes no, con su motivo. */
function RestoreOutcome({
  result: { restaurados: restored, no_restaurados: failed },
  nameOf,
  deliveriesHref,
  marked,
  onToggle,
  isBusy,
  errorNotice,
  onConfirmDuplicates,
  onClose,
}: IRestoreOutcomeProps) {
  const duplicates = failed.filter(({ motivo }) => motivo === POSSIBLE_DUPLICATE)
  const others = failed.filter(({ motivo }) => motivo !== POSSIBLE_DUPLICATE)
  const inPendingSends = restored
    .filter((p) => p.envios_pendientes.length > 0)
    .map((p) => ({
      id: p.id,
      name: `${nameOf(p.id)}: ${p.envios_pendientes
        .map((type) => PENDING_EMAIL_LABEL[type] ?? 'otro correo')
        .join(' y ')}`,
    }))
  const seated = restored
    .filter((p) => p.mesa_anterior !== null)
    .map((p) => ({ id: p.id, name: `${nameOf(p.id)}: tenía la mesa ${p.mesa_anterior}` }))

  return (
    <>
      <DialogHeader>
        <DialogTitle>
          {restored.length > 0
            ? `${restored.length === 1 ? 'Volvió' : 'Volvieron'} ${guests(restored.length)}`
            : 'No se restauró a nadie'}
        </DialogTitle>
        <DialogDescription>
          {failed.length > 0
            ? `${guests(failed.length)} no ${failed.length === 1 ? 'se restauró' : 'se restauraron'}: abajo está el motivo.`
            : 'Ya están en Participantes. No se envió ningún correo.'}
        </DialogDescription>
      </DialogHeader>

      <div className={styles.dialogBody}>
        <ToldCancelledNotice items={toldCancelled(restored, nameOf)} />

        {inPendingSends.length > 0 && (
          <Callout tone="warning" icon={CirclePause} title="Están en un envío sin terminar">
            Si alguien lo continúa, les llegará este correo:
            <NameList items={inPendingSends} />
            <div className={styles.calloutAction}>
              <Button
                variant="outline"
                size="sm"
                nativeButton={false}
                render={<Link to={deliveriesHref} />}
              >
                Ver envíos sin terminar
              </Button>
            </div>
          </Callout>
        )}

        {restored.length > 0 &&
          (seated.length > 0 ? (
            <Callout tone="info" icon={Armchair} title="Quedaron sin mesa">
              Vuelve a sentarlos desde Mesas.
              <NameList items={seated} />
              {seated.length < restored.length && 'De los demás no consta una mesa anterior.'}
            </Callout>
          ) : (
            <Callout tone="success" icon={CircleCheck} title="Quedaron sin mesa">
              No consta que tuvieran una antes.
            </Callout>
          ))}

        {duplicates.length > 0 && (
          <div className={styles.section}>
            <h3 className={styles.sectionTitle}>Posibles duplicados</h3>
            <p>
              Coinciden con alguien de la lista o entre ellos. Marca a quienes quieras restaurar de
              todos modos: quedarán repetidos, cada uno con su enlace.
            </p>
            {duplicates.map((p) => (
              <label key={p.id} className={styles.duplicate}>
                <Checkbox
                  aria-label={`Restaurar a ${nameOf(p.id)} de todos modos`}
                  checked={marked.has(p.id)}
                  disabled={isBusy}
                  onCheckedChange={(checked) => onToggle(p.id, checked)}
                />
                <span className={styles.duplicateText}>
                  <span className={styles.name}>{nameOf(p.id)}</span>
                  {p.duplicados.map((match) => (
                    <span key={`${match.id}-${match.coincide}`} className={styles.match}>
                      Coincide con {match.nombre.trim() || 'un invitado sin nombre'} (
                      {MATCH_LABEL[match.coincide]})
                    </span>
                  ))}
                </span>
              </label>
            ))}
          </div>
        )}

        {others.length > 0 && (
          <div className={styles.section}>
            <h3 className={styles.sectionTitle}>No se restauraron</h3>
            <NameList
              items={others.map((p) => ({ id: p.id, name: `${nameOf(p.id)}: ${p.error}` }))}
            />
          </div>
        )}
        {errorNotice}
      </div>

      <DialogFooter>
        <Button variant="outline" onClick={onClose} disabled={isBusy}>
          Cerrar
        </Button>
        {duplicates.length > 0 && (
          <Button onClick={onConfirmDuplicates} disabled={isBusy || marked.size === 0}>
            {isBusy ? <Spinner aria-hidden /> : <RotateCcw />}
            Restaurar de todos modos{marked.size > 0 && ` (${marked.size})`}
          </Button>
        )}
      </DialogFooter>
    </>
  )
}
