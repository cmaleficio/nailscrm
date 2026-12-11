import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db, schema } from "@/db/index";
import { eq, sql, inArray } from "drizzle-orm";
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

type RouteParams = { params: Promise<{ id: string }> };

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
    startsOn: row.startsOn,
    endsOn: row.endsOn,
    weekdays: row.weekdays,
    threshold: row.threshold,
    rewardValidDays: row.rewardValidDays,
    maxRewardsPerClient: row.maxRewardsPerClient,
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

export async function GET(_req: NextRequest, { params }: RouteParams) {
  const session = await auth();
  if (!(await hasPermission(session, "promotions"))) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const { id } = await params;
  const promo = await getPromotionWithServices(id);

  if (!promo) {
    return NextResponse.json({ error: "No encontrado" }, { status: 404 });
  }

  return NextResponse.json(promo);
}

interface PromoUpdateBody {
  [key: string]: unknown;
  name?: string;
  description?: string | null;
  discountType?: "percent" | "fixed";
  discountValue?: number;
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

export async function PATCH(req: NextRequest, { params }: RouteParams) {
  const session = await auth();
  if (!(await hasPermission(session, "promotions"))) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const { id } = await params;
  const existing = db.select().from(promotions).where(eq(promotions.id, id)).get();

  const body = await req.json() as PromoUpdateBody;

  if (!existing) {
    return NextResponse.json({ error: "No encontrado" }, { status: 404 });
  }

  // Validaciones comunes
  const name = body.name !== undefined && typeof body.name === "string" ? body.name.trim() : existing.name;
  if (!name) {
    return NextResponse.json({ error: "El nombre es requerido" }, { status: 400 });
  }

  const discountType = body.discountType !== undefined ? body.discountType : existing.discountType;
  if (!["percent", "fixed"].includes(discountType)) {
    return NextResponse.json({ error: "Tipo de descuento inválido" }, { status: 400 });
  }

  const discountValue = body.discountValue !== undefined ? Number(body.discountValue) : existing.discountValue;
  if (!Number.isFinite(discountValue) || discountValue <= 0) {
    return NextResponse.json({ error: "El valor del descuento es inválido" }, { status: 400 });
  }
  if (discountType === "percent" && discountValue > 100) {
    return NextResponse.json({ error: "El porcentaje no puede exceder 100" }, { status: 400 });
  }

  const maxDiscountUsd = body.maxDiscountUsd !== undefined ? Number(body.maxDiscountUsd) : existing.maxDiscountUsd;
  if (maxDiscountUsd !== null && (!Number.isFinite(maxDiscountUsd) || maxDiscountUsd < 0)) {
    return NextResponse.json({ error: "Descuento máximo inválido" }, { status: 400 });
  }

  const minPurchaseUsd = body.minPurchaseUsd !== undefined ? Number(body.minPurchaseUsd) : existing.minPurchaseUsd;
  if (minPurchaseUsd !== null && (!Number.isFinite(minPurchaseUsd) || minPurchaseUsd < 0)) {
    return NextResponse.json({ error: "Compra mínima inválida" }, { status: 400 });
  }

  const serviceScope = body.serviceScope !== undefined
    ? (body.serviceScope === "selected" ? "selected" : "all")
    : existing.serviceScope;

  const stackable = body.stackable !== undefined ? (body.stackable === true ? 1 : 0) : existing.stackable;
  const priority = Number.isInteger(body.priority) ? body.priority : existing.priority;
  const isActive = body.isActive !== undefined ? (body.isActive ? 1 : 0) : existing.isActive;
  const description = body.description !== undefined
    ? (typeof body.description === "string" ? body.description.trim() : null)
    : existing.description;

  const nowTs = Math.floor(Date.now() / 1000);

  // Campos específicos por tipo (solo se pueden cambiar si la promo es de ese tipo)
  let startsOn = existing.startsOn;
  let endsOn = existing.endsOn;
  let weekdays = existing.weekdays;
  let threshold = existing.threshold;
  let rewardValidDays = existing.rewardValidDays;
  let maxRewardsPerClient = existing.maxRewardsPerClient;
  let codePrefix = existing.codePrefix;
  let codeMaxUses = existing.codeMaxUses;
  let codeMaxUsesPerClient = existing.codeMaxUsesPerClient;
  let codeExpiresOn = existing.codeExpiresOn;

  if (existing.kind === "date") {
    if (body.startsOn !== undefined) startsOn = typeof body.startsOn === "string" ? body.startsOn : null;
    if (body.endsOn !== undefined) endsOn = typeof body.endsOn === "string" ? body.endsOn : null;
    if (startsOn && endsOn && startsOn > endsOn) {
      return NextResponse.json({ error: "La fecha de inicio no puede ser posterior a la de fin" }, { status: 400 });
    }
    if (body.weekdays !== undefined && Array.isArray(body.weekdays)) {
      const days = body.weekdays.filter((d): d is number => Number.isInteger(d) && d >= 0 && d <= 6);
      weekdays = days.length > 0 ? JSON.stringify(days) : null;
    }
  } else if (existing.kind === "loyalty_visits") {
    if (body.triggerVisits !== undefined) {
      threshold = Number.isInteger(body.triggerVisits) ? body.triggerVisits : null;
      if (!threshold || threshold <= 0) {
        return NextResponse.json({ error: "triggerVisits debe ser > 0" }, { status: 400 });
      }
    }
    if (body.rewardExpiryDays !== undefined) {
      rewardValidDays = Number.isInteger(body.rewardExpiryDays) ? body.rewardExpiryDays : 90;
    }
    if (body.maxRewardsPerClient !== undefined) {
      maxRewardsPerClient = Number.isInteger(body.maxRewardsPerClient) ? body.maxRewardsPerClient : 1;
    }
  } else if (existing.kind === "loyalty_spend") {
    if (body.triggerSpendUsd !== undefined) {
      threshold = Number.isFinite(body.triggerSpendUsd) ? Number(body.triggerSpendUsd) : null;
      if (!threshold || threshold <= 0) {
        return NextResponse.json({ error: "triggerSpendUsd debe ser > 0" }, { status: 400 });
      }
    }
    if (body.rewardExpiryDays !== undefined) {
      rewardValidDays = Number.isInteger(body.rewardExpiryDays) ? body.rewardExpiryDays : 90;
    }
    if (body.maxRewardsPerClient !== undefined) {
      maxRewardsPerClient = Number.isInteger(body.maxRewardsPerClient) ? body.maxRewardsPerClient : 1;
    }
  } else if (existing.kind === "code") {
    if (body.codePrefix !== undefined) {
      codePrefix = typeof body.codePrefix === "string" ? body.codePrefix.trim().toUpperCase() : "PROMO";
      if (!/^[A-Z0-9]{2,10}$/.test(codePrefix)) {
        return NextResponse.json({ error: "El prefijo debe ser 2-10 caracteres alfanuméricos mayúsculas" }, { status: 400 });
      }
    }
    if (body.codeMaxUses !== undefined) {
      codeMaxUses = Number.isInteger(body.codeMaxUses) ? body.codeMaxUses : null;
      if (codeMaxUses !== null && codeMaxUses <= 0) {
        return NextResponse.json({ error: "codeMaxUses debe ser > 0" }, { status: 400 });
      }
    }
    if (body.codeMaxUsesPerClient !== undefined) {
      codeMaxUsesPerClient = Number.isInteger(body.codeMaxUsesPerClient) ? body.codeMaxUsesPerClient : 1;
    }
    if (body.codeExpiresOn !== undefined) {
      codeExpiresOn = typeof body.codeExpiresOn === "string" ? body.codeExpiresOn : null;
    }
  }

  // Validar serviceIds si serviceScope === 'selected'
  let serviceIds: string[] = [];
  if (serviceScope === "selected" && body.serviceIds !== undefined) {
    serviceIds = Array.isArray(body.serviceIds) ? body.serviceIds.filter((s: unknown): s is string => typeof s === "string") : [];
    if (serviceIds.length === 0) {
      return NextResponse.json({ error: "Debe seleccionar al menos un servicio" }, { status: 400 });
    }
    const svcRows2 = db
      .select({ id: services.id })
      .from(services)
      .where(inArray(services.id, serviceIds))
      .all();
    if (svcRows2.length !== serviceIds.length) {
      return NextResponse.json({ error: "Uno o más servicios no existen" }, { status: 400 });
    }
  }

  // Actualizar promoción
  db.update(promotions)
    .set({
      name,
      description,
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
      updatedAt: nowTs,
    })
    .where(eq(promotions.id, id))
    .run();

  // Actualizar servicios asociados si se proporcionaron
  if (body.serviceIds !== undefined) {
    db.delete(promotionServices).where(eq(promotionServices.promotionId, id)).run();
    if (serviceIds.length > 0) {
      const values = serviceIds.map((serviceId) => ({
        promotionId: id,
        serviceId,
      }));
      db.insert(promotionServices).values(values).run();
    }
  }

  logActivity(db, {
    entity: "promotions",
    action: "update",
    entityId: id,
    label: `Promoción actualizada: ${name}`,
    metadata: body,
    actorId: session?.user?.id,
    actorName: session?.user?.name ?? null,
  });

  const updated = await getPromotionWithServices(id);
  return NextResponse.json(updated);
}

export async function DELETE(_req: NextRequest, { params }: RouteParams) {
  const session = await auth();
  if (!(await hasPermission(session, "promotions"))) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const { id } = await params;

  const promo = db.select().from(promotions).where(eq(promotions.id, id)).get();

  if (!promo) {
    return NextResponse.json({ error: "Promoción no encontrada" }, { status: 404 });
  }

  // Verificar que no tenga redenciones
  const redemptionsCount = db
    .select({ count: sql<number>`count(*)` })
    .from(promotionRedemptions)
    .where(eq(promotionRedemptions.promotionId, id))
    .get()?.count ?? 0;

  if (redemptionsCount > 0) {
    return NextResponse.json(
      { error: "La promoción tiene redenciones registradas; desactívela en su lugar" },
      { status: 400 }
    );
  }

  // Verificar códigos asociados
  const codesCount = db
    .select({ count: sql<number>`count(*)` })
    .from(promotionCodes)
    .where(eq(promotionCodes.promotionId, id))
    .get()?.count ?? 0;

  if (codesCount > 0) {
    return NextResponse.json(
      { error: "La promoción tiene códigos asociados; elimínelos primero o desactívela" },
      { status: 400 }
    );
  }

  // Verificar recompensas emitidas
  const rewardsCount = db
    .select({ count: sql<number>`count(*)` })
    .from(clientRewards)
    .where(eq(clientRewards.promotionId, id))
    .get()?.count ?? 0;

  if (rewardsCount > 0) {
    return NextResponse.json(
      { error: "La promoción tiene recompensas emitidas a clientes; desactívela en su lugar" },
      { status: 400 }
    );
  }

  // Borrar servicios asociados (CASCADE no está en la FK)
  db.delete(promotionServices).where(eq(promotionServices.promotionId, id)).run();

  db.delete(promotions).where(eq(promotions.id, id)).run();

  logActivity(db, {
    entity: "promotions",
    action: "delete",
    entityId: id,
    label: `Promoción eliminada: ${promo.name}`,
    actorId: session?.user?.id,
    actorName: session?.user?.name ?? null,
  });

  return NextResponse.json({ success: true });
}