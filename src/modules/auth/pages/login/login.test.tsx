import { screen } from '@testing-library/react'
import { Route, Routes } from 'react-router'
import { describe, expect, it } from 'vitest'

import { renderWithProviders } from '@/test/render'

import { useAuthSessionStore } from '../../stores/auth.store'
import { LoginPage } from './login'

function renderLogin() {
  return renderWithProviders(
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/" element={<p>Inicio</p>} />
    </Routes>,
    { initialEntries: ['/login'] },
  )
}

describe('LoginPage', () => {
  it('al enviar vacío muestra los errores de validación', async () => {
    const { user } = renderLogin()

    await user.click(screen.getByRole('button', { name: 'Ingresar' }))

    expect(await screen.findByText('El email es obligatorio')).toBeInTheDocument()
    expect(screen.getByText('La contraseña es obligatoria')).toBeInTheDocument()
    expect(screen.getByLabelText('Email')).toHaveAttribute('aria-invalid', 'true')
    // RHF enfoca el primer campo inválido: el ref de register llega al <input> de Base UI.
    expect(screen.getByLabelText('Email')).toHaveFocus()
  })

  it('con credenciales válidas inicia sesión y redirige', async () => {
    const { user } = renderLogin()

    await user.type(screen.getByLabelText('Email'), 'ana@example.com')
    await user.type(screen.getByLabelText('Contraseña'), 'secreto')
    await user.click(screen.getByRole('button', { name: 'Ingresar' }))

    expect(await screen.findByText('Inicio')).toBeInTheDocument()
    expect(useAuthSessionStore.getState().token).not.toBeNull()
  })
})
