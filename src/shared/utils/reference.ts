/** Se compara sin espacios, guiones ni mayúsculas, y sin el "Ref." con el que se muestra. */
function normalizeReference(text: string): string {
  return text
    .replace(/^\s*ref(?:erencia)?[.:\s]/i, '')
    .replace(/[\s\-–—]+/g, '')
    .toUpperCase()
}

/** "KX7M-4F2K": quinceaños e invitado. Sin la del quinceaños, solo la del invitado; sin esta, `''`. */
export function fullReference(eventReference: string, reference: string): string {
  return reference && [eventReference, reference].filter(Boolean).join('-')
}

/**
 * Lo que se busca es la referencia del invitado, sola o completa. Tiene que estar entera: por partes,
 * unas cifras de un celular traerían a otros. Con la de otro quinceaños no coincide.
 */
export function matchesReference(
  reference: string,
  search: string,
  eventReference: string,
): boolean {
  if (!reference) return false
  const q = normalizeReference(search)
  return (
    q === normalizeReference(reference) ||
    q === normalizeReference(fullReference(eventReference, reference))
  )
}
