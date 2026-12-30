# Módulo `invitation`

Vista previa, dentro del panel, de la página del invitado. Los invitados reales entran por el front público (`www.xvals.net`), que usa otra ruta de la API: datos del evento y confirmación de asistencia (pases, DNI, fecha de nacimiento, acompañantes, mensaje y consentimiento Ley 29733).

## Rutas

| Ruta        | Página           | Acceso                                                                                                                           |
| ----------- | ---------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `/i/:token` | `InvitationPage` | Sin layout ni `ProtectedRoute`, pero la API exige sesión: sin ella (401) pide iniciarla. Un invitado de otro evento responde 404 |

Responder desde aquí registra una respuesta real del invitado.

## Datos

- `invitationService` → `GET` y `POST /invitados/token/:token/`. `useInvitation` (sin reintentos) y `useRespondInvitation`, que actualiza el estado en la caché.
- "Confirmar asistencia" valida con `invitationFormSchema`; "No podré asistir" solo envía el mensaje.
- Los errores por campo del backend (`errores`, incluidos los de `acompanantes`) se marcan con `setError` (`utils/invitation-form.ts`).

## API pública (`index.ts`)

`InvitationPage`, `useInvitation`, `useRespondInvitation`, `invitationKeys`, `INVITATION_ROUTES`, schemas y tipos.
