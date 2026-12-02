import { cn } from '@/shared/utils/cn'

export const settingsStyles = {
  page: cn('flex flex-col gap-5'),
  card: cn('max-w-[760px]'),
  cardHeader: cn('border-b pb-4'),
  loading: cn('flex items-center gap-2 text-muted-foreground'),
  // Tabla de campos: nombre y descripción a la izquierda, interruptores a la derecha
  fields: cn('flex flex-col divide-y'),
  // Encabezado de la tabla de campos (se combina con fieldRow)
  fieldsHead: cn(
    'pt-0 pb-2 text-[11px] font-medium tracking-[0.12em] text-muted-foreground uppercase',
  ),
  fieldRow: cn('grid grid-cols-[minmax(0,1fr)_76px_92px] items-center gap-3 py-3'),
  // Modo de registro: dos tarjetas excluyentes, arriba de las tablas
  modeSection: cn('mb-5 flex flex-col gap-2.5'),
  modeOptions: cn('grid grid-cols-1 gap-2.5 sm:grid-cols-2'),
  modeOption: cn(
    'flex cursor-pointer items-start gap-3 rounded-lg border p-3.5 has-data-checked:border-primary has-data-checked:bg-accent',
  ),
  fieldText: cn('flex min-w-0 flex-col gap-0.5'),
  fieldTitle: cn('font-semibold text-foreground'),
  fieldDescription: cn('text-[13px] text-muted-foreground'),
  switchCell: cn('flex justify-center'),
  alwaysActive: cn('text-center text-[12px] text-muted-foreground'),
  fixedNote: cn('text-[13px] text-muted-foreground'),
  note: cn('mt-4'),
  // Correo y celular agrupados: se exigen en conjunto (al menos uno por invitado)
  contactGroup: cn(
    'my-2 flex flex-col divide-y rounded-lg border border-primary/30 bg-accent/40 px-3',
  ),
  contactNote: cn(
    'flex items-start gap-2 py-2.5 text-[13px] font-medium text-foreground [&_svg]:mt-0.5 [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-primary',
  ),
  // Segundo bloque: preguntas del formulario de confirmación
  section: cn('mt-6 flex flex-col gap-0.5 border-t pt-5 pb-2'),
  sectionTitle: cn('font-semibold text-foreground'),
  missingRow: cn('flex flex-wrap items-center justify-between gap-3'),
  actions: cn('mt-4 flex justify-end gap-2.5'),
} as const
