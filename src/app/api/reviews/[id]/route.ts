import { NextRequest, NextResponse } from "next/server";
import { db, schema } from "@/db/index";
import { eq } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { hasPermission } from "@/lib/authz";
import { logActivity } from "@/lib/audit";

/**
 * DELETE /api/reviews/[id] — permiso `reviews`.
 * `id` es el id de la cita (la reseña vive en la fila de la cita). "Eliminar
 * la reseña" borra solo los campos de la reseña (rating, texto y estado);
 * la cita, la clienta y el resto del historial se conservan.
 */
export async function DELETE(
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

  db.update(schema.appointments)
    .set({ reviewRating: null, reviewText: null, reviewStatus: null })
    .where(eq(schema.appointments.id, id))
    .run();

  logActivity(db, {
    entity: "appointments",
    action: "delete",
    entityId: id,
    label: `Reseña eliminada (${appointment.reviewRating} estrellas)`,
    metadata: { rating: appointment.reviewRating, status: appointment.reviewStatus },
    actorId: session?.user?.id ?? null,
    actorName: session?.user?.name ?? null,
  });

  return NextResponse.json({ success: true });
}
