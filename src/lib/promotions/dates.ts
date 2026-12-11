/**
 * Utilidades de fechas para promociones
 * Usa zona horaria del salón (Venezuela UTC-4 fijo)
 */

import { dayKeyFromTimestamp } from '@/lib/production-photos';

/**
 * Verifica si una regla de fecha está activa para un timestamp de cita
 */
export function isDateRuleActive(
  rule: {
    startsOn: string | null;
    endsOn: string | null;
    weekdays: number[] | null;
  },
  startTs: number
): boolean {
  const dayKey = dayKeyFromTimestamp(startTs); // "YYYY-MM-DD" en UTC-4

  // Verificar rango de fechas (inclusivo en ambos extremos)
  if (rule.startsOn && dayKey < rule.startsOn) return false;
  if (rule.endsOn && dayKey > rule.endsOn) return false;

  // Verificar días de la semana
  if (rule.weekdays && rule.weekdays.length > 0) {
    const date = new Date(dayKey + 'T00:00:00-04:00');
    const dayOfWeek = date.getUTCDay(); // 0=Domingo ... 6=Sábado
    if (!rule.weekdays.includes(dayOfWeek)) return false;
  }

  return true;
}

/**
 * Verifica si una fecha (YYYY-MM-DD) está dentro del rango de una promo por fecha
 */
export function isDateInRange(
  dateStr: string,
  startsOn: string | null,
  endsOn: string | null,
  weekdays: number[] | null
): boolean {
  if (startsOn && dateStr < startsOn) return false;
  if (endsOn && dateStr > endsOn) return false;

  if (weekdays && weekdays.length > 0) {
    const date = new Date(dateStr + 'T00:00:00-04:00');
    const dayOfWeek = date.getUTCDay();
    if (!weekdays.includes(dayOfWeek)) return false;
  }

  return true;
}

/**
 * Parsea un string de weekdays JSON a array de números
 */
export function parseWeekdays(weekdaysJson: string | null): number[] | null {
  if (!weekdaysJson) return null;
  try {
    const arr = JSON.parse(weekdaysJson);
    return Array.isArray(arr)
      ? arr
          .filter((n) => Number.isInteger(n) && n >= 0 && n <= 6)
          .sort((a, b) => a - b)
      : null;
  } catch {
    return null;
  }
}

/**
 * Serializa array de weekdays a JSON
 */
export function serializeWeekdays(weekdays: number[] | null): string | null {
  if (!weekdays || weekdays.length === 0) return null;
  return JSON.stringify(weekdays.sort((a, b) => a - b));
}