/**
 * Construcción de cotizaciones (quote) - solo lectura
 * Reúne reglas candidatas y llama al motor
 */

import { db, schema } from '@/db';
import { eq, and, gte, lte, sql, inArray, isNull, isNotNull } from 'drizzle-orm';
import type {
  QuoteRequest,
  QuoteResponse,
  QuoteItem,
  AppliedPromotion,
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
import { getAvailableRewards } from './rewards';
import { dayKeyFromTimestamp } from '@/lib/production-photos';
import { dateToDayStartTs } from '@/lib/time';

const {
  services,
  promotions,
  promotionServices,
  promotionCodes,
  clientRewards,
  promotionRedemptions,
  servicePurchases,
} = schema;

/**
 * Construye una cotización para una combinación de servicios, fecha, código y recompensa
 * Solo lectura - no consume nada
 */
export async function buildQuote(
  dbc: typeof db,
  request: QuoteRequest
): Promise<QuoteResponse> {
  const { serviceIds, startTime, promoCode, rewardId, clientId } = request;

  // Obtener servicios base
  const servicesList = await dbc
    .select()
    .from(services)
    .where(inArray(services.id, serviceIds));

  // Construir EngineItems
  const engineItems: EngineItem[] = servicesList.map((svc) => ({
    key: svc.id,
    serviceId: svc.id,
    isGroup: svc.isGroup === 1,
    listCents: Math.round(svc.price * 100),
  }));

  const nowTs = Math.floor(Date.now() / 1000);
  const dayKey = dayKeyFromTimestamp(startTime);
  const rules: EngineRule[] = [];
  const appliedPromotions: AppliedPromotion[] = [];
  const availableRewards: QuoteResponse['availableRewards'] = [];
  let codeError: string | undefined;

  // 1. Promociones por fecha activas
  const datePromos = await dbc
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

  for (const promo of datePromos) {
    const weekdays = parseWeekdays(promo.weekdays);
    if (!isDateRuleActive({ startsOn: promo.startsOn, endsOn: promo.endsOn, weekdays }, startTime)) {
      continue;
    }

    // Obtener servicios elegibles
    let serviceIdsScope: string[] | null = null;
    if (promo.serviceScope === 'selected') {
      const svcRows = await dbc
        .select({ serviceId: promotionServices.serviceId })
        .from(promotionServices)
        .where(eq(promotionServices.promotionId, promo.id));
      serviceIdsScope = svcRows.map((r) => r.serviceId);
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

    appliedPromotions.push({
      promotionId: promo.id,
      source: 'date',
      label: promo.name,
      savingsUsd: 0,
    });
  }

  // 2. Código promocional (si se proporciona)
  if (promoCode) {
    const normalizedCode = normalizePromoCode(promoCode);
    const codeRow = await dbc
      .select()
      .from(promotionCodes)
      .where(eq(promotionCodes.code, normalizedCode))
      .limit(1);

    if (codeRow[0]) {
      const promo = await dbc
        .select()
        .from(promotions)
        .where(eq(promotions.id, codeRow[0].promotionId))
        .limit(1);

      if (promo[0]) {
        // Obtener canjes existentes de este código
        const existingRedemptions = await dbc
          .select({
            codeId: promotionRedemptions.codeId,
            clientId: promotionRedemptions.clientId,
            appointmentId: promotionRedemptions.appointmentId,
          })
          .from(promotionRedemptions)
          .where(eq(promotionRedemptions.codeId, codeRow[0].id));

        const validation = validatePromoCode(
          promoCode,
          toCodeForValidation(codeRow[0]),
          toPromotionForValidation(promo[0]),
          nowTs,
          clientId ?? null,
          existingRedemptions.map(r => ({
            codeId: r.codeId!,
            clientId: r.clientId,
            appointmentId: r.appointmentId,
          }))
        );

        if (validation.valid) {
          let serviceIdsScope: string[] | null = null;
          if (promo[0].serviceScope === 'selected') {
            const svcRows = await dbc
              .select({ serviceId: promotionServices.serviceId })
              .from(promotionServices)
              .where(eq(promotionServices.promotionId, promo[0].id));
            serviceIdsScope = svcRows.map((r) => r.serviceId);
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

          appliedPromotions.push({
            promotionId: promo[0].id,
            source: 'code',
            label: `Código: ${promoCode}`,
            savingsUsd: 0,
          });
        } else {
          codeError = validation.error;
        }
      }
    } else {
      codeError = 'Código no válido o no disponible';
    }
  }

  // 3. Recompensa (si se proporciona)
  if (rewardId) {
    const reward = await dbc
      .select()
      .from(clientRewards)
      .where(and(eq(clientRewards.id, rewardId), eq(clientRewards.clientId, clientId!)))
      .limit(1);

    if (reward[0]) {
      const hasRedemption = await dbc
        .select({ id: promotionRedemptions.id })
        .from(promotionRedemptions)
        .where(eq(promotionRedemptions.rewardId, rewardId))
        .limit(1);

      const status = rewardStatus({
        ...reward[0],
        serviceIds: reward[0].serviceIds ? JSON.parse(reward[0].serviceIds) : null,
      } as ClientRewardRow, nowTs, hasRedemption.length > 0);

      if (status === 'available') {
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

        appliedPromotions.push({
          promotionId: reward[0].promotionId,
          source: 'reward',
          label: `Recompensa: ${reward[0].discountType === 'percent' ? reward[0].discountValue + '%' : '$' + reward[0].discountValue.toFixed(2)}`,
          savingsUsd: 0,
        });
      }
    }
  }

  // Calcular descuentos
  const result = resolveDiscounts(rules, engineItems);

  // Construir items de respuesta
  const items: QuoteItem[] = engineItems.map((item) => {
    const discountCents = result.perItemCents[item.key] || 0;
    return {
      serviceId: item.serviceId,
      listPrice: item.listCents / 100,
      discountUsd: discountCents / 100,
      netPrice: (item.listCents - discountCents) / 100,
    };
  });

  // Actualizar savingsUsd en appliedPromotions
  for (const applied of result.applied) {
    const promo = appliedPromotions.find((a) => a.promotionId === applied.ruleId);
    if (promo) {
      promo.savingsUsd = applied.totalCents / 100;
    }
  }

  // Obtener recompensas disponibles si hay clientId
  if (clientId) {
    const rewards = await getAvailableRewards(dbc, clientId);
    for (const reward of rewards) {
      availableRewards.push({
        id: reward.id,
        label: `${reward.promotionName}: ${reward.discountType === 'percent' ? reward.discountValue + '%' : '$' + reward.discountValue.toFixed(2)}`,
        expiresAt: reward.expiresAt,
      });
    }
  }

  const totalList = items.reduce((sum, item) => sum + item.listPrice, 0);
  const totalDiscount = items.reduce((sum, item) => sum + item.discountUsd, 0);
  const total = items.reduce((sum, item) => sum + item.netPrice, 0);

  return {
    items,
    applied: appliedPromotions,
    totalList,
    totalDiscount,
    total,
    availableRewards,
    codeError,
  };
}