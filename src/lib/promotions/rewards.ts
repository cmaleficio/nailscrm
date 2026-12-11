/**
 * Gestión de recompensas de clientas - funciones con BD
 */

import { db, schema } from '@/db';
import { eq, and, desc, inArray } from 'drizzle-orm';
import type { ClientRewardRow, RewardStatus } from './types';
import type { InferSelectModel } from 'drizzle-orm';
import { clientRewards as clientRewardsTable } from '@/db/schema';

type ClientRewardDbRow = InferSelectModel<typeof clientRewardsTable>;
import { rewardStatus } from './reward-status';
import { dayKeyFromTimestamp } from '@/lib/production-photos';

const { clientRewards, promotions, promotionRedemptions } = schema;

/**
 * Lista recompensas de una clienta con estado derivado
 */
export async function listClientRewards(
  dbc: typeof db,
  clientId: string,
  statusFilter?: RewardStatus
): Promise<
  Array<
    ClientRewardDbRow & {
      status: RewardStatus;
      promotionName: string;
      hasRedemption: boolean;
    }
  >
> {
  const rewards = await dbc
    .select()
    .from(clientRewards)
    .innerJoin(promotions, eq(clientRewards.promotionId, promotions.id))
    .where(eq(clientRewards.clientId, clientId))
    .orderBy(desc(clientRewards.earnedAt));

  const nowTs = Math.floor(Date.now() / 1000);

  // Obtener canjes para cada recompensa
  const rewardIds = rewards.map((r) => r.client_rewards.id);
  const redemptionsMap = new Map<string, boolean>();
  if (rewardIds.length > 0) {
    const redemptions = await dbc
      .select({ rewardId: promotionRedemptions.rewardId })
      .from(promotionRedemptions)
      .where(inArray(promotionRedemptions.rewardId, rewardIds));
    for (const r of redemptions) {
      if (r.rewardId) redemptionsMap.set(r.rewardId, true);
    }
  }

  const result = rewards.map((r) => {
    const reward = r.client_rewards;
    const hasRedemption = redemptionsMap.has(reward.id);
    const status = rewardStatus(
      {
        ...reward,
        serviceIds: reward.serviceIds ? JSON.parse(reward.serviceIds) : null,
        triggerValue: reward.triggerValue ?? 0,
      } as ClientRewardRow,
      nowTs,
      hasRedemption
    );
    return {
      ...reward,
      promotionName: r.promotions.name,
      status,
      hasRedemption,
    };
  });

  if (statusFilter) {
    return result.filter((r) => r.status === statusFilter);
  }
  return result;
}

/**
 * Anula una recompensa (voided)
 */
export async function voidReward(
  dbc: typeof db,
  rewardId: string,
  voidedBy: string,
  voidReason: string
): Promise<void> {
  const nowTs = Math.floor(Date.now() / 1000);
  await dbc
    .update(clientRewards)
    .set({
      voidedAt: nowTs,
      voidedBy,
      voidReason,
    })
    .where(eq(clientRewards.id, rewardId));
}

/**
 * Verifica si una recompensa existe y pertenece a una clienta
 */
export async function getClientReward(
  dbc: typeof db,
  rewardId: string,
  clientId: string
): Promise<ClientRewardDbRow | null> {
  const result = await dbc
    .select()
    .from(clientRewards)
    .where(and(eq(clientRewards.id, rewardId), eq(clientRewards.clientId, clientId)))
    .limit(1);
  return result[0] || null;
}

/**
 * Obtiene recompensas disponibles (no canjeadas, no vencidas, no anuladas) para una clienta
 */
export async function getAvailableRewards(
  dbc: typeof db,
  clientId: string
): Promise<Array<ClientRewardDbRow & { promotionName: string }>> {
  const allRewards = await listClientRewards(dbc, clientId);
  const nowTs = Math.floor(Date.now() / 1000);

  return allRewards
    .filter((r) => {
      const hasRedemption = r.hasRedemption;
      const status = rewardStatus(
        { ...r, triggerValue: r.triggerValue ?? 0 } as ClientRewardRow,
        nowTs,
        hasRedemption
      );
      return status === 'available';
    })
    .map((r) => ({
      ...r,
      promotionName: r.promotionName,
    }));
}