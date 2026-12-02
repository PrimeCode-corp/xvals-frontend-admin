# Módulo `settings`

Configuración general del evento: qué datos del participante se piden (DNI, apellido materno, correo y celular) y cuáles son obligatorios. Nombres y apellido paterno siempre lo son.

## Rutas

| Ruta             | Página         | Acceso                    |
| ---------------- | -------------- | ------------------------- |
| `/configuracion` | `SettingsPage` | Con sesión (`MainLayout`) |

## Datos

- **Servidor (TanStack Query):** `settingsService` → `GET/PATCH /configuracion/` con `<campo>_activo` y `<campo>_obligatorio` por cada campo configurable, validado con `appSettingsSchema` (acepta el alias antiguo `solicitar_dni` = `dni_activo`). Hooks: `useAppSettings`, `useUpdateAppSettings`.
- `useParticipantFields()` devuelve `{ dni, ap_materno, correo, telefono }` con `{ active, required }` efectivos (un campo inactivo nunca es obligatorio). Mientras carga usa `DEFAULT_PARTICIPANT_FIELDS` (los valores por defecto del backend). Lo usan `participants` (formularios, tabla, vista previa, importación y envíos individuales), `deliveries` (canal del envío masivo) e `invitation` (vía `configuracion` del token).
- Un campo inactivo llega en `null` en las respuestas y el backend ignora lo que se le envíe; lo guardado no se borra. Al guardar Ajustes se refrescan todas las demás queries.
- **Formulario** (`fieldsSettingsFormSchema`, RHF): una fila por campo con "Activo" y "Obligatorio" (deshabilitado si el campo no está activo). Regla: el correo o el celular (al menos uno) debe quedar activo y obligatorio; el 400 `contacto` del backend se muestra igual.

## API pública (`index.ts`)

`SettingsPage`, `useAppSettings`, `useParticipantFields`, `useUpdateAppSettings`, `settingsKeys`, `SETTINGS_ROUTES`, `CONFIGURABLE_FIELDS`, `DEFAULT_PARTICIPANT_FIELDS`, `toParticipantFields`, los schemas (`appSettingsSchema`, `configurableFieldSchema`, `fieldsSettingsFormSchema`, `CONTACT_RULE_MESSAGE`) y sus tipos.
