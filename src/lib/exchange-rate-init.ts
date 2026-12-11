import { getTodayRate, backfillMissingRates } from "@/lib/bcv";
import { todayStr } from "@/lib/time";

/**
 * Valida y completa la información de tasas del BCV al arranque del servidor.
 *
 * - Asegura la fila "aplicable" para la fecha actual (today).
 * - Opcionalmente ejecuta un backfill histórico de los días faltantes,
 *   controlado por la variable de entorno BACKFILL_ON_STARTUP ("1" = sí).
 *
 * Esta función es idempotente y se puede ejecutar una sola vez al inicio
 * para asegurar que las tasas estén sincronizadas con el BCV desde el primer
 * request de la aplicación. Se expone como función para que el layout o el
 * instrumentation del servidor puedan llamarla bajo un guardia local.
 */
export async function initExchangeRates(): Promise<void> {
  const today = todayStr();
  console.log(`[exchange-rate-init] Validando tasa para ${today}…`);

  try {
    // 1️⃣ Garantiza que haya una tasa aplicable para hoy (o la más reciente)
    const current = await getTodayRate();
    console.log(
      `[exchange-rate-init] Tasa aplicable para ${current.date}: ${current.rate}`,
    );
  } catch (e) {
    console.error(`[exchange-rate-init] Error al validar tasa para ${today}:`, e);
  }

  // 2️⃣ Backfill opcional de días sin tasa (histórico). Pesado, puede ser omitido.
  if (process.env.BACKFILL_ON_STARTUP === "1") {
    try {
      const result = await backfillMissingRates();
      console.log(
        `[exchange-rate-init] Backfill completado - insertadas ${result.inserted} filas`,
      );
    } catch (e) {
      console.error("[exchange-rate-init] Error durante el backfill:", e);
    }
  }
}
