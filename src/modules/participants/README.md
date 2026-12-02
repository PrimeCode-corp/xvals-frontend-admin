# Módulo `participants`

Invitados del evento: registro, importación desde Excel, edición, cambio de estado, eliminación, vista previa de la invitación y envío individual por WhatsApp o correo.

## Rutas

| Ruta             | Página             | Acceso                    |
| ---------------- | ------------------ | ------------------------- |
| `/participantes` | `ParticipantsPage` | Con sesión (`MainLayout`) |

## Datos

- **Servidor (TanStack Query):** `participantsService` → `GET/POST /invitados/`, `PATCH/DELETE /invitados/:id/`, `POST /invitados/:id/enviar-waba/` y `/enviar-correo/`. Respuestas validadas con `participantSchema`. Hooks: `useParticipants`, `useCreateParticipant`, `useUpdateParticipant`, `useDeleteParticipant`, `useSendParticipantWhatsApp`, `useSendParticipantEmail`. Toda mutación invalida `participantsKeys.all` y `systemKeys.status()` (`useInvalidateParticipants`).
- **Importar Excel** (`ImportParticipantsDialog`, `useImportParticipants`): `POST /invitados/importar/` con el .xlsx (mismo formato que la exportación) o con `{ filas }` corregidas. Las filas válidas se registran directo; el resumen muestra importados, ya registrados (omitidos) y una vista previa editable solo con las filas que fallaron (errores del backend con `setError`, reglas de `importFixFormSchema`), que se reintentan o se descartan.
- **Eliminar** es un borrado lógico en el backend (`registro_activo=false`): el participante deja de listarse. La tabla permite seleccionar filas (casilla por fila y "toda la página" en el encabezado) y eliminarlas juntas con `useDeleteParticipants` → `POST /invitados/eliminar/ { ids }` (`DeleteParticipantsDialog`). La selección vive en la página (`useState`) y solo cuenta ids que siguen en la lista.
- Un envío con `{ success: false }` se trata como error (toast del `MutationCache`).
- Los errores de validación de DRF (`{ campo: [msg] }`) se marcan en el formulario con `setError`.
- **UI (Zustand):** `useParticipantsFiltersStore` guarda búsqueda, filtro de estado y página.

## Dependencias

`@/modules/settings` (`useParticipantFields`: los campos inactivos se ocultan en formularios, tabla, búsqueda, vista previa e importación, y su canal de envío se deshabilita; los schemas de formulario se arman con `getCreateParticipantFormSchema`, `getEditParticipantFormSchema` y `getImportFixFormSchema` según la configuración), `@/modules/system` (invalidar estado), `@/modules/integrations` (plantilla de WhatsApp en la vista previa), `@/modules/invitation` (`buildInvitationUrl`).

## Schemas (`types/participants.schemas.ts`)

`participantSchema`, `participantStatusSchema`, `deliveryStatusSchema`, `createParticipantFormSchema`, `editParticipantFormSchema`.

## API pública (`index.ts`)

`ParticipantsPage`, `ParticipantStatusBadge`, `DeliveryStatusBadge`, los hooks de lectura y envío, el store, `participantsKeys`, `PARTICIPANTS_ROUTES`, `summarizeParticipants`, `confirmedPasses`, los schemas y tipos.
