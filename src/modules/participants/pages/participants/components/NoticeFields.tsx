import { Controller, type UseFormReturn } from 'react-hook-form'

import { Checkbox } from '@/shared/components/ui/checkbox'

import type { NoticeFormValues } from '../../../types/participants.schemas'
import { participantsStyles as styles } from '../participants.styles'

interface INoticeFieldsProps {
  form: UseFormReturn<NoticeFormValues>
  /** Varios invitados: cambia la etiqueta. */
  plural?: boolean
  /** Qué se le envía, si el diálogo necesita aclararlo. */
  hint?: string
}

/** Casilla "Avisar por correo": el aviso no tiene otro canal. */
export function NoticeFields({ form, plural = false, hint }: INoticeFieldsProps) {
  return (
    <div className={styles.notice}>
      <Controller
        control={form.control}
        name="avisar"
        render={({ field }) => (
          <label className={styles.noticeToggle}>
            <Checkbox checked={field.value} onCheckedChange={field.onChange} />
            {plural ? 'Avisar por correo a los invitados' : 'Avisar por correo al invitado'}
          </label>
        )}
      />
      {hint && <p className={styles.noticeHint}>{hint}</p>}
    </div>
  )
}
