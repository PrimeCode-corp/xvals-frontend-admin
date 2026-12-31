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
import {
  EVENTS_ROUTES,
  EventsPage,
  useEventHref,
  useEvents,
  WebInvitationPage,
} from '@/modules/events'
import { INTEGRATIONS_ROUTES, IntegrationsPage } from '@/modules/integrations'
import {
  DeletedParticipantsPage,
  PARTICIPANTS_ROUTES,
  ParticipantsPage,
} from '@/modules/participants'
import { SEATING_ROUTES, SeatingPage } from '@/modules/seating'
import { SECURITY_ROUTES, SecurityPage } from '@/modules/security'
import { SETTINGS_ROUTES, SettingsPage } from '@/modules/settings'
import { quinceaneraFullName } from '@/shared/utils/event-info'

import { ActiveEventRedirect } from './ActiveEventRedirect'
import { EventScope } from './EventScope'
import { RequirePermission } from './RequirePermission'

/** Secciones de un evento: `/quinceanos/:eventId/<sección>`. */
const EVENT_SECTIONS = [
  PARTICIPANTS_ROUTES.LIST,
  PARTICIPANTS_ROUTES.DELETED,
  ATTENDANCE_ROUTES.PAGE,
  SEATING_ROUTES.PAGE,
  CHAT_ROUTES.PAGE,
  DELIVERIES_ROUTES.PAGE,
  EVENTS_ROUTES.WEB_INVITATION,
  SETTINGS_ROUTES.PAGE,
]

/** Ruta de una sección, relativa a la del evento. */
const inEvent = (section: string) => section.replace(/^\//, '')

/** Seguridad, con los quinceaños a los que se les puede crear un anfitrión. */
function PanelSecurityPage() {
  const { data: events = [] } = useEvents()
  const hostEvents = events
    .filter(({ permisos }) => permisos.crear_anfitrion)
    .map((event) => ({ id: event.id, name: quinceaneraFullName(event.nombre_quinceanera) }))
  return <SecurityPage hostEvents={hostEvents} />
}

/** Ajustes, con el enlace a los participantes incompletos del mismo evento. */
function EventSettingsPage() {
  const href = useEventHref()
  return <SettingsPage incompleteParticipantsHref={href(PARTICIPANTS_ROUTES.INCOMPLETE)} />
}

/** Invitados eliminados, con el enlace a los envíos sin terminar del mismo evento. */
function EventDeletedParticipantsPage() {
  const href = useEventHref()
  return <DeletedParticipantsPage deliveriesHref={href(DELIVERIES_ROUTES.PAGE)} />
}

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

        {/* Rutas privadas: requieren sesión y usan MainLayout */}
        <Route element={<ProtectedRoute />}>
          <Route element={<MainLayout />}>
            {/* Cada página exige su capacidad (mapa en @/shared/permissions) */}
            {/* Sin evento en la URL: el inicio y los enlaces de antes van al evento activo */}
            {['/', ...EVENT_SECTIONS].map((path) => (
              <Route
                key={path}
                path={path}
                element={
                  <RequirePermission capability="events.view">
                    <ActiveEventRedirect />
                  </RequirePermission>
                }
              />
            ))}

            <Route
              path={EVENTS_ROUTES.LIST}
              element={
                <RequirePermission capability="events.view">
                  <EventsPage />
                </RequirePermission>
              }
            />

            <Route
              path={EVENTS_ROUTES.EVENT}
              element={
                <RequirePermission capability="events.view">
                  <EventScope />
                </RequirePermission>
              }
            >
              <Route
                index
                element={
                  <RequirePermission capability="dashboard.view">
                    <DashboardPage />
                  </RequirePermission>
                }
              />
              <Route
                path={inEvent(PARTICIPANTS_ROUTES.LIST)}
                element={
                  <RequirePermission capability="participants.view">
                    <ParticipantsPage />
                  </RequirePermission>
                }
              />
              <Route
                path={inEvent(PARTICIPANTS_ROUTES.DELETED)}
                element={
                  <RequirePermission capability="participants.restore">
                    <EventDeletedParticipantsPage />
                  </RequirePermission>
                }
              />
              <Route
                path={inEvent(ATTENDANCE_ROUTES.PAGE)}
                element={
                  <RequirePermission capability="attendance.view">
                    <AttendancePage />
                  </RequirePermission>
                }
              />
              <Route
                path={inEvent(SEATING_ROUTES.PAGE)}
                element={
                  <RequirePermission capability="seating.view">
                    <SeatingPage />
                  </RequirePermission>
                }
              />
              <Route
                path={inEvent(CHAT_ROUTES.PAGE)}
                element={
                  <RequirePermission capability="chat.use">
                    <ChatPage />
                  </RequirePermission>
                }
              />
              <Route
                path={inEvent(DELIVERIES_ROUTES.PAGE)}
                element={
                  <RequirePermission capability="deliveries.view">
                    <DeliveriesPage />
                  </RequirePermission>
                }
              />
              <Route
                path={inEvent(EVENTS_ROUTES.WEB_INVITATION)}
                element={
                  <RequirePermission capability="web-invitation.view">
                    <WebInvitationPage />
                  </RequirePermission>
                }
              />
              <Route
                path={inEvent(SETTINGS_ROUTES.PAGE)}
                element={
                  <RequirePermission capability="settings.manage">
                    <EventSettingsPage />
                  </RequirePermission>
                }
              />
            </Route>

            <Route
              path={INTEGRATIONS_ROUTES.PAGE}
              element={
                <RequirePermission capability="integrations.manage">
                  <IntegrationsPage />
                </RequirePermission>
              }
            />
            <Route
              path={SECURITY_ROUTES.PAGE}
              element={
                <RequirePermission capability="account.manage">
                  <PanelSecurityPage />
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
