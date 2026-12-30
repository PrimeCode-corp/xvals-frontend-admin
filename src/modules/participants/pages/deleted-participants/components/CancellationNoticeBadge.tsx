import { Clock, MailQuestionMark, MailX } from 'lucide-react'

import { ToneBadge } from '@/shared/components/tone-badge'

import type { CancellationNotice } from '../../../types/deleted-participants.schemas'

const NOTICES = {
  enviado: {
    tone: 'warning',
    icon: MailX,
    label: 'Se le avisó de la cancelación',
    title: 'Recibió un correo: cree que ya no está invitado',
  },
  dudoso: {
    tone: 'warning',
    icon: MailQuestionMark,
    label: 'Quizá se le avisó de la cancelación',
    title: 'El correo salió, pero no se sabe si llegó: puede creer que ya no está invitado',
  },
  pendiente: {
    tone: 'info',
    icon: Clock,
    label: 'Aviso de cancelación sin enviar',
    title: 'Espera en un envío sin terminar. Si lo restauras, ya no se le enviará',
  },
} as const

/** Si al eliminarlo se le avisó de la cancelación. Sin aviso no muestra nada. */
export function CancellationNoticeBadge({ notice }: { notice: CancellationNotice }) {
  if (!notice) return null
  const { tone, icon, label, title } = NOTICES[notice]
  return (
    <ToneBadge tone={tone} icon={icon} size="sm" title={title}>
      {label}
    </ToneBadge>
  )
}
