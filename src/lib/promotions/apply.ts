/**
 * Aplicación de descuentos a citas - funciones con BD y transacciones
 */

import { db, schema } from '@/db';
import { eq, and, inArray, isNull, isNotNull, gte, lte, sql } from 'drizzle-orm';
import type {
  EngineItem,
  EngineRule,
  PromotionRow,
  PromotionCodeRow,
  ClientRewardRow,
} from './types';
import { resolveDiscounts, normalizePromoCode } from './engine';
import { isDateRuleActive, parseWeekdays } from './dates';
import { validatePromoCode, toPromotionForValidation, toCodeForValidation } from './codes';
import { rewardStatus } from './reward-status';
import { evaluateLoyaltyRewards } from './loyalty';
import { dayKeyFromTimestamp } from '@/lib/production-photos';
import { getAvailableRewards } from './rewards';
import { logActivity } from '@/lib/audit';
import type { BetterSQLite3Database } from 'drizzle-orm/better-sqlite3';

const {
  appointments,
  services,
  servicePurchases,
  promotions,
  promotionServices,
  promotionCodes,
  clientRewards,
  promotionRedemptions,
  payments,
  paymentAllocations,
  users,
} = schema;

type Tx = BetterSQLite3Database<typeof schema>;

/**
 * Aplica descuentos (código o recompensa) a una cita existente
 * Solo citas pending|confirmed, no cursos
 */
export async function applyDiscountsToAppointment(
  tx: Tx,
  appointmentId: string,
  options: {
    promoCode?: string;
    rewardId?: string;
    clientId: string;
    createdBy: string;
  }
): Promise<{
  success: boolean;
  error?: string;
  redemptions: Array<{ purchaseId: string; discountUsd: number }>;
}> {
  // Obtener cita
  const appt = await tx
    .select()
    .from(appointments)
    .where(eq(appointments.id, appointmentId))
    .limit(1);

  if (!appt[0]) {
    return { success: false, error: 'Cita no encontrada', redemptions: [] };
  }

  const appointment = appt[0];

  // Solo pending o confirmed
  if (!appointment.status || !['pending', 'confirmed'].includes(appointment.status)) {
    return { success: false, error: 'Solo se pueden aplicar descuentos a citas pendientes o confirmadas', redemptions: [] };
  }

  // Verificar que no sea curso grupal
  const svc = await tx
    .select()
    .from(services)
    .where(eq(services.id, appointment.serviceId))
    .limit(1);

  const svcRow = svc[0] as typeof services.$inferSelect | undefined;
  if (svcRow?.isGroup === 1) {
    return { success: false, error: 'No se pueden aplicar descuentos a sesiones de curso', redemptions: [] };
  }

  // Obtener compras de la cita
  const purchases = await tx
    .select()
    .from(servicePurchases)
    .where(eq(servicePurchases.appointmentId, appointmentId));

  if (purchases.length === 0) {
    return { success: false, error: 'La cita no tiene servicios', redemptions: [] };
  }

  // Filtrar compras no grupales
  const purchaseIds = purchases.map((p) => p.id);
  const svcIds = purchases.map((p) => p.serviceId).filter((id): id is string => id != null);
  const svcRows = await tx
    .select()
    .from(services)
    .where(inArray(services.id, svcIds));

  const svcMap = new Map(svcRows.map((s: typeof services.$inferSelect) => [s.id, s]));

  // Construir EngineItems (solo no grupales son elegibles)
  const engineItems: EngineItem[] = purchases
    .filter((p: typeof servicePurchases.$inferSelect) => {
      const s = p.serviceId ? svcMap.get(p.serviceId) : undefined;
      return s && s.isGroup === 0;
    })
    .map((p: typeof servicePurchases.$inferSelect) => ({
      key: p.id,
      serviceId: p.serviceId!,
      isGroup: false,
      listCents: Math.round((p.listPrice ?? p.servicePrice) * 100),
    }));

  if (engineItems.length === 0) {
    return { success: false, error: 'No hay servicios elegibles para descuento', redemptions: [] };
  }

  const nowTs = Math.floor(Date.now() / 1000);
  const dayKey = appointment.startTime ? dayKeyFromTimestamp(appointment.startTime) : dayKeyFromTimestamp(nowTs * 1000);
  const rules: EngineRule[] = [];
  const appliedSources: Array<{ source: 'date' | 'code' | 'reward'; promotionId: string; codeId?: string; rewardId?: string }> = [];

  // 1. Promociones por fecha activas para esta cita
  const datePromos = await tx
    .select()
    .from(promotions)
    .where(
      and(
        eq(promotions.isActive, 1),
        eq(promotions.kind, 'date'),
        lte(promotions.startsOn, dayKey),
        gte(promotions.endsOn, dayKey)
      )
    );

  for (const promo of datePromos as typeof promotions.$inferSelect[]) {
    const weekdays = parseWeekdays(promo.weekdays);
    const apptStartTime = appointment.startTime ?? nowTs * 1000;
    if (!isDateRuleActive({ startsOn: promo.startsOn, endsOn: promo.endsOn, weekdays }, apptStartTime)) {
      continue;
    }

    let serviceIdsScope: string[] | null = null;
    if (promo.serviceScope === 'selected') {
      const svcRows2 = await tx
        .select({ serviceId: promotionServices.serviceId })
        .from(promotionServices)
        .where(eq(promotionServices.promotionId, promo.id));
      serviceIdsScope = svcRows2.map((r: { serviceId: string }) => r.serviceId);
    }

    rules.push({
      id: promo.id,
      source: 'date',
      discountType: promo.discountType,
      discountValue: promo.discountValue,
      maxDiscountCents: promo.maxDiscountUsd != null ? Math.round(promo.maxDiscountUsd * 100) : null,
      minPurchaseCents: promo.minPurchaseUsd != null ? Math.round(promo.minPurchaseUsd * 100) : null,
      serviceIds: serviceIdsScope,
      stackable: promo.stackable === 1,
      priority: promo.priority ?? 0,
    });

    appliedSources.push({ source: 'date', promotionId: promo.id });
  }

  // 2. Código promocional
  if (options.promoCode) {
    const normalizedCode = normalizePromoCode(options.promoCode);
    const codeRow = await tx
      .select()
      .from(promotionCodes)
      .where(eq(promotionCodes.code, normalizedCode))
      .limit(1);

    if (!codeRow[0]) {
      return { success: false, error: 'Código no válido o no disponible', redemptions: [] };
    }

    const promo = await tx
      .select()
      .from(promotions)
      .where(eq(promotions.id, codeRow[0].promotionId))
      .limit(1);

    if (!promo[0] || promo[0].isActive !== 1) {
      return { success: false, error: 'Código no válido o no disponible', redemptions: [] };
    }

    // Verificar límites de uso
    const existingRedemptions = await tx
      .select({
        codeId: promotionRedemptions.codeId,
        clientId: promotionRedemptions.clientId,
        appointmentId: promotionRedemptions.appointmentId,
      })
      .from(promotionRedemptions)
      .where(eq(promotionRedemptions.codeId, codeRow[0].id));

    const validation = validatePromoCode(
      options.promoCode,
      toCodeForValidation(codeRow[0]),
      toPromotionForValidation(promo[0]),
      nowTs,
      options.clientId,
      existingRedemptions.map((r: { codeId: string | null; clientId: string; appointmentId: string | null }) => ({
        codeId: r.codeId!,
        clientId: r.clientId,
        appointmentId: r.appointmentId,
      }))
    );

    if (!validation.valid) {
      return { success: false, error: validation.error || 'Código no válido o no disponible', redemptions: [] };
    }

    let serviceIdsScope: string[] | null = null;
    if (promo[0].serviceScope === 'selected') {
      const svcRows2 = await tx
        .select({ serviceId: promotionServices.serviceId })
        .from(promotionServices)
        .where(eq(promotionServices.promotionId, promo[0].id));
      serviceIdsScope = svcRows2.map((r: { serviceId: string }) => r.serviceId);
    }

    rules.push({
      id: promo[0].id,
      source: 'code',
      discountType: promo[0].discountType,
      discountValue: promo[0].discountValue,
      maxDiscountCents: promo[0].maxDiscountUsd != null ? Math.round(promo[0].maxDiscountUsd * 100) : null,
      minPurchaseCents: promo[0].minPurchaseUsd != null ? Math.round(promo[0].minPurchaseUsd * 100) : null,
      serviceIds: serviceIdsScope,
      stackable: promo[0].stackable === 1,
      priority: promo[0].priority ?? 0,
    });

    appliedSources.push({ source: 'code', promotionId: promo[0].id, codeId: codeRow[0].id });
  }

  // 3. Recompensa
  if (options.rewardId) {
    const reward = await tx
      .select()
      .from(clientRewards)
      .where(and(eq(clientRewards.id, options.rewardId), eq(clientRewards.clientId, options.clientId)))
      .limit(1);

    if (!reward[0]) {
      return { success: false, error: 'Recompensa no encontrada', redemptions: [] };
    }

    const hasRedemption = await tx
      .select({ id: promotionRedemptions.id })
      .from(promotionRedemptions)
      .where(eq(promotionRedemptions.rewardId, options.rewardId))
      .limit(1);

    if (hasRedemption.length > 0) {
      return { success: false, error: 'La recompensa ya fue canjeada', redemptions: [] };
    }

    const status = rewardStatus({
      ...reward[0],
      serviceIds: reward[0].serviceIds ? JSON.parse(reward[0].serviceIds) : null,
    } as ClientRewardRow, nowTs, false);

    if (status !== 'available') {
      return { success: false, error: 'La recompensa no está disponible', redemptions: [] };
    }

    let serviceIdsScope: string[] | null = null;
    if (reward[0].serviceIds) {
      try {
        serviceIdsScope = JSON.parse(reward[0].serviceIds);
      } catch {
        serviceIdsScope = null;
      }
    }

    rules.push({
      id: reward[0].promotionId,
      source: 'reward',
      discountType: reward[0].discountType,
      discountValue: reward[0].discountValue,
      maxDiscountCents: reward[0].maxDiscountUsd != null ? Math.round(reward[0].maxDiscountUsd * 100) : null,
      minPurchaseCents: reward[0].minPurchaseUsd != null ? Math.round(reward[0].minPurchaseUsd * 100) : null,
      serviceIds: serviceIdsScope,
      stackable: false,
      priority: 0,
    });

    appliedSources.push({ source: 'reward', promotionId: reward[0].promotionId, rewardId: options.rewardId });
  }

  // Calcular descuentos
  const result = resolveDiscounts(rules, engineItems);

  // Actualizar compras y crear redenciones
  const redemptions: Array<{ purchaseId: string; discountUsd: number }> = [];

  for (const purchase of purchases) {
    const discountCents = result.perItemCents[purchase.id] || 0;
    if (discountCents > 0) {
      const listPrice = purchase.listPrice ?? purchase.servicePrice;
      const netPrice = (listPrice * 100 - discountCents) / 100;

      await tx
        .update(servicePurchases)
        .set({
          listPrice,
          discountUsd: discountCents / 100,
          servicePrice: netPrice,
        })
        .where(eq(servicePurchases.id, purchase.id));

      // Crear redenciones por cada regla aplicada
      for (const applied of result.applied) {
        const sourceInfo = appliedSources.find((s) => s.promotionId === applied.ruleId);
        if (!sourceInfo) continue;

        const discountForThisRule = applied.perItemCents[purchase.id] || 0;
        if (discountForThisRule <= 0) continue;

        await tx.insert(promotionRedemptions).values({
          id: crypto.randomUUID(),
          promotionId: applied.ruleId,
          source: applied.source,
          codeId: sourceInfo.codeId ?? null,
          rewardId: sourceInfo.rewardId ?? null,
          clientId: options.clientId,
          appointmentId: appointmentId,
          purchaseId: purchase.id,
          listPriceUsd: listPrice,
          discountUsd: discountForThisRule / 100,
          createdBy: options.createdBy,
          createdAt: nowTs,
        });

        redemptions.push({ purchaseId: purchase.id, discountUsd: discountForThisRule / 100 });
      }
    }
  }

  // Recalcular estado financiero
  await recomputeFinancialStatus(tx, options.clientId);

  // Log
  await logActivity(db, {
    actorId: options.createdBy,
    actorName: '',
    entity: 'promotions' as const,
    action: 'adjust',
    entityId: appointmentId,
    label: `Descuentos aplicados a cita ${appointmentId}`,
    metadata: {
      promoCode: options.promoCode,
      rewardId: options.rewardId,
      totalDiscount: result.totalCents / 100,
      redemptions: redemptions.length,
    },
  });

  return { success: true, redemptions };
}

/**
 * Quita un descuento específico de una cita
 */
export async function removeDiscount(
  tx: Tx,
  redemptionId: string,
  options: { clientId: string; createdBy: string }
): Promise<{ success: boolean; error?: string }> {
  const redemption = await tx
    .select()
    .from(promotionRedemptions)
    .where(eq(promotionRedemptions.id, redemptionId))
    .limit(1);

  if (!redemption[0]) {
    return { success: false, error: 'Redención no encontrada' };
  }

  const appointmentId = redemption[0].appointmentId;
  const purchaseId = redemption[0].purchaseId;

  if (!appointmentId) {
    return { success: false, error: 'No se puede quitar descuento de compra sin cita' };
  }

  // Obtener todas las redenciones de esta compra
  const allRedemptions = await tx
    .select()
    .from(promotionRedemptions)
    .where(eq(promotionRedemptions.purchaseId, purchaseId));

  // Borrar la redención específica
  await tx.delete(promotionRedemptions).where(eq(promotionRedemptions.id, redemptionId));

  // Recalcular descuento total restante para esta compra
  const remainingDiscount = allRedemptions
    .filter((r) => r.id !== redemptionId)
    .reduce((sum: number, r: typeof promotionRedemptions.$inferSelect) => sum + r.discountUsd, 0);

  // Obtener precio de lista original
  const purchase = await tx
    .select()
    .from(servicePurchases)
    .where(eq(servicePurchases.id, purchaseId))
    .limit(1);

  if (purchase[0]) {
    const listPrice = purchase[0].listPrice ?? purchase[0].servicePrice + remainingDiscount;
    const netPrice = listPrice - remainingDiscount;

    await tx
      .update(servicePurchases)
      .set({
        discountUsd: remainingDiscount,
        listPrice: remainingDiscount > 0 ? listPrice : null,
        servicePrice: netPrice,
      })
      .where(eq(servicePurchases.id, purchaseId));
  }

  // Recalcular estado financiero
  await recomputeFinancialStatus(tx, options.clientId);

  // Log
  await logActivity(db, {
    actorId: options.createdBy,
    actorName: '',
    entity: 'promotions' as const,
    action: 'adjust',
    entityId: redemptionId,
    label: `Descuento removido de compra ${purchaseId}`,
    metadata: { redemptionId, remainingDiscount },
  });

  return { success: true };
}

/**
 * Recalcula descuentos de una cita tras quitar un servicio
 */
export async function recalcAppointmentDiscounts(
  tx: Tx,
  appointmentId: string,
  options: { clientId: string; createdBy: string }
): Promise<{ success: boolean; error?: string }> {
  // Obtener redenciones existentes de esta cita
  const redemptions = await tx
    .select()
    .from(promotionRedemptions)
    .where(eq(promotionRedemptions.appointmentId, appointmentId));

  if (redemptions.length === 0) return { success: true };

  // Borrar todas las redenciones de esta cita
  for (const r of redemptions) {
    await tx.delete(promotionRedemptions).where(eq(promotionRedemptions.id, r.id));
  }

  // Resetear descuentos en compras
  const purchases = await tx
    .select()
    .from(servicePurchases)
    .where(eq(servicePurchases.appointmentId, appointmentId));

  for (const p of purchases) {
    const listPrice = p.listPrice ?? p.servicePrice;
    await tx
      .update(servicePurchases)
      .set({
        discountUsd: 0,
        listPrice: null,
        servicePrice: listPrice,
      })
      .where(eq(servicePurchases.id, p.id));
  }

  // Recalcular estado financiero
  await recomputeFinancialStatus(tx, options.clientId);

  await logActivity(db, {
    actorId: options.createdBy,
    actorName: '',
    entity: 'promotions' as const,
    action: 'adjust',
    entityId: appointmentId,
    label: `Descuentos recalculados tras cambio en cita ${appointmentId}`,
    metadata: { removedRedemptions: redemptions.length },
  });

  return { success: true };
}

/**
 * Recalcula el estado financiero de una clienta
 */
async function recomputeFinancialStatus(tx: Tx, clientId: string): Promise<void> {
  const purchases = await tx
    .select()
    .from(servicePurchases)
    .where(and(eq(servicePurchases.userId, clientId), sql`${servicePurchases.financialStatus} != 'void'`));

  for (const p of purchases) {
    const allocations = await tx
      .select({ amountUsd: paymentAllocations.amountUsd })
      .from(paymentAllocations)
      .where(eq(paymentAllocations.purchaseId, p.id));

    const allocated = allocations.reduce((sum: number, a: { amountUsd: number }) => sum + a.amountUsd, 0);
    let status: 'pending' | 'partial' | 'paid' = 'pending';
    if (allocated >= p.servicePrice - 0.004) status = 'paid';
    else if (allocated > 0.004) status = 'partial';

    await tx
      .update(servicePurchases)
      .set({ financialStatus: status })
      .where(eq(servicePurchases.id, p.id));
  }

  // Actualizar total_revenue del usuario
  const paidPurchases = purchases.filter((p: typeof servicePurchases.$inferSelect) => p.financialStatus === 'paid');
  const totalRevenue = paidPurchases.reduce((sum: number, p: typeof servicePurchases.$inferSelect) => sum + p.servicePrice, 0);
  const totalVisits = paidPurchases.length;

  await tx
    .update(users)
    .set({ totalRevenue, totalVisits })
    .where(eq(users.id, clientId));
}