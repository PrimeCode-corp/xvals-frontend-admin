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
- **Registro interno y Ajustes:** crear, editar e importar siguen Activo/Obligatorio: los inactivos no aparecen, no se validan y no se envían (`utils/inactive-fields.ts`, `omitInactiveFields`); los obligatorios llevan asterisco y bloquean el guardado, también al editar (así nadie queda con la invitación bloqueada por descuido). El cambio rápido de estado del menú "⋯" no pasa por el formulario. En la importación, el modo "Completar datos faltantes" corrige filas con `getCompleteFixFormSchema`: en ambos modos solo exige con qué encontrar al participante (DNI activo, o nombre + apellido paterno + correo o celular; si no, "Para encontrar al participante, indica su DNI, o su nombre, apellido paterno y correo o celular.") y el formato de lo que se llene, sin límite de largo en los nombres.
- **Correo o celular:** en ambos modos, cada invitado necesita al menos uno (refine con `when`, error en ambos campos; el 400 del backend en `correo` y `telefono` se marca igual). Si ninguno lleva asterisco (registro externo, o ambos opcionales en Ajustes), los dos muestran "Ingresa al menos uno: correo o celular".
- **Registro externo** (Ajustes → modo de registro): `utils/host-fields.ts` (`toHostFields`) deja opcional todo para el anfitrión y los schemas exigen correo o celular (error en ambos campos). El formulario (registrar y editar, que comparten `ParticipantCommonFields`) pone primero celular, correo y pases extra (el foco arranca en el contacto) y luego la sección "Campos opcionales" ("Si no los llenas, los completará el invitado en su formulario.") con nombres, apellidos y DNI. Al editar, lo que falta lo indica `datos_faltantes` ("Falta este dato"). En registro interno, el orden de siempre.
- **Sin nombre (registro externo):** un invitado puede tener `nombre_completo: ""`; el schema agrega `nombre_visible` ("Sin nombre · +51…") para la tabla, los diálogos y el chat, y la vista previa saluda "querido(a) invitado(a)".
- **UI (Zustand):** `useParticipantsFiltersStore` guarda búsqueda, filtro de estado, "solo incompletos" y página.

## Dependencias

`@/modules/settings` (`useParticipantFields`: los campos inactivos se ocultan en formularios, tabla, búsqueda, vista previa e importación, y su canal de envío se deshabilita; los schemas de formulario se arman con `getCreateParticipantFormSchema`, `getEditParticipantFormSchema` y `getImportFixFormSchema` según la configuración), `@/modules/system` (invalidar estado), `@/modules/integrations` (plantilla de WhatsApp en la vista previa), `@/modules/invitation` (`buildInvitationUrl`).

## Schemas (`types/participants.schemas.ts`)

`participantSchema`, `participantStatusSchema`, `deliveryStatusSchema`, `createParticipantFormSchema`, `editParticipantFormSchema`.

## API pública (`index.ts`)

`ParticipantsPage`, `ParticipantStatusBadge`, `DeliveryStatusBadge`, los hooks de lectura y envío, el store, `participantsKeys`, `PARTICIPANTS_ROUTES`, `summarizeParticipants`, `confirmedPasses`, los schemas y tipos.
