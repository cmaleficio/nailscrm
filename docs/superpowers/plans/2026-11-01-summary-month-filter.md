# Resumen — filtro por mes, ingresos mes actual, clientes pendientes/atendidos

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Modificar `/dashboard` pestaña `Resumen` (`view === "summary"`) para que los ingresos estimados, clientes pendientes/atendidos y la tabla reflejen solo el mes seleccionado (por defecto mes en curso), con filtro de mes pasado y futuro.

**Architecture:** Se extiende `GET /api/appointments` con `month=YYYY-MM`; `DashboardContent` consume ese parámetro, recalcula estadísticas y actualiza la tabla inferior.

**Tech Stack:** Next.js 14, TypeScript, SQLite (better-sqlite3), Drizzle ORM, Tailwind CSS.

---

## Global Constraints

- No migraciones nuevas; el filtro opera sobre `appointments.start_time`.
- La fecha de referencia para el mes es `start_time` (no `end_time`).
- `CHANGELOG.md` y `AGENTS.md` deben actualizarse en el mismo commit.
- El filtro por mes debe ser compatible con `all=1` y no interferir con `pendingOnly=1` ni `date`.

---

## File Structure

- `src/app/api/appointments/route.ts`
- `src/app/(admin)/dashboard/DashboardContent.tsx`
- `docs/superpowers/specs/2026-11-01-summary-month-filter-design.md`
- `docs/superpowers/plans/2026-11-01-summary-month-filter.md`
- `CHANGELOG.md`
- `AGENTS.md`

---

### Task 1: Extender `GET /api/appointments` con `month`

**Files:**
- Modify: `src/app/api/appointments/route.ts`
- Test: verificación manual con `curl` o navegador (`/api/appointments?all=1&month=2026-11`)

**Interfaces:**
- Consume: `appointments` (startTime).
- Produce: `Appointment[]` filtrado por mes.

- [ ] **Step 1: Leer `month` del query param**

En `GET()`, extraer `const month = url.searchParams.get("month")`. Si está presente y coincide con `YYYY-MM`, filtrar.

- [ ] **Step 2: Calcular rango del mes**

Si `month` es `YYYY-MM`: `startOfMonth = dateToDayStartTs(f"{month}-01")`; `endOfMonth = startOfMonth + segundos_del_mes - 1` (o simplemente `start_time >= startOfMonth` y `start_time < startOfNextMonth`).

- [ ] **Step 3: Aplicar filtro en la query de citas**

En la query existente, agregar condición opcional:
- Si `month`: `startTime >= ?` (inicio del mes) y `startTime < ?` (inicio del mes siguiente).
- Si `all=1` + `month`: devolver todas las citas del mes (incluyendo `pending`, `confirmed`, `completed`, `cancelled`? Se mantiene solo las no canceladas para ser coherente con el resumen actual, o se incluye todas; se decide incluir `pending` y `confirmed` y `completed` para la estadística completa del mes; `cancelled` se excluye como en `summaryList` original que usa `all=1` sin filtro por status).

Nota: `all=1` actualmente no filtra por status. Se mantiene ese comportamiento pero limitado al mes.

- [ ] **Step 4: Verificar que `pendingOnly=1` y `month` no se mezclan mal**

Si `pendingOnly=1` y `month` vienen juntos, se aplica el rango `pendingOnly` (60d atrás / 30d adelante) primero, y luego el rango del mes si aplica. O simplemente se ignora `month` cuando `pendingOnly` está activo, porque `pendingOnly` tiene su propio rango lógico. Se decide: `pendingOnly` tiene prioridad y no se combina con `month`.

- [ ] **Step 5: Commit**

```bash
git add src/app/api/appointments/route.ts
git commit -m "feat(agenda): add month filter to GET /api/appointments"
```

---

### Task 2: Actualizar `DashboardContent` — pestaña Resumen

**Files:**
- Modify: `src/app/(admin)/dashboard/DashboardContent.tsx`

**Interfaces:**
- Consume: `Appointment[]` con `month`.
- Produce: `monthFilter` state, estadísticas por mes, selector, tabla limitada.

- [ ] **Step 1: Agregar `monthFilter` state**

```tsx
const [monthFilter, setMonthFilter] = useState<string>(() => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
});
```

- [ ] **Step 2: Generar opciones de mes**

Crear una función que genere opciones para los últimos 12 meses y próximos 12 meses, en formato `YYYY-MM` con label `Mes Año` (`nov 2026`, `oct 2026`, etc.). El select tiene `value` = `YYYY-MM` y `label` = mes/año legible.

- [ ] **Step 3: Modificar `fetchSummary` para usar `monthFilter`**

```tsx
const fetchSummary = useCallback(async () => {
  const res = await fetch(`/api/appointments?all=1&month=${encodeURIComponent(monthFilter)}`);
  ...
}, [monthFilter]);
```

- [ ] **Step 4: Calcular estadísticas por mes**

Con `summaryList` (ya filtrado por mes):
- `monthRevenue = summaryList.reduce((sum, a) => sum + (a.servicePrice || 0), 0)`.
- `pendingCount = summaryList.filter(a => a.status === "pending" || a.status === "confirmed").length`.
- `completedCount = summaryList.filter(a => a.status === "completed").length`.

- [ ] **Step 5: Actualizar los bloques de estadísticas**

Reemplazar los dos bloques existentes por tres:
1. **Ingresos estimados del mes** (`monthRevenue`).
2. **Clientes Pendientes** (`pendingCount`).
3. **Clientes Atendidos** (`completedCount`).

Cada bloque usa `text-2xl font-bold text-pink-600` para la cifra y `text-xs font-medium uppercase text-gray-500` para el título.

- [ ] **Step 6: Actualizar el título de la tabla y la tabla**

Título: `Citas del mes: {label del mes}` (en lugar de "Todas las citas"). La tabla sigue mostrando `Fecha`, `Cliente`, `Servicio`, `Costo`.

- [ ] **Step 7: Agregar selector de mes sobre los bloques**

Un `<select>` con opciones generadas, en una fila `mb-4`. Al cambiar, llama `setMonthFilter` y `fetchSummary` se dispara por la dependencia.

- [ ] **Step 8: Verificación visual**

Cargar `/dashboard`, ir a `Resumen`, confirmar que el mes por defecto es el actual, que los ingresos corresponden al mes, que los clientes pendientes/atendidos son del mes, que el filtro funciona con meses pasados y futuros, y que la tabla se actualiza.

- [ ] **Step 9: Commit**

```bash
git add src/app/(admin)/dashboard/DashboardContent.tsx
git commit -m "feat(agenda): summary tab with month filter, monthly revenue and client stats"
```

---

### Task 3: Documentación (`AGENTS.md`, `CHANGELOG.md`)

- [ ] **Step 1: Actualizar `AGENTS.md`**

En la sección `GET /api/appointments`, agregar:
```
- `GET /api/appointments` acepta `month=YYYY-MM`. Filtra `startTime` dentro del mes.
- `all=1` + `month`: devuelve todas las citas activas del mes.
```

En la sección de `/dashboard` (Resumen), agregar:
```
- Pestaña `Resumen`: `monthFilter` (default mes actual). Ingresos estimados del mes (`monthRevenue`). Clientes Pendientes (`pendingCount`) y Atendidos (`completedCount`). Tabla limitada al mes.
```

- [ ] **Step 2: Actualizar `CHANGELOG.md`**

```
- Filtro por mes (`YYYY-MM`) en pestaña `Resumen`: ingresos estimados del mes, clientes pendientes/atendidos del mes, tabla limitada, con selector de mes pasado/futuro.
```

- [ ] **Step 3: Commit**

```bash
git add AGENTS.md CHANGELOG.md docs/superpowers/specs/2026-11-01-summary-month-filter-design.md docs/superpowers/plans/2026-11-01-summary-month-filter.md
git commit -m "docs: spec, plan, changelog and agents for summary month filter"
```

---

## Execution Handoff

Plan saved to `docs/superpowers/plans/2026-11-01-summary-month-filter.md`.

**Options:**
1. Subagent-Driven (recomendado) — dispatch por task.
2. Inline Execution — batch execution con checkpoints.

**Which approach?**
