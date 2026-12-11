/**
 * Reparación ONE-OFF de las filas corruptas de exchange_rates causadas por el
 * bug de refreshTodayRate (estampaba la cifra de la homepage bajo todayStr(),
 * y la homepage trae la tasa del día SIGUIENTE — "Fecha Valor"). Borra las
 * filas con valor demostrablemente erróneo (la serie histórica del propio BCV
 * las contradice) y las regenera con la lógica ya corregida:
 *
 *   1. DELETE de las fechas corruptas.
 *   2. refreshTodayRate() → guarda la tasa bajo su Fecha Valor y rellena el
 *      hueco contiguo hacia atrás (lunes genuino desde el historial, fin de
 *      semana por arrastre del día válido previo).
 *   3. backfillMissingRates() → días aislados (ej. 2026-11-03) desde la serie
 *      histórica.
 *
 * Idempotente: los DELETE no encuentran nada en la segunda pasada y los
 * inserts usan upsert/onConflictDoNothing.
 */
import { db, schema } from "@/db/index";
import { desc, inArray } from "drizzle-orm";
import { backfillMissingRates, refreshTodayRate } from "@/lib/bcv";

const CORRUPT_DATES = ["2026-11-03", "2026-11-07", "2026-11-08", "2026-11-09"];

async function main() {
  const before = db
    .select()
    .from(schema.exchangeRates)
    .where(inArray(schema.exchangeRates.date, CORRUPT_DATES))
    .all();
  console.log("Filas corruptas encontradas:", JSON.stringify(before, null, 2));

  db.delete(schema.exchangeRates)
    .where(inArray(schema.exchangeRates.date, CORRUPT_DATES))
    .run();
  console.log(`Eliminadas ${before.length} filas corruptas.`);

  console.log("Refrescando tasa (lógica corregida, guarda por Fecha Valor)…");
  const refreshed = await refreshTodayRate();
  console.log(JSON.stringify(refreshed, null, 2));

  console.log("Rellenando huecos aislados desde la serie histórica…");
  const backfilled = await backfillMissingRates();
  console.log(JSON.stringify(backfilled, null, 2));

  const after = db
    .select()
    .from(schema.exchangeRates)
    .orderBy(desc(schema.exchangeRates.date))
    .limit(8)
    .all();
  console.log("Estado final (8 más recientes):");
  for (const r of after) console.log(" ", r.date, "|", r.rate, "|", r.source);
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
