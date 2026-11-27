import { BrowserRouter, Route, Routes } from 'react-router'

import { MainLayout } from '@/app/layouts/MainLayout'
import { NotFoundPage } from '@/app/pages/not-found'
import { GuestRoute, LoginPage, ProtectedRoute } from '@/modules/auth'
import { HomePage } from '@/modules/home'

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Rutas de invitado: solo sin sesión, sin layout */}
        <Route element={<GuestRoute />}>
          <Route path="login" element={<LoginPage />} />
        </Route>

        {/* Rutas privadas: requieren sesión y usan MainLayout */}
        <Route element={<ProtectedRoute />}>
          <Route element={<MainLayout />}>
            <Route index element={<HomePage />} />
          </Route>
        </Route>

        {/* 404 sin layout. El AppErrorBoundary global de AppProviders cubre todas las rutas. */}
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
  )
}
