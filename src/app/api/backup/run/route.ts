import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db, schema } from "@/db/index";
import { eq } from "drizzle-orm";
import { hasPermission } from "@/lib/authz";
import { logActivity } from "@/lib/audit";
import { getBackupSettings } from "@/lib/backup-settings";
import { runBackup } from "../../../../../scripts/backup/lib/backup-core";

/**
 * Respaldo manual. Ejecuta runBackup() en línea (la copia SQLite es online y
 * los uploads del salón son pequeños; no hace falta spawn para el MVP) y
 * registra la corrida en backup_runs + lastRun* + activity_logs.
 */
export async function POST() {
  const session = await auth();
  if (!(await hasPermission(session, "backups"))) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }
  const settings = getBackupSettings(db);
  const startedAt = Math.floor(Date.now() / 1000);
  const actorId = session?.user?.id ?? null;
  const actorName = session?.user?.name ?? null;
  try {
    const result = await runBackup({
      repoRoot: process.cwd(),
      type: "manual",
      frequency: "manual",
      driveScope: settings.driveScope,
      rcloneRemote: settings.rcloneRemote,
      driveFolder: settings.driveFolder,
      triggeredBy: actorId,
    });
    const status = result.driveError ? "completed_with_errors" : "completed";
    const finishedAt = Math.floor(Date.now() / 1000);
    db.insert(schema.backupRuns)
      .values({
        id: result.id,
        type: "manual",
        frequency: "manual",
        driveScope: settings.driveScope,
        status,
        startedAt,
        finishedAt,
        backupPath: result.folder,
        dbSizeBytes: result.dbSizeBytes,
        publicSizeBytes: result.publicSizeBytes,
        privateSizeBytes: result.privateSizeBytes,
        driveUploaded: result.driveUploaded ? 1 : 0,
        drivePath: result.drivePath,
        error: result.driveError,
        durationMs: result.durationMs,
        triggeredBy: actorId,
      })
      .run();
    db.update(schema.backupSettings)
      .set({ lastRunAt: finishedAt, lastStatus: status, lastRunId: result.id })
      .where(eq(schema.backupSettings.key, "default"))
      .run();
    logActivity(db, {
      entity: "backups",
      action: "backup",
      entityId: result.id,
      label: `Respaldo manual creado (${result.timestamp})`,
      metadata: {
        folder: result.folder,
        dbSizeBytes: result.dbSizeBytes,
        driveUploaded: result.driveUploaded,
        driveError: result.driveError,
        durationMs: result.durationMs,
      },
      actorId,
      actorName,
    });
    return NextResponse.json({
      ok: true,
      run: {
        id: result.id,
        folder: result.timestamp,
        status,
        driveUploaded: result.driveUploaded,
        driveError: result.driveError,
        durationMs: result.durationMs,
      },
    });
  } catch (err) {
    const error = String(err instanceof Error ? err.message : err).slice(0, 500);
    const id = crypto.randomUUID();
    db.insert(schema.backupRuns)
      .values({
        id,
        type: "manual",
        status: "failed",
        startedAt,
        finishedAt: Math.floor(Date.now() / 1000),
        error,
      })
      .run();
    logActivity(db, {
      entity: "backups",
      action: "backup",
      entityId: id,
      label: "Respaldo manual falló",
      metadata: { error },
      actorId,
      actorName,
    });
    return NextResponse.json({ error: `El respaldo falló: ${error}` }, { status: 500 });
  }
}
