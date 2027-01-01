import { referenceTagStyles as styles } from './reference-tag.styles'

interface IReferenceTagProps {
  reference: string
  title?: string
}

/**
 * "Ref. 4F2K": identifica a un invitado o un quinceaños ante soporte. No es un secreto ni abre nada.
 * Sin referencia no pinta nada.
 */
export function ReferenceTag({ reference, title }: IReferenceTagProps) {
  if (!reference) return null
  return (
    <span className={styles.root} title={title}>
      Ref. <span className={styles.value}>{reference}</span>
    </span>
  )
}
