import { zodResolver } from '@hookform/resolvers/zod'
import { CircleAlert, CircleCheck, Mail, Rocket, RotateCcw } from 'lucide-react'
import { useState } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'

import { useLinksUnavailableReason } from '@/modules/events'
import {
  emailErrorMessage,
  failedDetails,
  SendBatchNotes,
  SendBatchProgress,
  useParticipants,
} from '@/modules/participants'
import { Callout } from '@/shared/components/callout'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/shared/components/ui/alert-dialog'
import { Button } from '@/shared/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/shared/components/ui/card'
import { Checkbox } from '@/shared/components/ui/checkbox'
import { RadioGroup, RadioGroupItem } from '@/shared/components/ui/radio-group'
import { Spinner } from '@/shared/components/ui/spinner'

import { MASS_SEND_AUDIENCES } from '../../../constants/deliveries.constants'
import type { MassSend } from '../../../hooks/useMassSend'
import {
  type MassSendAudience,
  massSendAudienceSchema,
  type MassSendFormValues,
  massSendFormSchema,
} from '../../../types/deliveries.schemas'
import {
  countBlocked,
  countResends,
  getMassSendConfirmText,
  resendWarning,
} from '../../../utils/mass-send-confirm'
import { deliveriesStyles as styles } from '../deliveries.styles'

// Por defecto nadie la recibe dos veces: reenviar hay que pedirlo.
const DEFAULT_VALUES: MassSendFormValues = {
  audience: 'pendientes',
  skipAlreadySent: true,
}

/** Lanza el envío masivo por correo y muestra el resumen. */
export function MassSendCard({ massSend }: { massSend: MassSend }) {
  const { batch } = massSend
  const isSending = batch.status === 'running'
  const unavailableReason = useLinksUnavailableReason()
  const [pendingValues, setPendingValues] = useState<MassSendFormValues | null>(null)

  const { control, handleSubmit } = useForm<MassSendFormValues>({
    resolver: zodResolver(massSendFormSchema),
    defaultValues: DEFAULT_VALUES,
  })
  const audience = useWatch({ control, name: 'audience' })

  // Primero se confirma; el envío sale al aceptar el diálogo.
  const onSubmit = (values: MassSendFormValues) => setPendingValues(values)

  const onConfirm = () => {
    if (!pendingValues) return
    massSend.send(pendingValues)
    setPendingValues(null)
  }

  // Avisos previos con la lista ya cargada
  const { data: participants = [] } = useParticipants()
  const blockedCount = pendingValues ? countBlocked(participants, pendingValues.audience) : 0
  const resends =
    pendingValues && !pendingValues.skipAlreadySent
      ? countResends(participants, pendingValues.audience)
      : null
  const isResend = resends !== null && resends.sent + resends.uncertain > 0

  const result = batch.status === 'finished' ? batch.result : null
  const skippedWithoutData = result?.omitidos_sin_dato ?? 0
  const failures = result ? failedDetails(result) : []
  const alreadySent = result ? result.omitidos_ya_enviados + result.omitidos_dudosos : 0

  return (
    <Card>
      <CardHeader className={styles.cardHeader}>
        <CardTitle className={styles.cardTitle}>
          <Rocket /> Envío masivo
        </CardTitle>
        <CardDescription>
          Envía la invitación por correo. Por defecto va solo a los pendientes que aún no la
          recibieron.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form noValidate onSubmit={handleSubmit(onSubmit)} className={styles.stack}>
          <Controller
            control={control}
            name="audience"
            render={({ field }) => (
              <RadioGroup
                aria-label="Destinatarios"
                className={styles.channelGroup}
                value={field.value}
                onValueChange={(value) => {
                  const parsed = massSendAudienceSchema.safeParse(value)
                  if (parsed.success) field.onChange(parsed.data)
                }}
              >
                {(Object.keys(MASS_SEND_AUDIENCES) as MassSendAudience[]).map((key) => {
                  const config = MASS_SEND_AUDIENCES[key]
                  return (
                    <label key={key} className={styles.channelOption}>
                      <RadioGroupItem value={key} className={styles.channelRadio} />
                      <span className={styles.optionText}>
                        <span className={styles.optionTitle}>{config.label}</span>
                        <span className={styles.optionHint}>{config.description}</span>
                      </span>
                    </label>
                  )
                })}
              </RadioGroup>
            )}
          />

          <Controller
            control={control}
            name="skipAlreadySent"
            render={({ field }) => (
              <label className={styles.fallback}>
                <Checkbox checked={field.value} onCheckedChange={field.onChange} />
                <span className={styles.optionText}>
                  <span className={styles.optionTitle}>
                    Omitir a quienes ya la recibieron por correo
                  </span>
                  <span className={styles.optionHint}>
                    Desmárcalo solo si quieres que les llegue otra vez, por ejemplo como
                    recordatorio.
                  </span>
                </span>
              </label>
            )}
          />

          <Callout tone="info" icon={Mail} title="Solo invitados con correo">
            Los participantes sin correo registrado se omiten. En modo Sandbox los correos llegan a
            la bandeja de pruebas de Mailtrap.
          </Callout>

          <div className={styles.submitRow}>
            <Button
              type="submit"
              size="lg"
              disabled={isSending || unavailableReason !== null}
              title={unavailableReason ?? undefined}
            >
              {isSending ? <Spinner /> : <Rocket />}
              {isSending
                ? 'Enviando…'
                : `Enviar por correo a ${MASS_SEND_AUDIENCES[audience].button}`}
            </Button>
          </div>
        </form>

        {(isSending || batch.status === 'paused') && (
          <div className={styles.result}>
            <SendBatchProgress batch={batch} />
          </div>
        )}

        {result && (
          <div className={styles.result}>
            {result.retomado && (
              <Callout tone="info" icon={CircleCheck}>
                Continuamos un envío igual que había quedado a medias. El resumen los incluye a
                todos.
              </Callout>
            )}
            {result.total_procesados > 0 && (
              <div className={styles.resultSummary}>
                <div className={styles.resultStat}>
                  <span className={styles.resultLabel}>Procesados</span>
                  <strong className={styles.resultValue}>{result.total_procesados}</strong>
                </div>
                <div className={styles.resultStat}>
                  <span className={styles.resultLabel}>Exitosos</span>
                  <strong className={styles.resultValue}>
                    <span className={styles.success}>{result.enviados_exitosos}</span>
                  </strong>
                </div>
                <div className={styles.resultStat}>
                  <span className={styles.resultLabel}>Fallidos</span>
                  <strong className={styles.resultValue}>
                    <span className={result.fallidos ? styles.danger : undefined}>
                      {result.fallidos}
                    </span>
                  </strong>
                </div>
              </div>
            )}
            {result.total_procesados === 0 && (
              <Callout tone="info" icon={CircleCheck} title="No se envió ningún correo">
                {alreadySent > 0
                  ? 'No queda nadie nuevo a quien enviarla. Para que les llegue otra vez a quienes ya la recibieron, desmarca "Omitir a quienes ya la recibieron por correo".'
                  : 'No había participantes que cumplan los filtros.'}
              </Callout>
            )}
            <SendBatchNotes result={result} />
            {result.omitidos_datos_incompletos > 0 && (
              <Callout tone="warning" icon={CircleAlert}>
                {result.omitidos_datos_incompletos === 1
                  ? '1 omitido (datos incompletos).'
                  : `${result.omitidos_datos_incompletos} omitidos (datos incompletos).`}
              </Callout>
            )}
            {result.omitidos_cancelados > 0 && (
              <Callout tone="warning" icon={CircleAlert}>
                {result.omitidos_cancelados === 1
                  ? '1 omitido (invitación cancelada o anulada).'
                  : `${result.omitidos_cancelados} omitidos (invitación cancelada o anulada).`}
              </Callout>
            )}
            {skippedWithoutData > 0 && (
              <Callout tone="info" icon={CircleAlert}>
                {skippedWithoutData === 1
                  ? '1 omitido sin correo.'
                  : `${skippedWithoutData} omitidos sin correo.`}
              </Callout>
            )}
            {failures.length > 0 && (
              <Callout
                tone="danger"
                icon={CircleAlert}
                title={`${failures.length} envío(s) fallaron`}
              >
                <ul className={styles.failureList}>
                  {failures.map((f) => (
                    <li key={f.invitado_id} className={styles.failureItem}>
                      <strong>{f.nombre}</strong> — {emailErrorMessage(f.resultado?.code)}
                    </li>
                  ))}
                </ul>
                <div className={styles.retryRow}>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={unavailableReason !== null}
                    title={unavailableReason ?? undefined}
                    onClick={() => massSend.sendTo(failures.map((f) => f.invitado_id))}
                  >
                    <RotateCcw /> Reintentar los fallidos
                  </Button>
                </div>
              </Callout>
            )}
          </div>
        )}
      </CardContent>

      <AlertDialog
        open={pendingValues !== null}
        onOpenChange={(open) => !open && setPendingValues(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {isResend ? '¿Enviar otra vez la invitación?' : 'Confirmar envío masivo'}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {pendingValues && getMassSendConfirmText(pendingValues)}
              {isResend && <span className={styles.confirmWarning}>{resendWarning(resends)}</span>}
              {blockedCount > 0 && (
                <span className={styles.confirmWarning}>
                  {blockedCount === 1
                    ? '1 participante tiene la invitación bloqueada por datos incompletos y se omitirá.'
                    : `${blockedCount} participantes tienen la invitación bloqueada por datos incompletos y se omitirán.`}
                </span>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={onConfirm}>
              {isResend ? 'Enviar otra vez' : 'Enviar'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  )
}
