import { Controller, type UseFormReturn, useWatch } from 'react-hook-form'

import { Checkbox } from '@/shared/components/ui/checkbox'
import { Field, FieldLabel } from '@/shared/components/ui/field'
import { NativeSelect, NativeSelectOption } from '@/shared/components/ui/native-select'

import { NOTICE_CHANNEL_OPTIONS } from '../../../constants/participants.status'
import type { NoticeFormValues } from '../../../types/participants.schemas'
import { participantsStyles as styles } from '../participants.styles'

interface INoticeFieldsProps {
  idPrefix: string
  form: UseFormReturn<NoticeFormValues>
  /** Varios invitados: cambia la etiqueta. */
  plural?: boolean
  /** Qué se le envía, si el diálogo necesita aclararlo. */
  hint?: string
}

/** Casilla "Avisar al invitado" y, al marcarla, el canal del aviso. */
export function NoticeFields({ idPrefix, form, plural = false, hint }: INoticeFieldsProps) {
  const { control, register } = form
  const notify = useWatch({ control, name: 'avisar' })

  return (
    <div className={styles.notice}>
      <Controller
        control={control}
        name="avisar"
        render={({ field }) => (
          <label className={styles.noticeToggle}>
            <Checkbox checked={field.value} onCheckedChange={field.onChange} />
            {plural ? 'Avisar a los invitados' : 'Avisar al invitado'}
          </label>
        )}
      />
      {hint && <p className={styles.noticeHint}>{hint}</p>}
      {notify && (
        <Field>
          <FieldLabel htmlFor={`${idPrefix}_canal`}>Canal del aviso</FieldLabel>
          <NativeSelect id={`${idPrefix}_canal`} {...register('canal')}>
            {NOTICE_CHANNEL_OPTIONS.map((option) => (
              <NativeSelectOption key={option.value} value={option.value}>
                {option.label}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </Field>
      )}
    </div>
  )
}
