import { BrowserRouter, Route, Routes } from 'react-router'

import { MainLayout } from '@/app/layouts/MainLayout'
import { NotFoundPage } from '@/app/pages/not-found'
import { API_REFERENCE_ROUTES, ApiReferencePage } from '@/modules/api-reference'
import { ATTENDANCE_ROUTES, AttendancePage } from '@/modules/attendance'
import {
  AUTH_ROUTES,
  ForgotPasswordPage,
  GuestRoute,
  LoginPage,
  ProtectedRoute,
  ResetPasswordPage,
} from '@/modules/auth'
import { CHAT_ROUTES, ChatPage } from '@/modules/chat'
import { DashboardPage } from '@/modules/dashboard'
import { DELIVERIES_ROUTES, DeliveriesPage } from '@/modules/deliveries'
import { INTEGRATIONS_ROUTES, IntegrationsPage } from '@/modules/integrations'
import { INVITATION_ROUTES, InvitationPage } from '@/modules/invitation'
import { PARTICIPANTS_ROUTES, ParticipantsPage } from '@/modules/participants'
import { SEATING_ROUTES, SeatingPage } from '@/modules/seating'
import { SECURITY_ROUTES, SecurityPage } from '@/modules/security'
import { SETTINGS_ROUTES, SettingsPage } from '@/modules/settings'

import { RequirePermission } from './RequirePermission'

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Rutas de invitado: solo sin sesión, sin layout */}
        <Route element={<GuestRoute />}>
          <Route path={AUTH_ROUTES.LOGIN} element={<LoginPage />} />
          <Route path={AUTH_ROUTES.FORGOT_PASSWORD} element={<ForgotPasswordPage />} />
        </Route>

        {/* Enlace del correo para restablecer la contraseña: por token, con o sin sesión, sin layout */}
        <Route path={AUTH_ROUTES.RESET_PASSWORD} element={<ResetPasswordPage />} />

        {/* Página pública del invitado: con o sin sesión, sin layout */}
        <Route path={INVITATION_ROUTES.PAGE} element={<InvitationPage />} />

        {/* Rutas privadas: requieren sesión y usan MainLayout */}
        <Route element={<ProtectedRoute />}>
          <Route element={<MainLayout />}>
            {/* Cada página exige su capacidad (mapa en @/shared/permissions) */}
            <Route
              index
              element={
                <RequirePermission capability="dashboard.view">
                  <DashboardPage />
                </RequirePermission>
              }
            />
            <Route
              path={PARTICIPANTS_ROUTES.LIST}
              element={
                <RequirePermission capability="participants.view">
                  <ParticipantsPage />
                </RequirePermission>
              }
            />
            <Route
              path={ATTENDANCE_ROUTES.PAGE}
              element={
                <RequirePermission capability="attendance.view">
                  <AttendancePage />
                </RequirePermission>
              }
            />
            <Route
              path={SEATING_ROUTES.PAGE}
              element={
                <RequirePermission capability="seating.view">
                  <SeatingPage />
                </RequirePermission>
              }
            />
            <Route
              path={CHAT_ROUTES.PAGE}
              element={
                <RequirePermission capability="chat.use">
                  <ChatPage />
                </RequirePermission>
              }
            />
            <Route
              path={DELIVERIES_ROUTES.PAGE}
              element={
                <RequirePermission capability="deliveries.view">
                  <DeliveriesPage />
                </RequirePermission>
              }
            />
            <Route
              path={INTEGRATIONS_ROUTES.PAGE}
              element={
                <RequirePermission capability="integrations.manage">
                  <IntegrationsPage />
                </RequirePermission>
              }
            />
            <Route
              path={SETTINGS_ROUTES.PAGE}
              element={
                <RequirePermission capability="settings.manage">
                  <SettingsPage incompleteParticipantsHref={PARTICIPANTS_ROUTES.INCOMPLETE} />
                </RequirePermission>
              }
            />
            <Route
              path={SECURITY_ROUTES.PAGE}
              element={
                <RequirePermission capability="account.manage">
                  <SecurityPage />
                </RequirePermission>
              }
            />
            <Route
              path={API_REFERENCE_ROUTES.PAGE}
              element={
                <RequirePermission capability="api-reference.view">
                  <ApiReferencePage />
                </RequirePermission>
              }
            />
          </Route>
        </Route>

        {/* 404 sin layout. El AppErrorBoundary global de AppProviders cubre todas las rutas. */}
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
  )
}
