import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db, schema } from "@/db/index";
import { eq, and, desc, asc, sql, inArray } from "drizzle-orm";
import { hasPermission } from "@/lib/authz";
import { logActivity } from "@/lib/audit";

const {
  promotions,
  promotionServices,
  promotionCodes,
  clientRewards,
  promotionRedemptions,
  services,
} = schema;

function serializePromotion(row: typeof promotions.$inferSelect) {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    kind: row.kind,
    discountType: row.discountType,
    discountValue: row.discountValue,
    maxDiscountUsd: row.maxDiscountUsd,
    minPurchaseUsd: row.minPurchaseUsd,
    serviceScope: row.serviceScope,
    stackable: row.stackable === 1,
    priority: row.priority,
    isActive: row.isActive === 1,
    // Date promotion fields
    startsOn: row.startsOn,
    endsOn: row.endsOn,
    weekdays: row.weekdays,
    // Loyalty fields (threshold serves for both visits and spend)
    threshold: row.threshold,
    rewardValidDays: row.rewardValidDays,
    maxRewardsPerClient: row.maxRewardsPerClient,
    // Code fields
    codePrefix: row.codePrefix,
    codeMaxUses: row.codeMaxUses,
    codeMaxUsesPerClient: row.codeMaxUsesPerClient,
    codeExpiresOn: row.codeExpiresOn,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    createdBy: row.createdBy,
  };
}

async function getPromotionWithServices(promoId: string) {
  const promo = db.select().from(promotions).where(eq(promotions.id, promoId)).get();
  if (!promo) return null;

  let serviceIds: string[] | null = null;
  if (promo.serviceScope === "selected") {
    const svcRows = db
      .select({ serviceId: promotionServices.serviceId })
      .from(promotionServices)
      .where(eq(promotionServices.promotionId, promoId))
      .all();
    serviceIds = svcRows.map((r) => r.serviceId);
  }

  return { ...serializePromotion(promo), serviceIds };
}

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!(await hasPermission(session, "promotions"))) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const kind = searchParams.get("kind"); // date | loyalty_visits | loyalty_spend | code
  const activeOnly = searchParams.get("activeOnly") !== "0";
  const page = parseInt(searchParams.get("page") ?? "1", 10);
  const pageSize = Math.min(parseInt(searchParams.get("pageSize") ?? "20", 10), 100);
  const offset = (page - 1) * pageSize;

  const conditions = [];
  if (kind) conditions.push(eq(promotions.kind, kind as typeof promotions.$inferSelect.kind));
  if (activeOnly) conditions.push(eq(promotions.isActive, 1));

  const whereClause = conditions.length ? and(...conditions) : undefined;

  const total = db
    .select({ count: sql<number>`count(*)` })
    .from(promotions)
    .where(whereClause)
    .get()?.count ?? 0;

  const rows = db
    .select()
    .from(promotions)
    .where(whereClause)
    .orderBy(desc(promotions.createdAt))
    .limit(pageSize)
    .offset(offset)
    .all();

  const results = await Promise.all(rows.map((r) => getPromotionWithServices(r.id)));

  return NextResponse.json({
    data: results,
    pagination: { page, pageSize, total, totalPages: Math.ceil(total / pageSize) },
  });
}

export async function POST(req: NextRequest) {
interface PromoCreateBody {
  name: string;
  description?: string | null;
  kind: "date" | "code" | "loyalty_visits" | "loyalty_spend";
  discountType: "percent" | "fixed";
  discountValue: number;
  maxDiscountUsd?: number | null;
  minPurchaseUsd?: number | null;
  serviceScope?: "all" | "selected";
  serviceIds?: string[];
  stackable?: boolean;
  priority?: number;
  isActive?: boolean;
  startsOn?: string | null;
  endsOn?: string | null;
  weekdays?: number[];
  triggerVisits?: number;
  triggerSpendUsd?: number;
  rewardExpiryDays?: number;
  maxRewardsPerClient?: number;
  codePrefix?: string;
  codeMaxUses?: number | null;
  codeMaxUsesPerClient?: number;
  codeExpiresOn?: string | null;
}

  const session = await auth();
  if (!(await hasPermission(session, "promotions"))) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const body = await req.json() as PromoCreateBody;

  // Validaciones comunes
  const name = typeof body.name === "string" ? body.name.trim() : "";
  if (!name) {
    return NextResponse.json({ error: "El nombre es requerido" }, { status: 400 });
  }

  const kind = body.kind;
  if (!["date", "loyalty_visits", "loyalty_spend", "code"].includes(kind)) {
    return NextResponse.json({ error: "Tipo de promoción inválido" }, { status: 400 });
  }

  const discountType = body.discountType;
  if (!["percent", "fixed"].includes(discountType)) {
    return NextResponse.json({ error: "Tipo de descuento inválido" }, { status: 400 });
  }

  const discountValue = Number(body.discountValue);
  if (!Number.isFinite(discountValue) || discountValue <= 0) {
    return NextResponse.json({ error: "El valor del descuento es inválido" }, { status: 400 });
  }
  if (discountType === "percent" && discountValue > 100) {
    return NextResponse.json({ error: "El porcentaje no puede exceder 100" }, { status: 400 });
  }

  const maxDiscountUsd = body.maxDiscountUsd !== undefined ? Number(body.maxDiscountUsd) : null;
  if (maxDiscountUsd !== null && (!Number.isFinite(maxDiscountUsd) || maxDiscountUsd < 0)) {
    return NextResponse.json({ error: "Descuento máximo inválido" }, { status: 400 });
  }

  const minPurchaseUsd = body.minPurchaseUsd !== undefined ? Number(body.minPurchaseUsd) : null;
  if (minPurchaseUsd !== null && (!Number.isFinite(minPurchaseUsd) || minPurchaseUsd < 0)) {
    return NextResponse.json({ error: "Compra mínima inválida" }, { status: 400 });
  }

  const serviceScope = body.serviceScope === "selected" ? "selected" : "all";
  const stackable = body.stackable === true ? 1 : 0;
  const priority = Number.isInteger(body.priority) ? body.priority : 0;
  const isActive = body.isActive === false ? 0 : 1;
  const description = typeof body.description === "string" ? body.description.trim() : null;

  const nowTs = Math.floor(Date.now() / 1000);
  const promoId = crypto.randomUUID();

  // Validaciones por tipo
  let startsOn: string | null = null;
  let endsOn: string | null = null;
  let weekdays: string | null = null;
  let threshold: number | null = null;
  let rewardValidDays: number | null = null;
  let maxRewardsPerClient: number | null = null;
  let codePrefix: string | null = null;
  let codeMaxUses: number | null = null;
  let codeMaxUsesPerClient: number | null = null;
  let codeExpiresOn: string | null = null;

  if (kind === "date") {
    startsOn = typeof body.startsOn === "string" ? body.startsOn : null;
    endsOn = typeof body.endsOn === "string" ? body.endsOn : null;
    if (!startsOn || !endsOn) {
      return NextResponse.json({ error: "Promociones por fecha requieren startsOn y endsOn" }, { status: 400 });
    }
    if (startsOn > endsOn) {
      return NextResponse.json({ error: "La fecha de inicio no puede ser posterior a la de fin" }, { status: 400 });
    }
    if (body.weekdays && Array.isArray(body.weekdays)) {
      const days = body.weekdays.filter((d): d is number => Number.isInteger(d) && d >= 0 && d <= 6);
      if (days.length > 0) weekdays = JSON.stringify(days);
    }
  } else if (kind === "loyalty_visits") {
    const tv = body.triggerVisits;
    threshold = tv !== undefined && Number.isInteger(tv) ? tv : null;
    if (!threshold || threshold <= 0) {
      return NextResponse.json({ error: "triggerVisits es requerido y debe ser > 0" }, { status: 400 });
    }
    rewardValidDays = body.rewardExpiryDays !== undefined ? (Number.isInteger(body.rewardExpiryDays) ? body.rewardExpiryDays : 90) : 90;
    maxRewardsPerClient = body.maxRewardsPerClient !== undefined ? (Number.isInteger(body.maxRewardsPerClient) ? body.maxRewardsPerClient : 1) : 1;
  } else if (kind === "loyalty_spend") {
    const ts = body.triggerSpendUsd;
    threshold = ts !== undefined && Number.isFinite(ts) ? Number(ts) : null;
    if (!threshold || threshold <= 0) {
      return NextResponse.json({ error: "triggerSpendUsd es requerido y debe ser > 0" }, { status: 400 });
    }
    rewardValidDays = body.rewardExpiryDays !== undefined ? (Number.isInteger(body.rewardExpiryDays) ? body.rewardExpiryDays : 90) : 90;
    maxRewardsPerClient = body.maxRewardsPerClient !== undefined ? (Number.isInteger(body.maxRewardsPerClient) ? body.maxRewardsPerClient : 1) : 1;
  } else if (kind === "code") {
    codePrefix = typeof body.codePrefix === "string" ? body.codePrefix.trim().toUpperCase() : "PROMO";
    if (!/^[A-Z0-9]{2,10}$/.test(codePrefix)) {
      return NextResponse.json({ error: "El prefijo debe ser 2-10 caracteres alfanuméricos mayúsculas" }, { status: 400 });
    }
    codeMaxUses = body.codeMaxUses !== undefined ? (Number.isInteger(body.codeMaxUses) ? body.codeMaxUses : null) : null;
    if (codeMaxUses !== null && codeMaxUses <= 0) {
      return NextResponse.json({ error: "codeMaxUses debe ser > 0" }, { status: 400 });
    }
    codeMaxUsesPerClient = body.codeMaxUsesPerClient !== undefined ? (Number.isInteger(body.codeMaxUsesPerClient) ? body.codeMaxUsesPerClient : 1) : 1;
    codeExpiresOn = typeof body.codeExpiresOn === "string" ? body.codeExpiresOn : null;
  }

  // Validar serviceIds si serviceScope === 'selected'
  let serviceIds: string[] = [];
  if (serviceScope === "selected") {
    serviceIds = Array.isArray(body.serviceIds) ? body.serviceIds.filter((s: unknown) => typeof s === "string") : [];
    if (serviceIds.length === 0) {
      return NextResponse.json({ error: "Debe seleccionar al menos un servicio" }, { status: 400 });
    }
    // Verificar que existen y están activos
    const svcRows = db
      .select({ id: services.id })
      .from(services)
      .where(inArray(services.id, serviceIds))
      .all();
    if (svcRows.length !== serviceIds.length) {
      return NextResponse.json({ error: "Uno o más servicios no existen" }, { status: 400 });
    }
  }

  // Crear promoción
  db.insert(promotions).values({
    id: promoId,
    name,
    description,
    kind,
    discountType,
    discountValue,
    maxDiscountUsd,
    minPurchaseUsd,
    serviceScope,
    stackable,
    priority,
    isActive,
    startsOn,
    endsOn,
    weekdays,
    threshold,
    rewardValidDays,
    maxRewardsPerClient,
    codePrefix,
    codeMaxUses,
    codeMaxUsesPerClient,
    codeExpiresOn,
    createdAt: nowTs,
    updatedAt: nowTs,
    createdBy: session?.user?.id ?? null,
  }).run();

  // Asociar servicios si es 'selected'
  if (serviceScope === "selected" && serviceIds.length > 0) {
    const values = serviceIds.map((serviceId) => ({
      promotionId: promoId,
      serviceId,
    }));
    db.insert(promotionServices).values(values).run();
  }

  logActivity(db, {
    entity: "promotions",
    action: "create",
    entityId: promoId,
    label: `Promoción creada: ${name}`,
    metadata: { kind, discountType, discountValue },
    actorId: session?.user?.id,
    actorName: session?.user?.name ?? null,
  });

  const created = await getPromotionWithServices(promoId);
  return NextResponse.json(created, { status: 201 });
}