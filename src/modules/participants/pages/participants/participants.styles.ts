import { cn } from '@/shared/utils/cn'

// Estilos de la página y de sus componentes (components/), con las medidas del panel original.
export const participantsStyles = {
  page: cn('flex flex-col gap-5'),
  card: cn('gap-0 py-0'),
  // Barra de herramientas de la tabla
  toolbar: cn('flex flex-wrap items-center gap-3 border-b px-5 py-3.5'),
  search: cn('w-[300px] max-w-full'),
  toolbarEnd: cn('ml-auto flex flex-wrap items-center gap-2'),
  incompleteToggle: cn('aria-pressed:text-warning [&_svg]:text-warning'),
  incompleteCount: cn('ml-0.5 font-semibold tabular-nums'),
  selectionCount: cn('text-[13px] font-semibold text-foreground'),
  selectCell: cn('w-10 pr-0'),
  spin: cn('animate-spin'),
  // Celdas: padding vertical compacto en las filas
  table: cn('[&_td]:py-2'),
  channelIcon: cn('size-3.5 shrink-0 text-muted-foreground'),
  channels: cn('flex flex-col items-start gap-0.5'),
  person: cn('flex min-w-[220px] items-center gap-3'),
  personText: cn('min-w-0'),
  title: cn('font-semibold text-foreground'),
  // Botón de copiar enlace, en línea con el nombre (no agranda la fila)
  // Avatar con el botón de copiar enlace en su esquina superior derecha
  avatarWrap: cn('relative shrink-0'),
  copyLinkButton: cn(
    'absolute -top-1.5 -right-1.5 size-[18px] rounded-full border bg-card text-muted-foreground shadow-xs hover:bg-accent hover:text-primary [&_svg:not([class*=size-])]:size-2.5',
  ),
  missingBadge: cn('ml-1.5 inline-block align-middle'),
  linkBadges: cn('mt-1 flex flex-wrap items-center gap-1.5 empty:hidden'),
  // Móvil: invitar a mano y sus marcas, dentro del ancho visible de la tabla
  mobileLine: cn('mt-1.5 flex max-w-[calc(100vw-11.5rem)] flex-wrap items-center gap-1.5'),
  // Campo de un dato faltante (al editar)
  missingHint: cn('font-medium text-warning'),
  sub: cn('mt-px max-w-[260px] truncate text-xs text-muted-foreground'),
  // Contenido apilado de las celdas: misma separación que nombre y DNI (el `mt-px` de `sub`)
  stack: cn('flex flex-col items-start'),
  mono: cn('font-mono text-[12.5px] text-foreground'),
  muted: cn('text-faint'),
  passes: cn('min-w-24'),
  // Destaca la cantidad de pases extra; los confirmados van atenuados
  passesNumbers: cn('font-medium text-faint tabular-nums'),
  passesTotal: cn('font-semibold text-foreground'),
  // Número de mesa del invitado
  tableNumber: cn('font-semibold text-foreground tabular-nums'),
  channelLine: cn('inline-flex items-center gap-1'),
  actionsCell: cn('text-right'),
  rowActions: cn('inline-flex items-center justify-end gap-0.5'),
  iconButton: cn('text-muted-foreground disabled:opacity-35'),
  whatsappButton: cn('hover:bg-whatsapp-bg hover:text-whatsapp'),
  primaryButton: cn('hover:bg-accent hover:text-primary'),
  dangerButton: cn('hover:bg-danger-bg hover:text-destructive'),
  emptyCell: cn('p-0'),
  // Formularios
  formGrid: cn('grid grid-cols-1 gap-x-[18px] gap-y-4 sm:grid-cols-2'),
  span2: cn('sm:col-span-2'),
  // Celular y correo en una fila, con una sola ayuda debajo de ambos (no descuadra la fila)
  contactGroup: cn('flex flex-col gap-2 sm:col-span-2'),
  // Bloque final del formulario (estado, pases confirmados, notas): separado y con su propia grilla
  formSection: cn(
    'grid grid-cols-1 gap-x-[18px] gap-y-4 border-t pt-4 sm:col-span-2 sm:grid-cols-2',
  ),
  // "Campos del formulario público": lo que puede quedar vacío (lo completa el invitado)
  publicSection: cn('gap-2 border-t pt-4 sm:col-span-2'),
  publicTitle: cn('font-semibold text-foreground'),
  dialogWide: cn('sm:max-w-[560px]'),
  dialogLarge: cn('sm:max-w-[760px]'),
  dialogFooter: cn('mt-5'),
  dialogHeader: cn('flex-row items-start gap-3 pr-8'),
  dialogIcon: cn(
    'grid size-[38px] shrink-0 place-items-center rounded-[14px] bg-accent text-primary [&_svg]:size-[19px]',
  ),
  // Detalle de la invitación
  anonymizedNotice: cn('mb-3'),
  detailGrid: cn('grid grid-cols-2 gap-2.5'),
  detailItem: cn('min-w-0 rounded-lg border bg-surface-2 px-3 py-2.5'),
  detailLabel: cn(
    'flex items-center gap-1 text-[11.5px] font-semibold tracking-[0.04em] text-faint uppercase [&_svg]:size-[11px]',
  ),
  detailValue: cn('mt-0.5 block text-[13.5px] font-semibold wrap-anywhere text-foreground'),
  detailBadges: cn('flex flex-wrap items-center gap-1.5'),
  detailReference: cn('flex items-center gap-1 font-mono'),
  sectionLabel: cn('mt-5 mb-2.5 font-display text-[19px] font-semibold text-foreground'),
  miniTable: cn('overflow-x-auto rounded-[10px] border'),
  message: cn('mt-3'),
  previewLinks: cn('mt-4 flex flex-wrap gap-2'),
  // Exportación a Excel
  exportStatus: cn('flex items-center gap-2 text-[13px] text-muted-foreground'),
  exportScopes: cn('grid grid-cols-1 gap-2 sm:grid-cols-2'),
  exportScope: cn(
    'flex cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2.5 text-[13.5px] font-medium has-data-checked:border-primary has-data-checked:bg-accent has-data-disabled:cursor-not-allowed has-data-disabled:opacity-50',
  ),
  exportSummary: cn(
    'mt-4 flex min-h-8 items-center justify-between gap-3 text-[13px] text-muted-foreground tabular-nums',
  ),
  exportGroups: cn(
    'mt-1 flex max-h-[45vh] flex-col gap-4 overflow-y-auto rounded-lg border px-3 py-2.5',
  ),
  exportGroupHead: cn('flex items-center justify-between gap-3'),
  exportColumns: cn('mt-1 grid grid-cols-1 gap-x-4 gap-y-2.5 sm:grid-cols-2'),
  exportColumn: cn('flex cursor-pointer items-center gap-2.5 text-[13.5px]'),
  exportNote: cn('mt-2.5 text-[13px] text-muted-foreground'),
  exportBlocked: cn('mt-2.5 text-[13px] text-destructive'),
  // Importación desde Excel
  dialogImport: cn('sm:max-w-[1100px]'),
  importPicker: cn('flex flex-col gap-2.5'),
  importHint: cn('text-[13px] text-muted-foreground'),
  importStats: cn('grid grid-cols-3 gap-2.5'),
  importStat: cn(
    'flex flex-col rounded-lg border bg-surface-2 px-3 py-2.5 data-[tone=danger]:border-danger-border data-[tone=danger]:bg-danger-bg data-[tone=success]:border-success-border data-[tone=success]:bg-success-bg',
  ),
  importStatValue: cn(
    'font-display text-[24px] leading-none font-semibold text-foreground tabular-nums',
  ),
  importStatLabel: cn('mt-1 text-[12px] font-semibold tracking-[0.04em] text-faint uppercase'),
  importAlert: cn('mt-4'),
  importTable: cn('mt-3 max-h-[50vh] overflow-auto rounded-[10px] border'),
  importRowNumber: cn('align-top font-semibold text-foreground tabular-nums'),
  importCell: cn('min-w-[150px] align-top'),
  importInput: cn('h-9'),
  importError: cn('mt-1 block text-[12px] whitespace-normal text-destructive'),
  importOmitted: cn(
    'mt-4 text-[13px] text-muted-foreground [&_summary]:cursor-pointer [&_summary]:font-semibold [&_ul]:mt-2 [&_ul]:list-disc [&_ul]:pl-5',
  ),
  // Invitación a mano por WhatsApp
  manual: cn('flex flex-col gap-3'),
  manualHint: cn('text-[13px] text-muted-foreground'),
  manualText: cn(
    'max-h-[40vh] overflow-y-auto rounded-lg border bg-surface-2 px-3 py-2.5 text-[13.5px] wrap-anywhere whitespace-pre-wrap text-foreground',
  ),
  // Pedir datos faltantes
  requestNote: cn('mt-3 text-[13px] text-muted-foreground'),
  requestSummary: cn('flex flex-col gap-3'),
  requestFailures: cn('mt-1 flex list-disc flex-col gap-1 pl-5'),
  // Aviso al invitado (casilla)
  notice: cn('flex flex-col gap-3 rounded-lg border px-3 py-2.5'),
  noticeToggle: cn('flex cursor-pointer items-center gap-2.5 text-[13.5px] font-medium'),
  noticeHint: cn('-mt-1.5 text-[13px] text-muted-foreground'),
  // Inscripción desde el panel
  enrollButton: cn('mr-1'),
  enrollStatus: cn('flex items-center gap-2 text-[13px] text-muted-foreground'),
  consent: cn('flex cursor-pointer items-start gap-2.5 text-[13.5px] text-foreground'),
  consentBox: cn('mt-0.5'),
  // Acompañantes
  companions: cn('flex max-h-[62vh] flex-col gap-3'),
  companionsScroll: cn('flex min-h-0 flex-col gap-3 overflow-y-auto'),
  companionsIntro: cn('text-[13px] text-muted-foreground'),
  companionList: cn('flex flex-col gap-3'),
  companion: cn('rounded-[10px] border p-3'),
  companionFields: cn('min-w-0'),
  companionHead: cn('mb-2 flex min-h-8 flex-wrap items-center gap-2'),
  companionRemove: cn('ml-auto'),
  companionNote: cn('mb-3 text-[13px] text-muted-foreground'),
  companionRefresh: cn('mt-2'),
  // Historial de respuestas
  historyStatus: cn('flex items-center gap-2 text-[13px] text-muted-foreground'),
  historyList: cn('flex max-h-[60vh] flex-col gap-3 overflow-y-auto'),
  historyItem: cn('flex flex-col gap-2.5 rounded-[10px] border p-3'),
  historyHead: cn('flex flex-wrap items-center gap-2'),
  historyAction: cn('ml-auto'),
  historyConfirm: cn(
    'flex flex-wrap items-center gap-2 rounded-lg border border-warning-border bg-warning-bg px-3 py-2 text-[13px] text-foreground',
  ),
  historyWide: cn('col-span-2'),
  srOnly: cn('sr-only'),
} as const
