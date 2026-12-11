import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db, schema } from "@/db/index";
import { eq, and, gte, lte, inArray, isNull, isNotNull, sql } from "drizzle-orm";
import { buildQuote } from "@/lib/promotions/quote";
import type { QuoteRequest } from "@/lib/promotions/types";

const { services, promotions, promotionServices } = schema;

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    const body = await req.json();

    const { serviceIds, startTime, promoCode, rewardId } = body as QuoteRequest;

    // Validaciones básicas
    if (!serviceIds || !Array.isArray(serviceIds) || serviceIds.length === 0) {
      return NextResponse.json({ error: "serviceIds requerido" }, { status: 400 });
    }
    if (!startTime || typeof startTime !== "number") {
      return NextResponse.json({ error: "startTime requerido" }, { status: 400 });
    }

    // Verificar que los servicios existen y no son grupales
    const svcRows = await db
      .select()
      .from(services)
      .where(and(inArray(services.id, serviceIds), eq(services.isGroup, 0)));

    if (svcRows.length !== serviceIds.length) {
      return NextResponse.json({ error: "Uno o más servicios no existen o son grupales" }, { status: 400 });
    }

    // Si hay promoCode, verificar que el cliente esté autenticado
    let clientId = session?.user?.id ?? null;
    if (promoCode && !clientId) {
      return NextResponse.json({ error: "Debes iniciar sesión para usar un código promocional" }, { status: 401 });
    }

    // Si hay rewardId, verificar que pertenezca al cliente
    if (rewardId && !clientId) {
      return NextResponse.json({ error: "Debes iniciar sesión para usar una recompensa" }, { status: 401 });
    }

    // Construir la cotización
    const quote = await buildQuote(db, {
      serviceIds: svcRows.map((s) => s.id),
      startTime,
      promoCode: promoCode || undefined,
      rewardId: rewardId || undefined,
      clientId: clientId || undefined,
    });

    return NextResponse.json(quote);
  } catch (e) {
    console.error("Error checking promotions:", e);
    return NextResponse.json({ error: "Error al verificar promociones" }, { status: 500 });
  }
}