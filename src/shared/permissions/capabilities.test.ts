import { describe, expect, it } from 'vitest'

import {
  apiRoleSchema,
  type Capability,
  type Role,
  ROLE_CAPABILITIES,
  roleCan,
  roleSchema,
} from './index'

const allowedFor = (role: Role) =>
  (Object.keys(ROLE_CAPABILITIES) as Capability[]).filter((c) => roleCan(role, c))

describe('roleCan', () => {
  it('el superadministrador tiene todas las capacidades', () => {
    for (const capability of Object.keys(ROLE_CAPABILITIES) as Capability[]) {
      expect(roleCan('superadmin', capability)).toBe(true)
    }
  })

  it('el administrador ve los detalles del sistema, sin cambiar roles ni la configuración global', () => {
    expect(allowedFor('administrador')).toEqual([
      'events.view',
      'dashboard.view',
      'participants.view',
      'seating.view',
      'attendance.view',
      'system.details',
      'account.manage',
    ])
  })

  it.each(['planner', 'anfitrion', 'cliente'] as const)(
    '%s: por su rol solo ve; lo demás lo decide el backend en cada evento',
    (role) => {
      expect(allowedFor(role)).toEqual([
        'events.view',
        'dashboard.view',
        'participants.view',
        'seating.view',
        'attendance.view',
        'account.manage',
      ])
    },
  )

  it('un rol desconocido no permite nada', () => {
    for (const capability of Object.keys(ROLE_CAPABILITIES) as Capability[]) {
      expect(roleCan('desconocido', capability)).toBe(false)
    }
  })

  it('sin rol (aún cargando) no permite nada', () => {
    expect(roleCan(null, 'dashboard.view')).toBe(false)
    expect(roleCan(undefined, 'account.manage')).toBe(false)
  })
})

describe('apiRoleSchema', () => {
  it.each(['superadmin', 'administrador', 'planner', 'anfitrion', 'cliente'])(
    'conserva el rol conocido %s',
    (role) => {
      expect(apiRoleSchema.parse(role)).toBe(role)
    },
  )

  it.each(['supervisor', '', null])('degrada %j a desconocido', (role) => {
    expect(apiRoleSchema.parse(role)).toBe('desconocido')
  })

  it('el schema de los formularios no acepta un rol desconocido', () => {
    expect(roleSchema.safeParse('desconocido').success).toBe(false)
  })
})
