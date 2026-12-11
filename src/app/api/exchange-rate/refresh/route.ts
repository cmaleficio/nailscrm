import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { hasPermission } from "@/lib/authz";
import { refreshTodayRate } from "@/lib/bcv";
import { isValidCronSecret } from "@/lib/cron-secret";

export async function GET(request: Request) {
  const session = await auth();
  if (!(await hasPermission(session, "exchangeRates")) && !isValidCronSecret(request)) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }
  const result = await refreshTodayRate();
  // Sin fecha de valor legible en la página del BCV no se escribe nada: no es
  // un error del fetch (eso sería 502) sino un "no se puede verificar la tasa".
  if (result.stale) {
    return NextResponse.json({
      ...result,
      message:
        "La página del BCV no trae una fecha de valor legible; no se escribió ninguna fila.",
    });
  }
  if (result.rate === null) {
    return NextResponse.json(result, { status: 502 });
  }
  return NextResponse.json(result);
}
