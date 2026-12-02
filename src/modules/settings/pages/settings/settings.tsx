import { Info, Settings } from 'lucide-react'
import { toast } from 'sonner'

import { PageHeader } from '@/shared/components/page-header'
import { Alert, AlertDescription } from '@/shared/components/ui/alert'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/shared/components/ui/card'
import { Spinner } from '@/shared/components/ui/spinner'
import { Switch } from '@/shared/components/ui/switch'

import { useAppSettings } from '../../hooks/useAppSettings'
import { useUpdateAppSettings } from '../../hooks/useUpdateAppSettings'
import { settingsStyles as styles } from './settings.styles'

export function SettingsPage() {
  const { data: settings, isPending } = useAppSettings()
  const update = useUpdateAppSettings()

  const changeRequireDni = (solicitar_dni: boolean) =>
    update.mutate(
      { solicitar_dni },
      {
        onSuccess: () =>
          toast.success(solicitar_dni ? 'Se solicitará el DNI' : 'El DNI ya no se solicitará'),
      },
    )

  // Mientras se guarda, el interruptor ya muestra el valor nuevo
  const requireDni = update.isPending
    ? Boolean(update.variables?.solicitar_dni)
    : (settings?.solicitar_dni ?? true)

  return (
    <section className={styles.page}>
      <PageHeader
        icon={Settings}
        title="Ajustes"
        description="Opciones generales del registro de participantes."
      />

      <Card className={styles.card}>
        <CardHeader className={styles.cardHeader}>
          <CardTitle>Datos de los participantes</CardTitle>
          <CardDescription>Qué datos se piden al registrar o importar invitados.</CardDescription>
        </CardHeader>
        <CardContent>
          {isPending ? (
            <p className={styles.loading}>
              <Spinner /> Cargando configuración…
            </p>
          ) : (
            <>
              <div className={styles.row}>
                <div className={styles.rowText}>
                  <label htmlFor="solicitar_dni" className={styles.rowTitle}>
                    Solicitar DNI
                  </label>
                  <p id="solicitar_dni_desc" className={styles.rowDescription}>
                    Actívalo para validar a los invitados al 100% con su documento. Desactívalo si
                    prefieres no pedirlo: el DNI deja de ser obligatorio y no se muestra en el panel
                    ni en la importación.
                  </p>
                </div>
                <Switch
                  id="solicitar_dni"
                  aria-describedby="solicitar_dni_desc"
                  checked={requireDni}
                  disabled={update.isPending}
                  onCheckedChange={changeRequireDni}
                />
              </div>
              <Alert className={styles.note}>
                <Info />
                <AlertDescription>
                  Al desactivarlo, los DNI ya registrados se ocultan pero no se borran. Si lo
                  vuelves a activar, aparecen de nuevo.
                </AlertDescription>
              </Alert>
            </>
          )}
        </CardContent>
      </Card>
    </section>
  )
}
