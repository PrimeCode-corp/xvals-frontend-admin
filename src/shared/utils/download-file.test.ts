import { describe, expect, it } from 'vitest'

import { filenameFromDisposition } from './download-file'

describe('filenameFromDisposition', () => {
  it('lee el nombre del header', () => {
    expect(
      filenameFromDisposition('attachment; filename="participantes_2026-11-29.xlsx"', 'x.xlsx'),
    ).toBe('participantes_2026-11-29.xlsx')
  })

  it('usa el nombre por defecto si no hay header', () => {
    expect(filenameFromDisposition(undefined, 'x.xlsx')).toBe('x.xlsx')
  })
})
