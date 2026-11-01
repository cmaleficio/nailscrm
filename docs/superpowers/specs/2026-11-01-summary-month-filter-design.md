# Diseño: Pestaña Resumen — filtro por mes, ingresos mes actual, clientes pendientes/atendidos

**Fecha:** 2026-11-01
**Estado:** Borrador (en revisión)

## Contexto

La pestaña `Resumen` (`view === "summary"`) en `/dashboard` muestra hoy:
- `Ingresos estimados`: suma de `servicePrice` de TODAS las citas activas (`GET /api/appointments?all=1`), sin límite temporal.
- `Clientes pendientes`: `summaryList.length` (número de citas activas, no clientes únicos ni del mes).
- Tabla inferior: todas las citas futuras ordenadas por `startTime`.

Esto hace que el número de ingresos crezca indefinidamente y que la pestaña no refleje la realidad operativa del mes en curso.

## Decisiones acordadas

1. `Ingresos estimados` = suma de precios de servicios con `start_time` dentro del mes seleccionado (por defecto mes en curso), excluyendo meses futuros.
2. `Clientes Pendientes` = citas del mes con `status IN ('pending', 'confirmed')` (no completadas).
3. `Clientes Atendidos` = citas completadas (`status = 'completed'`) del mes (clientes únicos o citas completadas según la interpretación del usuario; se usa citas completadas porque es lo que el endpoint expone fácilmente y es coherente con `service_purchases`).
4. Se agrega un filtro `?month=YYYY-MM` en la API (`GET /api/appointments`) y un selector de mes en la UI, con opciones de meses pasados y futuros.
5. La tabla inferior se limita al mes seleccionado.
6. No se requiere migración de base de datos.

## 1. Modelo / API

### `GET /api/appointments` (modificar)

- Recibe `date` (día específico, existente) o `all=1` (todas). Se extiende con:
  - `month=YYYY-MM`: devuelve citas cuyo `start_time` esté dentro del mes (`start_time >= inicio_mes` y `start_time < inicio_mes+1`).
  - `pendingOnly=1`: se mantiene sin cambios (ventana 60d atrás / 30d adelante, no limitado por mes).
  - `all=1` + `month=YYYY-MM`: devuelve todas las citas del mes.
- El cálculo de `isOverdue` sigue aplicándose solo cuando `pendingOnly=1`; con `month` no aplica.

### Respuesta esperada con `month`

La misma forma actual (`Appointment[]`), filtrada por rango del mes.

## 2. UI — Pestaña Resumen

### Estado local

- `monthFilter`: `string` (ej. `"2026-11"`), por defecto mes actual (`YYYY-MM` calculado en cliente desde `today` o `new Date()`).
- `pendingCount`: citas del mes con `status IN ('pending','confirmed')`.
- `completedCount`: citas del mes con `status = 'completed'`.
- `monthRevenue`: suma de `servicePrice` de las citas del mes.

### Componentes

- Selector de mes (`<select>`) con opciones generadas dinámicamente: mes actual, meses pasados (hasta 12 meses atrás) y futuros (hasta 12 meses adelante), en formato `YYYY-MM` con label legible (`nov 2026`, `oct 2026`, etc.).
- Dos bloques de estadísticas arriba:
  1. **Ingresos estimados del mes** (reemplaza "Ingresos estimados" general).
  2. **Clientes Pendientes** (citas no completadas del mes).
  3. **Clientes Atendidos** (citas completadas del mes) — nuevo bloque.
- Tabla: citas del mes seleccionado, ordenadas por `startTime` ascendente.

### Comportamiento del filtro

- Al cargar `summary`: `monthFilter` = mes actual.
- Al cambiar el mes: se recarga `/api/appointments?all=1&month=...`.

## 3. Implementación

### Archivos modificados

- `src/app/api/appointments/route.ts` — agregar filtro `month`.
- `src/app/(admin)/dashboard/DashboardContent.tsx` — actualizar vista `summary` con filtro, estadísticas y tabla limitada.

### No requiere

- Migración de BD.
- Nuevas tablas.
- Cambios en `AppointmentCard`.

---

## Ejecución

Plan guardado en `docs/superpowers/plans/2026-11-01-summary-month-filter.md`.

**Opciones:**
1. Subagent-Driven (recomendado) — dispatch por tarea.
2. Inline Execution — ejecución en lote con checkpoints.
