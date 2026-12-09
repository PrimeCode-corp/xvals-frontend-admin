import { zodResolver } from '@hookform/resolvers/zod'
import { CircleAlert, CircleCheck, Mail, MessageCircle, Send, Sparkles } from 'lucide-react'
import { Controller, useForm } from 'react-hook-form'

import { formatFieldNames } from '@/modules/settings'
import { Callout } from '@/shared/components/callout'
import { Button } from '@/shared/components/ui/button'
import { Dialog, DialogClose, DialogContent, DialogFooter } from '@/shared/components/ui/dialog'
import { RadioGroup, RadioGroupItem } from '@/shared/components/ui/radio-group'
import { Spinner } from '@/shared/components/ui/spinner'

import { useRequestMissingData } from '../../../hooks/useRequestMissingData'
import {
  type RequestDataChannel,
  requestDataChannelSchema,
  type RequestMissingDataFormValues,
  requestMissingDataFormSchema,
  type RequestMissingDataResult,
} from '../../../types/participants.schemas'
import { participantsStyles as styles } from '../participants.styles'
import { DialogHeading } from './DialogHeading'

/** A quién se le piden los datos: ids concretos (selección o un participante) o todos. */
export interface IRequestMissingDataTarget {
  /** Sin ids: todos los participantes con datos faltantes. */
  ids?: number[]
  /** Cuántos participantes con datos faltantes abarca (para la confirmación). */
  count: number
}

const CHANNELS: { value: RequestDataChannel; label: string; hint: string; icon: typeof Mail }[] = [
  {
    value: 'auto',
    label: 'Automático (recomendado)',
    hint: 'Por correo si lo tiene; si no, por WhatsApp.',
    icon: Sparkles,
  },
  {
    value: 'correo',
    label: 'Solo correo',
    hint: 'Mensaje con la lista de lo que falta. Se omite a quien no tiene correo.',
    icon: Mail,
  },
  {
    value: 'whatsapp',
    label: 'Solo WhatsApp',
    hint: 'Se reenvía la invitación con el enlace para completar datos. Se omite a quien no tiene celular.',
    icon: MessageCircle,
  },
]

const DEFAULT_VALUES: RequestMissingDataFormValues = { canal: 'auto' }

interface IRequestMissingDataDialogProps {
  target: IRequestMissingDataTarget | null
  onClose: () => void
}

/**
 * Pide a los invitados que completen sus datos faltantes: les llega un enlace para verificar su
 * código y llenar lo que les falta. Confirma el canal y muestra el resumen del envío.
 */
export function RequestMissingDataDialog({ target, onClose }: IRequestMissingDataDialogProps) {
  const request = useRequestMissingData()

  const { control, handleSubmit, reset } = useForm<RequestMissingDataFormValues>({
    resolver: zodResolver(requestMissingDataFormSchema),
    defaultValues: DEFAULT_VALUES,
  })

  const close = () => {
    onClose()
    reset(DEFAULT_VALUES)
    request.reset()
  }

  const onSubmit = ({ canal }: RequestMissingDataFormValues) => {
    if (!target) return
    request.mutate(target.ids ? { invitado_ids: target.ids, canal } : { canal })
  }

  const count = target?.count ?? 0

  return (
    <Dialog open={target !== null} onOpenChange={(open) => !open && close()}>
      <DialogContent className={styles.dialogWide}>
        <DialogHeading
          icon={Send}
          title="Pedir datos faltantes"
          description={
            count === 1
              ? 'Se enviará un mensaje a 1 participante para que complete sus datos.'
              : `Se enviará un mensaje a ${count} participantes para que completen sus datos.`
          }
        />

        {request.data ? (
          <>
            <RequestSummary result={request.data} />
            <DialogFooter className={styles.dialogFooter}>
              <DialogClose render={<Button type="button" />}>Cerrar</DialogClose>
            </DialogFooter>
          </>
        ) : (
          <form noValidate onSubmit={handleSubmit(onSubmit)}>
            <Controller
              control={control}
              name="canal"
              render={({ field }) => (
                <RadioGroup
                  aria-label="Canal"
                  className={styles.requestChannels}
                  value={field.value}
                  onValueChange={(value) => {
                    const parsed = requestDataChannelSchema.safeParse(value)
                    if (parsed.success) field.onChange(parsed.data)
                  }}
                >
                  {CHANNELS.map(({ value, label, hint, icon: Icon }) => (
                    <label key={value} className={styles.requestChannel}>
                      <RadioGroupItem value={value} />
                      <Icon className={styles.requestChannelIcon} />
                      <span className={styles.requestChannelText}>
                        <span className={styles.title}>{label}</span>
                        <span className={styles.importHint}>{hint}</span>
                      </span>
                    </label>
                  ))}
                </RadioGroup>
              )}
            />
            <p className={styles.requestNote}>
              El invitado verifica su código y llena solo lo que le falta. Por WhatsApp el mensaje
              es la plantilla de invitación, pero su botón lleva a completar los datos.
            </p>
            <DialogFooter className={styles.dialogFooter}>
              <DialogClose render={<Button type="button" variant="outline" />}>
                Cancelar
              </DialogClose>
              <Button type="submit" disabled={request.isPending || count === 0}>
                {request.isPending ? <Spinner /> : <Send />}
                {request.isPending ? 'Enviando…' : 'Enviar'}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}

function RequestSummary({ result }: { result: RequestMissingDataResult }) {
  const failures = result.detalles?.filter((d) => d.resultado && !d.resultado.success) ?? []
  const skipped = result.omitidos_sin_contacto ?? 0

  return (
    <div className={styles.requestSummary}>
      <div className={styles.importStats} aria-label="Resumen del envío">
        <SummaryStat label="Enviados" value={result.enviados_exitosos} tone="success" />
        <SummaryStat
          label="Fallidos"
          value={result.fallidos}
          tone={result.fallidos ? 'danger' : undefined}
        />
        <SummaryStat label="Sin contacto" value={skipped} />
      </div>
      {result.total_procesados === 0 && (
        <Callout tone="info" icon={CircleCheck}>
          No había participantes con datos faltantes a quienes enviar.
        </Callout>
      )}
      {skipped > 0 && (
        <Callout tone="info" icon={CircleAlert}>
          {skipped === 1
            ? '1 participante se omitió por no tener el dato de contacto del canal.'
            : `${skipped} participantes se omitieron por no tener el dato de contacto del canal.`}
        </Callout>
      )}
      {result.omitidos_sin_responder > 0 && (
        <Callout tone="info" icon={CircleAlert}>
          {result.omitidos_sin_responder === 1
            ? '1 omitido (aún no responde).'
            : `${result.omitidos_sin_responder} omitidos (aún no responden).`}
        </Callout>
      )}
      {result.omitidos_no_asistiran > 0 && (
        <Callout tone="info" icon={CircleAlert}>
          {result.omitidos_no_asistiran === 1
            ? '1 omitido (no asistirá).'
            : `${result.omitidos_no_asistiran} omitidos (no asistirán).`}
        </Callout>
      )}
      {result.omitidos_cancelados > 0 && (
        <Callout tone="info" icon={CircleAlert}>
          {result.omitidos_cancelados === 1
            ? '1 omitido (invitación cancelada).'
            : `${result.omitidos_cancelados} omitidos (invitación cancelada).`}
        </Callout>
      )}
      {failures.length > 0 && (
        <Callout tone="danger" icon={CircleAlert} title={`${failures.length} envío(s) fallaron`}>
          <ul className={styles.requestFailures}>
            {failures.map((f) => (
              <li key={f.invitado_id}>
                <strong>{f.nombre}</strong>
                {f.faltantes?.length ? ` (falta ${formatFieldNames(f.faltantes)})` : ''} —{' '}
                {f.resultado?.error || 'Error desconocido'}
              </li>
            ))}
          </ul>
        </Callout>
      )}
    </div>
  )
}

function SummaryStat({
  label,
  value,
  tone,
}: {
  label: string
  value: number
  tone?: 'success' | 'danger'
}) {
  return (
    <div className={styles.importStat} data-tone={tone}>
      <span className={styles.importStatValue}>{value}</span>
      <span className={styles.importStatLabel}>{label}</span>
    </div>
  )
}
