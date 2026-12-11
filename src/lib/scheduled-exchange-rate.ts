import cron from "node-cron";
import { refreshTodayRate } from "@/lib/bcv";

/**
 * Programa la refrescación diaria de la tasa BCV a las 00:01 (horario del salón).
 * Se ejecuta una sola vez al iniciar el módulo y luego se ejecuta automáticamente
 * cada día a la hora indicada.
 *
 * El cron usa la zona horaria "America/Caracas" para respetar el horario local.
 */
export function startScheduledExchangeRateRefresh(): void {
  const schedule = "1 0 * * *"; // 00:01 cada día

  // Función que se ejecutará cada día a la hora programada
  const job = async () => {
    try {
      const result = await refreshTodayRate();
      console.log("[scheduled-exchange-rate] BCV refresh result:", result);
    } catch (error) {
      console.error("[scheduled-exchange-rate] BCV refresh failed:", error);
    }
  };

  // Cron schedule
  cron.schedule(schedule, job, { timezone: "America/Caracas" });
}