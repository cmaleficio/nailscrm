import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db, schema } from "@/db/index";
import { hasPermission } from "@/lib/authz";
import { logActivity } from "@/lib/audit";
import { getBackupSettings, BACKUP_SETTINGS_KEY } from "@/lib/backup-settings";

const FREQUENCIES = ["daily", "weekly", "monthly"] as const;
const DRIVE_SCOPES = ["db", "dbImages"] as const;

export async function GET() {
  const session = await auth();
  if (!(await hasPermission(session, "backups"))) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }
  return NextResponse.json(getBackupSettings(db));
}

export async function PUT(req: NextRequest) {
  const session = await auth();
  if (!(await hasPermission(session, "backups"))) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Body inválido" }, { status: 400 });
  }

  const enabled = body.enabled === true || body.enabled === 1 ? 1 : 0;
  const frequency = String(body.frequency ?? "daily");
  if (!FREQUENCIES.includes(frequency as (typeof FREQUENCIES)[number])) {
    return NextResponse.json({ error: "Frecuencia inválida" }, { status: 400 });
  }
  const hour = Number(body.hour ?? 21);
  const minute = Number(body.minute ?? 0);
  if (!Number.isInteger(hour) || hour < 0 || hour > 23) {
    return NextResponse.json({ error: "Hora inválida (0-23)" }, { status: 400 });
  }
  if (!Number.isInteger(minute) || minute < 0 || minute > 59) {
    return NextResponse.json({ error: "Minuto inválido (0-59)" }, { status: 400 });
  }
  let dayOfWeek: number | null = null;
  if (body.dayOfWeek !== null && body.dayOfWeek !== undefined && body.dayOfWeek !== "") {
    dayOfWeek = Number(body.dayOfWeek);
    if (!Number.isInteger(dayOfWeek) || dayOfWeek < 0 || dayOfWeek > 6) {
      return NextResponse.json({ error: "Día de semana inválido (0-6)" }, { status: 400 });
    }
  }
  let dayOfMonth: number | null = null;
  if (body.dayOfMonth !== null && body.dayOfMonth !== undefined && body.dayOfMonth !== "") {
    dayOfMonth = Number(body.dayOfMonth);
    if (!Number.isInteger(dayOfMonth) || dayOfMonth < 1 || dayOfMonth > 31) {
      return NextResponse.json({ error: "Día de mes inválido (1-31)" }, { status: 400 });
    }
  }
  if (frequency === "weekly" && dayOfWeek == null) {
    return NextResponse.json({ error: "Semanal requiere día de semana" }, { status: 400 });
  }
  if (frequency === "monthly" && dayOfMonth == null) {
    return NextResponse.json({ error: "Mensual requiere día de mes" }, { status: 400 });
  }
  const driveScope = String(body.driveScope ?? "db");
  if (!DRIVE_SCOPES.includes(driveScope as (typeof DRIVE_SCOPES)[number])) {
    return NextResponse.json({ error: "driveScope inválido" }, { status: 400 });
  }
  const rcloneRemote = String(body.rcloneRemote ?? "").trim().slice(0, 100);
  const driveFolder = String(body.driveFolder ?? "").trim().slice(0, 200);

  const now = Math.floor(Date.now() / 1000);
  const actorId = session?.user?.id ?? null;
  const values = {
    enabled,
    frequency,
    hour,
    minute,
    dayOfWeek,
    dayOfMonth,
    driveScope,
    rcloneRemote,
    driveFolder,
  };
  db.insert(schema.backupSettings)
    .values({ key: BACKUP_SETTINGS_KEY, ...values, updatedAt: now, updatedBy: actorId })
    .onConflictDoUpdate({
      target: schema.backupSettings.key,
      set: { ...values, updatedAt: now, updatedBy: actorId },
    })
    .run();
  logActivity(db, {
    entity: "backups",
    action: "update",
    entityId: BACKUP_SETTINGS_KEY,
    label: "Configuración de respaldos actualizada",
    metadata: values as unknown as Record<string, unknown>,
    actorId,
    actorName: session?.user?.name ?? null,
  });
  return NextResponse.json(getBackupSettings(db));
}
