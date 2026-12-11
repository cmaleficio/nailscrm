import { NextRequest, NextResponse } from "next/server";
import { db, schema } from "@/db/index";
import { eq } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { hasPermission } from "@/lib/authz";
import { logActivity } from "@/lib/audit";

/**
 * POST /api/reviews/[id]/reject — permiso `reviews`.
 * `id` es el id de la cita (la reseña vive en la fila de la cita).
 * Rechazar no borra nada: el texto y la calificación se conservan y la
 * reseña queda oculta del público (`rejected`), recuperable con "Aprobar".
 */
export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!(await hasPermission(session, "reviews"))) {
    return NextResponse.json({ error: "No autorizado" }, { status: 403 });
  }

  const { id } = await params;

  const appointment = db
    .select({
      reviewRating: schema.appointments.reviewRating,
      reviewStatus: schema.appointments.reviewStatus,
    })
    .from(schema.appointments)
    .where(eq(schema.appointments.id, id))
    .get();

  if (!appointment) {
    return NextResponse.json({ error: "Reseña no encontrada" }, { status: 404 });
  }
  if (appointment.reviewRating == null) {
    return NextResponse.json({ error: "La cita no tiene reseña" }, { status: 400 });
  }
  if (appointment.reviewStatus === "rejected") {
    return NextResponse.json({ error: "La reseña ya está rechazada" }, { status: 400 });
  }

  db.update(schema.appointments)
    .set({ reviewStatus: "rejected" })
    .where(eq(schema.appointments.id, id))
    .run();

  logActivity(db, {
    entity: "appointments",
    action: "reject",
    entityId: id,
    label: `Reseña rechazada (${appointment.reviewRating} estrellas)`,
    metadata: { wasApproved: appointment.reviewStatus === "approved" },
    actorId: session?.user?.id ?? null,
    actorName: session?.user?.name ?? null,
  });

  return NextResponse.json({ success: true });
}
