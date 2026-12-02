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
- **Datos faltantes:** `datos_faltantes` lista los campos obligatorios hoy que el participante tiene vacíos. Lo calcula solo el backend (el panel no lo deduce de valores vacíos ni de Ajustes); a quien respondió que no asistirá no le aplica (`[]`). La tabla los marca ("Faltan datos: celular") y el botón "Datos incompletos" filtra a esos participantes (en el cliente; también se activa con `?incompletos=1`, el enlace "Ver" de Ajustes). Al editar, esos campos muestran "Falta este dato". "Exportar Excel" permite bajar solo los incompletos (`/invitados/exportar/?incompletos=1`) y la importación tiene el modo "Completar datos faltantes" (`modo=completar`: solo llena campos vacíos de participantes existentes; el resumen muestra `completados` y `omitidos` con su motivo).
- **Invitación bloqueada** (`invitacion_bloqueada`, la decide el backend): con datos faltantes el enlace muestra que la invitación aún no está lista y no se le envían invitaciones. La etiqueta "Faltan datos" lleva candado y el tooltip "Invitación bloqueada hasta completar los datos"; los envíos por WhatsApp/correo de la fila y de la vista previa quedan deshabilitados con ese motivo, y el menú "⋯" ofrece primero "Completar datos" (edición) y "Pedir datos faltantes". El 409 `{ motivo: "datos_incompletos" }` del envío individual se explica con `sendErrorMessage` (`utils/blocked-invitation.ts`) en vez del toast genérico.
- **Pedir datos faltantes** (`RequestMissingDataDialog`, `useRequestMissingData` → `POST /invitados/pedir-datos/ { invitado_ids?, canal }`): botón en la vista "Datos incompletos" (los seleccionados con datos faltantes o, sin selección, todos los incompletos; el backend excluye a quienes no asistirán) y opción "Pedir datos faltantes" en el menú "⋯" de cada participante incompleto. Canal: automático (correo si lo tiene, si no WhatsApp), solo correo o solo WhatsApp (se reenvía la invitación con el enlace a completar datos). Muestra enviados, fallidos con su error y omitidos sin contacto.
- **Formulario del panel (crear y editar, `ParticipantCommonFields`):** en el panel solo se exige el correo o el celular (al menos uno); "Obligatorio" en Ajustes rige el formulario del invitado, así que nada lleva asterisco (`toPanelFields` de `settings` deja todo opcional; se valida el formato de lo que se llene). Dos bloques: arriba Celular / WhatsApp, Correo electrónico y Pases extra (foco en el celular; una sola ayuda bajo ambos: "Ingresa al menos uno: correo o celular…"); abajo, el `<fieldset>` "Campos del formulario público" ("Si no los llenas, los completará el invitado en su formulario.") con nombres, apellidos y DNI activos: es lo único que completa el invitado (el correo y el celular los registra el anfitrión y el formulario público no los pide). Distribución en 2 columnas desde `sm` (1 en móvil), sin campos sueltos en media fila: Celular | Correo; Pases extra a fila completa; con apellido materno, Nombres a fila completa y Paterno | Materno (sin él, Nombres | Paterno); DNI a fila completa; y un bloque final separado (`ParticipantFormSection`) con Notas internas (al editar, también Estado | Pases confirmados). Los inactivos no aparecen, no se validan y no se envían (`utils/inactive-fields.ts`). Al editar, "Falta este dato" según `datos_faltantes`. El cambio rápido de estado del menú "⋯" no pasa por el formulario.
- **Importación:** al registrar, todas las columnas son opcionales salvo correo o celular por fila (misma regla en la tabla de corrección). El modo "Completar datos faltantes" corrige filas con `getCompleteFixFormSchema`: solo exige con qué encontrar al participante (DNI activo, o nombre + apellido paterno + correo o celular; si no, "Para encontrar al participante, indica su DNI, o su nombre, apellido paterno y correo o celular.") y el formato de lo que se llene.
- **Correo o celular:** cada invitado necesita al menos uno (refine con `when`, error en ambos campos; el 400 del backend en `correo` y `telefono` se marca igual).
- **Sin nombre:** si el anfitrión no lo llenó, un invitado puede tener `nombre_completo: ""`; el schema agrega `nombre_visible` ("Sin nombre · +51…") para la tabla, los diálogos y el chat, y la vista previa saluda "querido(a) invitado(a)".
- **UI (Zustand):** `useParticipantsFiltersStore` guarda búsqueda, filtro de estado, "solo incompletos" y página.

## Dependencias

`@/modules/settings` (`useParticipantFields`: los campos inactivos se ocultan en formularios, tabla, búsqueda, vista previa e importación, y su canal de envío se deshabilita; los schemas de formulario se arman con `getCreateParticipantFormSchema`, `getEditParticipantFormSchema` y `getImportFixFormSchema` según la configuración), `@/modules/system` (invalidar estado), `@/modules/integrations` (plantilla de WhatsApp en la vista previa), `@/modules/invitation` (`buildInvitationUrl`).

## Schemas (`types/participants.schemas.ts`)

`participantSchema`, `participantStatusSchema`, `deliveryStatusSchema`, `createParticipantFormSchema`, `editParticipantFormSchema`.

## API pública (`index.ts`)

`ParticipantsPage`, `ParticipantStatusBadge`, `DeliveryStatusBadge`, los hooks de lectura y envío, el store, `participantsKeys`, `PARTICIPANTS_ROUTES`, `summarizeParticipants`, `confirmedPasses`, los schemas y tipos.
