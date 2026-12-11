import { NextResponse } from "next/server";
import { getTodayRate } from "@/lib/bcv";

export async function GET() {
  // Se devuelve la `date` real de la fila: antes de la publicación diaria del
  // BCV la tasa vigente es la del día hábil anterior y la UI debe etiquetarla
  // como tal, no como "tasa de hoy".
  const result = await getTodayRate();
  return NextResponse.json(result);
}
