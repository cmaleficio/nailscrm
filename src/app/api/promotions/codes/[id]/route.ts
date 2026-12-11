import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db, schema } from "@/db/index";
import { eq, sql } from "drizzle-orm";
import { hasPermission } from "@/lib/authz";
import { logActivity } from "@/lib/audit";

const {
  promotionCodes,
  promotionRedemptions,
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

export async function PATCH(req: NextRequest, { params }: RouteParams) {
  const session = await auth();
  if (!(await hasPermission(session, "promotions"))) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const { id } = await params;
  const existing = db.select().from(promotionCodes).where(eq(promotionCodes.id, id)).get();

  if (!existing) {
    return NextResponse.json({ error: "Código no encontrado" }, { status: 404 });
  }

  const body = await req.json();

  const isActive = body.isActive !== undefined ? (body.isActive ? 1 : 0) : existing.isActive;
  const note = body.note !== undefined ? (typeof body.note === "string" ? body.note.trim() : null) : existing.note;

  db.update(promotionCodes)
    .set({ isActive, note })
    .where(eq(promotionCodes.id, id))
    .run();

  logActivity(db, {
    entity: "promotions",
    action: "update",
    entityId: id,
    label: `Código actualizado: ${existing.code}`,
    metadata: { isActive: isActive === 1, note },
    actorId: session?.user?.id,
    actorName: session?.user?.name ?? null,
  });

  const updated = db.select().from(promotionCodes).where(eq(promotionCodes.id, id)).get();
  return NextResponse.json(serializeCode(updated!));
}

export async function DELETE(_req: NextRequest, { params }: RouteParams) {
  const session = await auth();
  if (!(await hasPermission(session, "promotions"))) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const { id } = await params;

  const code = db.select().from(promotionCodes).where(eq(promotionCodes.id, id)).get();

  if (!code) {
    return NextResponse.json({ error: "Código no encontrado" }, { status: 404 });
  }

  // Verificar que no tenga redenciones
  const redemptionsCount = db
    .select({ count: sql<number>`count(*)` })
    .from(promotionRedemptions)
    .where(eq(promotionRedemptions.codeId, id))
    .get()?.count ?? 0;

  if (redemptionsCount > 0) {
    return NextResponse.json(
      { error: "El código tiene redenciones registradas; desactívelo en su lugar" },
      { status: 400 }
    );
  }

  db.delete(promotionCodes).where(eq(promotionCodes.id, id)).run();

  logActivity(db, {
    entity: "promotions",
    action: "delete",
    entityId: id,
    label: `Código eliminado: ${code.code}`,
    actorId: session?.user?.id,
    actorName: session?.user?.name ?? null,
  });

  return NextResponse.json({ success: true });
}