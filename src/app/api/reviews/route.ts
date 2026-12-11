import { NextRequest, NextResponse } from "next/server";
import { db, schema } from "@/db/index";
import { and, desc, eq, isNotNull, sql } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { hasPermission } from "@/lib/authz";
import { publicFirstName } from "@/lib/public-name";

/**
 * GET /api/reviews
 *
 * Sin `status` (o `?status=approved`): **público** — devuelve las reseñas
 * aprobadas, es lo que alimenta el muro de la home y `/reviews`.
 * `?status=pending` | `?status=rejected` | `?status=all`: solo con permiso
 * `reviews` — la cola de moderación del admin.
 * `?mine=1`: la clienta autenticada ve sus propias reseñas en cualquier
 * estado (para "Mis reseñas" en el perfil).
 *
 * Cursor paginado `ts_id` (exclusivo) sobre `start_time` desc, con `id` como
 * desempate, igual que el resto de listados.
 */
export async function GET(req: NextRequest) {
  const session = await auth();
  const { searchParams } = new URL(req.url);
  const statusFilter = searchParams.get("status");
  const mine = searchParams.get("mine") === "1";
  const limit = Math.min(Number(searchParams.get("limit")) || 20, 50);
  const cursor = searchParams.get("cursor");

  const canModerate = await hasPermission(session, "reviews");
  if (!canModerate && statusFilter && statusFilter !== "approved") {
    return NextResponse.json({ error: "No autorizado" }, { status: 403 });
  }

  // Reseña existente = review_rating NOT NULL; review_status es la moderación.
  const conditions = [isNotNull(schema.appointments.reviewRating)];
  if (mine) {
    if (!session?.user?.id) {
      return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    }
    conditions.push(eq(schema.appointments.clientId, session.user.id));
  } else if (statusFilter === "pending") {
    conditions.push(sql`${schema.appointments.reviewStatus} IS NULL OR ${schema.appointments.reviewStatus} = 'pending'`);
  } else if (statusFilter === "rejected") {
    conditions.push(eq(schema.appointments.reviewStatus, "rejected"));
  } else if (statusFilter === "all") {
    // sin filtro extra: pending + approved + rejected
  } else {
    conditions.push(eq(schema.appointments.reviewStatus, "approved"));
  }

  if (cursor) {
    const [ts, id] = cursor.split("_");
    if (ts && id) {
      conditions.push(
        sql`(${schema.appointments.startTime} < ${Number(ts)} OR (${schema.appointments.startTime} = ${Number(ts)} AND ${schema.appointments.id} < ${id}))`
      );
    }
  }

  const rows = db
    .select({
      id: schema.appointments.id,
      serviceName: schema.services.name,
      clientName: schema.users.name,
      rating: schema.appointments.reviewRating,
      text: schema.appointments.reviewText,
      status: schema.appointments.reviewStatus,
      startTime: schema.appointments.startTime,
    })
    .from(schema.appointments)
    .innerJoin(schema.services, eq(schema.appointments.serviceId, schema.services.id))
    .innerJoin(schema.users, eq(schema.appointments.clientId, schema.users.id))
    .where(and(...conditions))
    .orderBy(desc(schema.appointments.startTime), desc(schema.appointments.id))
    .limit(limit + 1)
    .all();

  const hasMore = rows.length > limit;
  const page = rows.slice(0, limit).map((r) => ({
    id: r.id,
    serviceName: r.serviceName,
    clientFirstName: publicFirstName(r.clientName),
    rating: r.rating,
    text: r.text ?? "",
    status: r.status ?? "pending",
    createdAt: r.startTime,
  }));

  const last = page[page.length - 1];
  const nextCursor = hasMore && last && last.createdAt != null ? `${last.createdAt}_${last.id}` : null;

  return NextResponse.json({ items: page, nextCursor, hasMore });
}
