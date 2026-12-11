/**
 * Tests del motor de cálculo de promociones
 */

import { describe, expect, it } from 'vitest';
import {
  computeRuleDiscount,
  resolveDiscounts,
  round2,
  toCents,
  fromCents,
  normalizePromoCode,
  generatePromoCode,
} from './engine';
import type { EngineItem, EngineRule } from './types';

describe('engine - utilidades', () => {
  it('round2 redondea correctamente', () => {
    expect(round2(10.005)).toBe(10.01);
    expect(round2(10.004)).toBe(10.0);
    expect(round2(10)).toBe(10);
    expect(round2(10.1)).toBe(10.1);
  });

  it('toCents/fromCents son inversos', () => {
    expect(toCents(10.5)).toBe(1050);
    expect(fromCents(1050)).toBe(10.5);
    expect(fromCents(toCents(123.45))).toBe(123.45);
  });

  it('normalizePromoCode limpia y pone mayúsculas', () => {
    expect(normalizePromoCode('  abc-123  ')).toBe('ABC-123');
    expect(normalizePromoCode('AbC_def')).toBe('ABCDEF');
    // Caracteres con tilde se eliminan
    expect(normalizePromoCode('códigó')).toBe('CDIG');
  });

  it('generatePromoCode produce formato correcto', () => {
    const code = generatePromoCode('PRM', 6);
    expect(code).toMatch(/^PRM[A-Z2-9]{6}$/);
    // Sin caracteres ambiguos
    expect(code).not.toMatch(/[0O1I]/);
  });
});

describe('computeRuleDiscount - percent', () => {
  const items: EngineItem[] = [
    { key: 'p1', serviceId: 's1', isGroup: false, listCents: 3000 }, // $30
    { key: 'p2', serviceId: 's2', isGroup: false, listCents: 2000 }, // $20
    { key: 'p3', serviceId: 's3', isGroup: false, listCents: 1000 }, // $10
  ];

  const baseRule: EngineRule = {
    id: 'promo1',
    source: 'date',
    discountType: 'percent',
    discountValue: 10, // 10%
    maxDiscountCents: null,
    minPurchaseCents: null,
    serviceIds: null,
    stackable: false,
    priority: 0,
  };

  it('descuento porcentual simple', () => {
    const result = computeRuleDiscount(baseRule, items);
    expect(result).not.toBeNull();
    expect(result!.perItemCents).toEqual({
      p1: 300, // 10% of 3000
      p2: 200, // 10% of 2000
      p3: 100, // 10% of 1000
    });
    expect(result!.totalCents).toBe(600); // $6
  });

  it('con tope máximo (maxDiscountUsd)', () => {
    const rule = { ...baseRule, maxDiscountCents: 400 }; // tope $4
    const result = computeRuleDiscount(rule, items);
    expect(result).not.toBeNull();
    // Total sin tope sería $6, con tope $4
    expect(result!.totalCents).toBe(400);
    // Debe prorratear
    const sum = Object.values(result!.perItemCents).reduce((a, b) => a + b, 0);
    expect(sum).toBe(400);
  });

  it('con mínimo de compra no cumplido', () => {
    const rule = { ...baseRule, minPurchaseCents: 10000 }; // $100 mínimo
    const result = computeRuleDiscount(rule, items);
    expect(result).toBeNull();
  });

  it('con mínimo de compra cumplido', () => {
    const rule = { ...baseRule, minPurchaseCents: 5000 }; // $50 mínimo
    const result = computeRuleDiscount(rule, items);
    expect(result).not.toBeNull();
    expect(result!.totalCents).toBe(600);
  });

  it('alcance por servicios (serviceIds)', () => {
    const rule = { ...baseRule, serviceIds: ['s1', 's2'] }; // solo s1 y s2
    const result = computeRuleDiscount(rule, items);
    expect(result).not.toBeNull();
    expect(result!.perItemCents).toEqual({
      p1: 300,
      p2: 200,
    });
    expect(result!.totalCents).toBe(500);
  });

  it('excluye servicios grupales', () => {
    const itemsWithGroup: EngineItem[] = [
      { key: 'p1', serviceId: 's1', isGroup: false, listCents: 3000 },
      { key: 'p2', serviceId: 's2', isGroup: true, listCents: 5000 }, // curso
    ];
    const result = computeRuleDiscount(baseRule, itemsWithGroup);
    expect(result).not.toBeNull();
    expect(result!.perItemCents).toEqual({ p1: 300 });
    expect(result!.totalCents).toBe(300);
  });

  it('descuento 100% deja neto en 0', () => {
    const rule = { ...baseRule, discountValue: 100 };
    const result = computeRuleDiscount(rule, items);
    expect(result).not.toBeNull();
    expect(result!.perItemCents).toEqual({
      p1: 3000,
      p2: 2000,
      p3: 1000,
    });
    expect(result!.totalCents).toBe(6000);
  });
});

describe('computeRuleDiscount - fixed', () => {
  const items: EngineItem[] = [
    { key: 'p1', serviceId: 's1', isGroup: false, listCents: 3000 }, // $30
    { key: 'p2', serviceId: 's2', isGroup: false, listCents: 2000 }, // $20
    { key: 'p3', serviceId: 's3', isGroup: false, listCents: 1000 }, // $10
  ];

  const baseRule: EngineRule = {
    id: 'promo1',
    source: 'code',
    discountType: 'fixed',
    discountValue: 10, // $10 fijo
    maxDiscountCents: null,
    minPurchaseCents: null,
    serviceIds: null,
    stackable: false,
    priority: 0,
  };

  it('descuento fijo repartido exactamente (CA-11)', () => {
    const result = computeRuleDiscount(baseRule, items);
    expect(result).not.toBeNull();
    expect(result!.totalCents).toBe(1000); // $10 exacto
    const sum = Object.values(result!.perItemCents).reduce((a, b) => a + b, 0);
    expect(sum).toBe(1000);
    // Verificar reparto proporcional: 30/60*10=5, 20/60*10=3.33, 10/60*10=1.67
    // Con mayor resto: 500, 333, 167 = 1000
  });

  it('fixed no supera subtotal elegible', () => {
    const rule = { ...baseRule, discountValue: 100 }; // $100 fijo
    const result = computeRuleDiscount(rule, items);
    expect(result).not.toBeNull();
    expect(result!.totalCents).toBe(6000); // subtotal = $60
  });

  it('con tope máximo (maxDiscountUsd) en fixed', () => {
    const rule = { ...baseRule, maxDiscountCents: 500 }; // tope $5
    const result = computeRuleDiscount(rule, items);
    expect(result).not.toBeNull();
    expect(result!.totalCents).toBe(500);
  });
});

describe('resolveDiscounts - acumulación', () => {
  const items: EngineItem[] = [
    { key: 'p1', serviceId: 's1', isGroup: false, listCents: 5000 }, // $50
    { key: 'p2', serviceId: 's2', isGroup: false, listCents: 3000 }, // $30
  ];

  it('no acumulables: gana mayor ahorro', () => {
    const rules: EngineRule[] = [
      {
        id: 'promo1',
        source: 'date',
        discountType: 'percent',
        discountValue: 10,
        maxDiscountCents: null,
        minPurchaseCents: null,
        serviceIds: null,
        stackable: false,
        priority: 0,
      },
      {
        id: 'promo2',
        source: 'code',
        discountType: 'fixed',
        discountValue: 15, // $15
        maxDiscountCents: null,
        minPurchaseCents: null,
        serviceIds: null,
        stackable: false,
        priority: 0,
      },
    ];
    // promo1 ahorra $8 (10% de 80), promo2 ahorra $15 -> gana promo2
    const result = resolveDiscounts(rules, items);
    expect(result.applied).toHaveLength(1);
    expect(result.applied[0].ruleId).toBe('promo2');
    expect(result.totalCents).toBe(1500);
  });

  it('no acumulables: empate por priority', () => {
    const rules: EngineRule[] = [
      {
        id: 'promoA',
        source: 'date',
        discountType: 'fixed',
        discountValue: 10,
        maxDiscountCents: null,
        minPurchaseCents: null,
        serviceIds: null,
        stackable: false,
        priority: 5,
      },
      {
        id: 'promoB',
        source: 'code',
        discountType: 'fixed',
        discountValue: 10,
        maxDiscountCents: null,
        minPurchaseCents: null,
        serviceIds: null,
        stackable: false,
        priority: 10,
      },
    ];
    // Mismo ahorro $10, promoB tiene mayor priority
    const result = resolveDiscounts(rules, items);
    expect(result.applied).toHaveLength(1);
    expect(result.applied[0].ruleId).toBe('promoB');
  });

  it('no acumulables: empate por id', () => {
    const rules: EngineRule[] = [
      {
        id: 'promoA',
        source: 'date',
        discountType: 'fixed',
        discountValue: 10,
        maxDiscountCents: null,
        minPurchaseCents: null,
        serviceIds: null,
        stackable: false,
        priority: 0,
      },
      {
        id: 'promoB',
        source: 'code',
        discountType: 'fixed',
        discountValue: 10,
        maxDiscountCents: null,
        minPurchaseCents: null,
        serviceIds: null,
        stackable: false,
        priority: 0,
      },
    ];
    // Mismo ahorro, mismo priority -> gana el id menor (promoA)
    const result = resolveDiscounts(rules, items);
    expect(result.applied).toHaveLength(1);
    expect(result.applied[0].ruleId).toBe('promoA');
  });

  it('acumulables se suman en cascada', () => {
    const rules: EngineRule[] = [
      {
        id: 'promo1',
        source: 'date',
        discountType: 'percent',
        discountValue: 10,
        maxDiscountCents: null,
        minPurchaseCents: null,
        serviceIds: null,
        stackable: true,
        priority: 10,
      },
      {
        id: 'promo2',
        source: 'code',
        discountType: 'fixed',
        discountValue: 5, // $5
        maxDiscountCents: null,
        minPurchaseCents: null,
        serviceIds: null,
        stackable: true,
        priority: 5,
      },
    ];
    // Primero 10% de $80 = $8, queda $72
    // Luego $5 fijo sobre $72 = $5
    // Total = $13
    const result = resolveDiscounts(rules, items);
    expect(result.applied).toHaveLength(2);
    expect(result.totalCents).toBe(1300);
  });

  it('neto nunca negativo', () => {
    const itemsSmall: EngineItem[] = [
      { key: 'p1', serviceId: 's1', isGroup: false, listCents: 500 }, // $5
    ];
    const rules: EngineRule[] = [
      {
        id: 'promo1',
        source: 'date',
        discountType: 'fixed',
        discountValue: 10, // $10 > $5
        maxDiscountCents: null,
        minPurchaseCents: null,
        serviceIds: null,
        stackable: false,
        priority: 0,
      },
    ];
    const result = resolveDiscounts(rules, itemsSmall);
    expect(result.totalCents).toBe(500); // limitado a $5
    expect(result.perItemCents.p1).toBe(500);
  });

  it('acumulable respeta mínimo sobre neto', () => {
    const rules: EngineRule[] = [
      {
        id: 'promo1',
        source: 'date',
        discountType: 'percent',
        discountValue: 50, // 50% -> $40 de $80, queda $40
        maxDiscountCents: null,
        minPurchaseCents: null,
        serviceIds: null,
        stackable: true,
        priority: 10,
      },
      {
        id: 'promo2',
        source: 'code',
        discountType: 'fixed',
        discountValue: 10, // $10
        maxDiscountCents: null,
        minPurchaseCents: 5000, // mínimo $50 sobre neto
        serviceIds: null,
        stackable: true,
        priority: 5,
      },
    ];
    // promo1 deja neto $40, que es < $50 mínimo de promo2 -> promo2 no aplica
    const result = resolveDiscounts(rules, items);
    expect(result.applied).toHaveLength(1);
    expect(result.applied[0].ruleId).toBe('promo1');
    expect(result.totalCents).toBe(4000);
  });
});

describe('resolveDiscounts - invariantes', () => {
  it('suma de perItemCents === totalCents', () => {
    const items: EngineItem[] = [
      { key: 'p1', serviceId: 's1', isGroup: false, listCents: 3000 },
      { key: 'p2', serviceId: 's2', isGroup: false, listCents: 2000 },
      { key: 'p3', serviceId: 's3', isGroup: false, listCents: 1000 },
    ];
    const rules: EngineRule[] = [
      {
        id: 'promo1',
        source: 'date',
        discountType: 'percent',
        discountValue: 15,
        maxDiscountCents: 500,
        minPurchaseCents: null,
        serviceIds: null,
        stackable: false,
        priority: 0,
      },
      {
        id: 'promo2',
        source: 'code',
        discountType: 'fixed',
        discountValue: 10,
        maxDiscountCents: null,
        minPurchaseCents: null,
        serviceIds: null,
        stackable: true,
        priority: 5,
      },
    ];
    const result = resolveDiscounts(rules, items);
    const sum = Object.values(result.perItemCents).reduce((a, b) => a + b, 0);
    expect(sum).toBe(result.totalCents);
  });

  it('0 <= neto <= lista para cada item', () => {
    const items: EngineItem[] = [
      { key: 'p1', serviceId: 's1', isGroup: false, listCents: 1000 },
      { key: 'p2', serviceId: 's2', isGroup: false, listCents: 2000 },
    ];
    const rules: EngineRule[] = [
      {
        id: 'promo1',
        source: 'date',
        discountType: 'percent',
        discountValue: 100, // 100%
        maxDiscountCents: null,
        minPurchaseCents: null,
        serviceIds: null,
        stackable: false,
        priority: 0,
      },
    ];
    const result = resolveDiscounts(rules, items);
    for (const item of items) {
      const discount = result.perItemCents[item.key] || 0;
      expect(discount).toBeGreaterThanOrEqual(0);
      expect(discount).toBeLessThanOrEqual(item.listCents);
      expect(item.listCents - discount).toBeGreaterThanOrEqual(0);
    }
  });
});

describe('isDateRuleActive (via dates.ts)', () => {
  // Estos tests requieren dayKeyFromTimestamp, se testean en dates.test.ts
  it.skip('placeholder', () => {});
});
