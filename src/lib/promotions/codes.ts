/**
 * Validación y utilidades de códigos promocionales
 */

import { dayKeyFromTimestamp } from '@/lib/production-photos';
import type { PromotionCodeRow } from './types';
import { normalizePromoCode } from './engine';

export interface CodeValidationResult {
  valid: boolean;
  code?: PromotionCodeRow;
  promotion?: {
    id: string;
    discountType: 'percent' | 'fixed';
    discountValue: number;
    maxDiscountUsd: number | null;
    minPurchaseUsd: number | null;
    serviceScope: 'all' | 'selected';
    serviceIds: string[] | null;
    stackable: boolean;
    priority: number;
    isActive: number;
  };
  error?: string;
}

/**
 * Convierte fila de BD a tipo PromotionRow para validación
 */
export function toPromotionForValidation(row: typeof import('@/db/schema').promotions.$inferSelect): CodeValidationResult['promotion'] {
  return {
    id: row.id,
    discountType: row.discountType,
    discountValue: row.discountValue,
    maxDiscountUsd: row.maxDiscountUsd,
    minPurchaseUsd: row.minPurchaseUsd,
    serviceScope: row.serviceScope === 'selected' ? 'selected' : 'all',
    serviceIds: null, // Se llena por separado si es 'selected'
    stackable: row.stackable === 1,
    priority: row.priority ?? 0,
    isActive: row.isActive ?? 0,
  };
}

/**
 * Convierte fila de BD a tipo PromotionCodeRow para validación
 */
export function toCodeForValidation(row: typeof import('@/db/schema').promotionCodes.$inferSelect): PromotionCodeRow {
  return {
    ...row,
    isActive: row.isActive === 1 ? 1 : 0,
  };
}

/**
 * Valida un código promocional contra la BD (lógica pura, recibe filas ya consultadas)
 */
export function validatePromoCode(
  inputCode: string,
  codeRow: PromotionCodeRow | null,
  promotion: CodeValidationResult['promotion'] | null,
  nowTs: number,
  clientId: string | null,
  existingRedemptions: Array<{ codeId: string; clientId: string; appointmentId: string | null }>
): CodeValidationResult {
  const normalized = normalizePromoCode(inputCode);

  if (!codeRow) {
    return { valid: false, error: 'Código no válido o no disponible' };
  }

  if (codeRow.code !== normalized) {
    return { valid: false, error: 'Código no válido o no disponible' };
  }

  if (codeRow.isActive !== 1) {
    return { valid: false, error: 'Código no válido o no disponible' };
  }

  // Verificar vencimiento
  if (codeRow.expiresOn) {
    const today = dayKeyFromTimestamp(nowTs);
    if (today > codeRow.expiresOn) {
      return { valid: false, error: 'Código no válido o no disponible' };
    }
  }

  // Verificar código personal
  if (codeRow.clientId && codeRow.clientId !== clientId) {
    return { valid: false, error: 'Código no válido o no disponible' };
  }

  // Verificar límites de uso totales
  if (codeRow.maxUses !== null) {
    const totalUses = existingRedemptions.filter((r) => r.codeId === codeRow.id).length;
    if (totalUses >= codeRow.maxUses) {
      return { valid: false, error: 'Código no válido o no disponible' };
    }
  }

  // Verificar límites por clienta
  if (codeRow.maxUsesPerClient !== null && clientId) {
    const clientUses = existingRedemptions.filter(
      (r) => r.codeId === codeRow.id && r.clientId === clientId
    ).length;
    if (clientUses >= codeRow.maxUsesPerClient) {
      return { valid: false, error: 'Código no válido o no disponible' };
    }
  }

  if (!promotion || !promotion.isActive) {
    return { valid: false, error: 'Código no válido o no disponible' };
  }

  return {
    valid: true,
    code: codeRow,
    promotion,
  };
}

/**
 * Verifica si un código ya fue usado por una clienta en una cita específica
 */
export function isCodeUsedInAppointment(
  redemptions: Array<{ codeId: string; appointmentId: string | null }>,
  codeId: string,
  appointmentId: string
): boolean {
  return redemptions.some(
    (r) => r.codeId === codeId && r.appointmentId === appointmentId
  );
}