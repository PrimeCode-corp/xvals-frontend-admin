/** Cantidad con su sustantivo: `countLabel(1, 'pase', 'pases')` → "1 pase". */
export function countLabel(count: number, singular: string, plural: string): string {
  return `${count} ${count === 1 ? singular : plural}`
}
