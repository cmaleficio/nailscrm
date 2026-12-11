/**
 * Tests de utilidades de fechas para promociones
 */

import { describe, expect, it } from 'vitest';
import { isDateRuleActive, isDateInRange, parseWeekdays, serializeWeekdays } from './dates';

// Mock de dayKeyFromTimestamp para tests deterministas
import { vi } from 'vitest';
vi.mock('@/lib/production-photos', () => ({
  dayKeyFromTimestamp: (ts: number) => {
    // Asumir UTC-4 fijo (Venezuela)
    const date = new Date(ts);
    const year = date.getUTCFullYear();
    const month = String(date.getUTCMonth() + 1).padStart(2, '0');
    const day = String(date.getUTCDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  },
}));

describe('isDateRuleActive', () => {
  // Timestamps en UTC para fechas específicas en UTC-4
  // 2026-02-10 00:00 UTC-4 = 2026-02-10T04:00:00Z = 1770686400000
  const feb10 = 1770686400000;
  const feb11 = 1770772800000;
  const feb12 = 1770859200000;
  const feb13 = 1770945600000;
  const feb14 = 1771032000000;
  const feb15 = 1771118400000;

  it('rango inclusivo en ambos extremos', () => {
    const rule = { startsOn: '2026-02-10', endsOn: '2026-02-14', weekdays: null };
    expect(isDateRuleActive(rule, feb10)).toBe(true);  // inicio
    expect(isDateRuleActive(rule, feb12)).toBe(true);  // medio
    expect(isDateRuleActive(rule, feb14)).toBe(true);  // fin
    expect(isDateRuleActive(rule, feb15)).toBe(false); // después
    expect(isDateRuleActive(rule, 1770600000000)).toBe(false); // antes
  });

  it('sin startsOn ni endsOn = siempre activo', () => {
    const rule = { startsOn: null, endsOn: null, weekdays: null };
    expect(isDateRuleActive(rule, feb10)).toBe(true);
    expect(isDateRuleActive(rule, 0)).toBe(true);
  });

  it('solo startsOn', () => {
    const rule = { startsOn: '2026-02-12', endsOn: null, weekdays: null };
    expect(isDateRuleActive(rule, feb10)).toBe(false);
    expect(isDateRuleActive(rule, feb12)).toBe(true);
    expect(isDateRuleActive(rule, feb14)).toBe(true);
  });

  it('solo endsOn', () => {
    const rule = { startsOn: null, endsOn: '2026-02-12', weekdays: null };
    expect(isDateRuleActive(rule, feb10)).toBe(true);
    expect(isDateRuleActive(rule, feb12)).toBe(true);
    expect(isDateRuleActive(rule, feb14)).toBe(false);
  });

  it('weekdays: solo martes y miércoles (2,3)', () => {
    // 2026-02-10 = martes, 2026-02-11 = miércoles, 2026-02-12 = jueves
    const rule = { startsOn: '2026-02-10', endsOn: '2026-02-14', weekdays: [2, 3] };
    expect(isDateRuleActive(rule, feb10)).toBe(true);  // martes
    expect(isDateRuleActive(rule, feb11)).toBe(true);  // miércoles
    expect(isDateRuleActive(rule, feb12)).toBe(false); // jueves
    expect(isDateRuleActive(rule, feb13)).toBe(false); // viernes
    expect(isDateRuleActive(rule, feb14)).toBe(false); // sábado
  });

  it('weekdays vacío = todos los días', () => {
    const rule = { startsOn: '2026-02-10', endsOn: '2026-02-14', weekdays: [] };
    expect(isDateRuleActive(rule, feb10)).toBe(true);
    expect(isDateRuleActive(rule, feb12)).toBe(true);
  });

  it('weekdays null = todos los días', () => {
    const rule = { startsOn: '2026-02-10', endsOn: '2026-02-14', weekdays: null };
    expect(isDateRuleActive(rule, feb10)).toBe(true);
    expect(isDateRuleActive(rule, feb12)).toBe(true);
  });
});

describe('isDateInRange', () => {
  it('funciona igual que isDateRuleActive pero con string', () => {
    expect(isDateInRange('2026-02-10', '2026-02-10', '2026-02-14', null)).toBe(true);
    expect(isDateInRange('2026-02-14', '2026-02-10', '2026-02-14', null)).toBe(true);
    expect(isDateInRange('2026-02-15', '2026-02-10', '2026-02-14', null)).toBe(false);
  });

  it('weekdays con string', () => {
    expect(isDateInRange('2026-02-10', '2026-02-10', '2026-02-14', [2, 3])).toBe(true); // martes
    expect(isDateInRange('2026-02-11', '2026-02-10', '2026-02-14', [2, 3])).toBe(true); // miércoles
    expect(isDateInRange('2026-02-12', '2026-02-10', '2026-02-14', [2, 3])).toBe(false); // jueves
  });
});

describe('parseWeekdays', () => {
  it('parsea JSON válido', () => {
    expect(parseWeekdays('[0,2,4]')).toEqual([0, 2, 4]);
    expect(parseWeekdays('[6, 1, 3]')).toEqual([1, 3, 6]);
  });

  it('ordena automáticamente', () => {
    expect(parseWeekdays('[6,0,3]')).toEqual([0, 3, 6]);
  });

  it('filtra valores inválidos', () => {
    expect(parseWeekdays('[0,7,-1,3]')).toEqual([0, 3]);
  });

  it('null/undefined retorna null', () => {
    expect(parseWeekdays(null)).toBeNull();
    expect(parseWeekdays(undefined as any)).toBeNull();
    expect(parseWeekdays('')).toBeNull();
  });

  it('JSON inválido retorna null', () => {
    expect(parseWeekdays('no-es-json')).toBeNull();
    expect(parseWeekdays('{invalid}')).toBeNull();
  });
});

describe('serializeWeekdays', () => {
  it('serializa array ordenado', () => {
    expect(serializeWeekdays([3, 1, 5])).toBe('[1,3,5]');
  });

  it('null/undefined/vacío retorna null', () => {
    expect(serializeWeekdays(null)).toBeNull();
    expect(serializeWeekdays([])).toBeNull();
  });
});
