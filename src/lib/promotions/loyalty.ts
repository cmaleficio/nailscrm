/**
 * Evaluador de fidelidad - funciones con BD
 * Definiciones únicas de "cita cumplida" y "monto gastado" (D6)
 */

import { db, schema } from '@/db';
import { eq, and, gte, lte, sql, inArray, isNull, isNotNull } from 'drizzle-orm';
import type { PromotionRow, ClientRewardRow, LoyaltyProgress } from './types';
import { dayKeyFromTimestamp } from '@/lib/production-photos';
import { dateToDayStartTs } from '@/lib/time';

const { users, appointments, servicePurchases, promotions, clientRewards, services, promotionServices } = schema;

/**
 * Convierte timestamp a dayKey (YYYY-MM-DD en UTC-4)
 */
function toDayKey(ts: number): string {
  return dayKeyFromTimestamp(ts);
}

/**
 * Convierte dayKey a timestamp de inicio de día (UTC-4)
 */
function dayKeyToTs(dayKey: string): number {
  return dateToDayStartTs(dayKey);
}

/**
 * Cuenta visitas cumplidas de una clienta desde una fecha
 * Visita cumplida = appointment status = 'completed' + compras sin cita (appointment_id = null, no void)
 * Excluye sesiones de curso (is_group = 1)
 */
export async function countClientVisits(
  dbc: typeof db,
  clientId: string,
  sinceDay: string | null
): Promise<number> {
  // Citas completadas (no grupales)
  const appointmentsQuery = dbc
    .select({ count: sql<number>`count(*)` })
    .from(appointments)
    .innerJoin(services, eq(appointments.serviceId, services.id))
    .where(
      and(
        eq(appointments.clientId, clientId),
        eq(appointments.status, 'completed'),
        eq(services.isGroup, 0),
        sinceDay ? gte(appointments.startTime, dayKeyToTs(sinceDay)) : sql`1=1`
      )
    );

  // Compras sin cita (servicios ya realizados sin cita)
  const purchasesQuery = dbc
    .select({ count: sql<number>`count(*)` })
    .from(servicePurchases)
    .where(
      and(
        eq(servicePurchases.userId, clientId),
        isNull(servicePurchases.appointmentId),
        sql`${servicePurchases.financialStatus} != 'void'`
      )
    );

  const [apptResult, purchaseResult] = await Promise.all([
    appointmentsQuery,
    purchasesQuery,
  ]);

  return Number(apptResult[0]?.count || 0) + Number(purchaseResult[0]?.count || 0);
}

/**
 * Suma el monto gastado (consumo realizado) de una clienta desde una fecha
 * Monto gastado = Σ service_price (neto) de compras no-void con completion_date no nulo
 * Excluye sesiones de curso
 */
export async function sumClientSpend(
  dbc: typeof db,
  clientId: string,
  sinceDay: string | null
): Promise<number> {
  const whereConditions = [
    eq(servicePurchases.userId, clientId),
    sql`${servicePurchases.financialStatus} != 'void'`,
    isNotNull(servicePurchases.completionDate),
  ];

  if (sinceDay) {
    whereConditions.push(gte(servicePurchases.completionDate, dayKeyToTs(sinceDay)));
  }

  const result = await dbc
    .select({ total: sql<number>`coalesce(sum(${servicePurchases.servicePrice}), 0)` })
    .from(servicePurchases)
    .innerJoin(services, eq(servicePurchases.serviceId, services.id))
    .where(and(...whereConditions, eq(services.isGroup, 0)));

  return Number(result[0]?.total || 0);
}

/**
 * Evalúa y otorga recompensas de fidelidad para una clienta
 * Idempotente: ON CONFLICT DO NOTHING en unique index (promotion_id, client_id, cycle_index)
 */
export async function evaluateLoyaltyRewards(
  dbc: typeof db,
  clientId: string
): Promise<Array<{ id: string; promotionId: string; cycleIndex: number }>> {
  const granted: Array<{ id: string; promotionId: string; cycleIndex: number }> = [];

  // Obtener promociones de fidelidad activas
  const loyaltyPromos = await dbc
    .select()
    .from(promotions)
    .where(
      and(
        eq(promotions.isActive, 1),
        inArray(promotions.kind, ['loyalty_visits', 'loyalty_spend'])
      )
    );

  for (const promo of loyaltyPromos) {
    if (!promo.threshold || promo.threshold <= 0) continue;

    const sinceDay = promo.startsOn || null;
    const countHistory = promo.countHistory === 1;

    // Calcular métrica
    let metric: number;
    if (promo.kind === 'loyalty_visits') {
      metric = countHistory
        ? await countClientVisits(dbc, clientId, null)
        : await countClientVisits(dbc, clientId, sinceDay);
    } else {
      metric = countHistory
        ? await sumClientSpend(dbc, clientId, null)
        : await sumClientSpend(dbc, clientId, sinceDay);
    }

    const targetCycles = Math.floor(metric / promo.threshold);
    if (targetCycles <= 0) continue;

    // Obtener ciclos ya existentes (incluyendo voided y expired)
    const existingRewards = await dbc
      .select({ cycleIndex: clientRewards.cycleIndex })
      .from(clientRewards)
      .where(
        and(
          eq(clientRewards.clientId, clientId),
          eq(clientRewards.promotionId, promo.id)
        )
      );

    const existingCycles = new Set(existingRewards.map((r) => r.cycleIndex));

    // Insertar recompensas faltantes
    for (let cycle = 1; cycle <= targetCycles; cycle++) {
      if (existingCycles.has(cycle)) continue;

      const rewardId = crypto.randomUUID();
      const earnedAt = Math.floor(Date.now() / 1000);
      const expiresAt = promo.rewardValidDays
        ? earnedAt + promo.rewardValidDays * 86400
        : null;

      // Snapshot de servicios elegibles
      let serviceIdsSnapshot: string[] | null = null;
      if (promo.serviceScope === 'selected') {
        const svcRows = await dbc
          .select({ serviceId: promotionServices.serviceId })
          .from(promotionServices)
          .where(eq(promotionServices.promotionId, promo.id));
        serviceIdsSnapshot = svcRows.map((r) => r.serviceId);
      }

      try {
        await dbc.insert(clientRewards).values({
          id: rewardId,
          clientId,
          promotionId: promo.id,
          cycleIndex: cycle,
          discountType: promo.discountType,
          discountValue: promo.discountValue,
          maxDiscountUsd: promo.maxDiscountUsd,
          minPurchaseUsd: promo.minPurchaseUsd,
          serviceIds: serviceIdsSnapshot ? JSON.stringify(serviceIdsSnapshot) : null,
          triggerValue: metric,
          earnedAt,
          expiresAt,
        });
        granted.push({ id: rewardId, promotionId: promo.id, cycleIndex: cycle });
      } catch (e) {
        // ON CONFLICT DO NOTHING - la recompensa ya existe
      }
    }
  }

  return granted;
}

/**
 * Obtiene progreso de fidelidad para UI
 */
export async function getLoyaltyProgress(
  dbc: typeof db,
  clientId: string
): Promise<LoyaltyProgress[]> {
  const loyaltyPromos = await dbc
    .select()
    .from(promotions)
    .where(
      and(
        eq(promotions.isActive, 1),
        inArray(promotions.kind, ['loyalty_visits', 'loyalty_spend'])
      )
    );

  const progress: LoyaltyProgress[] = [];

  for (const promo of loyaltyPromos) {
    if (!promo.threshold || promo.threshold <= 0) continue;

    const sinceDay = promo.startsOn || null;
    const countHistory = promo.countHistory === 1;

    let metric: number;
    if (promo.kind === 'loyalty_visits') {
      metric = countHistory
        ? await countClientVisits(dbc, clientId, null)
        : await countClientVisits(dbc, clientId, sinceDay);
    } else {
      metric = countHistory
        ? await sumClientSpend(dbc, clientId, null)
        : await sumClientSpend(dbc, clientId, sinceDay);
    }

    const current = metric % promo.threshold;
    const remaining = promo.threshold - current;

    let nextRewardLabel: string;
    if (promo.discountType === 'percent') {
      nextRewardLabel = `${promo.discountValue}% de descuento`;
    } else {
      nextRewardLabel = `$${promo.discountValue.toFixed(2)} de descuento`;
    }

    progress.push({
      promotionId: promo.id,
      promotionName: promo.name,
      kind: promo.kind as 'loyalty_visits' | 'loyalty_spend',
      current,
      threshold: promo.threshold,
      remaining,
      nextRewardLabel,
    });
  }

  return progress;
}