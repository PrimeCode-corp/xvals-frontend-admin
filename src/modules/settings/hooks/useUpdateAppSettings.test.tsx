import { waitFor } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { renderHookWithProviders } from '@/test/render'

import { settingsKeys } from '../constants/settings.keys'
import { useUpdateAppSettings } from './useUpdateAppSettings'

describe('useUpdateAppSettings', () => {
  it('al guardar, usa la respuesta del backend y refresca los participantes', async () => {
    const { result, queryClient } = renderHookWithProviders(() => useUpdateAppSettings())
    // Lista de participantes ya cargada antes de cambiar la configuración
    queryClient.setQueryData(['participants', 'list', 1], [])

    result.current.mutate({ dni_obligatorio: false })
    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    // La configuración (y sus `faltantes`) es la que devolvió el PATCH, no el formulario local
    expect(queryClient.getQueryData(settingsKeys.detail(1))).toMatchObject({
      dni_obligatorio: false,
    })
    // `datos_faltantes` depende de la configuración: la lista se vuelve a pedir al backend
    expect(queryClient.getQueryState(['participants', 'list', 1])?.isInvalidated).toBe(true)
  })
})
