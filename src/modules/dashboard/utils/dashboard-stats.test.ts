import { describe, expect, it } from 'vitest'

import { extraPasses } from './dashboard-stats'

describe('extraPasses', () => {
  it('descuenta el pase de titular de cada invitado', () => {
    // 3 invitados con 0, 1 y 2 pases extra
    expect(extraPasses(6, 3)).toBe(3)
  })

  it('es 0 si nadie lleva pases extra o si no hay invitados', () => {
    expect(extraPasses(2, 2)).toBe(0)
    expect(extraPasses(0, 0)).toBe(0)
  })
})
