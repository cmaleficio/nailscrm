import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db, schema } from "@/db/index";
import { eq, and, desc, sql } from "drizzle-orm";
import { hasPermission } from "@/lib/authz";
import { logActivity } from "@/lib/audit";
import { getAvailableRewards } from "@/lib/promotions/rewards";
import { evaluateLoyaltyRewards } from "@/lib/promotions/loyalty";
import { dayKeyFromTimestamp } from "@/lib/production-photos";

const {
  clientRewards,
  promotions,
  promotionRedemptions,
  servicePurchases,
  appointments,
  users,
} = schema;

type RouteParams = { params: Promise<{ id: string }> };

function serializeReward(row: typeof clientRewards.$inferSelect, promoName: string, hasRedemption: boolean) {
  return {
    id: row.id,
    clientId: row.clientId,
    promotionId: row.promotionId,
    promotionName: promoName,
    cycleIndex: row.cycleIndex,
    discountType: row.discountType,
    discountValue: row.discountValue,
    maxDiscountUsd: row.maxDiscountUsd,
    minPurchaseUsd: row.minPurchaseUsd,
    serviceIds: row.serviceIds ? JSON.parse(row.serviceIds) : null,
    triggerValue: row.triggerValue,
    earnedAt: row.earnedAt,
    expiresAt: row.expiresAt,
    voidedAt: row.voidedAt,
    voidedBy: row.voidedBy,
    voidReason: row.voidReason,
    hasRedemption,
  };
}

export async function GET(req: NextRequest, { params }: RouteParams) {
  const session = await auth();
  if (!(await hasPermission(session, "promotions"))) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const { id } = await params;

  // Verificar que el cliente existe
  const client = db.select().from(users).where(eq(users.id, id)).get();
  if (!client || client.role !== "client") {
    return NextResponse.json({ error: "Cliente no encontrado" }, { status: 404 });
  }

  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status"); // available | redeemed | expired | voided | all

  const rewards = await getAvailableRewards(db, id);

  // Filtrar por estado si se solicita
  let filtered = rewards;
  if (status && status !== "all") {
    const nowTs = Math.floor(Date.now() / 1000);
    filtered = rewards.filter((r) => {
      const hasRedemption = false; // getAvailableRewards solo devuelve available
      if (status === "available") return true;
      if (status === "redeemed") return hasRedemption;
      if (status === "expired") return r.expiresAt !== null && r.expiresAt < nowTs;
      if (status === "voided") return r.voidedAt !== null;
      return true;
    });
  }

  return NextResponse.json({ data: filtered });
}

export async function POST(req: NextRequest, { params }: RouteParams) {
  const session = await auth();
  if (!(await hasPermission(session, "promotions"))) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const { id } = await params;

  // Verificar que el cliente existe
  const client = db.select().from(users).where(eq(users.id, id)).get();
  if (!client || client.role !== "client") {
    return NextResponse.json({ error: "Cliente no encontrado" }, { status: 404 });
  }

  const body = await req.json();

  // Evaluar lealtad para ver si califica para alguna recompensa
  const result = await evaluateLoyaltyRewards(db, id);
  const newRewards = result as unknown as Array<{
    id: string;
    promotionId: string;
    cycleIndex: number;
    promotionName: string;
  }>;

  if (newRewards.length === 0) {
    return NextResponse.json(
      { error: "El cliente no califica para ninguna recompensa en este momento" },
      { status: 400 }
    );
  }

  // Si body.promotionId se proporciona, verificar que coincida
  const targetPromoId = typeof body.promotionId === "string" ? body.promotionId : null;
  const rewardsToGrant = targetPromoId
    ? newRewards.filter((r) => r.promotionId === targetPromoId)
    : newRewards;

  if (rewardsToGrant.length === 0) {
    return NextResponse.json(
      { error: "El cliente no califica para la promoción especificada" },
      { status: 400 }
    );
  }

  // Las recompensas ya fueron insertadas por evaluateLoyaltyRewards
  // Solo logueamos la acción administrativa
  for (const r of rewardsToGrant) {
    logActivity(db, {
      entity: "promotions",
      action: "create",
      entityId: r.id,
      label: `Recompensa otorgada manualmente: ${r.promotionName}`,
      metadata: { clientId: id, promotionId: r.promotionId, triggerValue: r.cycleIndex },
      actorId: session?.user?.id,
      actorName: session?.user?.name ?? null,
    });
  }

  return NextResponse.json({ granted: rewardsToGrant.length }, { status: 201 });
}