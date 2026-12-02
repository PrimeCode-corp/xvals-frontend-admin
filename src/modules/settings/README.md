# Módulo `settings`

Configuración general del evento: qué datos del participante se piden (apellido materno, DNI, correo y celular) y cuáles son obligatorios. Nombres y apellido paterno siempre se piden y son obligatorios.

## Rutas

| Ruta             | Página         | Acceso                    |
| ---------------- | -------------- | ------------------------- |
| `/configuracion` | `SettingsPage` | Con sesión (`MainLayout`) |

## Datos

- **Servidor (TanStack Query):** `settingsService` → `GET/PATCH /configuracion/`: apellido materno y DNI con `<campo>_activo` y `<campo>_obligatorio`; correo y celular siempre activos, solo con `<campo>_obligatorio`; además `faltantes` (participantes con datos obligatorios vacíos). Se valida con `appSettingsSchema` (acepta el alias antiguo `solicitar_dni` = `dni_activo`). Hooks: `useAppSettings`, `useUpdateAppSettings`.
- `useParticipantFields()` devuelve `{ nombres, ap_paterno, ap_materno, dni, correo, telefono }` con `{ active, required }` efectivos (un campo inactivo nunca es obligatorio; nombres y apellido paterno siempre lo son). `required` significa que todo invitado debe terminar teniendo el dato. Mientras carga usa `DEFAULT_PARTICIPANT_FIELDS` (los valores por defecto del backend). Lo usan `participants` (formularios, tabla, búsqueda, vista previa e importación) e `invitation` (vía `configuracion` del token).
- Un campo inactivo llega en `null` en las respuestas y el backend ignora lo que se le envíe; lo guardado no se borra. Al guardar Ajustes se refrescan todas las demás queries.
- **Formulario** (`fieldsSettingsFormSchema`, RHF): una sola tabla "Dato / Activo / Obligatorio", igual en ambos modos. Nombres y apellido paterno: "Siempre" en las dos columnas (`ALWAYS_REQUIRED_FIELDS`). Apellido materno y DNI con ambos interruptores ("Obligatorio" en gris si no está activo); correo y celular, "Siempre" activos y con "Obligatorio", agrupados en un recuadro con la nota "Cada invitado debe tener al menos uno: correo o celular. Marca Obligatorio solo si necesitas ese dato de todos." Las cuatro combinaciones son válidas (ya no hay error `contacto`): la regla "al menos uno" es por invitado. Debajo, el interruptor del modo.
- Si `faltantes.total > 0`, un aviso con "Ver" lleva a la lista filtrada (`incompleteParticipantsHref`, lo pasa el router) y explica que su invitación está bloqueada mientras les falten datos. La nota de la tabla avisa que marcar un dato como obligatorio bloquea la invitación de quienes no lo tengan.

## API pública (`index.ts`)

`SettingsPage`, `useAppSettings`, `useParticipantFields`, `useUpdateAppSettings`, `settingsKeys`, `SETTINGS_ROUTES`, `CONFIGURABLE_FIELDS`, `DEFAULT_PARTICIPANT_FIELDS`, `TOGGLEABLE_FIELDS`, `isToggleableField`, `PARTICIPANT_FIELD_NAMES`, `formatFieldNames`, `toParticipantFields`, los schemas (`appSettingsSchema`, `configurableFieldSchema`, `fieldsSettingsFormSchema`) y sus tipos.

## Preguntas del formulario de confirmación

- `alergias_activo/_obligatorio` y `mensaje_activo/_obligatorio` (palabras para la quinceañera); por defecto activas y opcionales (si un backend viejo no las manda, el schema usa esos valores).
- Las responde siempre el invitado al confirmar: no se registran, editan ni importan, no cuentan como datos faltantes y el modo de registro no las afecta.
- Activo: el formulario de confirmación hace la pregunta. Obligatorio: no se puede confirmar sin responderla.
- En Ajustes van en un bloque aparte ("Preguntas del formulario de confirmación"). `useResponseFields()` / `toResponseFields()` dan `{ alergias, mensaje }` con `{ active, required }`. Las usan la vista previa del participante (oculta las inactivas) y `invitation` (vía `configuracion` del token: oculta las inactivas y exige las obligatorias al confirmar).

## Modo de registro (`modo_formulario`)

- Selector "¿Cómo registras a tus invitados?" arriba de las tablas, con dos opciones: **Registro interno** (`false`) y **Registro externo** (`true`). La API no cambia.
- Solo cambia quién aporta los datos; no toca ninguna casilla de Activo/Obligatorio. La nota de la tabla de datos cambia una frase según el modo.
- Registro interno: el anfitrión llena lo obligatorio al registrar; el invitado solo confirma su asistencia.
- Registro externo: al registrar, importar o editar solo se exige el correo o el celular (al menos uno); lo obligatorio que quede vacío lo completa el invitado en su formulario. En `participants`, `toHostFields` calcula lo que se le exige al anfitrión y el formulario de registro los agrupa en "Campos opcionales", después del contacto y los pases extra.
- Un backend anterior puede mandar `<campo>_formulario`, `nombres_obligatorio` o `ap_paterno_*`: el schema los descarta.
