import { describe, expect, it } from 'vitest'

import { DEFAULT_PARTICIPANT_FIELDS } from '@/modules/settings'

import { buildCompanionsRequest, type SavedCompanion, toRows } from '../utils/companions'
import { getCompanionsFormSchema } from './companions.schemas'
import { deletedParticipantListSchema } from './deleted-participants.schemas'
import {
  getEditParticipantFormSchema,
  participantListSchema,
  participantResponseListSchema,
  participantSchema,
} from './participants.schemas'

/**
 * Lo que devuelve el backend tras `anonimizar_invitados` (`InvitadoSerializer`): los nombres pasan a
 * un texto fijo y lo demás que identifica, a vacío. Estado, edad, pases, mesa e ingreso se conservan.
 */
const PASSES = [
  {
    id: 1,
    numero: 1,
    es_titular: true,
    nombre_completo: 'Invitado anonimizado',
    dni: '',
    fecha_nacimiento: null,
    edad: null,
    ingreso_en: '2026-12-20T20:05:00-05:00',
    nombres: null,
    apellidos: null,
  },
  {
    id: 2,
    numero: 2,
    es_titular: false,
    nombre_completo: 'Acompañante anonimizado',
    dni: '',
    fecha_nacimiento: null,
    edad: 11,
    ingreso_en: '2026-12-20T20:05:00-05:00',
    nombres: 'Acompañante anonimizado',
    apellidos: '',
  },
  // Creado en la puerta, sin datos: la anonimización no lo toca
  {
    id: 3,
    numero: 3,
    es_titular: false,
    nombre_completo: '',
    dni: '',
    fecha_nacimiento: null,
    edad: null,
    ingreso_en: '2026-12-20T20:05:00-05:00',
    nombres: '',
    apellidos: '',
  },
]

const ANONYMIZED = {
  id: 7,
  evento: 3,
  nombre_completo: 'Invitado anonimizado',
  nombres: 'Invitado anonimizado',
  ap_paterno: '',
  ap_materno: '',
  telefono: '',
  correo: '',
  pases_asignados: 2,
  pases_totales: 3,
  token: 'token-nuevo',
  estado: 'confirmado',
  pases_confirmados: 3,
  consentimiento: true,
  consentimiento_en: '2026-12-01T10:00:00-05:00',
  dni: '',
  tipo_doc: 'DNI',
  documento: '',
  fecha_nacimiento: null,
  edad: 12,
  restricciones_alimentarias: '',
  mensaje_para_quinceanera: '',
  respondido_en: '2026-12-01T10:00:00-05:00',
  canal_preferido: 'correo',
  ultima_respuesta: {
    id: 21,
    asistencia: 'si',
    verificado_por: 'correo',
    canal_confirmacion: 'correo',
    confirmacion_enviada: true,
    creado_en: '2026-12-01T10:00:00-05:00',
  },
  datos_faltantes: [],
  invitacion_bloqueada: false,
  contacto_faltante: [],
  invitacion_manual: {
    registrada_en: '2026-11-20T10:00:00-05:00',
    total: 1,
    registrada_por: 'Ana Planner',
  },
  respuesta_vigente_id: 21,
  puede_revertir: true,
  total_respuestas: 2,
  inscripcion_registrada: true,
  puede_inscribir: false,
  puede_editar_edad: true,
  tutor: {
    consentimiento: true,
    consentimiento_en: '2026-12-01T10:00:00-05:00',
    dni: '',
    nombre: '',
    parentesco: '',
  },
  activa: true,
  vence: null,
  pases: PASSES,
  mesa: { id: 4, numero: 1, nombre: '' },
  origen: 'panel',
  notas_internas: '',
  enlace_invitacion: 'https://www.xvals.net/i/token-nuevo',
  ultimo_envio: null,
  ultimo_envio_correo: {
    id: 31,
    estado: 'fallido',
    dudoso: false,
    proveedor_id: '',
    error_codigo: '550',
    error_detalle: '',
    enviado_en: null,
  },
  creado_en: '2026-11-01T10:00:00-05:00',
  anonimizado: true,
}

describe('invitado anonimizado', () => {
  it('la lista carga, también con varios de nombre idéntico', () => {
    const list = participantListSchema.parse([
      ANONYMIZED,
      {
        ...ANONYMIZED,
        id: 8,
        estado: 'pendiente',
        respuesta_vigente_id: null,
        respondido_en: null,
        edad: null,
        tutor: null,
        consentimiento: false,
        consentimiento_en: null,
        mesa: null,
        pases: [],
      },
    ])

    expect(list.map((p) => p.nombre_visible)).toEqual([
      'Invitado anonimizado',
      'Invitado anonimizado',
    ])
  })

  it('el detalle conserva lo que no identifica y no avisa de datos faltantes', () => {
    expect(participantSchema.parse(ANONYMIZED)).toMatchObject({
      estado: 'confirmado',
      edad: 12,
      pases_totales: 3,
      mesa: { numero: 1 },
      datos_faltantes: [],
      invitacion_bloqueada: false,
      contacto_faltante: [],
    })
  })

  it('con el DNI, las alergias y el mensaje inactivos en Ajustes (null), también carga', () => {
    const inactive = {
      ...ANONYMIZED,
      dni: null,
      documento: null,
      tipo_doc: null,
      restricciones_alimentarias: null,
      mensaje_para_quinceanera: null,
      pases: PASSES.map((pass) => ({ ...pass, dni: null })),
    }

    expect(participantSchema.safeParse(inactive).success).toBe(true)
  })

  it('se le puede corregir otro dato sin completar el correo ni el celular', () => {
    const participant = participantSchema.parse(ANONYMIZED)
    const schema = getEditParticipantFormSchema(DEFAULT_PARTICIPANT_FIELDS, participant)
    const values = {
      nombres: 'Invitado anonimizado',
      ap_paterno: '',
      ap_materno: '',
      telefono: '',
      correo: '',
      dni: '',
      pases_asignados: 2,
      estado: 'confirmado',
      pases_confirmados: 2,
      edad: '12',
      notas_internas: '',
    }

    expect(schema.safeParse(values).success).toBe(true)
  })

  it('el historial de respuestas carga sin alergias, mensaje ni datos del tutor', () => {
    const response = {
      id: 21,
      asistencia: 'si',
      edad: 12,
      alergias: '',
      mensaje: '',
      consentimiento: 'tutor',
      tutor_parentesco: '',
      tutor_nombre: '',
      tutor_dni: '',
      verificado_por: 'correo',
      registrado_por: null,
      canal_confirmacion: 'correo',
      confirmacion_enviada: true,
      creado_en: '2026-12-01T10:00:00-05:00',
      vigente: true,
    }
    const enrolled = {
      ...response,
      id: 20,
      verificado_por: 'panel',
      registrado_por: 'Ana Planner',
      vigente: false,
    }

    expect(participantResponseListSchema.parse([response, enrolled])).toHaveLength(2)
  })

  it('sus acompañantes se abren en el formulario y guardar sin tocar nada no los cambia', () => {
    const participant = participantSchema.parse(ANONYMIZED)
    const saved = (participant.pases ?? []).filter((p) => !p.es_titular) as SavedCompanion[]
    const rows = toRows(saved, participant.pases_asignados)

    expect(getCompanionsFormSchema(saved, true).safeParse({ rows }).success).toBe(true)
    expect(buildCompanionsRequest(rows, saved)).toMatchObject({
      payload: [{ id: 2 }, { id: 3 }],
      hasChanges: false,
    })
  })

  it('la lista de eliminados carga', () => {
    const deleted = {
      id: 9,
      nombre_completo: 'Invitado anonimizado',
      correo: '',
      telefono: '',
      tipo_doc: 'DNI',
      documento: '',
      estado: 'confirmado',
      activa: true,
      pases_asignados: 0,
      eliminado_en: '2026-12-10T10:00:00-05:00',
      eliminado_por: { id: '5', name: 'Ana Planner' },
      eliminado_por_tipo: 'usuario',
      mesa_anterior: 1,
      aviso_cancelacion: null,
      anonimizado: true,
    }

    expect(
      deletedParticipantListSchema.parse({ total: 1, invitados: [deleted] }).invitados[0],
    ).toMatchObject({ nombre_visible: 'Invitado anonimizado', anonimizado: true })

    const { anonimizado: _, ...previous } = deleted
    expect(
      deletedParticipantListSchema.parse({ total: 1, invitados: [previous] }).invitados[0],
    ).toMatchObject({ anonimizado: false })
  })

  it('con un backend que aún no manda la clave, se lee como no anonimizado', () => {
    const { anonimizado: _, ...previous } = ANONYMIZED
    expect(participantSchema.parse(previous).anonimizado).toBe(false)
  })
})
