# Módulo `seating`

Mesas del evento: crear las mesas y sentar a cada invitado en una.

## Rutas

| Ruta                         | Página        | Acceso                                               |
| ---------------------------- | ------------- | ---------------------------------------------------- |
| `/quinceanos/:eventId/mesas` | `SeatingPage` | `seating.view` (todos); escribir con `seating.write` |

## Reglas

- Una mesa tiene muchos invitados; un invitado está en una sola mesa o en ninguna. Sentarlo en otra lo **mueve**.
- **Se cuenta al invitado, no sus pases.** Cada invitado ocupa un asiento; sus pases extra (`pases_asignados`) no cuentan para la capacidad ni aparecen en ninguna cifra de esta página.
- La capacidad se respeta: no se puede sentar a más invitados que asientos libres (el diálogo no deja marcarlos y el backend responde 409 `mesa_llena` sin sentar a ninguno), ni bajar la capacidad por debajo de los ya sentados (400 en `capacidad`).
- Se puede sentar a cualquier invitado que todavía pueda asistir (confirmado o pendiente). Quien respondió que no o tiene la invitación cancelada **conserva su asiento** hasta que alguien lo libere: la página lo avisa y ofrece "Liberar sus asientos". No se ofrecen como candidatos ni cuentan como "sin mesa".
- Eliminar una mesa no elimina invitados: quedan sin mesa. Eliminar a un invitado libera su asiento (lo hace el backend).

## Datos

Todo es del evento de la URL (`useEventId` de `@/modules/events`): cada petición lleva `?evento=<id>` y las query keys, su id.

- **Servidor (TanStack Query):** `seatingService` → `GET/POST /mesas/`, `PATCH/DELETE /mesas/:id/` y `POST /mesas/asignar/ {mesa: id | null, invitado_ids}` (`mesa: null` quita la mesa). Respuestas validadas con `seatingTableSchema`, `assignResultSchema` y `deleteTableResultSchema`.
- Cada mesa trae su ocupación (`capacidad`, `ocupados`, `disponibles`, `confirmados`). **Quién** está en cada una no viene en `/mesas/`: sale de la lista de invitados (`useParticipants` de `@/modules/participants`, campo `mesa`), agrupada con `groupByTable`.
- `seatingKeys` cuelga de `participantsKeys.all`: lo que cambia a un invitado (eliminarlo, su respuesta) cambia la ocupación, así que ambas listas se invalidan juntas, desde aquí (`useTableMutations`) y desde `participants`.
- Hooks: `useTables`, `useCreateTable`, `useUpdateTable`, `useDeleteTable`, `useAssignTable`. Crear y editar llevan `skipErrorToast` (el error se marca en el campo con `getNestedFieldErrors`, o en un aviso del formulario); eliminar y asignar usan el toast global e invalidan también si fallan (la lista estaba desactualizada).
- Sin store: los diálogos abiertos son estado local de la página.

## Página

- Cuatro cifras (`summarizeSeating`): mesas y asientos, invitados sentados, asientos libres y sin mesa.
- Una tarjeta por mesa (`TableCard`), por número: ocupación "x de N asientos", barra (verde y etiqueta "Completa" al llenarse), los sentados por nombre (el estado solo se marca si no es confirmado) y, con `seating.write`, quitar a un invitado, "Agregar invitados" (deshabilitado sin asientos) y el menú "⋯" (editar, eliminar).
- "Agregar invitados" (`AssignGuestsDialog`): quienes no tienen mesa, confirmados primero, con su referencia y búsqueda por nombre o referencia (en las tarjetas y en "sin mesa" no cabe para todos: solo se ve con los datos retirados); opcionalmente también los de otras mesas (se mueven). No deja marcar más invitados que asientos libres.
- "Nueva mesa" / "Editar mesa" (`TableFormDialog`, RHF + `tableFormSchema`): número (sugiere el siguiente), capacidad (10 por defecto) y nombre opcional.
- "Invitados sin mesa": lista de quienes pueden asistir y aún no tienen mesa.
- Sin permiso de escritura en el evento se ve todo sin ninguna acción.

## Dependencias

`@/modules/participants` (`useParticipants`, `participantsKeys`, `ParticipantStatusBadge`, tipo `Participant`) y `@/modules/events` (`useEventId`, `useEventPermissions`).

## API pública (`index.ts`)

`SeatingPage`, `useTables`, `seatingKeys`, `SEATING_ROUTES`, los schemas de mesa y sus tipos.
