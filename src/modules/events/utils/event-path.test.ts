import { describe, expect, it } from 'vitest'

import { eventIdFromPath, eventPath, eventSection } from './event-path'

describe('eventIdFromPath', () => {
  it('lee el id del evento en cualquiera de sus secciones', () => {
    expect(eventIdFromPath('/quinceanos/12')).toBe(12)
    expect(eventIdFromPath('/quinceanos/12/mesas')).toBe(12)
  })

  it.each([
    '/',
    '/quinceanos',
    '/seguridad',
    '/quinceanos/abc',
    '/quinceanos/0',
    '/quinceanos/1.5',
  ])('es null en %s', (path) => {
    expect(eventIdFromPath(path)).toBeNull()
  })
})

describe('eventSection', () => {
  it('es la ruta dentro del evento, o null fuera de uno', () => {
    expect(eventSection('/quinceanos/12')).toBe('/')
    expect(eventSection('/quinceanos/12/mesas')).toBe('/mesas')
    expect(eventSection('/quinceanos')).toBeNull()
    expect(eventSection('/seguridad')).toBeNull()
  })
})

describe('eventPath', () => {
  it('arma la ruta de una sección, con sus parámetros', () => {
    expect(eventPath(12)).toBe('/quinceanos/12')
    expect(eventPath(12, '/')).toBe('/quinceanos/12')
    expect(eventPath(12, '/?a=1')).toBe('/quinceanos/12?a=1')
    expect(eventPath(12, '/participantes?incompletos=1')).toBe(
      '/quinceanos/12/participantes?incompletos=1',
    )
  })
})
