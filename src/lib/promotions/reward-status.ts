/**
 * Estado derivado de recompensas (D3)
 */

import type { ClientRewardRow, RewardStatus } from './types';

/**
 * Determina el estado de una recompensa basándose en sus campos y si tiene canje
 * No se guarda en BD, se deriva al leer
 */
export function rewardStatus(
  row: ClientRewardRow,
  nowTs: number,
  hasRedemption: boolean
): RewardStatus {
  // Anulada explícitamente
  if (row.voidedAt !== null) return 'voided';

  // Canjeada (existe redemption con este reward_id)
  if (hasRedemption) return 'redeemed';

  // Vencida por fecha
  if (row.expiresAt !== null && nowTs > row.expiresAt) return 'expired';

  // Disponible
  return 'available';
}

/**
 * Verifica si una recompensa es canjeable ahora
 */
export function isRewardRedeemable(
  row: ClientRewardRow,
  nowTs: number,
  hasRedemption: boolean
): boolean {
  const status = rewardStatus(row, nowTs, hasRedemption);
  return status === 'available';
}

/**
 * Genera etiqueta legible para una recompensa
 */
export function rewardLabel(row: ClientRewardRow): string {
  if (row.discountType === 'percent') {
    return `${row.discountValue}% de descuento`;
  }
  return `$${row.discountValue.toFixed(2)} de descuento`;
}