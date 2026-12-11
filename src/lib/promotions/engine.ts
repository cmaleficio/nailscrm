/**
 * Motor de cálculo de descuentos - funciones puras, sin acceso a BD
 */

import type {
  EngineItem,
  EngineRule,
  EngineResult,
  DiscountType,
  RedemptionSource,
} from './types';

/**
 * Redondea a 2 decimales (centavos)
 */
export function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

/**
 * Convierte USD a centavos enteros
 */
export function toCents(usd: number): number {
  return Math.round(usd * 100);
}

/**
 * Convierte centavos a USD
 */
export function fromCents(cents: number): number {
  return cents / 100;
}

/**
 * Calcula el descuento para una regla individual
 * Retorna null si la regla no aplica (mínimo no cumplido, sin items elegibles, etc.)
 */
export function computeRuleDiscount(
  rule: EngineRule,
  items: EngineItem[]
): { perItemCents: Record<string, number>; totalCents: number } | null {
  // Filtrar items elegibles
  const eligibleItems = items.filter((item) => {
    if (item.isGroup) return false;
    if (rule.serviceIds === null) return true;
    return rule.serviceIds.includes(item.serviceId);
  });

  if (eligibleItems.length === 0) return null;

  // Calcular subtotal elegible (precio de lista)
  const subtotalCents = eligibleItems.reduce((sum, item) => sum + item.listCents, 0);

  // Verificar mínimo de compra
  if (rule.minPurchaseCents !== null && subtotalCents < rule.minPurchaseCents) {
    return null;
  }

  let totalDiscountCents = 0;
  const perItemCents: Record<string, number> = {};

  if (rule.discountType === 'percent') {
    // Porcentaje: calcular por item y redondear a centavos
    for (const item of eligibleItems) {
      const itemDiscount = Math.round(item.listCents * (rule.discountValue / 100));
      perItemCents[item.key] = itemDiscount;
      totalDiscountCents += itemDiscount;
    }

    // Aplicar tope máximo si existe
    if (rule.maxDiscountCents !== null && totalDiscountCents > rule.maxDiscountCents) {
      // Prorratear proporcionalmente
      const factor = rule.maxDiscountCents / totalDiscountCents;
      let adjustedTotal = 0;
      for (const key of Object.keys(perItemCents)) {
        perItemCents[key] = Math.round(perItemCents[key] * factor);
        adjustedTotal += perItemCents[key];
      }
      // Ajustar por centavos de redondeo (método del mayor resto)
      const diff = rule.maxDiscountCents - adjustedTotal;
      if (diff !== 0) {
        // Ordenar por resto descendente
        const remainders = eligibleItems
          .map((item) => ({
            key: item.key,
            remainder: (perItemCents[item.key] / factor) - perItemCents[item.key],
          }))
          .sort((a, b) => b.remainder - a.remainder);

        for (let i = 0; i < Math.abs(diff); i++) {
          const idx = i % remainders.length;
          perItemCents[remainders[idx].key] += diff > 0 ? 1 : -1;
        }
      }
      totalDiscountCents = rule.maxDiscountCents;
    }
  } else {
    // Fixed: monto fijo total, repartir proporcionalmente al precio de lista
    let fixedTotalCents = Math.min(
      toCents(rule.discountValue),
      subtotalCents
    );

    // Aplicar tope máximo si existe (también para fixed)
    if (rule.maxDiscountCents !== null && fixedTotalCents > rule.maxDiscountCents) {
      fixedTotalCents = rule.maxDiscountCents;
    }

    // Reparto proporcional con método del mayor resto en centavos
    const proportions = eligibleItems.map((item) => ({
      key: item.key,
      exact: (item.listCents / subtotalCents) * fixedTotalCents,
    }));

    let allocated = 0;
    for (const p of proportions) {
      const floored = Math.floor(p.exact);
      perItemCents[p.key] = floored;
      allocated += floored;
    }

    const remaining = fixedTotalCents - allocated;
    if (remaining > 0) {
      // Ordenar por parte decimal descendente (mayor resto)
      const withRemainder = proportions
        .map((p) => ({
          key: p.key,
          remainder: p.exact - Math.floor(p.exact),
        }))
        .sort((a, b) => b.remainder - a.remainder);

      for (let i = 0; i < remaining; i++) {
        perItemCents[withRemainder[i].key] += 1;
      }
    }

    totalDiscountCents = fixedTotalCents;
  }

  // Verificar que ningún item quede negativo (neto >= 0)
  for (const item of eligibleItems) {
    const discount = perItemCents[item.key] || 0;
    if (discount > item.listCents) {
      perItemCents[item.key] = item.listCents;
    }
  }

  // Recalcular total después de ajustes
  const finalTotal = Object.values(perItemCents).reduce((a, b) => a + b, 0);

  return {
    perItemCents,
    totalCents: finalTotal,
  };
}

/**
 * Resuelve la acumulación de descuentos según D8:
 * - Entre no acumulables: gana la de mayor ahorro (empate: priority desc, luego id)
 * - Acumulables: se suman secuencialmente por priority sobre el precio ya rebajado
 * - Nunca se baja de $0 por compra
 */
export function resolveDiscounts(
  rules: EngineRule[],
  items: EngineItem[]
): EngineResult {
  // Calcular cada regla por separado
  const ruleResults = rules
    .map((rule) => {
      const result = computeRuleDiscount(rule, items);
      if (!result) return null;
      return { rule, ...result };
    })
    .filter((r): r is NonNullable<typeof r> => r !== null);

  if (ruleResults.length === 0) {
    return {
      applied: [],
      perItemCents: {},
      totalCents: 0,
    };
  }

  // Separar acumulables y no acumulables
  const nonStackable = ruleResults.filter((r) => !r.rule.stackable);
  const stackable = ruleResults.filter((r) => r.rule.stackable).sort((a, b) => {
    if (b.rule.priority !== a.rule.priority) return b.rule.priority - a.rule.priority;
    return a.rule.id.localeCompare(b.rule.id);
  });

  const applied: EngineResult['applied'] = [];
  const perItemCents: Record<string, number> = {};

  // 1. Entre no acumulables, elegir la de mayor ahorro
  if (nonStackable.length > 0) {
    const best = nonStackable.reduce((best, current) => {
      if (current.totalCents > best.totalCents) return current;
      if (current.totalCents === best.totalCents) {
        if (current.rule.priority !== best.rule.priority) {
          return current.rule.priority > best.rule.priority ? current : best;
        }
        return current.rule.id < best.rule.id ? current : best;
      }
      return best;
    });

    for (const [key, cents] of Object.entries(best.perItemCents)) {
      perItemCents[key] = (perItemCents[key] || 0) + cents;
    }
    applied.push({
      ruleId: best.rule.id,
      source: best.rule.source,
      perItemCents: best.perItemCents,
      totalCents: best.totalCents,
    });
  }

  // 2. Aplicar acumulables en cascada sobre el remanente
  // Para esto, necesitamos recalcular items con precio neto actual
  let currentItems = [...items];
  for (const result of stackable) {
    // Recalcular elegibilidad y precios netos actuales
    const currentEligible = currentItems.filter((item) => {
      if (item.isGroup) return false;
      if (result.rule.serviceIds === null) return true;
      return result.rule.serviceIds.includes(item.serviceId);
    });

    if (currentEligible.length === 0) continue;

    // Calcular precio neto actual para cada item
    const netItems: EngineItem[] = currentEligible.map((item) => ({
      ...item,
      listCents: Math.max(0, item.listCents - (perItemCents[item.key] || 0)),
    }));

    // Verificar mínimo sobre subtotal neto
    const netSubtotal = netItems.reduce((sum, item) => sum + item.listCents, 0);
    if (result.rule.minPurchaseCents !== null && netSubtotal < result.rule.minPurchaseCents) {
      continue;
    }

    // Recalcular descuento sobre precio neto
    const recalculated = computeRuleDiscount(
      { ...result.rule, discountType: result.rule.discountType, discountValue: result.rule.discountValue },
      netItems
    );

    if (!recalculated || recalculated.totalCents === 0) continue;

    for (const [key, cents] of Object.entries(recalculated.perItemCents)) {
      perItemCents[key] = (perItemCents[key] || 0) + cents;
    }
    applied.push({
      ruleId: result.rule.id,
      source: result.rule.source,
      perItemCents: recalculated.perItemCents,
      totalCents: recalculated.totalCents,
    });

    // Actualizar items para la siguiente regla acumulable
    currentItems = currentItems.map((item) => ({
      ...item,
      listCents: Math.max(0, item.listCents - (recalculated.perItemCents[item.key] || 0)),
    }));
  }

  // 3. Recortar por compra para que neto >= 0
  const finalPerItemCents: Record<string, number> = {};
  for (const item of items) {
    const discount = perItemCents[item.key] || 0;
    finalPerItemCents[item.key] = Math.min(discount, item.listCents);
  }

  const totalCents = Object.values(finalPerItemCents).reduce((a, b) => a + b, 0);

  return {
    applied,
    perItemCents: finalPerItemCents,
    totalCents,
  };
}

/**
 * Normaliza un código promocional: mayúsculas, sin espacios, solo A-Z0-9-
 */
export function normalizePromoCode(code: string): string {
  return code
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, '')
    .trim();
}

/**
 * Genera un código promocional aleatorio con prefijo
 * Alfabeto sin caracteres ambiguos (0/O, 1/I, etc.)
 */
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'.replace(/[OI01]/g, '');

export function generatePromoCode(prefix: string, length = 8): string {
  let code = prefix.toUpperCase().replace(/[^A-Z0-9]/g, '');
  for (let i = 0; i < length; i++) {
    code += ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
  }
  return code;
}