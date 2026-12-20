import { describe, expect, it } from 'vitest'

import { type Capability, ROLE_CAPABILITIES, roleCan } from './index'

describe('roleCan', () => {
  it('el superadministrador tiene todas las capacidades', () => {
    for (const capability of Object.keys(ROLE_CAPABILITIES) as Capability[]) {
      expect(roleCan('superadmin', capability)).toBe(true)
    }
  })

  it('el administrador opera todo menos integraciones, referencia de API y roles', () => {
    expect(roleCan('administrador', 'participants.write')).toBe(true)
    expect(roleCan('administrador', 'deliveries.send')).toBe(true)
    expect(roleCan('administrador', 'users.manage')).toBe(true)
    expect(roleCan('administrador', 'integrations.manage')).toBe(false)
    expect(roleCan('administrador', 'api-reference.view')).toBe(false)
    expect(roleCan('administrador', 'users.assign-role')).toBe(false)
  })

  it('el cliente solo lee resumen, invitados, mesas, asistencia y envíos, y gestiona su cuenta', () => {
    const allowed = (Object.keys(ROLE_CAPABILITIES) as Capability[]).filter((c) =>
      roleCan('cliente', c),
    )
    expect(allowed).toEqual([
      'dashboard.view',
      'participants.view',
      'seating.view',
      'attendance.view',
      'deliveries.view',
      'account.manage',
    ])
  })

  it('sin rol (aún cargando) no permite nada', () => {
    expect(roleCan(null, 'dashboard.view')).toBe(false)
    expect(roleCan(undefined, 'account.manage')).toBe(false)
  })
})
