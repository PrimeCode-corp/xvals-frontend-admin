# Módulo `participants`

Invitados del evento: registro, edición, cambio de estado, eliminación, vista previa de la invitación y envío individual por WhatsApp o correo.

## Rutas

| Ruta             | Página             | Acceso                    |
| ---------------- | ------------------ | ------------------------- |
| `/participantes` | `ParticipantsPage` | Con sesión (`MainLayout`) |

## Datos

- **Servidor (TanStack Query):** `participantsService` → `GET/POST /invitados/`, `PATCH/DELETE /invitados/:id/`, `POST /invitados/:id/enviar-waba/` y `/enviar-correo/`. Respuestas validadas con `participantSchema`. Hooks: `useParticipants`, `useCreateParticipant`, `useUpdateParticipant`, `useDeleteParticipant`, `useSendParticipantWhatsApp`, `useSendParticipantEmail`. Toda mutación invalida `participantsKeys.all` y `systemKeys.status()` (`useInvalidateParticipants`).
- Un envío con `{ success: false }` se trata como error (toast del `MutationCache`).
- Los errores de validación de DRF (`{ campo: [msg] }`) se marcan en el formulario con `setError`.
- **UI (Zustand):** `useParticipantsFiltersStore` guarda búsqueda, filtro de estado y página.

## Dependencias

`@/modules/system` (invalidar estado), `@/modules/integrations` (plantilla de WhatsApp en la vista previa), `@/modules/invitation` (`buildInvitationUrl`).

## Schemas (`types/participants.schemas.ts`)

`participantSchema`, `participantStatusSchema`, `deliveryStatusSchema`, `createParticipantFormSchema`, `editParticipantFormSchema`.

## API pública (`index.ts`)

`ParticipantsPage`, `ParticipantStatusBadge`, `DeliveryStatusBadge`, los hooks de lectura y envío, el store, `participantsKeys`, `PARTICIPANTS_ROUTES`, `summarizeParticipants`, `confirmedPasses`, los schemas y tipos.
