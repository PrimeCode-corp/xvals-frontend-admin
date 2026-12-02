import { ShieldX } from 'lucide-react'
import { Link } from 'react-router'

import { EmptyState } from '@/shared/components/empty-state'
import { Button } from '@/shared/components/ui/button'

import { noAccessStyles as styles } from './no-access.styles'

/** Ruta privada que el rol no puede abrir: se explica en lugar de redirigir en silencio. */
export function NoAccessPage() {
  return (
    <section className={styles.page}>
      <EmptyState
        icon={ShieldX}
        title="No tienes acceso a esta sección"
        description="Tu usuario no tiene permiso para abrirla. Si lo necesitas, pídeselo a quien administra el panel."
        action={
          <Button nativeButton={false} render={<Link to="/" />}>
            Ir al resumen
          </Button>
        }
      />
    </section>
  )
}
