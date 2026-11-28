# Módulo `invitation`

Página pública que abre el invitado con su enlace único: datos del evento y confirmación de asistencia (pases, DNI, fecha de nacimiento, acompañantes, mensaje y consentimiento Ley 29733).

## Rutas

| Ruta        | Página           | Acceso                                 |
| ----------- | ---------------- | -------------------------------------- |
| `/i/:token` | `InvitationPage` | Pública (con o sin sesión), sin layout |

## Datos

- `invitationService` → `GET` y `POST /invitados/token/:token/`. `useInvitation` (sin reintentos) y `useRespondInvitation`, que actualiza el estado en la caché.
- "Confirmar asistencia" valida con `invitationFormSchema`; "No podré asistir" solo envía el mensaje.
- Los errores por campo del backend (`errores`, incluidos los de `acompanantes`) se marcan con `setError` (`utils/invitation-form.ts`).

## API pública (`index.ts`)

`InvitationPage`, `useInvitation`, `useRespondInvitation`, `invitationKeys`, `INVITATION_ROUTES`, `buildInvitationUrl` (enlace que usan participants y chat), schemas y tipos.
