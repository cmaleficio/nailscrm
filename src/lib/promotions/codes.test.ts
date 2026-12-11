/**
 * Tests de validación de códigos promocionales
 */

import { describe, expect, it } from 'vitest';
import { validatePromoCode, isCodeUsedInAppointment } from './codes';
import { normalizePromoCode } from './engine';
import type { PromotionCodeRow } from './types';

// Mock de dayKeyFromTimestamp
import { vi } from 'vitest';
vi.mock('@/lib/production-photos', () => ({
  dayKeyFromTimestamp: (ts: number) => {
    const date = new Date(ts);
    const year = date.getUTCFullYear();
    const month = String(date.getUTCMonth() + 1).padStart(2, '0');
    const day = String(date.getUTCDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  },
}));

const mockCode: PromotionCodeRow = {
  id: 'code1',
  promotionId: 'promo1',
  code: 'BIENVENIDA10',
  clientId: null,
  maxUses: 2,
  maxUsesPerClient: 1,
  expiresOn: '2026-12-31',
  isActive: 1,
  note: 'Código de bienvenida',
  createdBy: 'admin1',
  createdAt: 1700000000,
};

const mockPromotion = {
  id: 'promo1',
  discountType: 'percent' as const,
  discountValue: 10,
  maxDiscountUsd: null,
  minPurchaseUsd: null,
  serviceScope: 'all' as const,
  serviceIds: null,
  stackable: false,
  priority: 0,
  isActive: 1,
};

const nowTs = 1770000000000; // 2026-02-02

describe('validatePromoCode', () => {
  it('código válido genérico', () => {
    const redemptions: Array<{ codeId: string; clientId: string; appointmentId: string | null }> = [];
    const result = validatePromoCode('BIENVENIDA10', mockCode, mockPromotion, nowTs, 'client1', redemptions);
    expect(result.valid).toBe(true);
    expect(result.code).toBe(mockCode);
    expect(result.promotion).toBe(mockPromotion);
  });

  it('código con espacios y minúsculas se normaliza', () => {
    const redemptions: Array<{ codeId: string; clientId: string; appointmentId: string | null }> = [];
    const result = validatePromoCode('  bienvenida10  ', mockCode, mockPromotion, nowTs, 'client1', redemptions);
    expect(result.valid).toBe(true);
  });

  it('código inexistente', () => {
    const redemptions: Array<{ codeId: string; clientId: string; appointmentId: string | null }> = [];
    const result = validatePromoCode('INEXISTENTE', null, mockPromotion, nowTs, 'client1', redemptions);
    expect(result.valid).toBe(false);
    expect(result.error).toBe('Código no válido o no disponible');
  });

  it('código inactivo', () => {
    const redemptions: Array<{ codeId: string; clientId: string; appointmentId: string | null }> = [];
    const inactiveCode = { ...mockCode, isActive: 0 };
    const result = validatePromoCode('BIENVENIDA10', inactiveCode, mockPromotion, nowTs, 'client1', redemptions);
    expect(result.valid).toBe(false);
    expect(result.error).toBe('Código no válido o no disponible');
  });

  it('código vencido', () => {
    const redemptions: Array<{ codeId: string; clientId: string; appointmentId: string | null }> = [];
    const expiredCode = { ...mockCode, expiresOn: '2025-12-31' };
    const result = validatePromoCode('BIENVENIDA10', expiredCode, mockPromotion, nowTs, 'client1', redemptions);
    expect(result.valid).toBe(false);
    expect(result.error).toBe('Código no válido o no disponible');
  });

  it('código personal - clienta correcta', () => {
    const redemptions: Array<{ codeId: string; clientId: string; appointmentId: string | null }> = [];
    const personalCode = { ...mockCode, clientId: 'client1' };
    const result = validatePromoCode('BIENVENIDA10', personalCode, mockPromotion, nowTs, 'client1', redemptions);
    expect(result.valid).toBe(true);
  });

  it('código personal - clienta incorrecta', () => {
    const redemptions: Array<{ codeId: string; clientId: string; appointmentId: string | null }> = [];
    const personalCode = { ...mockCode, clientId: 'client1' };
    const result = validatePromoCode('BIENVENIDA10', personalCode, mockPromotion, nowTs, 'client2', redemptions);
    expect(result.valid).toBe(false);
    expect(result.error).toBe('Código no válido o no disponible');
  });

  it('límite total de usos agotado', () => {
    const redemptions = [
      { codeId: 'code1', clientId: 'client1', appointmentId: 'apt1' },
      { codeId: 'code1', clientId: 'client2', appointmentId: 'apt2' },
    ];
    const limitedCode = { ...mockCode, maxUses: 2 };
    const result = validatePromoCode('BIENVENIDA10', limitedCode, mockPromotion, nowTs, 'client3', redemptions);
    expect(result.valid).toBe(false);
    expect(result.error).toBe('Código no válido o no disponible');
  });

  it('límite total de usos no agotado', () => {
    const redemptions = [
      { codeId: 'code1', clientId: 'client1', appointmentId: 'apt1' },
    ];
    const limitedCode = { ...mockCode, maxUses: 2 };
    const result = validatePromoCode('BIENVENIDA10', limitedCode, mockPromotion, nowTs, 'client2', redemptions);
    expect(result.valid).toBe(true);
  });

  it('límite por clienta agotado', () => {
    const redemptions = [
      { codeId: 'code1', clientId: 'client1', appointmentId: 'apt1' },
    ];
    const limitedCode = { ...mockCode, maxUsesPerClient: 1 };
    const result = validatePromoCode('BIENVENIDA10', limitedCode, mockPromotion, nowTs, 'client1', redemptions);
    expect(result.valid).toBe(false);
    expect(result.error).toBe('Código no válido o no disponible');
  });

  it('límite por clienta no agotado', () => {
    const redemptions = [
      { codeId: 'code1', clientId: 'client1', appointmentId: 'apt1' },
    ];
    const limitedCode = { ...mockCode, maxUsesPerClient: 2 };
    const result = validatePromoCode('BIENVENIDA10', limitedCode, mockPromotion, nowTs, 'client1', redemptions);
    expect(result.valid).toBe(true);
  });

  it('promoción inactiva', () => {
    const redemptions: Array<{ codeId: string; clientId: string; appointmentId: string | null }> = [];
    const inactivePromo = { ...mockPromotion, isActive: 0 };
    const result = validatePromoCode('BIENVENIDA10', mockCode, inactivePromo, nowTs, 'client1', redemptions);
    expect(result.valid).toBe(false);
    expect(result.error).toBe('Código no válido o no disponible');
  });

  it('código con caracteres especiales se normaliza', () => {
    const codeWithSpecial: PromotionCodeRow = { ...mockCode, code: 'PROMO-CODE' };
    const redemptions: Array<{ codeId: string; clientId: string; appointmentId: string | null }> = [];
    // Input normalizado debe coincidir con el código guardado
    const result = validatePromoCode('promo-code', codeWithSpecial, mockPromotion, nowTs, 'client1', redemptions);
    expect(result.valid).toBe(true);
  });
});

describe('isCodeUsedInAppointment', () => {
  const redemptions = [
    { codeId: 'code1', appointmentId: 'apt1' },
    { codeId: 'code1', appointmentId: 'apt2' },
    { codeId: 'code2', appointmentId: 'apt1' },
  ];

  it('detecta uso en cita', () => {
    expect(isCodeUsedInAppointment(redemptions, 'code1', 'apt1')).toBe(true);
    expect(isCodeUsedInAppointment(redemptions, 'code1', 'apt2')).toBe(true);
    expect(isCodeUsedInAppointment(redemptions, 'code2', 'apt1')).toBe(true);
  });

  it('no detecta uso en otra cita', () => {
    expect(isCodeUsedInAppointment(redemptions, 'code1', 'apt3')).toBe(false);
    expect(isCodeUsedInAppointment(redemptions, 'code2', 'apt2')).toBe(false);
  });

  it('código diferente', () => {
    expect(isCodeUsedInAppointment(redemptions, 'code3', 'apt1')).toBe(false);
  });
});

describe('normalizePromoCode', () => {
  it('elimina espacios y pone mayúsculas', () => {
    expect(normalizePromoCode('  abc  ')).toBe('ABC');
  });

  it('elimina caracteres no alfanuméricos excepto guión', () => {
    expect(normalizePromoCode('PROMO@CODE!')).toBe('PROMOCODE');
    expect(normalizePromoCode('PROMO-CODE')).toBe('PROMO-CODE');
  });

  it('maneja tildes', () => {
    // Caracteres con tilde se eliminan
    expect(normalizePromoCode('códigó')).toBe('CDIG');
  });
});
