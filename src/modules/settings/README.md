# Módulo `settings`

Configuración general del evento: qué datos del participante se piden (DNI, apellido materno, correo y celular) y cuáles son obligatorios. Nombres y apellido paterno siempre lo son.

## Rutas

| Ruta             | Página         | Acceso                    |
| ---------------- | -------------- | ------------------------- |
| `/configuracion` | `SettingsPage` | Con sesión (`MainLayout`) |

## Datos

- **Servidor (TanStack Query):** `settingsService` → `GET/PATCH /configuracion/`: DNI y apellido materno con `<campo>_activo` y `<campo>_obligatorio`; correo y celular siempre activos, solo con `<campo>_obligatorio`; además `faltantes` (participantes con datos obligatorios vacíos). Se valida con `appSettingsSchema` (acepta el alias antiguo `solicitar_dni` = `dni_activo`). Hooks: `useAppSettings`, `useUpdateAppSettings`.
- `useParticipantFields()` devuelve `{ dni, ap_materno, correo, telefono }` con `{ active, required }` efectivos (un campo inactivo nunca es obligatorio). Mientras carga usa `DEFAULT_PARTICIPANT_FIELDS` (los valores por defecto del backend). Lo usan `participants` (formularios, tabla, búsqueda, vista previa e importación) e `invitation` (vía `configuracion` del token).
- Un campo inactivo llega en `null` en las respuestas y el backend ignora lo que se le envíe; lo guardado no se borra. Al guardar Ajustes se refrescan todas las demás queries.
- **Formulario** (`fieldsSettingsFormSchema`, RHF): una fila por campo. DNI y apellido materno con "Activo" y "Obligatorio" (deshabilitado si no está activo); correo y celular solo con "Obligatorio". Regla: al menos uno de los dos debe ser obligatorio; el 400 `contacto` del backend se muestra igual.
- Si `faltantes.total > 0`, un aviso con "Ver" lleva a la lista filtrada (`incompleteParticipantsHref`, lo pasa el router).

## API pública (`index.ts`)

`SettingsPage`, `useAppSettings`, `useParticipantFields`, `useUpdateAppSettings`, `settingsKeys`, `SETTINGS_ROUTES`, `CONFIGURABLE_FIELDS`, `DEFAULT_PARTICIPANT_FIELDS`, `TOGGLEABLE_FIELDS`, `isToggleableField`, `PARTICIPANT_FIELD_NAMES`, `formatFieldNames`, `toParticipantFields`, los schemas (`appSettingsSchema`, `configurableFieldSchema`, `fieldsSettingsFormSchema`, `CONTACT_RULE_MESSAGE`) y sus tipos.
