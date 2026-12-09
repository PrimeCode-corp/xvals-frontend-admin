import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'

import { type NoticeFormValues, noticeFormSchema } from '../types/participants.schemas'

const DEFAULT_VALUES: NoticeFormValues = { avisar: false, canal: 'auto' }

/** Formulario de "Avisar al invitado": desmarcado por defecto, porque un mensaje no se deshace. */
export function useNoticeForm() {
  return useForm<NoticeFormValues>({
    resolver: zodResolver(noticeFormSchema),
    defaultValues: DEFAULT_VALUES,
  })
}
