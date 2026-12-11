# PLAN DE IMPLEMENTACIÓN — Módulo de Descuentos y Promociones

> Companion de `SPEC-descuentos-promociones.md`. Cada fase termina en un estado **verde y desplegable** (typecheck, lint y tests pasan) y puede ir en su propio commit/PR.
> Tamaños: **S** ≈ medio día · **M** ≈ 1 día · **L** ≈ 2 días. Total estimado: ~11–13 días de trabajo.
> Entorno: Windows / PowerShell 5.1. Encadenar con `cmd1; if ($?) { cmd2 }` (no `&&`).

## Orden y dependencias

```
F0 Preparación
   └─ F1 Esquema ─┬─ F2 Motor puro ─┬─ F3 Capa de datos ─┬─ F4 APIs admin ── F6 UI admin ─┐
                  │                 │                    └─ F5 Integración citas ─ F7 UI clienta ─┤
                  └─────────────────┴────────────────────────────────────────────────────── F8 Seed/Reportes ─ F9 Docs y cierre
```
F2 no depende de la BD y se puede escribir en paralelo con F1. F6 y F7 pueden solaparse tras F5.

---

## Fase 0 — Preparación (S)

Objetivo: confirmar decisiones y mapear el código real antes de tocar nada.

- [ ] Responder las **decisiones abiertas Q1–Q8** del spec (§16) o aceptar los valores por defecto.
- [ ] Consultar el grafo (regla de `AGENTS.md`), sin abrir archivos a ciegas:
  - `/graphify query "dónde se crean service_purchases"`
  - `/graphify query "dónde se completa una cita y se llama recordUsage"`
  - `/graphify explain recomputeFinancialStatus`
  - `/graphify query "reprogramar o mover una cita"` (para el caso borde §13.6)
  - `/graphify explain mergeClientInto` (las líneas 537–542 de `AGENTS.md` no se revisaron al redactar el spec)
- [ ] Anotar en un comentario del PR las rutas reales de: `schema`, `recordUsage`, `recomputeFinancialStatus`, `clientDueUsd`, `logActivity`, `dayKeyFromTimestamp`, `dateToDayStartTs`.
- [ ] Crear rama `feat/promotions` y confirmar la numeración de la próxima migración (la última citada es `0026_wealthy_the_spike.sql`).
- [ ] Línea base: `npx tsc --noEmit; if ($?) { npm run lint }; if ($?) { npx vitest run }` en verde antes de empezar.

**Hecho cuando:** decisiones registradas y mapa de archivos escrito.

---

## Fase 1 — Esquema y migración (M)

Objetivo: tablas y columnas en la BD sin cambiar ningún comportamiento.

- [ ] Agregar a `src/db/schema.ts`: `promotions`, `promotion_services`, `promotion_codes`, `client_rewards`, `promotion_redemptions` (columnas, FKs y `onDelete` exactamente como el spec §5; índices únicos incluidos).
- [ ] Agregar a `service_purchases`: `list_price` (nullable) y `discount_usd` (not null, default 0).
- [ ] Generar la migración con drizzle-kit y **revisar el SQL a mano**: no usar `npm audit fix` ni cambiar versiones de drizzle (ver "Seguridad de dependencias").
- [ ] Aplicar con `npm run db:setup` sobre una copia de `dev.db` y comprobar que las compras existentes quedan con `discount_usd = 0`.
- [ ] Confirmar que `PRAGMA foreign_keys = ON` hace efectivo el CASCADE `promotion_redemptions.purchase_id` (test en F3).
- [ ] Respaldo previo manual de la BD (botón de `/dashboard/admin-users` o `npx tsx scripts/backup/backup-runner.ts --root . --type manual`).

**Hecho cuando:** migración aplicada, typecheck verde, app arranca y las pantallas de saldo muestran los mismos números que antes.

---

## Fase 2 — Motor de cálculo puro (L)

Objetivo: toda la aritmética del spec §6–7 como funciones puras con tests. **Sin BD, sin Next.**

Archivos nuevos en `src/lib/promotions/`:
- [ ] `engine.ts`: `computeRuleDiscount`, `resolveDiscounts` (centavos enteros, mayor resto, tope, mínimo, acumulación D8, neto ≥ 0).
- [ ] `dates.ts`: `isDateRuleActive(rule, startTs)` usando `dayKeyFromTimestamp` + `weekdays`.
- [ ] `codes.ts`: `normalizePromoCode`, `generatePromoCode(prefix)` (alfabeto sin caracteres ambiguos `0/O/1/I`).
- [ ] `reward-status.ts`: `rewardStatus(row, now, hasRedemption)`.
- [ ] `types.ts`: tipos compartidos (`EngineItem`, `EngineRule`, `PromotionKind`, …).

Tests (`.test.ts`, entorno node):
- [ ] Percent simple, con tope, con mínimo, con alcance por servicios, con grupal excluido.
- [ ] Fijo repartido en 3 servicios ($30/$20/$10 → suma exacta de $10.00, CA-11) y con montos que producen restos de centavo.
- [ ] Acumulación: exclusivo gana por mayor ahorro; empate por `priority` y luego `id`; acumulables en cascada; neto nunca negativo.
- [ ] `weekdays` y rango de fechas en los bordes del día en UTC-4 (23:30 y 00:30).
- [ ] Descuento 100 % deja neto 0.
- [ ] Propiedad: para entradas aleatorias, `Σ perItem = total` y `0 ≤ neto ≤ lista`.

**Hecho cuando:** tests verdes y cobertura de todas las ramas del §6.

---

## Fase 3 — Capa de datos (L)

Objetivo: funciones con BD que usan el motor; todavía sin rutas ni UI. Estilo `audit.ts`: reciben `dbc`; Drizzle con SQL directo, sin abstracciones.

Archivos en `src/lib/promotions/`:
- [ ] `loyalty.ts`: `countClientVisits(db, clientId, sinceDay)` y `sumClientSpend(db, clientId, sinceDay)` (**única** definición, D6) + `evaluateLoyaltyRewards(db, clientId)` (idempotente, `ON CONFLICT DO NOTHING`) + `getLoyaltyProgress(db, clientId)`.
- [ ] `rewards.ts`: `listClientRewards(db, clientId)` con estado derivado; `voidReward`.
- [ ] `quote.ts`: `buildQuote(db, { clientId, serviceIds, startTime, promoCode?, rewardId? })` → reúne reglas candidatas (fechas activas + código validado + recompensa elegida), llama a `resolveDiscounts`, devuelve el desglose. **Solo lectura**.
- [ ] `apply.ts`: `applyDiscountsToAppointment(tx, appointmentId, …)`, `removeDiscount(tx, redemptionId)`, `recalcAppointmentDiscounts(tx, appointmentId)` (para quitar servicio). Siempre dentro de `db.transaction`, revalidando límites de uso al final.
- [ ] `code-attempts.ts`: limitador en memoria de intentos fallidos por usuario (§11).

Tests con BD en memoria (reusar el patrón de `merge-clients.test-helpers.ts`):
- [ ] `loyalty.test.ts`: visitas completadas + compras sin cita; curso excluido; `count_history` 0/1; ciclos múltiples; **idempotencia** (correr 3 veces); progreso `mod`.
- [ ] `quote.test.ts`: código inválido/vencido/agotado/ajeno devuelve el mismo error genérico; recompensa vencida; promo por fecha por día de la cita.
- [ ] `apply.test.ts`: compras quedan con `service_price` neto y `list_price`; invariante `list − desc ≈ neto`; carrera de uso de código; **borrar la compra libera recompensa y uso por CASCADE** (CA-05, CA-08).
- [ ] Caso borde $0: `recomputeFinancialStatus` con una compra de precio 0 → `paid`, sin filas de allocation en 0 (spec §13.2). Si falla, corregir en `statusFromAllocated`/`allocateToPurchases` con su test.

**Hecho cuando:** todos los tests de esta fase verdes y el caso $0 resuelto.

---

## Fase 4 — Permiso, auditoría y APIs de administración (L)

- [ ] `src/lib/permissions.ts`: agregar `promotions` a `PERMISSION_KEYS`; actualizar `permissions.test.ts`.
- [ ] Editor de permisos en `/dashboard/admin-users`: nueva casilla "Descuentos y promociones".
- [ ] Rutas (todas con `auth()` + `hasPermission(session, 'promotions')` + `logActivity`):
  - [ ] `GET/POST /api/promotions` (validación por `kind` del spec §5; `count_history = 1` → evaluador para todas las clientas **con parámetro `dryRun=1`** que devuelve "N recompensas a M clientas" antes de confirmar).
  - [ ] `GET/PATCH/DELETE /api/promotions/[id]` (D9 y §8.6).
  - [ ] `GET/POST /api/promotions/[id]/codes` (individual y "generar N").
  - [ ] `PATCH/DELETE /api/promotion-codes/[id]`.
  - [ ] `GET /api/client-rewards`, `POST /api/client-rewards/[id]/void`.
  - [ ] `GET /api/promotions/report`.
- [ ] `src/lib/api-authz-audit.test.ts`: agregar las 5 tablas a `ADMIN_ONLY_TABLES` y las rutas nuevas; ajustar `PUBLIC_ROUTES` solo si corresponde (no debería).
- [ ] Mapear las 4 entidades nuevas en `/dashboard/activity` (etiquetas y filtro de entidad).
- [ ] Tests de rutas de validación (kind inválido, fecha fin < inicio, threshold en `date`, código duplicado, editar threshold con recompensas → 400).

**Hecho cuando:** un admin con el permiso gestiona promos y códigos por API; sin el permiso recibe 403; el test de autorización pasa.

---

## Fase 5 — Integración en los flujos de citas (L)

El punto más delicado: toca código que mueve dinero. Trabajar con tests de regresión de saldos primero.

- [ ] **Red de seguridad:** test que crea citas sin descuento y comprueba que `clientDueUsd`, allocations y `financial_status` son idénticos antes/después del cambio.
- [ ] `src/lib/appointment-purchases.ts`: `PurchaseSummaryRow` + `listPrice`/`discountUsd`; actualizar los **5 llamadores** de `summarizePurchases` (`/api/appointments`, `/api/gallery`, `/api/production-photos`, `/api/clients/[id]`, perfil). Los canjes se cargan **aparte**, nunca con JOIN (correr `appointment-fanout.test.ts`).
- [ ] `POST /api/appointments`: aceptar `promoCode?`/`rewardId?`; en **una transacción** crear cita + compras netas + canjes; error genérico si el código falla (la cita no se crea).
- [ ] `POST /api/promotions/quote` y `GET /api/my-promotions` (con sesión; delegan en `lib`; confirmar contra el test de autorización).
- [ ] `POST /api/appointments/[id]/discounts` y `DELETE …/[redemptionId]` (solo `pending|confirmed`, no cursos, aviso de saldo a favor).
- [ ] `PATCH /api/appointments/[id]` al completar: llamar `evaluateLoyaltyRewards` y devolver `rewardsGranted`.
- [ ] `POST /api/purchases` (sin cita): llamar al evaluador tras crear la compra.
- [ ] `DELETE /api/appointments/[id]`: confirmar liberación por CASCADE; guardar `discountUsd`/`listPrice` en el snapshot de `cancelled_appointments.service_items`; `logActivity` de lo liberado.
- [ ] `DELETE /api/appointments/[id]/services`: llamar `recalcAppointmentDiscounts` (redistribuir fijo, retirar canje si pierde el mínimo, avisar).
- [ ] `PATCH /api/purchases/[id]`: 400 si la compra tiene canje; tope 150 % contra `COALESCE(list_price, service_price)`.
- [ ] `src/lib/merge-clients.ts`: mover rewards/redemptions/códigos personales, **renumerar `cycle_index`** y reevaluar; ampliar `merge-clients.test.ts`.
- [ ] Reglas de borrado de clienta: confirmar CASCADE de `client_rewards` y códigos personales; test.
- [ ] Reprogramación (si existe según F0): revalidar promos por fecha.

**Hecho cuando:** CA-01…CA-08 y CA-10…CA-11 pasan a nivel de API/lib, la red de seguridad de saldos sigue verde y los 90+ tests existentes no se rompieron.

---

## Fase 6 — UI de administración (L)

Mobile-first donde aplique, paleta rosa pastel, `rounded-xl`, shadcn/ui; usar `ConfirmDialog` para acciones destructivas.

- [ ] `AdminShell`: ítem "Promociones" con `perm: "promotions"` (filtrado en el servidor, sin fetch cliente).
- [ ] `/dashboard/promotions` (Server Component con `auth()` + `redirect()`), `PromotionsContent` con 4 pestañas:
  - [ ] **Promociones** + `PromotionFormDialog` (campos condicionales por `kind`, frase-resumen en vivo, aviso de vista previa para `count_history`).
  - [ ] **Códigos** + `PromoCodeDialog` (individual / generar N / personal con selector de clienta / botón WhatsApp `wa.me`).
  - [ ] **Recompensas** (filtros, Anular con motivo).
  - [ ] **Reportes** (mes, por promoción y por fuente).
- [ ] `NewAppointmentDialog`: código, recompensas de la clienta, resumen tachado vía `quote`.
- [ ] `CompleteAppointmentDialog`: bloque de descuentos si la cita aún no los tiene; aviso de recompensa ganada + "Avisar por WhatsApp".
- [ ] `AppointmentCard`: chip "−$X".
- [ ] `ClientCRMPanel`: progreso de fidelidad + recompensas.
- [ ] `BalancesContent`: anotación "lista · desc. · neto" en el desglose (sin cambiar cifras).
- [ ] Tests `.test.tsx` (jsdom) de los diálogos con lógica (frase-resumen, tachado y totales).

**Hecho cuando:** el admin hace el ciclo completo desde la UI: crear promo → crear/enviar código → reservar con descuento → completar → ver recompensa → aplicarla a la siguiente cita.

---

## Fase 7 — UI de la clienta (M)

- [ ] `BookingWizard` (paso 3 y resumen): "¿Tienes un código?", selector de recompensas disponibles, promos por fecha aplicadas automáticamente, total con tachado; mensajes de error genéricos; estado de carga durante `quote`.
- [ ] `/profile`: sección **"Mis descuentos"** (`MyDiscountsCard`): barras de progreso, recompensas con vencimiento, promos vigentes.
- [ ] Verificar vistas a 375 px y en el flujo con `?serviceId=` (no romper `booking-combos`).
- [ ] Texto de ayuda/legal mínimo: "Un descuento por cita; no acumulable salvo que se indique" (según Q2).

**Hecho cuando:** CA-01…CA-06 y CA-12 se comprueban a mano con la clienta demo en móvil.

---

## Fase 8 — Seed demo, backfill y reportes (M)

- [ ] `npm run db:seed:promotions` (idempotente, borra y regenera solo sus datos): promo por fecha ("San Valentín 10–14 feb, 15 %"), código genérico `BIENVENIDA10` (10 %, 1 uso por clienta), código personal para Ana Martínez, fidelidad "cada 5 citas 15 %" y "cada $150 → $10 fijo". Registrar el script en `package.json`.
- [ ] Ajustar `db:seed:client` para que Ana quede con progreso visible (p. ej. 3/5 citas) y una recompensa disponible.
- [ ] `npm run db:backfill:rewards` (idempotente): corre `evaluateLoyaltyRewards` para todas las clientas con visitas.
- [ ] Reporte final: descuentos del mes y, opcional, línea informativa "Descuentos otorgados" en `/dashboard/financials` (sin alterar utilidad: el precio neto ya está en la producción).
- [ ] Eliminar cliente Ana Martínez una vez comprobado que todo funciona, eliminar descuentos y citas aplicadas.

**Hecho cuando:** `db:setup` + `db:seed:client` + `db:seed:promotions` dejan una demo completa reproducible.

---

## Fase 9 — Documentación, grafo y verificación final (M)

- [ ] `AGENTS.md`: tablas, columnas de `service_purchases`, permiso, rutas/APIs, componentes, reglas de borrado, invariantes (D1/D3/D4/D6), comandos y datos demo.
- [ ] `CHANGELOG.md` y `README.md` (regla de mantenimiento: mismo commit).
- [ ] Regenerar el grafo:
  ```powershell
  $py = Get-Content graphify-out\.graphify_python
  & $py scripts\graphify_rebuild.py
  & $py scripts\graphify_rebuild.py --finish
  ```
  Si imprime `FALTAN EXTRACCIÓN SEMANTICA`, despachar subagentes como indica `AGENTS.md` y repetir. Reetiquetar comunidades nuevas que queden como `Community N`.
- [ ] Verificación completa:
  ```powershell
  npx tsc --noEmit; if ($?) { npm run lint }; if ($?) { npx vitest run }; if ($?) { npm run build }
  ```
- [ ] Recorrido manual de los 13 criterios de aceptación (spec §14) y del caso de respaldo/restauración con la BD nueva (`runBackup` copia `dev.db` entera, no requiere cambios).
- [ ] `npm audit --omit=dev` sin avisos nuevos (no se agregan dependencias).

**Hecho cuando:** todo verde, docs al día y la lista de CA firmada.

---

## Riesgos y mitigaciones

| Riesgo | Impacto | Mitigación |
|---|---|---|
| Cambiar precios rompe saldos/allocations | Alto (dinero) | D1: precio neto, sin tocar `clientDueUsd` ni FIFO; red de seguridad de saldos en F5. |
| Compra de precio $0 rompe `payment_allocations` (exige `> 0`) | Medio | Test y arreglo en F3 antes de exponer la API. |
| JOIN a compras/canjes duplica filas en citas | Medio | Cargar canjes aparte; `appointment-fanout.test.ts` lo vigila. |
| Test de autorización exige permiso en rutas de clienta que tocan tablas "admin-only" | Medio | Delegar en `lib` y seguir el patrón de `payment-receipts`; verificarlo en F4/F5. |
| Carrera al usar el último cupo de un código | Medio | Revalidación dentro de la transacción síncrona de better-sqlite3. |
| Fuerza bruta de códigos | Medio | Limitador por usuario + mensaje genérico. |
| Evaluador otorga recompensas masivas al activar con historial | Medio | `dryRun` con conteo previo y confirmación. |
| Fusión de clientas viola el índice único de recompensas | Medio | Renumeración de `cycle_index` + test. |
| Ambigüedad de "monto gastado" | Bajo | Q1 resuelta en F0; el cambio queda aislado en `loyalty.ts`. |
| Dev cache de Next ("Hydration failed") tras añadir el permiso | Bajo | Procedimiento de `AGENTS.md`: borrar `.next` y reiniciar el dev server. |

## Definición de terminado (global)

Spec §14 cumplido, typecheck/lint/tests/build en verde, `AGENTS.md`/`CHANGELOG.md`/`README.md` actualizados, grafo regenerado y seed demo funcionando.
