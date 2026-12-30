import { AxiosError, AxiosHeaders } from 'axios'
import { describe, expect, it, vi } from 'vitest'

import type { SendBatchResult } from '../types/send-batch.schemas'
import { accumulateBatch, countSkipped, createSendKey, runSendBatch } from './send-batch'

const batch = (changes: Partial<SendBatchResult> & Record<string, unknown> = {}) =>
  ({
    total_procesados: 1,
    enviados_exitosos: 1,
    fallidos: 0,
    dudosos: 0,
    lote: 4,
    terminado: false,
    pendientes: 2,
    en_curso: 0,
    retomado: false,
    omitidos_ya_enviados: 0,
    omitidos_dudosos: 0,
    ...changes,
  }) satisfies SendBatchResult

const httpError = (status: number) =>
  new AxiosError('x', undefined, undefined, undefined, {
    status,
    statusText: '',
    data: {},
    headers: {},
    config: { headers: new AxiosHeaders() },
  })

describe('accumulateBatch', () => {
  it('usa los totales del lote y los últimos omitidos, y junta los detalles', () => {
    const first = batch({
      omitidos_ya_enviados: 3,
      detalles: [{ invitado_id: 1, nombre: 'Ana', resultado: { success: false } }],
    })
    const total = accumulateBatch<SendBatchResult>(
      first,
      batch({
        acumulado: { enviados: 5, fallidos: 1, dudosos: 1 },
        omitidos_ya_enviados: 2,
        detalles: [{ invitado_id: 2, nombre: 'Bruno', resultado: { success: true } }],
      }),
    )
    expect(total).toMatchObject({ total_procesados: 7, enviados_exitosos: 5, dudosos: 1 })
    expect(total.detalles?.map((d) => d.nombre)).toEqual(['Ana', 'Bruno'])
    expect(countSkipped(total)).toBe(2)
  })
})

describe('runSendBatch', () => {
  it('lanza si el backend rechaza abrirlo', async () => {
    const error = httpError(403)
    await expect(
      runSendBatch({ start: () => Promise.reject(error), resume: vi.fn() }),
    ).rejects.toBe(error)
  })

  it('sin avance espera antes de pedir otra tanda y, si no cambia, se pausa', async () => {
    vi.useFakeTimers()
    try {
      const resume = vi.fn(async () => batch({ total_procesados: 0, enviados_exitosos: 0 }))
      const run = runSendBatch({ start: async () => batch(), resume })
      await vi.advanceTimersByTimeAsync(2_000)
      expect(resume).toHaveBeenCalledTimes(1)
      await vi.advanceTimersByTimeAsync(80_000)
      expect((await run).pause?.title).toBe('El envío no avanza')
      expect(resume.mock.calls.length).toBeLessThanOrEqual(26)
    } finally {
      vi.useRealTimers()
    }
  })

  it('si otra pestaña va enviando, sigue hasta el final sin pausarse', async () => {
    vi.useFakeTimers()
    try {
      const resume = vi
        .fn<() => Promise<SendBatchResult>>()
        .mockResolvedValueOnce(batch({ total_procesados: 0, enviados_exitosos: 0, pendientes: 1 }))
        .mockResolvedValueOnce(
          batch({ total_procesados: 0, enviados_exitosos: 0, pendientes: 0, terminado: true }),
        )
      const run = runSendBatch<SendBatchResult>({ start: async () => batch(), resume })
      await vi.advanceTimersByTimeAsync(10_000)
      expect((await run).pause).toBeNull()
    } finally {
      vi.useRealTimers()
    }
  })

  it('espera los correos en curso de otra petición hasta que el servidor los resuelve', async () => {
    vi.useFakeTimers()
    try {
      const startedAt = Date.now()
      const idle = { total_procesados: 0, enviados_exitosos: 0 }
      const resume = vi.fn(async () =>
        Date.now() - startedAt < 63_000
          ? batch({ ...idle, pendientes: 1, en_curso: 1 })
          : batch({ ...idle, pendientes: 0, terminado: true }),
      )
      const run = runSendBatch<SendBatchResult>({
        start: async () => batch({ pendientes: 1, en_curso: 1 }),
        resume,
      })
      // Tampoco la primera se pide enseguida
      await vi.advanceTimersByTimeAsync(1_000)
      expect(resume).not.toHaveBeenCalled()
      await vi.advanceTimersByTimeAsync(70_000)
      expect((await run).pause).toBeNull()
    } finally {
      vi.useRealTimers()
    }
  })

  it.each([
    [500, true],
    [404, false],
  ])('un %i al continuar conserva lo hecho (se puede seguir: %s)', async (status, canResume) => {
    const { result, pause } = await runSendBatch({
      start: async () => batch(),
      resume: () => Promise.reject(httpError(status)),
    })
    expect(result?.enviados_exitosos).toBe(1)
    expect(pause?.canResume).toBe(canResume)
  })

  it('con el evento eliminado no ofrece continuar', async () => {
    const { pause } = await runSendBatch({
      start: async () => batch({ detenido: { motivo: 'evento_eliminado' } }),
      resume: vi.fn(),
    })
    expect(pause?.canResume).toBe(false)
  })
})

describe('createSendKey', () => {
  it('cabe en 64 caracteres y no se repite', () => {
    expect(createSendKey()).toMatch(/^[0-9a-f]{32}$/)
    expect(createSendKey()).not.toBe(createSendKey())
  })
})
