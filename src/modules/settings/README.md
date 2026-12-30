# Módulo `settings`

Configuración general del evento: qué datos del participante existen (Activo) y cuáles necesita el invitado para confirmar su asistencia (Obligatorio). Nombres y apellido paterno siempre. El correo y el celular no se configuran: son datos de contacto que registra el anfitrión en el panel (al menos uno por invitado) y el formulario del invitado no los pide. Los demás datos que queden vacíos se le piden al invitado en su formulario.

## Rutas

| Ruta                                 | Página         | Acceso                    |
| ------------------------------------ | -------------- | ------------------------- |
| `/quinceanos/:eventId/configuracion` | `SettingsPage` | Con sesión (`MainLayout`) |

## Datos

Todo es del evento de la URL (`useEventId` de `@/modules/events`): cada petición lleva `?evento=<id>` y las query keys, su id.

- **Servidor (TanStack Query):** `settingsService` → `GET/PATCH /configuracion/`: apellido materno y DNI con `<campo>_activo` y `<campo>_obligatorio`; además `faltantes` (participantes que ya confirmaron con datos obligatorios vacíos; lo calcula el backend). Se valida con `appSettingsSchema` (acepta el alias antiguo `solicitar_dni` = `dni_activo`). `correo_obligatorio` y `telefono_obligatorio` ya no tienen efecto: si el backend aún las manda se descartan, y el PATCH de Ajustes no las envía. Hooks: `useAppSettings`, `useUpdateAppSettings`.
- `useParticipantFields()` devuelve `{ nombres, ap_paterno, ap_materno, dni, correo, telefono }` con `{ active, required }` efectivos (un campo inactivo nunca es obligatorio; nombres y apellido paterno siempre lo son; correo y celular siempre van activos y nunca obligatorios). `required` significa que el invitado no puede confirmar sin el dato (rige su formulario, no el panel). Mientras carga usa `DEFAULT_PARTICIPANT_FIELDS` (los valores por defecto del backend). Lo usan `participants` (formularios, tabla, búsqueda, vista previa e importación) e `invitation` (vía `configuracion` del token).
- Un campo inactivo llega en `null` en las respuestas y el backend ignora lo que se le envíe; lo guardado no se borra. Al guardar Ajustes se refrescan todas las demás queries.
- **Formulario** (`fieldsSettingsFormSchema`, RHF): una sola tabla "Dato / Activo / Obligatorio". Nombres y apellido paterno: "Siempre" en las dos columnas (`ALWAYS_REQUIRED_FIELDS`). Apellido materno y DNI con ambos interruptores ("Obligatorio" en gris si no está activo). Correo y celular no aparecen en la tabla (`isContactField`). Nota general: "Activo: el dato existe y se pide… Obligatorio: el invitado no puede confirmar su asistencia sin él. En el panel solo necesitas su correo o celular (al menos uno): los registras tú y no se le piden al invitado…".
- Si `faltantes.total > 0`, un aviso con "Ver" lleva a la lista filtrada (`incompleteParticipantsHref`, lo pasa el router) y explica que su invitación está bloqueada mientras les falten datos. La nota de la tabla avisa que marcar un dato como obligatorio bloquea la invitación de quienes no lo tengan.

## Fecha límite para responder

- Tarjeta "Plazo para responder" (`ResponseDeadlineCard`), debajo de los datos de los participantes, con su propio "Guardar fecha límite". Una sola fecha y hora para todo el evento; vacía = sin límite ("Quitar fecha").
- `fecha_limite_respuesta` llega como ISO con el desfase de la zona del evento (`"2026-12-20T18:00:00-05:00"`) o `null`; `zona_horaria` (IANA, opcional) rotula la hora ("hora de Lima"; sin ella, "hora del evento").
- El campo es un `datetime-local` y el PATCH manda la fecha y la hora sin desfase (`"2026-12-20T18:00"`) o `null`: el backend la interpreta en la zona del evento. Para mostrar y precargar se usa la hora escrita en el ISO (`toDeadlineInputValue`, `formatEventDateTime` → "20 de diciembre de 2026, 6:00 p. m."), nunca la zona del navegador.
- Estado de lo guardado: "Abierto · Cierra el …" o "Cerrado · Cerró el …". "Cerrado" compara instantes (`isDeadlinePassed`). Al guardar una fecha que ya pasó en la zona del evento (`isDeadlineInputPassed`: escribe "ahora" en esa zona y compara textos) se pide confirmación: las respuestas se cierran de inmediato.
- Después de la fecha el invitado no puede responder desde su enlace (ni sí ni no); quien ya respondió sigue viendo su confirmación. El panel no cambia: inscribir, cambiar estados y enviar siguen igual. Lo valida el backend.
- El 400 `errores.fecha_limite_respuesta` se marca en el campo (y el toast global avisa).
- `useResponseDeadline()` da `{ date, zone, closed }`: lo usa `participants` para avisar que el plazo cerró.

## API pública (`index.ts`)

`SettingsPage`, `useAppSettings`, `useResponseDeadline`, `formatEventDateTime`, `useParticipantFields`, `useUpdateAppSettings`, `settingsKeys`, `SETTINGS_ROUTES`, `CONFIGURABLE_FIELDS`, `DEFAULT_PARTICIPANT_FIELDS`, `TOGGLEABLE_FIELDS`, `isToggleableField`, `PARTICIPANT_FIELD_NAMES`, `formatFieldNames`, `toParticipantFields`, `toPanelFields`, los schemas (`appSettingsSchema`, `configurableFieldSchema`, `fieldsSettingsFormSchema`) y sus tipos.

## Preguntas del formulario de confirmación

- `alergias_activo/_obligatorio` y `mensaje_activo/_obligatorio` (palabras para la quinceañera); por defecto activas y opcionales (si un backend viejo no las manda, el schema usa esos valores).
- Las responde siempre el invitado al confirmar: no se registran, editan ni importan, no cuentan como datos faltantes.
- Activo: el formulario de confirmación hace la pregunta. Obligatorio: no se puede confirmar sin responderla.
- En Ajustes van en un bloque aparte ("Preguntas del formulario de confirmación"). La primera fila es Edad, fija en "Siempre / Siempre" (sin interruptores ni clave en la configuración): el formulario del invitado siempre pide la edad (en número) y la exige. `useResponseFields()` / `toResponseFields()` dan `{ alergias, mensaje }` con `{ active, required }`. Las usan la vista previa del participante (oculta las inactivas) y `invitation` (vía `configuracion` del token: oculta las inactivas y exige las obligatorias al confirmar).

## Obligatorio = formulario del invitado

- "Obligatorio" significa que el invitado no puede confirmar su asistencia sin ese dato; rige solo su formulario. Nombres y apellido paterno siempre lo son.
- En el panel (crear, editar, importar) solo se exige el correo o el celular (al menos uno): `toPanelFields()` deja todo opcional. El correo y el celular los registra el anfitrión y no se le piden al invitado; los demás datos que queden vacíos sí, en su formulario.
- Los avisos "Faltan datos" e invitación bloqueada vienen del backend: solo afectan a quien ya confirmó con un obligatorio vacío.
- Ya no hay modos de registro: un backend anterior puede mandar `modo_formulario`; el schema lo descarta.
