import { Copy } from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/shared/components/ui/button'
import { copyToClipboard } from '@/shared/utils/clipboard'

/** Copia una referencia. Sin referencia no pinta nada. */
export function CopyReferenceButton({ reference }: { reference: string }) {
  if (!reference) return null

  const copy = async () => {
    if (await copyToClipboard(reference)) toast.success(`Referencia ${reference} copiada`)
    else toast.error('No se pudo copiar la referencia', { description: 'Selecciónala y cópiala.' })
  }

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-xs"
      title="Copiar referencia"
      aria-label={`Copiar la referencia ${reference}`}
      onClick={() => void copy()}
    >
      <Copy />
    </Button>
  )
}
