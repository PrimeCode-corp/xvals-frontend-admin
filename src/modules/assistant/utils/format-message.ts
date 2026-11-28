export type MessageSegment =
  | { type: 'text'; value: string }
  | { type: 'bold'; value: string }
  | { type: 'code'; value: string }

/** Markdown mínimo de las respuestas: `**negrita**` y `` `código` ``, línea por línea. */
export function parseMessage(text: string): MessageSegment[][] {
  return text.split('\n').map((line) =>
    line
      .split(/(\*\*.*?\*\*|`.*?`)/g)
      .filter(Boolean)
      .map((part): MessageSegment => {
        if (part.length > 4 && part.startsWith('**') && part.endsWith('**')) {
          return { type: 'bold', value: part.slice(2, -2) }
        }
        if (part.length > 2 && part.startsWith('`') && part.endsWith('`')) {
          return { type: 'code', value: part.slice(1, -1) }
        }
        return { type: 'text', value: part }
      }),
  )
}
