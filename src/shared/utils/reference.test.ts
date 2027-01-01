import { describe, expect, it } from 'vitest'

import { fullReference, matchesReference } from './reference'

describe('matchesReference', () => {
  it.each([
    '4F2K',
    '4f2k',
    ' 4f 2k ',
    'Ref. 4F2K',
    'KX7M-4F2K',
    'kx7m4f2k',
    'kx7m 4f2k',
    'Referencia: KX7M – 4F2K',
  ])('encuentra KX7M-4F2K con "%s"', (search) =>
    expect(matchesReference('4F2K', search, 'KX7M')).toBe(true),
  )

  it.each(['4F', '2K', '4F2X', 'KX7M', 'B9TR-4F2K', 'KX7M-4F2', '', '  ', 'Ref. '])(
    'no la encuentra con "%s"',
    (search) => expect(matchesReference('4F2K', search, 'KX7M')).toBe(false),
  )

  it('sin la del quinceaños, busca por la del invitado', () => {
    expect(matchesReference('4F2K', '4f2k', '')).toBe(true)
    expect(matchesReference('4F2K', 'KX7M-4F2K', '')).toBe(false)
  })

  it('sin la del invitado nunca coincide', () => {
    expect(matchesReference('', '', '')).toBe(false)
    expect(matchesReference('', 'KX7M', 'KX7M')).toBe(false)
  })
})

describe('fullReference', () => {
  it('une la del quinceaños y la del invitado, si las hay', () => {
    expect(fullReference('KX7M', '4F2K')).toBe('KX7M-4F2K')
    expect(fullReference('', '4F2K')).toBe('4F2K')
    expect(fullReference('KX7M', '')).toBe('')
  })
})
