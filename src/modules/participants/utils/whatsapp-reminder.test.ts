import { describe, expect, it } from 'vitest'

import {
  buildReminderMessage,
  buildWhatsAppReminderUrl,
  reminderName,
  toWhatsAppPhone,
} from './whatsapp-reminder'

const participant = { nombres: 'Ana María', ap_paterno: 'Quispe', telefono: '+51987654321' }

describe('reminderName', () => {
  it('une nombres y apellido paterno', () => {
    expect(reminderName(participant)).toBe('Ana María Quispe')
  })

  it('usa solo los nombres si no tiene apellido paterno', () => {
    expect(reminderName({ ...participant, ap_paterno: null })).toBe('Ana María')
    expect(reminderName({ ...participant, ap_paterno: '  ' })).toBe('Ana María')
  })

  it('queda vacío sin nombres ni apellido', () => {
    expect(reminderName({ ...participant, nombres: null, ap_paterno: undefined })).toBe('')
  })
})

describe('toWhatsAppPhone', () => {
  it('deja solo dígitos, sin "+" ni espacios', () => {
    expect(toWhatsAppPhone('+51 987 654 321')).toBe('51987654321')
    expect(toWhatsAppPhone('+51-987-654-321')).toBe('51987654321')
  })

  it('queda vacío sin teléfono', () => {
    expect(toWhatsAppPhone(null)).toBe('')
    expect(toWhatsAppPhone('')).toBe('')
  })
})

describe('buildReminderMessage', () => {
  it('nombra a la quinceañera solo por su primer nombre', () => {
    expect(buildReminderMessage(participant, 'Amanda Claribel')).toContain(
      'Para el XV años de la señorita Amanda. Por el momento',
    )
  })

  it('sin el nombre de la quinceañera, no corta el texto neutro del backend', () => {
    expect(buildReminderMessage(participant, 'la quinceañera')).toContain(
      'Para el XV años de la quinceañera. Por el momento',
    )
  })

  it('arma la plantilla con nombres, apellido paterno y la quinceañera', () => {
    expect(buildReminderMessage(participant, 'Amanda')).toBe(
      'Hola, buen dia Ana María Quispe. Nos comunicamos de parte de XVals - Invitaciones digitales. ' +
        'Para el XV años de la señorita Amanda. Por el momento su asistencia nos figura como ' +
        'pendiente ¿Podria comentarnos si ha tenido algún inconveniente al momento de la ' +
        'confirmación? 😃',
    )
  })

  it('omite el nombre si no tiene', () => {
    const message = buildReminderMessage({ ...participant, nombres: '', ap_paterno: '' }, 'Amanda')
    expect(message.startsWith('Hola, buen dia. Nos comunicamos')).toBe(true)
  })
})

describe('buildWhatsAppReminderUrl', () => {
  it('arma el enlace de WhatsApp Web con el número normalizado y el texto codificado', () => {
    const url = buildWhatsAppReminderUrl({ ...participant, telefono: '+51 987 654 321' }, 'Amanda')

    expect(url).toBe(
      `https://web.whatsapp.com/send?phone=51987654321&text=${encodeURIComponent(
        buildReminderMessage(participant, 'Amanda'),
      )}`,
    )
  })

  it('codifica el emoji y lo recupera intacto', () => {
    const url = new URL(buildWhatsAppReminderUrl(participant, 'Amanda')!)

    expect(url.search).toContain('%F0%9F%98%83')
    expect(url.searchParams.get('phone')).toBe('51987654321')
    expect(url.searchParams.get('text')).toBe(buildReminderMessage(participant, 'Amanda'))
  })

  it('devuelve null sin teléfono', () => {
    expect(buildWhatsAppReminderUrl({ ...participant, telefono: null }, 'Amanda')).toBeNull()
    expect(buildWhatsAppReminderUrl({ ...participant, telefono: ' + ' }, 'Amanda')).toBeNull()
  })
})
