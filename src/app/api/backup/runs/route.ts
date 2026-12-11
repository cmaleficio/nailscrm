import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db, schema } from "@/db/index";
import { desc } from "drizzle-orm";
import { hasPermission } from "@/lib/authz";

export async function GET() {
  const session = await auth();
  if (!(await hasPermission(session, "backups"))) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }
  const runs = db
    .select()
    .from(schema.backupRuns)
    .orderBy(desc(schema.backupRuns.startedAt))
    .limit(50)
    .all();
  return NextResponse.json({ runs });
}
