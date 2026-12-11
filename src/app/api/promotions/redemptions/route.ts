import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db, schema } from "@/db/index";
import { eq, and, desc, asc, sql, gte, lte, inArray } from "drizzle-orm";
import { hasPermission } from "@/lib/authz";

const {
  promotionRedemptions,
  promotions,
  promotionCodes,
  clientRewards,
  users,
  appointments,
  servicePurchases,
} = schema;

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!(await hasPermission(session, "promotions"))) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const page = parseInt(searchParams.get("page") ?? "1", 10);
  const pageSize = Math.min(parseInt(searchParams.get("pageSize") ?? "50", 10), 200);
  const offset = (page - 1) * pageSize;
  const source = searchParams.get("source"); // date | code | reward
  const promotionId = searchParams.get("promotionId");
  const clientId = searchParams.get("clientId");
  const fromDate = searchParams.get("from"); // dayKey YYYY-MM-DD
  const toDate = searchParams.get("to"); // dayKey YYYY-MM-DD

  const conditions = [];
  if (source) conditions.push(eq(promotionRedemptions.source, source as "date" | "code" | "reward"));
  if (promotionId) conditions.push(eq(promotionRedemptions.promotionId, promotionId));
  if (clientId) conditions.push(eq(promotionRedemptions.clientId, clientId));

  const whereClause = conditions.length ? and(...conditions) : undefined;

  // Obtener redenciones base
  const rows = db
    .select()
    .from(promotionRedemptions)
    .where(whereClause)
    .orderBy(desc(promotionRedemptions.createdAt))
    .limit(pageSize)
    .offset(offset)
    .all();

  // Enriquecer con datos relacionados - usar arrays explícitamente tipados
  const promoIds: string[] = [...new Set(rows.map((r) => r.promotionId))];
  const codeIds: string[] = [...new Set(rows.map((r) => r.codeId).filter((c): c is string => c !== null))];
  const rewardIds: string[] = [...new Set(rows.map((r) => r.rewardId).filter((c): c is string => c !== null))];
  const clientIds: string[] = [...new Set(rows.map((r) => r.clientId))];
  const appointmentIds: string[] = [...new Set(rows.map((r) => r.appointmentId).filter((c): c is string => c !== null))];
  const purchaseIds: string[] = [...new Set(rows.map((r) => r.purchaseId))];

  // Ejecutar queries en paralelo sin Promise.all con then
  const promoRows = promoIds.length
    ? db.select().from(promotions).where(inArray(promotions.id, promoIds)).all()
    : [];
  const codeRows = codeIds.length
    ? db.select().from(promotionCodes).where(inArray(promotionCodes.id, codeIds)).all()
    : [];
  const rewardRows = rewardIds.length
    ? db.select().from(clientRewards).where(inArray(clientRewards.id, rewardIds)).all()
    : [];
  const clientRows = clientIds.length
    ? db.select({ id: users.id, name: users.name, email: users.email }).from(users).where(inArray(users.id, clientIds)).all()
    : [];
  const appointmentRows = appointmentIds.length
    ? db.select({ id: appointments.id, startTime: appointments.startTime }).from(appointments).where(inArray(appointments.id, appointmentIds)).all()
    : [];
  const purchaseRows = purchaseIds.length
    ? db.select({ id: servicePurchases.id, serviceName: servicePurchases.serviceName, servicePrice: servicePurchases.servicePrice }).from(servicePurchases).where(inArray(servicePurchases.id, purchaseIds)).all()
    : [];

  const promoMap = new Map(promoRows.map((p) => [p.id, p]));
  const codeMap = new Map(codeRows.map((c) => [c.id, c]));
  const rewardMap = new Map(rewardRows.map((c) => [c.id, c]));
  const clientMap = new Map(clientRows.map((c) => [c.id, c]));
  const appointmentMap = new Map(appointmentRows.map((a) => [a.id, a]));
  const purchaseMap = new Map(purchaseRows.map((p) => [p.id, p]));

  const data = rows.map((r) => ({
    ...r,
    source: r.source,
    promotion: promoMap.get(r.promotionId) ?? null,
    code: r.codeId ? codeMap.get(r.codeId) ?? null : null,
    reward: r.rewardId ? rewardMap.get(r.rewardId) ?? null : null,
    client: clientMap.get(r.clientId) ?? null,
    appointment: r.appointmentId ? appointmentMap.get(r.appointmentId) ?? null : null,
    purchase: purchaseMap.get(r.purchaseId) ?? null,
  }));

  // Total count for pagination
  const total = db
    .select({ count: sql<number>`count(*)` })
    .from(promotionRedemptions)
    .where(whereClause)
    .get()?.count ?? 0;

  return NextResponse.json({
    data,
    pagination: { page, pageSize, total, totalPages: Math.ceil(total / pageSize) },
  });
}