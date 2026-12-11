# Fix Exchange Rate Stale Rate Bug Implementation Plan (EJECUTADO)

> **Estado: implementado, verificado y reparado (2026-11-09).** Este documento queda como registro del diagnóstico y de lo implementado. Los checkboxes reflejan lo hecho.

**Goal:** Fix the bug where all days in `exchange_rates` show the same rate (899.27 on 2026-11-07/08/09/10).

**Architecture:** The rate row is stored under the **Fecha Valor** the BCV page declares (the day the rate takes effect), never under `todayStr()`. `refreshTodayRate()` fails closed (`stale: true`) when the page has no legible value date. The gap backfill prefers the genuine rate from the BCV history series and only carries the previous valid day's rate for days without publication (weekends).

**Tech Stack:** Next.js 14+, TypeScript, Drizzle ORM, SQLite (better-sqlite3), Vitest

## Diagnóstico (raíz doble, verificada en vivo)

1. **Semántica del BCV:** la homepage muestra UNA cifra con su propia "Fecha Valor", y el BCV publica la tasa del día hábil **siguiente** desde la tarde anterior (a las 23:01 del lunes 09-nov la página ya traía `content="2026-11-10T00:00:00-04:00"` con 899,2705). `refreshTodayRate()` estampaba esa cifra bajo `todayStr()`: con el cron de las 00:01, cada día recibía la tasa de mañana. La serie histórica genuina del BCV: 06-nov = 896,1225 · 09-nov = 897,5383 — la tabla mostraba 899,27 en esos días.
2. **Regex de fecha de valor roto:** el span real es `<span property="dc:date" ... content="..." class="date-display-single">` — `content` va ANTES de `class`. El regex exigía `date-display-single...content` (orden inverso) → `valueDate` siempre `null` y el bug invisible.

## Cambios realizados

| Archivo | Cambio |
|---|---|
| `src/lib/bcv.ts` | `extractBcvValueDate()` captura la etiqueta completa sin importar el orden de atributos; `extractBcvUsdRate()` tolera espacio tras `strong-tb>`; `refreshTodayRate()` guarda por fecha de valor, falla cerrado (`stale`), backfill history-first + carry; `getTodayRate()` devuelve la fila aplicable (`date <= hoy`) |
| `src/app/api/exchange-rate/refresh/route.ts` | `stale` → 200 con `message` (502 solo si el fetch falla) |
| `src/app/api/exchange-rate/current/route.ts` | Expone la `date` real de la fila |
| `src/app/(admin)/dashboard/exchange-rates/ExchangeRatesContent.tsx` | Etiqueta "Tasa vigente (publicada X)" vs "Tasa de hoy"; botón "Actualizar tasa de hoy" |
| `src/lib/bcv.test.ts` | 18 tests: extracciones puras + `refreshTodayRate`/`getTodayRate` con SQLite en memoria real y https falso por URL (homepage vs historial), "hoy" mutable |
| `src/db/repair-exchange-rates.ts` | One-off idempotente: borra filas corruptas y regenera con la lógica corregida |

## Tareas

- [x] Task 1: Tests de las funciones de extracción (`normalizeBcvNumber`, `extractBcvUsdRate`, `extractBcvValueDate`)
- [x] Task 2: Guardia de fecha de valor en `refreshTodayRate()` + guardado por Fecha Valor
- [x] Task 3: `/api/exchange-rate/refresh` maneja `stale` con 200 + mensaje
- [x] Task 4: Tests de integración con BD en memoria real (patrón `merge-clients.test-helpers.ts`) y https falso
- [x] Task 5: Verificación en vivo (fetch real del BCV + reparación de datos) + suite completa (mismas 19 fallas preexistentes que en HEAD, cero regresiones) + tsc + eslint limpios

## Reparación de datos (ejecutada)

`npx tsx src/db/repair-exchange-rates.ts`:
- Borró 4 filas corruptas: 2026-11-03 (tenía la tasa del 4), 2026-11-07, 2026-11-08, 2026-11-09 (tenían 899,2705).
- Regeneró: `2026-11-10 = 899.2705` (Fecha Valor del día, desde la homepage), `2026-11-09 = 897.5383` (genuina del historial), `2026-11-08 = 897.5383` y `2026-11-07 = 897.5383` (arrastre del lunes), `2026-11-03 = 891.1054` (genuina del historial vía `db:backfill:rates`).
