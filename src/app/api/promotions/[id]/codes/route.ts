import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db, schema } from "@/db/index";
import { eq, desc, asc, sql, and } from "drizzle-orm";
import { hasPermission } from "@/lib/authz";
import { logActivity } from "@/lib/audit";

const {
  promotions,
  promotionCodes,
} = schema;

type RouteParams = { params: Promise<{ id: string }> };

function serializeCode(row: typeof promotionCodes.$inferSelect) {
  return {
    id: row.id,
    promotionId: row.promotionId,
    code: row.code,
    clientId: row.clientId,
    maxUses: row.maxUses,
    maxUsesPerClient: row.maxUsesPerClient,
    expiresOn: row.expiresOn,
    isActive: row.isActive === 1,
    note: row.note,
    createdBy: row.createdBy,
    createdAt: row.createdAt,
  };
}

export async function GET(req: NextRequest, { params }: RouteParams) {
  const session = await auth();
  if (!(await hasPermission(session, "promotions"))) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const { id } = await params;

  const promo = db.select().from(promotions).where(eq(promotions.id, id)).get();
  if (!promo) {
    return NextResponse.json({ error: "Promoción no encontrada" }, { status: 404 });
  }

  if (promo.kind !== "code") {
    return NextResponse.json({ error: "La promoción no es de tipo código" }, { status: 400 });
  }

  const { searchParams } = new URL(req.url);
  const page = parseInt(searchParams.get("page") ?? "1", 10);
  const pageSize = Math.min(parseInt(searchParams.get("pageSize") ?? "50", 10), 200);
  const offset = (page - 1) * pageSize;
  const activeOnly = searchParams.get("activeOnly") !== "0";

  const conditions = [eq(promotionCodes.promotionId, id)];
  if (activeOnly) conditions.push(eq(promotionCodes.isActive, 1));

  const total = db
    .select({ count: sql<number>`count(*)` })
    .from(promotionCodes)
    .where(eq(promotionCodes.promotionId, id))
    .get()?.count ?? 0;

  const rows = db
    .select()
    .from(promotionCodes)
    .where(and(...conditions))
    .orderBy(desc(promotionCodes.createdAt))
    .limit(pageSize)
    .offset(offset)
    .all();

  return NextResponse.json({
    data: rows.map(serializeCode),
    pagination: { page, pageSize, total, totalPages: Math.ceil(total / pageSize) },
  });
}

export async function POST(req: NextRequest, { params }: RouteParams) {
  const session = await auth();
  if (!(await hasPermission(session, "promotions"))) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const { id } = await params;

  const promo = db.select().from(promotions).where(eq(promotions.id, id)).get();
  if (!promo) {
    return NextResponse.json({ error: "Promoción no encontrada" }, { status: 404 });
  }

  if (promo.kind !== "code") {
    return NextResponse.json({ error: "La promoción no es de tipo código" }, { status: 400 });
  }

  const body = await req.json();
  const count = Number.isInteger(body.count) ? body.count : 1;
  const maxUses = Number.isInteger(body.maxUses) ? body.maxUses : promo.codeMaxUses;
  const maxUsesPerClient = Number.isInteger(body.maxUsesPerClient) ? body.maxUsesPerClient : promo.codeMaxUsesPerClient;
  const expiresOn = typeof body.expiresOn === "string" ? body.expiresOn : promo.codeExpiresOn;
  const note = typeof body.note === "string" ? body.note.trim() : null;
  const prefix = promo.codePrefix || "PROMO";

  if (count < 1 || count > 500) {
    return NextResponse.json({ error: "Cantidad inválida (1-500)" }, { status: 400 });
  }

  const nowTs = Math.floor(Date.now() / 1000);
  const codes: typeof promotionCodes.$inferSelect[] = [];

  for (let i = 0; i < count; i++) {
    const suffix = Math.random().toString(36).substring(2, 8).toUpperCase();
    const code = `${prefix}-${suffix}`;

    codes.push({
      id: crypto.randomUUID(),
      promotionId: id,
      code,
      clientId: null,
      maxUses,
      maxUsesPerClient,
      expiresOn,
      isActive: 1,
      note,
      createdBy: session?.user?.id ?? null,
      createdAt: nowTs,
    });
  }

  db.insert(promotionCodes).values(codes).run();

  logActivity(db, {
    entity: "promotions",
    action: "create",
    entityId: id,
    label: `${count} código(s) generado(s) para promoción: ${promo.name}`,
    metadata: { count, prefix },
    actorId: session?.user?.id,
    actorName: session?.user?.name ?? null,
  });

  return NextResponse.json({ generated: codes.map(serializeCode) }, { status: 201 });
}