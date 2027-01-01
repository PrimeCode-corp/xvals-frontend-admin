# Módulo `attendance`

Asistencia en la puerta del evento: registrar a los invitados conforme llegan y con cuántos de sus pases extra ingresan.

## Rutas

| Ruta                              | Página           | Acceso                                                     |
| --------------------------------- | ---------------- | ---------------------------------------------------------- |
| `/quinceanos/:eventId/asistencia` | `AttendancePage` | `attendance.view` (todos); escribir con `attendance.write` |

## Reglas

- Registrar el ingreso marca al invitado y dice **con cuántos de sus pases extra entra** (de 0 a `pases_extra`). Los demás pueden sumarse después: la cantidad se corrige con − y + sobre la fila.
- **Solo ingresa quien está confirmado** (`puede_ingresar`). A un pendiente o a quien dijo que no hay que inscribirlo antes en Participantes; una invitación cancelada se reactiva primero. La fila lo explica y no ofrece el botón. A quien se le retiraron los datos (`anonimizado`) ya no se le puede inscribir: solo se le dice el motivo.
- "Personas" = el invitado + sus pases extra. El resumen cuenta ambas cosas: invitados que ingresaron y personas en el evento.
- Deshacer un ingreso (registrado por error) quita también a sus acompañantes y pide confirmación.
- Quien ya ingresó no se puede cancelar ni dejar sin respuesta desde Participantes (409 `ingreso_registrado` del backend) hasta deshacer su ingreso aquí.

## Datos

Todo es del evento de la URL (`useEventId` de `@/modules/events`): cada petición lleva `?evento=<id>` y las query keys, su id.

- **Servidor (TanStack Query):** `attendanceService` → `GET /asistencia/` (`{resumen, invitados}`, todos los invitados por nombre) y `POST /invitados/:id/ingreso/ {ingreso, extras?}` (`ingreso: false` deshace). Respuestas validadas con `attendanceSchema` y `attendanceGuestSchema`, que agrega `nombre_visible`.
- `useAttendance` usa `staleTime: 0` y `refetchInterval` de 10 s (`ATTENDANCE_REFRESH_MS`): varias puertas registran a la vez y lo que hace una aparece sola en las otras.
- `useSetEntry` (registrar, corregir y deshacer) termina cuando la lista ya se refrescó: la fila y el resumen cambian juntos, con el dato del servidor. Invalida `participantsKeys.all` (`attendanceKeys` cuelga de ahí), también si falla; el error lo muestra el toast global.
- El resumen viene del backend (`resumen`); el panel no lo recalcula.
- **UI (Zustand):** `useAttendanceFiltersStore` guarda la búsqueda y el filtro. Los diálogos abiertos y cuántas filas se pintan son estado local de la página.

## Página

Pensada para usarse de pie, desde un celular o una tablet: filas altas y botones grandes.

- Dos medidores (`AttendanceSummary`): invitados que ingresaron y personas en el evento.
- Búsqueda por nombre (sin tildes ni mayúsculas, por palabras sueltas) por celular o por referencia (sola o completa, `matchesReference`), y filtro Todos / Por llegar / Ingresaron (`filterAttendance`). La lista se pinta de 60 en 60 ("Mostrar más").
- Cada fila (`AttendanceRow`): nombre, **mesa**, pases extra, referencia ("Ref. 4F2K") y, según el caso, "Registrar ingreso", la hora de ingreso con el contador de acompañantes y "Deshacer", o por qué no puede ingresar.
- "Registrar ingreso": sin pases extra, se registra con un toque; con pases extra abre `CheckInDialog` (contador desde 0, "Ninguno" / "Todos"). El toast confirma con quién ingresó y recuerda su mesa; la búsqueda se limpia y recupera el foco para el siguiente invitado.
- Sin permiso de escritura en el evento se ve todo sin ninguna acción.

## Dependencias

`@/modules/participants` (`participantsKeys`, `participantStatusSchema`, `ParticipantStatusBadge`) y `@/modules/events` (`useEventId`, `useEventPermissions`).

## API pública (`index.ts`)

`AttendancePage`, `useAttendance`, `useAttendanceFiltersStore`, `attendanceKeys`, `ATTENDANCE_ROUTES`, los schemas y sus tipos.
