import { initExchangeRates } from "./exchange-rate-init";
import { startScheduledExchangeRateRefresh } from "./scheduled-exchange-rate";

let initialized = false;

/**
 * Punto de entrada único para inicializaciones del lado del servidor.
 *
 * Se llama desde el layout raíz (`src/app/layout.tsx`) y está protegido por
 * una bandera local para que no se ejecute más de una vez por proceso.
 */
export function runStartup(): void {
  if (initialized) return;
  initialized = true;

  // Inicialización de tasas (async, no bloqueante)
  initExchangeRates().catch((e) =>
    console.error("[startup] initExchangeRates falló:", e),
  );

  // Inicia el scheduler interno de refresco diario (00:01 America/Caracas)
  startScheduledExchangeRateRefresh();
}