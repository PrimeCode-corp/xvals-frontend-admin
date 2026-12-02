import { BrowserRouter, Route, Routes } from 'react-router'

import { MainLayout } from '@/app/layouts/MainLayout'
import { NotFoundPage } from '@/app/pages/not-found'
import { API_REFERENCE_ROUTES, ApiReferencePage } from '@/modules/api-reference'
import { GuestRoute, LoginPage, ProtectedRoute } from '@/modules/auth'
import { CHAT_ROUTES, ChatPage } from '@/modules/chat'
import { DashboardPage } from '@/modules/dashboard'
import { DELIVERIES_ROUTES, DeliveriesPage } from '@/modules/deliveries'
import { INTEGRATIONS_ROUTES, IntegrationsPage } from '@/modules/integrations'
import { INVITATION_ROUTES, InvitationPage } from '@/modules/invitation'
import { PARTICIPANTS_ROUTES, ParticipantsPage } from '@/modules/participants'
import { SETTINGS_ROUTES, SettingsPage } from '@/modules/settings'

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Rutas de invitado: solo sin sesión, sin layout */}
        <Route element={<GuestRoute />}>
          <Route path="login" element={<LoginPage />} />
        </Route>

        {/* Página pública del invitado: con o sin sesión, sin layout */}
        <Route path={INVITATION_ROUTES.PAGE} element={<InvitationPage />} />

        {/* Rutas privadas: requieren sesión y usan MainLayout */}
        <Route element={<ProtectedRoute />}>
          <Route element={<MainLayout />}>
            <Route index element={<DashboardPage />} />
            <Route path={PARTICIPANTS_ROUTES.LIST} element={<ParticipantsPage />} />
            <Route path={CHAT_ROUTES.PAGE} element={<ChatPage />} />
            <Route path={DELIVERIES_ROUTES.PAGE} element={<DeliveriesPage />} />
            <Route path={INTEGRATIONS_ROUTES.PAGE} element={<IntegrationsPage />} />
            <Route
              path={SETTINGS_ROUTES.PAGE}
              element={<SettingsPage incompleteParticipantsHref={PARTICIPANTS_ROUTES.INCOMPLETE} />}
            />
            <Route path={API_REFERENCE_ROUTES.PAGE} element={<ApiReferencePage />} />
          </Route>
        </Route>

        {/* 404 sin layout. El AppErrorBoundary global de AppProviders cubre todas las rutas. */}
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
  )
}
