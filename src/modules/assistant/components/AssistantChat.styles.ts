import { cn } from '@/shared/utils/cn'

export const assistantChatStyles = {
  root: cn('flex flex-col overflow-hidden rounded-2xl border bg-card shadow-lg'),
  floating: cn('h-[min(600px,calc(100svh-7rem))] w-[min(380px,calc(100vw-2rem))]'),
  embedded: cn('h-[560px] w-full'),
  // Encabezado
  header: cn(
    'flex items-center justify-between gap-3 bg-linear-to-r from-ciruela to-vino px-4 py-3',
  ),
  headerUser: cn('flex items-center gap-3'),
  avatar: cn(
    'relative grid size-10 place-items-center rounded-full bg-marfil/10 text-oro-claro [&_svg]:size-5',
  ),
  onlineDot: cn(
    'absolute right-0 bottom-0 size-2.5 rounded-full border-2 border-ciruela bg-success-solid',
  ),
  title: cn('font-display text-lg leading-tight font-semibold text-marfil'),
  subtitle: cn('text-xs text-marfil/60'),
  closeButton: cn('text-marfil/80 hover:bg-marfil/10 hover:text-marfil'),
  // Mensajes
  messages: cn('flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto bg-secondary/40 p-4'),
  row: cn('flex items-end gap-2'),
  rowUser: cn('justify-end'),
  botAvatar: cn(
    'grid size-7 shrink-0 place-items-center rounded-full bg-accent text-ciruela [&_svg]:size-3.5',
  ),
  bubble: cn('max-w-[80%] rounded-2xl px-3 py-2 text-sm shadow-xs'),
  bubbleBot: cn('rounded-bl-sm bg-card text-foreground'),
  bubbleUser: cn('rounded-br-sm bg-ciruela text-marfil'),
  line: cn('min-h-[1lh]'),
  inlineCode: cn('rounded bg-secondary px-1 py-0.5 font-mono text-xs text-ciruela'),
  time: cn('mt-1 block text-right text-[11px] opacity-60'),
  typing: cn('flex items-center gap-1 py-3'),
  typingDot: cn('size-1.5 animate-bounce rounded-full bg-muted-foreground'),
  typingDot2: cn('[animation-delay:150ms]'),
  typingDot3: cn('[animation-delay:300ms]'),
  // Sugerencias y entrada
  suggestions: cn('flex gap-2 overflow-x-auto border-t bg-card px-3 py-2'),
  suggestion: cn('shrink-0 rounded-full'),
  inputBar: cn('flex items-start gap-2 border-t bg-card p-3'),
  inputField: cn('flex-1'),
} as const
