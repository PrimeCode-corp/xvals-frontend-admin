import { cn } from '@/shared/utils/cn'

export const mainLayoutStyles = {
  root: cn('min-h-screen bg-background text-body'),
  content: cn('min-w-0'),
  main: cn(
    'mx-auto flex w-full max-w-[1360px] flex-col gap-5 px-4 pt-4 pb-10 lg:px-8 lg:pt-6 lg:pb-12',
  ),
} as const

/** Menú lateral "sobre fondo ciruela", con las medidas del panel original. */
export const appSidebarStyles = {
  // En escritorio el fondo va en el contenedor interno; en móvil (Sheet), en el propio panel.
  sidebar: cn(
    'border-r-0 group-data-[side=left]:border-r-0 data-[mobile=true]:bg-[radial-gradient(120%_60%_at_0%_0%,rgb(232_180_184/0.1)_0%,transparent_60%),linear-gradient(180deg,var(--ciruela)_0%,var(--vino)_100%)] data-[side=left]:border-r-0 **:data-[sidebar=sidebar]:bg-[radial-gradient(120%_60%_at_0%_0%,rgb(232_180_184/0.1)_0%,transparent_60%),linear-gradient(180deg,var(--ciruela)_0%,var(--vino)_100%)]',
  ),
  header: cn(
    'min-h-[84px] justify-center gap-1 border-b border-sidebar-border px-[22px] pt-3.5 pb-3 group-data-[collapsible=icon]:items-center group-data-[collapsible=icon]:px-0',
  ),
  wordmark: cn('-ml-0.5 h-[42px] w-auto self-start group-data-[collapsible=icon]:hidden'),
  tagline: cn(
    'text-[10px] font-medium tracking-[0.22em] whitespace-nowrap text-rosa uppercase group-data-[collapsible=icon]:hidden',
  ),
  appIcon: cn('hidden size-10 group-data-[collapsible=icon]:block'),
  // overscroll-contain: al llegar al final del menú, la rueda no sigue desplazando la página
  content: cn(
    'overscroll-contain px-1.5 group-data-[collapsible=icon]:px-1 group-data-[collapsible=icon]:[&>[data-slot=sidebar-group]~[data-slot=sidebar-group]]:mt-2 group-data-[collapsible=icon]:[&>[data-slot=sidebar-group]~[data-slot=sidebar-group]]:border-t group-data-[collapsible=icon]:[&>[data-slot=sidebar-group]~[data-slot=sidebar-group]]:border-sidebar-border',
  ),
  event: cn(
    'mx-2 mt-4 mb-1 flex cursor-pointer items-center gap-2.5 rounded-xl border border-sidebar-border bg-marfil/6 p-3 text-left transition-colors group-data-[collapsible=icon]:hidden hover:bg-marfil/10 focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:outline-none',
  ),
  eventIcon: cn(
    'grid size-8 shrink-0 place-items-center rounded-[10px] bg-oro-claro/16 text-oro-claro [&_svg]:size-[17px]',
  ),
  eventText: cn('min-w-0 flex-1'),
  eventChevron: cn('size-4 shrink-0 text-marfil/48'),
  eventOption: cn('min-w-0 flex-1 truncate'),
  eventName: cn('block font-display text-[17px] leading-[1.15] font-semibold text-marfil italic'),
  eventDate: cn('block text-xs text-marfil/48'),
  group: cn('pt-4 pb-0 group-data-[collapsible=icon]:px-2 group-data-[collapsible=icon]:pt-2'),
  groupLabel: cn(
    'h-auto px-3 pb-1.5 text-[10.5px] font-medium tracking-[0.18em] whitespace-nowrap text-marfil/48 uppercase group-data-[collapsible=icon]:hidden',
  ),
  menuButton: cn(
    'relative h-[42px] gap-3 rounded-full px-3 text-[14.5px] text-sidebar-foreground transition-colors group-data-[collapsible=icon]:h-[42px]! group-data-[collapsible=icon]:w-full! group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:p-0! hover:bg-marfil/7 hover:text-marfil data-active:bg-marfil/12 data-active:font-medium data-active:text-marfil [&_svg]:size-[19px]! [&_svg]:text-marfil/48 hover:[&_svg]:text-marfil data-active:[&_svg]:text-oro-claro group-data-[collapsible=icon]:[&>span]:hidden',
  ),
  menu: cn('gap-0.5'),
  /** Barra dorada junto al ítem activo, pegada al borde del menú (fuera de la píldora). */
  menuItem: cn(
    "has-data-active:before:absolute has-data-active:before:top-2.5 has-data-active:before:bottom-2.5 has-data-active:before:-left-3.5 has-data-active:before:w-[3px] has-data-active:before:rounded-r-[3px] has-data-active:before:bg-oro-claro has-data-active:before:content-[''] group-data-[collapsible=icon]:has-data-active:before:-left-3",
  ),
  menuBadge: cn(
    'top-[11px]! right-3 h-5 min-w-[22px] rounded-full bg-marfil/12 px-[7px] text-[11px] font-semibold text-marfil tabular-nums peer-data-active/menu-button:bg-oro-claro peer-data-active/menu-button:text-vino',
  ),
  footer: cn('border-t border-sidebar-border p-3'),
  statusList: cn('flex flex-col gap-[7px] px-3 pt-1 pb-2.5 group-data-[collapsible=icon]:hidden'),
  statusItem: cn('flex items-center gap-2 text-[12.5px] whitespace-nowrap text-marfil/48'),
  statusValue: cn('ml-auto font-medium text-sidebar-foreground'),
  collapseButton: cn(
    'hidden h-[38px] w-full justify-start gap-3 px-3 text-[13px] font-normal text-marfil/48 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0 hover:bg-marfil/7 hover:text-marfil md:flex [&_svg]:size-[18px]!',
  ),
  user: cn(
    'mb-1 flex items-center gap-2.5 rounded-xl px-2 py-2 text-marfil transition-colors group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0 hover:bg-marfil/7 focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:outline-none',
  ),
  userText: cn('flex min-w-0 flex-col group-data-[collapsible=icon]:hidden'),
  userName: cn('truncate text-[13.5px] font-medium'),
  userHint: cn('truncate text-[11.5px] text-marfil/48'),
  logoutButton: cn(
    'flex h-[38px] w-full justify-start gap-3 px-3 text-[13px] font-normal text-marfil/48 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0 hover:bg-marfil/7 hover:text-marfil [&_svg]:size-[18px]!',
  ),
  collapseLabel: cn('group-data-[collapsible=icon]:hidden'),
} as const

export const statusDotStyles = {
  base: cn('size-2 shrink-0 rounded-full'),
  ok: cn('bg-success-solid shadow-[0_0_0_3px_rgb(79_154_116/0.22)]'),
  warn: cn('bg-warning-solid shadow-[0_0_0_3px_rgb(211_154_58/0.25)]'),
  off: cn('bg-danger-solid shadow-[0_0_0_3px_rgb(196_71_93/0.22)]'),
} as const

export const appTopbarStyles = {
  root: cn(
    'sticky top-0 z-30 flex h-16 items-center gap-3 border-b bg-marfil/86 px-3 backdrop-blur-[10px] lg:px-8',
  ),
  menuButton: cn('text-muted-foreground md:hidden'),
  breadcrumb: cn('min-w-0 text-[13px] text-muted-foreground max-md:max-w-[calc(50%-6rem)]'),
  breadcrumbList: cn('gap-1.5 text-[13px] sm:gap-1.5'),
  current: cn('truncate font-medium text-foreground'),
  right: cn('ml-auto flex items-center gap-2'),
  chip: cn(
    'inline-flex h-8 items-center gap-2 rounded-full border bg-card px-3 text-xs font-medium whitespace-nowrap text-body',
  ),
  chipLabel: cn('max-[560px]:hidden'),
  refresh: cn('text-muted-foreground'),
  spin: cn('animate-spin'),
} as const
