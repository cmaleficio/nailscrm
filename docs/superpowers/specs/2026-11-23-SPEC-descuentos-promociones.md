# SPEC — Módulo de Descuentos y Promociones

> Proyecto: Nails App (Studio Dream Nails) · Stack: Next.js 14+ App Router, TypeScript, Drizzle + SQLite (better-sqlite3), NextAuth v5, Tailwind + shadcn/ui.
> Este documento se escribe contra `AGENTS.md` y respeta sus invariantes (deuda con una sola definición, snapshots inmutables, valores derivados, auditoría, permisos auditados por test, zona horaria del salón).
> Las decisiones marcadas **[CONFIRMAR]** tienen un valor por defecto razonable; se pueden cambiar sin rehacer el diseño (ver §16).

---

## 1. Objetivo

Permitir al salón ofrecer cuatro tipos de beneficio, aplicados de forma consistente a los precios de las citas y reflejados en cuentas por cobrar, agenda, perfil de la clienta y auditoría:

1. **Promoción por fecha** — descuento automático para citas dentro de un rango de fechas (y opcionalmente solo ciertos días de la semana).
2. **Descuento por fidelidad de visitas** — cada **X citas cumplidas**, la clienta gana un descuento para su siguiente cita.
3. **Descuento por monto gastado** — cada **X USD gastados**, la clienta gana un descuento especial.
4. **Código promocional** — códigos que el salón entrega a clientas (genéricos o personales) y que ellas escriben al reservar.

## 2. Alcance

**Incluye:** configuración admin (CRUD), motor de cálculo, aplicación al reservar (clienta y admin), aplicación a una cita ya creada (admin), otorgamiento automático de recompensas, progreso visible en el perfil de la clienta, reportes básicos, auditoría y permisos. Seed demo y backfill solo crear el codigo mas no aplicar al sistema actual .

**Fuera de alcance (v1):** descuentos en sesiones de curso (`services.is_group = 1`); descuentos sobre "Servicio ya realizado" sin cita (`appointment_id = null`; el admin puede ajustar el precio a mano como hoy); cumpleaños, referidos y "primera visita"; banner público de promociones en la landing; cobro con pasarela; multi-moneda en el descuento fijo (siempre USD); descuentos sobre citas ya `completed`.

## 3. Glosario

| Término | Definición |
|---|---|
| **Promoción** | Regla configurada por el admin (`promotions`). Tiene un `kind` y un descuento (% o monto fijo USD). |
| **Recompensa** | Beneficio *ganado* por una clienta al cumplir un umbral de fidelidad (`client_rewards`). Se canjea una vez. |
| **Código** | Cadena que identifica una promoción de `kind = 'code'` (`promotion_codes`). |
| **Canje (redemption)** | Registro de que un descuento se aplicó a una compra concreta (`promotion_redemptions`). |
| **Precio de lista** | Precio del servicio antes de descuentos. |
| **Precio neto** | Lo que realmente se cobra; es `service_purchases.service_price`. |
| **Cita cumplida** | Ver D6. |

---

## 4. Decisiones de diseño

### D1 — `service_price` pasa a ser el precio **neto**; el de lista y el descuento se guardan aparte
`service_purchases.service_price` seguirá siendo el único precio que lee todo el sistema: `clientDueUsd()`, `payment_allocations`/FIFO, `recomputeFinancialStatus`, balances, P&L, `summarizePurchases`. Si el descuento se restara en cada consumidor, habría N lugares que pueden discrepar (justo el bug que `AGENTS.md` ya documenta para la deuda). Con precio neto, **ninguna de esas funciones cambia**.
Se agregan dos columnas: `list_price` (precio antes del descuento; `null` = sin descuento) y `discount_usd` (default 0). Invariante: si `discount_usd > 0` entonces `list_price − discount_usd = service_price` (tolerancia 0.005).

### D2 — Un solo motor, una sola tabla de reglas
Las cuatro modalidades comparten tipo de descuento (% o fijo), tope, mínimo de compra, alcance por servicios y límites. Se modelan como `promotions.kind ∈ {date, code, loyalty_visits, loyalty_spend}` en vez de cuatro tablas. Lo que cambia por `kind` es **cómo se activa** (automático por fecha, por código, o por recompensa ganada), no cómo se calcula.

### D3 — Las recompensas se **materializan** con snapshot; su estado de canje es **derivado**
Cuando una clienta alcanza un umbral se inserta una fila en `client_rewards` con una copia de las condiciones (`discount_type`, `discount_value`, tope, mínimo, servicios). Así, editar la promoción después **no** altera lo que ya se ganó (misma filosofía que `service_purchases`).
El estado `available | redeemed | expired | voided` **no se guarda**: se deriva (redeemed = existe un canje con ese `reward_id`; expired = `expires_at` vencido; voided = `voided_at`). Consecuencia deseada: al cancelar la cita, `promotion_redemptions` se borra por CASCADE junto con la compra y **la recompensa vuelve a quedar disponible sola**, sin código de reversión que pueda fallar.

### D4 — El uso de un código se **cuenta**, no se guarda en un contador
`usos = COUNT(DISTINCT COALESCE(appointment_id, purchase_id))` sobre `promotion_redemptions` del código. Sin columna `uses_count`, no hay drift: cancelar una cita libera el uso automáticamente (CASCADE). Un uso = una cita (aunque tenga N servicios y por tanto N filas de canje).

### D5 — Fechas de promoción como texto `YYYY-MM-DD` en zona del salón
`starts_on`, `ends_on`, `expires_on` son `text`, igual que `exchange_rates.date`. Se comparan contra `dayKeyFromTimestamp(appointment.start_time)` (Venezuela UTC-4 fijo). Evita los errores de borde de timestamps y de "fin del día inclusivo". Rango **inclusivo** en ambos extremos.

### D6 — Definiciones únicas de "cita cumplida" y "monto gastado"
Igual que `clientDueUsd()`, cada una vive en **una sola función** (`src/lib/promotions/loyalty.ts`) y ninguna pantalla calcula por su cuenta.
- **Visita cumplida** = `appointments.status = 'completed'` de la clienta **+** compras sin cita (`appointment_id = null`, no `void`) — porque `users.total_visits` ya las trata como visitas. No se usa `total_visits` porque es un contador que no se puede acotar por fecha. Sesiones de curso excluidas. **[CONFIRMAR]**
- **Monto gastado** = Σ `service_price` (neto) de compras no-`void` con `completion_date` no nulo (consumo realizado). Alternativa: solo lo cobrado (`financial_status = 'paid'`). **[CONFIRMAR]**

### D7 — Todo cálculo de precio ocurre en el **servidor**
El cliente nunca envía precios ni montos de descuento: envía `serviceIds`, `startTime`, `promoCode?`, `rewardId?`. El servidor recalcula (patrón ya usado en el wizard, que no confía en el front).

### D8 — Reglas de acumulación
Cada promoción tiene `stackable` (default `false`). Entre las **no acumulables** que aplican a una cita gana la de **mayor ahorro** para la clienta (empate: `priority` desc, luego `id`). Las **acumulables** se suman después, secuencialmente, sobre el precio ya rebajado. Nunca se baja de $0 por compra. Máximo **1 recompensa** y **1 código** por cita. **[CONFIRMAR]**

### D9 — Umbrales inmutables una vez otorgada una recompensa
Si una promoción de fidelidad ya otorgó recompensas, `kind` y `threshold` no se pueden editar (400, "crea una promoción nueva y desactiva esta"). Mismo patrón que las reglas de borrado de `AGENTS.md`. Sí se puede editar nombre, descripción, `is_active`, y el valor de descuento (afecta solo recompensas futuras).

---

## 5. Modelo de datos (Drizzle)

Todas las PK son `text` (uuid). Timestamps `integer` (segundos, como el resto del proyecto). Booleanos `integer` 0/1.

### Tabla: promotions
- id: text, primary key
- name: text, not null
- description: text
- kind: text, not null (`date` | `code` | `loyalty_visits` | `loyalty_spend`)
- discount_type: text, not null (`percent` | `fixed`)
- discount_value: real, not null (percent: `0 < v ≤ 100`; fixed: `v > 0`, USD)
- max_discount_usd: real (tope del ahorro; útil con `percent`)
- min_purchase_usd: real (subtotal elegible mínimo para que aplique)
- starts_on: text ("YYYY-MM-DD"; `date`: obligatorio · `code`: opcional · loyalty: desde cuándo se cuenta)
- ends_on: text ("YYYY-MM-DD"; `date`: obligatorio · `code`: opcional · loyalty: null)
- weekdays: text (JSON array de 0–6; solo `date`; null = todos los días)
- threshold: real (loyalty: nº de visitas o USD gastados por ciclo; null para `date`/`code`)
- count_history: integer (boolean), default 0 (1 = loyalty cuenta TODO el historial; 0 = solo desde `starts_on`)
- reward_valid_days: integer (loyalty: vigencia de la recompensa en días; null = no vence)
- service_scope: text, default `'all'` (`all` | `selected`; `all` = todos los servicios **no grupales**)
- stackable: integer (boolean), default 0
- priority: integer, default 0
- is_active: integer (boolean), default 1
- created_by: text, foreign key → users.id
- created_at: integer (timestamp)
- updated_at: integer (timestamp)

Validación por `kind` (en la API, 400 si falla):
| kind | Obligatorio | Prohibido |
|---|---|---|
| `date` | `starts_on`, `ends_on` (≥ starts) | `threshold`, códigos |
| `code` | al menos 1 código para ser utilizable | `threshold`, `weekdays` |
| `loyalty_visits` | `threshold` entero ≥ 1 | `ends_on`, `weekdays`, códigos |
| `loyalty_spend` | `threshold` > 0 | `ends_on`, `weekdays`, códigos |

### Tabla: promotion_services (alcance cuando `service_scope = 'selected'`)
- promotion_id: text, foreign key → promotions.id (on delete cascade)
- service_id: text, foreign key → services.id (on delete cascade)
- primary key (promotion_id, service_id)
- Un servicio `is_group = 1` se rechaza al asociarlo (400).

### Tabla: promotion_codes
- id: text, primary key
- promotion_id: text, foreign key → promotions.id (on delete cascade; la API solo permite códigos en promos `kind = 'code'`)
- code: text, not null, **unique** (guardado normalizado: mayúsculas, sin espacios, `[A-Z0-9-]{4,32}`; ver `normalizePromoCode`)
- client_id: text, foreign key → users.id (on delete cascade; null = código genérico; con valor = **personal**, solo esa clienta puede usarlo)
- max_uses: integer (usos totales; null = ilimitado)
- max_uses_per_client: integer, default 1 (null = ilimitado)
- expires_on: text ("YYYY-MM-DD", inclusivo; null = no vence)
- is_active: integer (boolean), default 1
- note: text (para qué campaña/a quién se dio)
- created_by: text, foreign key → users.id
- created_at: integer (timestamp)

### Tabla: client_rewards (recompensas ganadas)
- id: text, primary key
- client_id: text, foreign key → users.id (on delete cascade)
- promotion_id: text, foreign key → promotions.id (restrict)
- cycle_index: integer, not null (1 = primera vez que cumplió el umbral, 2 = segunda…)
- discount_type, discount_value, max_discount_usd, min_purchase_usd: **snapshot** de la promoción al ganarla
- service_ids: text (JSON array snapshot; null = todos los no grupales)
- trigger_value: real (visitas o USD acumulados al momento de ganarla; informativo/auditoría)
- earned_at: integer (timestamp)
- expires_at: integer (timestamp; null = no vence)
- voided_at: integer (timestamp), voided_by: text → users.id, void_reason: text
- unique index (promotion_id, client_id, cycle_index) — **garantiza idempotencia** del evaluador
- index (client_id)

### Tabla: promotion_redemptions (canjes aplicados)
- id: text, primary key
- promotion_id: text, foreign key → promotions.id (restrict)
- source: text, not null (`date` | `code` | `reward`)
- code_id: text, foreign key → promotion_codes.id (restrict; solo si source = code)
- reward_id: text, foreign key → client_rewards.id (restrict; solo si source = reward)
- client_id: text, foreign key → users.id
- appointment_id: text, foreign key → appointments.id (on delete cascade; null en compras sueltas)
- purchase_id: text, foreign key → service_purchases.id (**on delete cascade**), not null
- list_price_usd: real, not null (precio de la compra antes de ESTE descuento)
- discount_usd: real, not null, > 0
- created_by: text, foreign key → users.id
- created_at: integer (timestamp)
- unique index (purchase_id, promotion_id); index (client_id), (promotion_id), (code_id), (reward_id)

### Cambios en `service_purchases`
- list_price: real (nullable; null = sin descuento)
- discount_usd: real, not null, default 0
- Sin backfill: `COALESCE(list_price, service_price)` es el precio de lista de las filas antiguas.
- `PurchaseSummaryRow` (`src/lib/appointment-purchases.ts`) gana `listPrice` y `discountUsd`; los 5 llamadores de `summarizePurchases` deben seleccionarlos. **Los canjes se cargan aparte y se fusionan en memoria** — prohibido `leftJoin(schema.servicePurchases)` o JOIN a `promotion_redemptions` desde citas (rompe `appointment-fanout.test.ts` y multiplica filas).

### Cambio en JSON (sin migración)
- `cancelled_appointments.service_items`: cada elemento admite `discountUsd?` y `listPrice?` (opcionales; las cancelaciones antiguas no los tienen).

---

## 6. Reglas de negocio por tipo

| | Fecha | Código | Fidelidad (visitas) | Fidelidad (monto) |
|---|---|---|---|---|
| **Activación** | Automática | Clienta/admin ingresa el código | Automática al **cumplir** una cita | Automática al cumplir un monto |
| **Cuándo se evalúa vigencia** | Contra la **fecha de la cita** (`dayKey(start_time)` ∈ [starts_on, ends_on] y día ∈ `weekdays`) | Contra **ahora** (`expires_on`, `is_active`) al aplicar; `starts_on/ends_on` opcionales contra fecha de la cita | Recompensa: `expires_at` contra **ahora** al aplicar | Ídem |
| **Límites** | — | `max_uses`, `max_uses_per_client`, personal por `client_id` | 1 canje por recompensa | 1 canje por recompensa |
| **Se aplica a** | Compras elegibles de la cita | Ídem | Ídem (con snapshot) | Ídem |
| **¿Cuenta como gasto/visita?** | Sí (el neto) | Sí | Sí | Sí |

Reglas comunes:
- **Elegibles** = compras de la cita cuyo servicio no es `is_group` y (`service_scope = 'all'` o pertenece a `promotion_services`). Complementarios incluidos.
- **Mínimo** (`min_purchase_usd`) se compara con el subtotal de lista de las compras elegibles.
- **Percent:** `ahorro_i = round2(precio_i × v / 100)` por compra; si hay `max_discount_usd` y el total lo supera, se prorratea.
- **Fixed:** `ahorro_total = min(v, subtotal_elegible)`, repartido proporcionalmente al precio de lista de cada compra con **método del mayor resto en centavos**, de modo que `Σ ahorro_i = ahorro_total` exacto (sin céntimos perdidos).
- Cálculo en **centavos enteros** internamente; `round2` solo al persistir.
- Desactivar una promoción (`is_active = 0`) detiene fechas, códigos y **nuevos** otorgamientos; las recompensas ya ganadas siguen siendo canjeables salvo que el admin las anule.
- Una recompensa vencida no se vuelve a otorgar (el ciclo ya se consumió).

### Evaluador de fidelidad (`evaluateLoyaltyRewards`)
Para cada promoción activa `loyalty_*` y una clienta:
1. `metric` = visitas o USD según D6, desde `starts_on` (o todo el historial si `count_history = 1`).
2. `target = floor(metric / threshold)`.
3. `existentes = COUNT(client_rewards)` de esa (promoción, clienta), incluidas anuladas y vencidas.
4. Por cada `k` en `existentes+1 … target` insertar recompensa con `cycle_index = k` (`ON CONFLICT DO NOTHING`).
Es **idempotente**: correrlo N veces produce el mismo estado. Se invoca tras completar una cita, tras crear una compra sin cita, tras fusionar clientas, al crear/activar una promoción con `count_history = 1`, y desde `npm run db:backfill:rewards`.
Progreso para la UI = `metric mod threshold` / `threshold`.

---

## 7. Motor de cálculo (puro, testeable)

`src/lib/promotions/engine.ts` — sin acceso a BD.

```ts
type EngineItem = { key: string; serviceId: string; isGroup: boolean; listCents: number };
type EngineRule = {
  id: string; source: 'date' | 'code' | 'reward';
  discountType: 'percent' | 'fixed'; discountValue: number;
  maxDiscountCents: number | null; minPurchaseCents: number | null;
  serviceIds: string[] | null;       // null = todos los no grupales
  stackable: boolean; priority: number;
};
type EngineResult = {
  applied: { ruleId: string; source: EngineRule['source']; perItemCents: Record<string, number>; totalCents: number }[];
  perItemCents: Record<string, number>;   // descuento total por compra
  totalCents: number;
};

computeRuleDiscount(rule, items): { perItemCents; totalCents } | null   // null = no aplica
resolveDiscounts(rules, items): EngineResult                            // aplica D8
```

`resolveDiscounts`: (1) calcula cada regla por separado y descarta las que no aplican; (2) entre las no acumulables elige la de mayor `totalCents`; (3) aplica las acumulables en orden de `priority` sobre el remanente; (4) recorta por compra para que el neto sea ≥ 0.

Funciones auxiliares puras: `normalizePromoCode`, `isDateRuleActive(rule, startTs)`, `rewardStatus(row, now, hasRedemption)`.

---

## 8. Flujos

### 8.1 Reservar (clienta, wizard `/book`) y crear cita (admin, `NewAppointmentDialog`)
1. La UI llama `POST /api/promotions/quote` al cambiar servicios, fecha, código o recompensa. Muestra precio de lista tachado, descuento por fuente y total.
2. Las promos **por fecha** aplicables se muestran como aplicadas automáticamente.
3. La clienta puede escribir un código y/o elegir una recompensa disponible.
4. `POST /api/appointments` recibe `promoCode?`/`rewardId?`, **recalcula** y, dentro de **una transacción**: crea la cita, crea las `service_purchases` con `service_price` neto + `list_price` + `discount_usd`, inserta los `promotion_redemptions`, vuelve a validar límites de uso (carrera entre dos reservas con el mismo código) y llama `recomputeFinancialStatus`.
5. Si el código es inválido, la cita **no se crea** y se responde 400 con mensaje genérico (ver §11).

### 8.2 Aplicar/quitar descuento en una cita existente (admin)
- `POST /api/appointments/[id]/discounts` `{ promoCode? | rewardId? }`: solo citas `pending|confirmed` (no `completed`, no sesiones de curso). Recalcula la combinación completa de la cita y actualiza compras y canjes en transacción. Muestra advertencia si el nuevo neto queda por debajo de lo ya pagado (pasa a saldo a favor por la lógica existente).
- `DELETE /api/appointments/[id]/discounts/[redemptionId]`: restaura `service_price = list_price`, `discount_usd = 0` (o el residuo si quedan otros canjes), borra el canje y recomputa.
- `PATCH /api/purchases/[id]` sobre una compra con descuento: **400** ("quita el descuento primero"). El tope "150 % del precio" del admin se compara contra `COALESCE(list_price, service_price)`.

### 8.3 Completar cita
Tras `PATCH status = 'completed'` (ya existente): `evaluateLoyaltyRewards(clientId)`. Si se otorgó algo, la respuesta incluye `rewardsGranted: [{ id, label, expiresAt }]` y el diálogo muestra un aviso con botón **"Avisar por WhatsApp"** (`wa.me`). Una recompensa ganada en esta cita **no** se puede usar en ella (el precio ya está fijado).

### 8.4 Cancelar cita / quitar un servicio / eliminar compra
Sin código nuevo de reversión: la compra se borra → `promotion_redemptions` cae por CASCADE → recompensa y uso de código quedan libres (D3, D4). Al **quitar un servicio** de una cita con descuento, se **recalcula** el descuento de la cita con las compras restantes (un descuento fijo se redistribuye; un mínimo de compra puede dejar de cumplirse → el canje se retira y se avisa). Se escribe `logActivity` de lo liberado.

### 8.5 Fusionar clientas (`mergeClientInto`)
Mover `client_rewards.client_id`, `promotion_redemptions.client_id` y `promotion_codes.client_id` a la sobreviviente; **renumerar** `cycle_index` de las recompensas movidas continuando la secuencia de la sobreviviente por promoción (evita violar el índice único); luego `evaluateLoyaltyRewards`.

### 8.6 Reglas de borrado nuevas
- Eliminar **promoción**: solo si no tiene canjes ni recompensas; si no, 400 + sugerir desactivar. Sus códigos y `promotion_services` caen por CASCADE.
- Eliminar **código**: solo si no tiene canjes; si no, desactivar.
- **Anular recompensa**: no se borra (`voided_at` + motivo).
- Eliminar **clienta**: `client_rewards` y códigos personales caen por CASCADE (no pueden existir sin actividad que ya bloquee el borrado, salvo códigos personales sin uso). Actualizar la sección "Reglas de borrado" de `AGENTS.md`.

---

## 9. API

Todas las rutas de admin exigen `auth()` + `hasPermission(session, 'promotions')`, validan con el estilo del repo y escriben `logActivity`.

### Admin (permiso `promotions`)
| Método y ruta | Descripción |
|---|---|
| `GET/POST /api/promotions` | Listar (con filtros `kind`, `active`) / crear. Crear con `count_history = 1` dispara el evaluador para todas las clientas. |
| `GET/PATCH/DELETE /api/promotions/[id]` | Detalle (incluye servicios y conteos de uso) / editar (aplica D9) / borrar (§8.6). |
| `GET/POST /api/promotions/[id]/codes` | Listar / crear (uno o **generar N** aleatorios con prefijo). |
| `PATCH/DELETE /api/promotion-codes/[id]` | Editar (límites, vencimiento, activo) / borrar (§8.6). |
| `GET /api/client-rewards?clientId=&status=` | Recompensas con estado derivado. |
| `POST /api/client-rewards/[id]/void` | Anular con motivo obligatorio. |
| `GET /api/promotions/report?month=YYYY-MM` | Descuentos otorgados por promoción, por fuente, nº de canjes y ahorro total. |
| `POST /api/appointments/[id]/discounts` | Aplicar código/recompensa a una cita existente (§8.2). |
| `DELETE /api/appointments/[id]/discounts/[redemptionId]` | Quitar un descuento de una cita. |

### Con sesión (clienta o admin)
| Método y ruta | Descripción |
|---|---|
| `POST /api/promotions/quote` | Body `{ serviceIds, startTime, promoCode?, rewardId?, clientId? }`; `clientId` solo lo respeta un admin. Devuelve `{ items:[{serviceId, listPrice, discountUsd, netPrice}], applied:[{promotionId, source, label, savingsUsd}], totalList, totalDiscount, total, availableRewards:[…], codeError? }`. **Solo lectura**: no consume nada. |
| `GET /api/my-promotions` | Progreso de fidelidad por promoción (`current`, `threshold`, `remaining`), recompensas (con estado y vencimiento) y promos por fecha vigentes. Solo datos de la propia clienta. |

---

## 10. UI

### Admin — `/dashboard/promotions` (permiso `promotions`, entrada en el menú de `AdminShell`)
Pestañas:
1. **Promociones**: lista con badge de tipo y estado, filtro activo/inactivo, botón "Nueva promoción". `PromotionFormDialog` cambia sus campos según `kind` (selector de tipo primero) y muestra una frase de resumen en vivo ("15 % en citas del 10 al 14 feb, solo martes y miércoles").
2. **Códigos**: por promoción; alta individual o "Generar N códigos"; para códigos personales, selector de clienta y botón **"Enviar por WhatsApp"** (mensaje prearmado con el código y vencimiento).
3. **Recompensas**: quién tiene recompensas disponibles/canjeadas/vencidas, filtro por clienta, botón Anular (con `ConfirmDialog`).
4. **Reportes**: mes, total de descuentos otorgados, por promoción y por fuente.

### Admin — otras pantallas
- `NewAppointmentDialog`: campo de código, selector de recompensas de la clienta elegida, resumen con lista tachada.
- `CompleteAppointmentDialog`: bloque de descuentos (si la cita aún no los tiene) y, al completar, aviso de recompensa ganada + WhatsApp.
- `AppointmentCard` / agenda: chip "−$X" cuando la cita tiene descuento.
- `ClientCRMPanel`: barras de progreso de fidelidad y lista de recompensas de la clienta.
- `BalancesContent`: el desglose por ítem muestra "lista $25 · desc. −$5 · neto $20" cuando aplique (cifras iguales de siempre, solo se anota).

### Clienta
- `BookingWizard` (paso 3 y resumen): campo "¿Tienes un código?", selector de recompensas disponibles, promos por fecha aplicadas automáticamente, total con tachado. Mobile-first, paleta rosa pastel, `rounded-xl`.
- `/profile`: sección **"Mis descuentos"** con barras de progreso ("Te faltan 2 citas para tu próximo 15 %"), recompensas disponibles con fecha de vencimiento y promos vigentes.

---

## 11. Permisos, auditoría y seguridad

- **Permiso nuevo `promotions`** ("Descuentos y promociones") en `PERMISSION_KEYS` (`src/lib/permissions.ts`), en el editor de admins y en el filtro de navegación del servidor. `null` = acceso total, como siempre.
- **Test de autorización** (`src/lib/api-authz-audit.test.ts`): añadir las tablas nuevas a `ADMIN_ONLY_TABLES`. Las rutas de clienta (`quote`, `my-promotions`) y `/api/appointments` delegan en `src/lib/promotions/*` y llaman a `auth()`; si el test de fuente exige `isAdmin`/`hasPermission` por tocar las tablas, seguir el patrón de `GET /api/payment-receipts` (rama admin vs. clienta). Cualquier ruta nueva pasa por ese test.
- **Auditoría** con `logActivity`: entidades `promotions`, `promotion_codes`, `client_rewards`, `promotion_redemptions`; acciones existentes (`create`, `update`, `delete`, `void`, `adjust`). Los otorgamientos automáticos se registran con `actor_id = null` y `label` explícito ("Recompensa automática: 15 % por 5 citas"). Mapear las entidades en `/dashboard/activity`.
- **Códigos — anti fuerza bruta:** límite de intentos fallidos por usuario (p. ej. 10 en 10 min, en memoria; el despliegue es un único proceso local); mensaje **genérico** ("Código no válido o no disponible") sin distinguir inexistente / vencido / agotado / de otra clienta; comparación sobre el valor normalizado; los códigos personales nunca se listan a otras clientas.
- **Integridad de dinero:** el servidor ignora cualquier precio del cliente (D7); canje + creación de compras en una sola transacción de better-sqlite3 (síncrona), con revalidación de límites dentro de ella.
- **Privacidad:** `/api/my-promotions` solo devuelve filas con `client_id = sesión`. No exponer a otras clientas ni a anónimos (ver regla de nombre de pila en el muro; aquí no hay datos públicos nuevos).
- **Fechas:** toda comparación con `dayKeyFromTimestamp`/`dateToDayStartTs`; nunca `new Date()` local.

---

## 12. Puntos de contacto con código existente

Ubicar con `/graphify query` antes de editar (el archivo real puede variar):

| Área | Qué cambia |
|---|---|
| `src/db/schema.ts` (confirmar ruta) + `drizzle/` | 5 tablas nuevas + 2 columnas en `service_purchases`; migración generada. |
| Creación de `service_purchases` (`POST /api/appointments`, `/api/appointments/[id]/services`) | Precio neto + canjes en la misma transacción. |
| `POST /api/course-sessions`, `POST /api/purchases` | **Sin cambios de precio**; solo verificar que `list_price = null`/`discount_usd = 0` quedan por defecto. |
| `PATCH /api/appointments/[id]` (completar) | Llamar al evaluador y devolver `rewardsGranted`. |
| `DELETE /api/appointments/[id]`, `DELETE /api/appointments/[id]/services`, `DELETE /api/purchases/[id]` | Recalcular/aceptar el CASCADE; `logActivity` de lo liberado; añadir `discountUsd/listPrice` al snapshot de `cancelled_appointments.service_items`. |
| `PATCH /api/purchases/[id]` | Rechazar edición de precio con canje; tope 150 % contra precio de lista. |
| `src/lib/appointment-purchases.ts` | `PurchaseSummaryRow` + los 5 llamadores. |
| `src/lib/merge-clients.ts` | §8.5 + tests. |
| `src/lib/permissions.ts`, `AdminShell.tsx`, editor de `/dashboard/admin-users` | Permiso y menú. |
| `src/lib/api-authz-audit.test.ts` | `ADMIN_ONLY_TABLES` y rutas nuevas. |
| `/dashboard/financials` | (opcional) línea informativa "Descuentos otorgados". |

---

## 13. Casos borde

1. **Descuento fijo con varios servicios:** prorrateo en centavos con mayor resto; la suma es exacta.
2. **Descuento que deja una compra en $0:** permitido (percent ≤ 100). Verificar que `statusFromAllocated` marca `paid` una compra de precio 0 y que `payment_allocations` (que exige `amount_usd > 0`) no intenta crear filas de 0.
3. **Cita ya pagada y luego se le aplica descuento:** el neto baja; el exceso queda como saldo a favor/anticipo por la lógica existente. La API avisa antes de confirmar.
4. **Dos reservas simultáneas con el último uso de un código:** la segunda falla en la revalidación dentro de la transacción.
5. **Se quita un servicio y la cita deja de cumplir el mínimo:** se retira el canje, la recompensa/uso quedan libres y se avisa.
6. **Promo por fecha y la cita se reprograma fuera del rango:** si existe reprogramación, revalidar y retirar el canje con aviso (confirmar si el sistema ya permite mover citas).
7. **Recompensa vencida / promoción desactivada:** vencida no es canjeable; desactivada no impide canjear lo ya ganado.
8. **Clienta fusionada:** §8.5.
9. **Código personal usado por otra clienta:** mensaje genérico.
10. **Promoción de fidelidad creada con historial:** `count_history = 1` otorga de golpe las recompensas acumuladas (varios ciclos). El admin ve una **vista previa** ("se otorgarán N recompensas a M clientas") antes de confirmar.
11. **Cambio de zona horaria/fecha de servidor:** irrelevante porque todo usa día-clave del salón.
12. **Cita con complementarios y promo restringida a ciertos servicios:** solo se descuentan las compras elegibles.

---

## 14. Criterios de aceptación

- **CA-01** Dada una promo por fecha del 10 al 14 de febrero, una cita el 12 muestra y cobra el descuento sin que la clienta haga nada; una el 15, no.
- **CA-02** Una promo `weekdays = [2,3]` aplica martes y miércoles y no otros días.
- **CA-03** Con fidelidad de 5 visitas, al completar la 5.ª cita aparece una recompensa disponible; al completar la 6.ª no se duplica; correr el evaluador de nuevo no crea filas.
- **CA-04** Con monto de $150, al superar $150 de consumo realizado se otorga una recompensa; al superar $300, la segunda.
- **CA-05** Un código genérico con `max_uses = 2` se acepta dos veces y a la tercera responde el mensaje genérico; cancelar una de las citas libera un uso.
- **CA-06** Un código personal solo funciona para su clienta.
- **CA-07** El saldo de la clienta (`clientDueUsd`) refleja el precio neto; `/dashboard/balances`, el CRM y el perfil muestran el mismo número.
- **CA-08** Cancelar una cita con recompensa canjeada deja la recompensa `available` otra vez.
- **CA-09** Un admin sin el permiso `promotions` recibe 403 en todas las rutas de admin y no ve el menú.
- **CA-10** Editar el `threshold` de una promo que ya otorgó recompensas devuelve 400.
- **CA-11** Descuento fijo de $10 sobre 3 servicios ($30/$20/$10) reparte exactamente $10.00 en total.
- **CA-12** Ninguna respuesta de la API de clienta contiene datos de otras clientas ni códigos ajenos.
- **CA-13** `npx tsc --noEmit`, `npm run lint` y `npx vitest run` pasan.

---

## 15. Pruebas

- **Puras (`.test.ts`, node):** `engine.test.ts` (percent, fixed, prorrateo, tope, mínimo, acumulación, empates, $0, `weekdays`, rango de fechas en UTC-4), `promo-code.test.ts` (normalización), `reward-status.test.ts`.
- **Con BD en memoria** (patrón `merge-clients.test-helpers.ts`): `loyalty.test.ts` (visitas, monto, idempotencia, `count_history`, ciclos múltiples), `apply-discounts.test.ts` (transacción, límites, carrera, liberación por CASCADE), `merge-clients.test.ts` ampliado (renumeración de `cycle_index`).
- **Fuente:** `api-authz-audit.test.ts` (rutas y tablas nuevas) y `appointment-fanout.test.ts` (sin `leftJoin` a compras/canjes).
- **Componentes (`.test.tsx`, jsdom):** resumen de `quote` en el wizard (tachado y totales).
- **Invariante:** test que recorre compras con descuento y comprueba `list_price − discount_usd ≈ service_price`.

---

## 16. Decisiones abiertas

| # | Pregunta | Valor por defecto propuesto |
|---|---|---|
| Q1 | ¿"Monto gastado" = consumo realizado o solo lo cobrado? | **Consumo realizado** (D6). Cambiar a "cobrado" solo toca `loyalty.ts` y el hook tras `recomputeFinancialStatus`. |
| Q2 | ¿Los beneficios se combinan? | **No**: gana el mejor; acumulable por promoción (D8). |
| Q3 | ¿Las recompensas vencen? | **90 días** sugeridos en el formulario; `null` = no vence. |
| Q4 | ¿Una promoción nueva de fidelidad cuenta el historial previo? | **No** (desde su fecha de inicio); opción por promoción. |
| Q5 | ¿Complementarios reciben descuento? | **Sí**, salvo que la promo limite servicios. |
| Q6 | ¿Las visitas sin cita ("Servicio realizado") cuentan? | **Sí** (D6). |
| Q7 | ¿Descuento fijo en USD solamente? | **Sí**. |
| Q8 | ¿Cuántas recompensas por cita? | **1** recompensa + **1** código (+ la promo por fecha). |

## 17. Documentación a actualizar (mismo commit, regla de mantenimiento)

- `AGENTS.md`: tablas nuevas, columnas de `service_purchases`, permiso `promotions`, rutas/APIs, componentes, reglas de borrado, invariantes (D1, D3, D4, D6), Solo documentar, no activar los comandos `db:seed:promotions` y `db:backfill:rewards`.
- `CHANGELOG.md` y `README.md`.
- Regenerar el grafo (`graphify_rebuild.py`, ver `AGENTS.md`).
