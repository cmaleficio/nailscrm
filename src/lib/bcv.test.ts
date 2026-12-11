import { describe, it, expect, vi, beforeEach } from "vitest";

/**
 * HTML que "devuelve" el https falso: `html` para la homepage, `historyHtml`
 * para la serie histórica (URL distinta). `today` fija el "hoy" del módulo.
 * `vi.hoisted` porque la factory de vi.mock se eleva por encima de los imports
 * y no puede ver variables comunes.
 */
const h = vi.hoisted(() => ({
  html: null as string | null,
  historyHtml: null as string | null,
  today: "2026-11-10",
}));

// In-memory SQLite real (mismo patrón que merge-clients.test-helpers.ts): la
// tabla exchange_rates tiene su unique index de verdad, así que el
// onConflictDoUpdate de refreshTodayRate se ejercita con SQL real.
vi.mock("@/db/index", async () => {
  const Database = (await import("better-sqlite3")).default;
  const { drizzle } = await import("drizzle-orm/better-sqlite3");
  const schema = await import("@/db/schema");
  const sqlite = new Database(":memory:");
  sqlite.exec(`
    CREATE TABLE exchange_rates (
      id TEXT PRIMARY KEY,
      date TEXT UNIQUE NOT NULL,
      rate REAL NOT NULL,
      source TEXT NOT NULL DEFAULT 'bcv',
      created_at INTEGER
    );
  `);
  return { db: drizzle(sqlite, { schema }), schema };
});

vi.mock("@/lib/time", () => ({
  todayStr: () => h.today,
}));

// https falso: sirve el HTML correspondiente a la URL pedida, o falla si es null.
vi.mock("node:https", () => ({
  default: {
    get: (url: string | URL, _opts: unknown, cb: (res: unknown) => void) => {
      const handlers: Record<string, Array<(c?: unknown) => void>> = {};
      const req = {
        on: (ev: string, fn: () => void) => {
          (handlers[ev] ||= []).push(fn);
          return req;
        },
        destroy: () => {},
      };
      queueMicrotask(() => {
        const isHistory = String(url).includes("indice-de-inversion");
        const html = isHistory ? h.historyHtml : h.html;
        if (html === null) {
          (handlers.error ?? []).forEach((fn) => fn(new Error("network down")));
          (handlers.close ?? []).forEach((fn) => fn());
          return;
        }
        const res = {
          statusCode: 200,
          headers: {} as Record<string, string>,
          resume: () => {},
          on: (ev: string, fn: (c?: unknown) => void) => {
            if (ev === "data") fn(Buffer.from(html));
            if (ev === "end") fn();
            return res;
          },
        };
        cb(res);
        queueMicrotask(() => (handlers.close ?? []).forEach((fn) => fn()));
      });
      return req;
    },
  },
}));

import {
  normalizeBcvNumber,
  extractBcvUsdRate,
  extractBcvValueDate,
  refreshTodayRate,
  getTodayRate,
} from "./bcv";
import { db, schema } from "@/db/index";

describe("normalizeBcvNumber", () => {
  // BCV usa formato europeo: punto=miles, coma=decimales.
  it("parses BCV format with dots and comma", () => {
    expect(normalizeBcvNumber("899,27")).toBe(899.27);
    expect(normalizeBcvNumber("1.234,56")).toBe(1234.56);
    expect(normalizeBcvNumber("1.234.567,89")).toBe(1234567.89);
  });
  it("returns null for invalid input", () => {
    expect(normalizeBcvNumber("abc")).toBeNull();
    expect(normalizeBcvNumber("")).toBeNull();
    expect(normalizeBcvNumber("-10")).toBeNull();
    expect(normalizeBcvNumber("0")).toBeNull();
  });
});

describe("extractBcvUsdRate", () => {
  it("extracts rate from BCV homepage HTML", () => {
    const html = `<div id="dolar">...<strong class="strong-tb">899,27</strong>...</div>`;
    expect(extractBcvUsdRate(html)).toBe(899.27);
  });
  it("extracts rate with thousands separators", () => {
    const html = `<div id="dolar">...<strong class="strong-tb">1.234,56</strong>...</div>`;
    expect(extractBcvUsdRate(html)).toBe(1234.56);
  });
  it("tolera el espacio tras strong-tb que el template del BCV a veces mete", () => {
    const html = `<div id="dolar"><strong class="strong-tb"> 10,89978606</strong></div>`;
    expect(extractBcvUsdRate(html)).toBe(10.89978606);
  });
  it("returns null when pattern not found", () => {
    expect(extractBcvUsdRate("<div>no match</div>")).toBeNull();
    expect(extractBcvUsdRate("")).toBeNull();
  });
});

describe("extractBcvValueDate", () => {
  it("extrae la fecha aunque content vaya ANTES de class (HTML real del BCV)", () => {
    const html = `<span property="dc:date" datatype="xsd:dateTime" content="2026-11-10T00:00:00-04:00" class="date-display-single">Martes, 10 Noviembre 2026</span>`;
    expect(extractBcvValueDate(html)).toBe("2026-11-10");
  });
  it("extrae la fecha con el orden antiguo (content después de class)", () => {
    const html = `<span class="date-display-single" content="2026-11-09T00:00:00-04:00">Lunes, 9 Noviembre 2026</span>`;
    expect(extractBcvValueDate(html)).toBe("2026-11-09");
  });
  it("returns null when not found", () => {
    expect(extractBcvValueDate("<span>no date</span>")).toBeNull();
    expect(extractBcvValueDate("")).toBeNull();
  });
});

// ---------- refreshTodayRate: guardado por fecha de valor ----------

/** Homepage BCV simulada (HTML real: content va ANTES de class). */
function bcvHomeHtml(valueDate: string | null, rateStr = "899,27"): string {
  const dateAttr = valueDate
    ? ` property="dc:date" datatype="xsd:dateTime" content="${valueDate}T00:00:00-04:00" class="date-display-single"`
    : "";
  return (
    `<html><div id="dolar"><strong class="strong-tb">${rateStr}</strong></div>` +
    `<div class="pull-right dinpro center">Fecha Valor: <span${dateAttr}>Martes, 10 Noviembre 2026</span></div></html>`
  );
}

/** Serie histórica BCV simulada (filas letra-pequeña de indice-de-inversion). */
function bcvHistoryHtml(rows: Array<[string, string]>): string {
  return rows
    .map(
      ([d, r]) =>
        `<tr class="letra-pequeña"><td class="views-field views-field-title">` +
        `<span class="date-display-single" content="${d}T00:00:00-04:00">x</span></td>` +
        `<td class="views-field views-field-views-conditional" > <strong>${r}</strong></td></tr>`
    )
    .join("");
}

function rateRows() {
  return db.select().from(schema.exchangeRates).all();
}

beforeEach(() => {
  h.html = null;
  h.historyHtml = null;
  h.today = "2026-11-10";
  db.delete(schema.exchangeRates).run();
});

describe("refreshTodayRate - guardado por fecha de valor", () => {
  it("falla cerrado cuando la página no trae fecha de valor legible", async () => {
    h.html = bcvHomeHtml(null);
    const result = await refreshTodayRate();
    expect(result.stale).toBe(true);
    expect(result.rate).toBeNull();
    expect(rateRows()).toHaveLength(0);
  });

  it("guarda la tasa bajo su FECHA DE VALOR (página vespertina: valueDate = mañana)", async () => {
    // Escenario real verificado en vivo: lunes 23:01, la página ya trae la
    // tasa del martes (Fecha Valor 2026-11-10). La fila debe quedar en el 10,
    // NO en "hoy" (lunes 9) — estamparla bajo hoy era el bug del usuario.
    h.today = "2026-11-09";
    h.html = bcvHomeHtml("2026-11-10", "899,27050000");
    h.historyHtml = bcvHistoryHtml([
      ["2026-11-09", "897,53830000"],
      ["2026-11-06", "896,12250000"],
    ]);
    const result = await refreshTodayRate();
    expect(result.stale).toBeFalsy();
    expect(result.date).toBe("2026-11-10");
    const rows = rateRows();
    expect(rows.find((r) => r.date === "2026-11-10")?.rate).toBe(899.2705);
    // El hueco del lunes 9 se rellena con la tasa GENUINA de la serie
    // histórica, no con la de mañana.
    expect(rows.find((r) => r.date === "2026-11-09")?.rate).toBe(897.5383);
  });

  it("guarda bajo hoy cuando la página ya rige para hoy (cron de las 00:01)", async () => {
    h.html = bcvHomeHtml("2026-11-10", "899,27050000");
    h.historyHtml = bcvHistoryHtml([["2026-11-09", "897,53830000"]]);
    const result = await refreshTodayRate();
    expect(result.date).toBe("2026-11-10");
    const rows = rateRows();
    expect(rows.find((r) => r.date === "2026-11-10")?.rate).toBe(899.2705);
    // Lunes existe en el historial → genuina; sábado/domingo no están →
    // arrastran la tasa del día válido previo (lunes 897,5383).
    expect(rows.find((r) => r.date === "2026-11-09")?.rate).toBe(897.5383);
    expect(rows.find((r) => r.date === "2026-11-08")?.rate).toBe(897.5383);
    expect(rows.find((r) => r.date === "2026-11-07")?.rate).toBe(897.5383);
  });

  it("no duplica filas al refrescar dos veces el mismo día (onConflictDoUpdate)", async () => {
    h.html = bcvHomeHtml("2026-11-10", "899,27");
    await refreshTodayRate();
    h.html = bcvHomeHtml("2026-11-10", "901,00");
    const result = await refreshTodayRate();
    expect(result.rate).toBe(901);
    const rows = rateRows();
    expect(rows.filter((r) => r.date === "2026-11-10")).toHaveLength(1);
    expect(rows.find((r) => r.date === "2026-11-10")?.rate).toBe(901);
  });

  it("homepage caída: usa la última tasa de la serie histórica con SU fecha", async () => {
    h.html = null;
    h.historyHtml = bcvHistoryHtml([
      ["2026-11-09", "897,53830000"],
      ["2026-11-06", "896,12250000"],
    ]);
    const result = await refreshTodayRate();
    expect(result.date).toBe("2026-11-09");
    expect(result.rate).toBe(897.5383);
    const rows = rateRows();
    expect(rows.find((r) => r.date === "2026-11-09")?.rate).toBe(897.5383);
    // NO se estampa nada bajo hoy (martes 10) sin fecha de valor que lo avale.
    expect(rows.find((r) => r.date === "2026-11-10")).toBeUndefined();
  });

  it("sin conexión al BCV ni historial: no escribe nada", async () => {
    h.html = null;
    h.historyHtml = null;
    const result = await refreshTodayRate();
    expect(result.rate).toBeNull();
    expect(result.source).toBeNull();
    expect(rateRows()).toHaveLength(0);
  });
});

describe("getTodayRate - tasa aplicable a hoy", () => {
  it("devuelve la fila cacheada de hoy si existe", async () => {
    db.insert(schema.exchangeRates)
      .values({ id: "hoy", date: "2026-11-10", rate: 899.2705, source: "bcv", createdAt: 100 })
      .run();
    // Aunque el BCV devuelva basura, la fila de hoy manda.
    h.html = bcvHomeHtml(null);
    const result = await getTodayRate();
    expect(result).toEqual({ date: "2026-11-10", rate: 899.2705, source: "bcv" });
  });

  it("devuelve la última tasa publicada (<= hoy) sin estamparla como si fuera de hoy", async () => {
    // Lunes por la noche: la fila del lunes no existe todavía; el fetch
    // vespertino guarda la del martes (10) y el hueco del lunes se rellena
    // genuino desde el historial → la aplicable a hoy es la del lunes.
    h.today = "2026-11-09";
    h.html = bcvHomeHtml("2026-11-10", "899,27050000");
    h.historyHtml = bcvHistoryHtml([["2026-11-09", "897,53830000"]]);
    const result = await getTodayRate();
    expect(result).toEqual({ date: "2026-11-09", rate: 897.5383, source: "bcv" });
  });

  it("devuelve rate null cuando no hay nada publicado", async () => {
    h.html = null;
    h.historyHtml = null;
    const result = await getTodayRate();
    expect(result.rate).toBeNull();
  });
});
