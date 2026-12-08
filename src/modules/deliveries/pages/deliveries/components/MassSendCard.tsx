import { zodResolver } from '@hookform/resolvers/zod'
import { CircleAlert, CircleCheck, Mail, Rocket, TriangleAlert } from 'lucide-react'
import { useState } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'

import { useParticipants } from '@/modules/participants'
import { Callout } from '@/shared/components/callout'
import { IconTile } from '@/shared/components/icon-tile'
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

import { DELIVERY_CHANNELS, MASS_SEND_AUDIENCES } from '../../../constants/deliveries.constants'
import { useMassSend } from '../../../hooks/useMassSend'
import {
  type DeliveryChannel,
  deliveryChannelSchema,
  type MassSendAudience,
  massSendAudienceSchema,
  type MassSendFormValues,
  massSendFormSchema,
} from '../../../types/deliveries.schemas'
import { getMassSendConfirmText } from '../../../utils/mass-send-confirm'
import { deliveriesStyles as styles } from '../deliveries.styles'

// Por defecto, envío filtrado a los pendientes, incluso a quienes ya la recibieron por el canal.
const DEFAULT_VALUES: MassSendFormValues = {
  channel: 'whatsapp',
  audience: 'pendientes',
  skipAlreadySent: false,
  useTextFallback: false,
}

/** Lanza el envío masivo por el canal elegido y muestra el resumen. */
export function MassSendCard() {
  const massSend = useMassSend()
  const [pendingValues, setPendingValues] = useState<MassSendFormValues | null>(null)

  const { control, handleSubmit } = useForm<MassSendFormValues>({
    resolver: zodResolver(massSendFormSchema),
    defaultValues: DEFAULT_VALUES,
  })
  const channel = useWatch({ control, name: 'channel' })
  const audience = useWatch({ control, name: 'audience' })

  // Primero se confirma; el envío sale al aceptar el diálogo.
  const onSubmit = (values: MassSendFormValues) => setPendingValues(values)

  const onConfirm = () => {
    if (!pendingValues) return
    massSend.mutate(pendingValues)
    setPendingValues(null)
  }

  // Aviso previo con la lista ya cargada: bloqueados (datos faltantes) entre los destinatarios
  const { data: participants = [] } = useParticipants()
  const blockedCount = (audience: MassSendAudience) =>
    participants.filter(
      (p) =>
        p.invitacion_bloqueada &&
        p.estado !== 'cancelado' &&
        (audience === 'todos' || p.estado === 'pendiente'),
    ).length

  const result = massSend.data
  const skippedWithoutData = result?.omitidos_sin_dato ?? 0
  const missingData = massSend.variables?.channel === 'correo' ? 'correo' : 'celular'
  const failures = result?.detalles?.filter((d) => !d.resultado?.success) ?? []

  return (
    <Card>
      <CardHeader className={styles.cardHeader}>
        <CardTitle className={styles.cardTitle}>
          <Rocket /> Envío masivo
        </CardTitle>
        <CardDescription>
          Elige el canal y a quién enviar. Por defecto va solo a los pendientes, incluso a quienes
          ya la recibieron en ese canal.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form noValidate onSubmit={handleSubmit(onSubmit)} className={styles.stack}>
          <Controller
            control={control}
            name="channel"
            render={({ field }) => (
              <RadioGroup
                aria-label="Canal de envío"
                className={styles.channelGroup}
                value={field.value}
                onValueChange={(value) => {
                  const parsed = deliveryChannelSchema.safeParse(value)
                  if (parsed.success) field.onChange(parsed.data)
                }}
              >
                {(Object.keys(DELIVERY_CHANNELS) as DeliveryChannel[]).map((key) => {
                  const config = DELIVERY_CHANNELS[key]
                  return (
                    <label key={key} className={styles.channelOption}>
                      <RadioGroupItem value={key} className={styles.channelRadio} />
                      <IconTile
                        icon={config.icon}
                        tone={key === 'whatsapp' ? 'whatsapp' : 'primary'}
                      />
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
                    Omitir a quienes ya la recibieron por este canal
                  </span>
                  <span className={styles.optionHint}>
                    Márcalo para enviarla solo a quienes aún no tienen un envío exitoso por este
                    canal.
                  </span>
                </span>
              </label>
            )}
          />

          {channel === 'whatsapp' ? (
            <>
              <Controller
                control={control}
                name="useTextFallback"
                render={({ field }) => (
                  <label className={styles.fallback}>
                    <Checkbox checked={field.value} onCheckedChange={field.onChange} />
                    <span className={styles.optionText}>
                      <span className={styles.optionTitle}>Modo texto directo (contingencia)</span>
                      <span className={styles.optionHint}>
                        Úsalo solo si la plantilla aún no está aprobada por Meta. Solo llega a
                        números con conversación abierta en las últimas 24 h.
                      </span>
                    </span>
                  </label>
                )}
              />
              <Callout tone="warning" icon={TriangleAlert} title="Límite de Meta">
                La cuenta permite unas 250 conversaciones nuevas cada 24 horas. Para 200 invitados
                conviene enviar en tandas.
              </Callout>
            </>
          ) : (
            <Callout tone="info" icon={Mail} title="Solo invitados con correo">
              Los participantes sin correo registrado se omiten. En modo Sandbox los correos llegan
              a la bandeja de pruebas de Mailtrap.
            </Callout>
          )}

          <div className={styles.submitRow}>
            <Button
              type="submit"
              size="lg"
              variant={channel === 'whatsapp' ? 'whatsapp' : 'default'}
              disabled={massSend.isPending}
            >
              {massSend.isPending ? <Spinner /> : <Rocket />}
              {massSend.isPending
                ? 'Enviando…'
                : `Enviar por ${DELIVERY_CHANNELS[channel].label} a ${MASS_SEND_AUDIENCES[audience].button}`}
            </Button>
          </div>
        </form>

        {result && (
          <div className={styles.result}>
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
            {result.total_procesados === 0 && (
              <Callout tone="info" icon={CircleCheck}>
                No había participantes que cumplan los filtros para este canal.
              </Callout>
            )}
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
                  ? '1 omitido (invitación cancelada).'
                  : `${result.omitidos_cancelados} omitidos (invitación cancelada).`}
              </Callout>
            )}
            {skippedWithoutData > 0 && (
              <Callout tone="info" icon={CircleAlert}>
                {skippedWithoutData === 1
                  ? `1 omitido sin ${missingData}.`
                  : `${skippedWithoutData} omitidos sin ${missingData}.`}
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
                      <strong>{f.nombre}</strong> — {f.resultado?.error || 'Error desconocido'}
                    </li>
                  ))}
                </ul>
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
            <AlertDialogTitle>Confirmar envío masivo</AlertDialogTitle>
            <AlertDialogDescription>
              {pendingValues && getMassSendConfirmText(pendingValues)}
              {pendingValues && blockedCount(pendingValues.audience) > 0 && (
                <span className={styles.confirmWarning}>
                  {blockedCount(pendingValues.audience) === 1
                    ? '1 participante tiene la invitación bloqueada por datos incompletos y se omitirá.'
                    : `${blockedCount(pendingValues.audience)} participantes tienen la invitación bloqueada por datos incompletos y se omitirán.`}
                </span>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={onConfirm}>Enviar</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  )
}
