# Módulo `settings`

Configuración general del evento: qué datos del participante existen (Activo) y cuáles necesita el invitado para confirmar su asistencia (Obligatorio). Nombres y apellido paterno siempre. El correo y el celular no se configuran: son datos de contacto que registra el anfitrión en el panel (al menos uno por invitado) y el formulario del invitado no los pide. Los demás datos que queden vacíos se le piden al invitado en su formulario.

## Rutas

| Ruta             | Página         | Acceso                    |
| ---------------- | -------------- | ------------------------- |
| `/configuracion` | `SettingsPage` | Con sesión (`MainLayout`) |

## Datos

- **Servidor (TanStack Query):** `settingsService` → `GET/PATCH /configuracion/`: apellido materno y DNI con `<campo>_activo` y `<campo>_obligatorio`; además `faltantes` (participantes que ya confirmaron con datos obligatorios vacíos; lo calcula el backend). Se valida con `appSettingsSchema` (acepta el alias antiguo `solicitar_dni` = `dni_activo`). `correo_obligatorio` y `telefono_obligatorio` ya no tienen efecto: si el backend aún las manda se descartan, y el PATCH de Ajustes no las envía. Hooks: `useAppSettings`, `useUpdateAppSettings`.
- `useParticipantFields()` devuelve `{ nombres, ap_paterno, ap_materno, dni, correo, telefono }` con `{ active, required }` efectivos (un campo inactivo nunca es obligatorio; nombres y apellido paterno siempre lo son; correo y celular siempre van activos y nunca obligatorios). `required` significa que el invitado no puede confirmar sin el dato (rige su formulario, no el panel). Mientras carga usa `DEFAULT_PARTICIPANT_FIELDS` (los valores por defecto del backend). Lo usan `participants` (formularios, tabla, búsqueda, vista previa e importación) e `invitation` (vía `configuracion` del token).
- Un campo inactivo llega en `null` en las respuestas y el backend ignora lo que se le envíe; lo guardado no se borra. Al guardar Ajustes se refrescan todas las demás queries.
- **Formulario** (`fieldsSettingsFormSchema`, RHF): una sola tabla "Dato / Activo / Obligatorio". Nombres y apellido paterno: "Siempre" en las dos columnas (`ALWAYS_REQUIRED_FIELDS`). Apellido materno y DNI con ambos interruptores ("Obligatorio" en gris si no está activo). Correo y celular no aparecen en la tabla (`isContactField`). Nota general: "Activo: el dato existe y se pide… Obligatorio: el invitado no puede confirmar su asistencia sin él. En el panel solo necesitas su correo o celular (al menos uno): los registras tú y no se le piden al invitado…".
- Si `faltantes.total > 0`, un aviso con "Ver" lleva a la lista filtrada (`incompleteParticipantsHref`, lo pasa el router) y explica que su invitación está bloqueada mientras les falten datos. La nota de la tabla avisa que marcar un dato como obligatorio bloquea la invitación de quienes no lo tengan.

## API pública (`index.ts`)

`SettingsPage`, `useAppSettings`, `useParticipantFields`, `useUpdateAppSettings`, `settingsKeys`, `SETTINGS_ROUTES`, `CONFIGURABLE_FIELDS`, `DEFAULT_PARTICIPANT_FIELDS`, `TOGGLEABLE_FIELDS`, `isToggleableField`, `PARTICIPANT_FIELD_NAMES`, `formatFieldNames`, `toParticipantFields`, `toPanelFields`, los schemas (`appSettingsSchema`, `configurableFieldSchema`, `fieldsSettingsFormSchema`) y sus tipos.

## Preguntas del formulario de confirmación

- `alergias_activo/_obligatorio` y `mensaje_activo/_obligatorio` (palabras para la quinceañera); por defecto activas y opcionales (si un backend viejo no las manda, el schema usa esos valores).
- Las responde siempre el invitado al confirmar: no se registran, editan ni importan, no cuentan como datos faltantes.
- Activo: el formulario de confirmación hace la pregunta. Obligatorio: no se puede confirmar sin responderla.
- En Ajustes van en un bloque aparte ("Preguntas del formulario de confirmación"). La primera fila es Edad, fija en "Siempre / Siempre" (sin interruptores ni clave en la configuración): el formulario del invitado siempre pide la fecha de nacimiento y la exige. `useResponseFields()` / `toResponseFields()` dan `{ alergias, mensaje }` con `{ active, required }`. Las usan la vista previa del participante (oculta las inactivas) y `invitation` (vía `configuracion` del token: oculta las inactivas y exige las obligatorias al confirmar).

## Obligatorio = formulario del invitado

- "Obligatorio" significa que el invitado no puede confirmar su asistencia sin ese dato; rige solo su formulario. Nombres y apellido paterno siempre lo son.
- En el panel (crear, editar, importar) solo se exige el correo o el celular (al menos uno): `toPanelFields()` deja todo opcional. El correo y el celular los registra el anfitrión y no se le piden al invitado; los demás datos que queden vacíos sí, en su formulario.
- Los avisos "Faltan datos" e invitación bloqueada vienen del backend: solo afectan a quien ya confirmó con un obligatorio vacío.
- Ya no hay modos de registro: un backend anterior puede mandar `modo_formulario`; el schema lo descarta.
