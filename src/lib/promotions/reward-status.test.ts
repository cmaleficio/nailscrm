/**
 * Tests de estado derivado de recompensas
 */

import { describe, expect, it } from 'vitest';
import { rewardStatus, isRewardRedeemable, rewardLabel } from './reward-status';
import type { ClientRewardRow, RewardStatus } from './types';

const baseReward: ClientRewardRow = {
  id: 'reward1',
  clientId: 'client1',
  promotionId: 'promo1',
  cycleIndex: 1,
  discountType: 'percent',
  discountValue: 15,
  maxDiscountUsd: 10,
  minPurchaseUsd: 20,
  serviceIds: null,
  triggerValue: 5,
  earnedAt: 1700000000,
  expiresAt: null,
  voidedAt: null,
  voidedBy: null,
  voidReason: null,
};

const nowTs = 1770000000000; // 2026-02-02

describe('rewardStatus', () => {
  it('disponible por defecto', () => {
    expect(rewardStatus(baseReward, nowTs, false)).toBe('available');
  });

  it('canjeada si tiene redemption', () => {
    expect(rewardStatus(baseReward, nowTs, true)).toBe('redeemed');
  });

  it('vencida por fecha', () => {
    const expiredReward = { ...baseReward, expiresAt: 1760000000000 }; // antes de nowTs
    expect(rewardStatus(expiredReward, nowTs, false)).toBe('expired');
  });

  it('no vencida si expiresAt es futuro', () => {
    const futureReward = { ...baseReward, expiresAt: 1800000000000 };
    expect(rewardStatus(futureReward, nowTs, false)).toBe('available');
  });

  it('no vencida si expiresAt es null', () => {
    const noExpiry = { ...baseReward, expiresAt: null };
    expect(rewardStatus(noExpiry, nowTs, false)).toBe('available');
  });

  it('anulada (voided) tiene prioridad', () => {
    const voidedReward = { ...baseReward, voidedAt: 1760000000000, voidReason: 'Admin canceló' };
    // Incluso si tiene redemption, voided gana
    expect(rewardStatus(voidedReward, nowTs, true)).toBe('voided');
    expect(rewardStatus(voidedReward, nowTs, false)).toBe('voided');
  });

  it('anulada vs vencida: voided gana', () => {
    const voidedAndExpired = {
      ...baseReward,
      voidedAt: 1760000000000,
      expiresAt: 1760000000000,
    };
    expect(rewardStatus(voidedAndExpired, nowTs, false)).toBe('voided');
  });
});

describe('isRewardRedeemable', () => {
  it('true solo para available', () => {
    expect(isRewardRedeemable(baseReward, nowTs, false)).toBe(true);
    expect(isRewardRedeemable(baseReward, nowTs, true)).toBe(false);
    expect(isRewardRedeemable({ ...baseReward, expiresAt: 1760000000000 }, nowTs, false)).toBe(false);
    expect(isRewardRedeemable({ ...baseReward, voidedAt: 1760000000000 }, nowTs, false)).toBe(false);
  });
});

describe('rewardLabel', () => {
  it('porcentaje', () => {
    expect(rewardLabel(baseReward)).toBe('15% de descuento');
  });

  it('monto fijo', () => {
    const fixedReward = { ...baseReward, discountType: 'fixed' as const, discountValue: 10.5 };
    expect(rewardLabel(fixedReward)).toBe('$10.50 de descuento');
  });

  it('monto fijo entero', () => {
    const fixedReward = { ...baseReward, discountType: 'fixed' as const, discountValue: 10 };
    expect(rewardLabel(fixedReward)).toBe('$10.00 de descuento');
  });
});
