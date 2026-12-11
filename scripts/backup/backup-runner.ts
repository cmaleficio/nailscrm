/**
 * Runner CLI de respaldo (lo invoca schtasks vía backup-windows.ps1, o a mano).
 * Lee la configuración del singleton backup_settings, ejecuta el respaldo con
 * runBackup() y registra la corrida en backup_runs + lastRun* de
 * backup_settings con SQL crudo (no depende de Drizzle/Next).
 *
 * Uso: npx tsx scripts/backup/backup-runner.ts [--root <repoRoot>] [--type manual|scheduled]
 */
import { resolve } from "path";
import Database from "better-sqlite3";
import { randomUUID } from "crypto";
import { runBackup } from "./lib/backup-core";

function arg(name: string): string | undefined {
  const i = process.argv.indexOf("--" + name);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

async function main() {
  const repoRoot = resolve(arg("root") || process.cwd());
  const type = (arg("type") === "manual" ? "manual" : "scheduled") as "manual" | "scheduled";
  const dbPath = resolve(repoRoot, "dev.db");
  const startedAt = Math.floor(Date.now() / 1000);

  let settings: {
    frequency: string;
    drive_scope: string;
    rclone_remote: string | null;
    drive_folder: string | null;
  } = { frequency: "daily", drive_scope: "db", rclone_remote: null, drive_folder: null };
  try {
    const pre = new Database(dbPath, { readonly: true });
    const row = pre
      .prepare(
        "SELECT frequency, drive_scope, rclone_remote, drive_folder FROM backup_settings WHERE key = 'default'",
      )
      .get() as typeof settings | undefined;
    pre.close();
    if (row) settings = row;
  } catch {
    /* sin settings usamos defaults */
  }

  const frequency = arg("frequency") || settings.frequency;
  const driveScope = arg("scope") || settings.drive_scope;
  const rcloneRemote = arg("remote") ?? settings.rclone_remote;
  const driveFolder = arg("drive-folder") ?? settings.drive_folder;

  try {
    const result = await runBackup({
      repoRoot,
      type,
      frequency,
      driveScope,
      rcloneRemote,
      driveFolder,
    });
    const status = result.driveError ? "completed_with_errors" : "completed";
    const finishedAt = Math.floor(Date.now() / 1000);
    const db = new Database(dbPath);
    try {
      db.prepare(
        `INSERT INTO backup_runs (id, type, frequency, drive_scope, status, started_at, finished_at,
          backup_path, db_size_bytes, public_size_bytes, private_size_bytes, drive_uploaded,
          drive_path, error, duration_ms)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      ).run(
        result.id,
        type,
        frequency,
        driveScope,
        status,
        startedAt,
        finishedAt,
        result.folder,
        result.dbSizeBytes,
        result.publicSizeBytes,
        result.privateSizeBytes,
        result.driveUploaded ? 1 : 0,
        result.drivePath,
        result.driveError,
        result.durationMs,
      );
      db.prepare(
        "UPDATE backup_settings SET last_run_at = ?, last_status = ?, last_run_id = ? WHERE key = 'default'",
      ).run(finishedAt, status, result.id);
    } finally {
      db.close();
    }
    console.log(`backup ok: ${result.folder}${result.drivePath ? " (Drive: " + result.drivePath + ")" : ""}`);
  } catch (err) {
    const error = String(err instanceof Error ? err.message : err).slice(0, 500);
    try {
      const db = new Database(dbPath);
      try {
        db.prepare(
          "INSERT INTO backup_runs (id, type, status, started_at, finished_at, error) VALUES (?,?,?,?,?,?)",
        ).run(randomUUID(), type, "failed", startedAt, Math.floor(Date.now() / 1000), error);
        db.prepare(
          "UPDATE backup_settings SET last_run_at = ?, last_status = 'failed' WHERE key = 'default'",
        ).run(Math.floor(Date.now() / 1000));
      } finally {
        db.close();
      }
    } catch {
      /* no se pudo registrar el fallo */
    }
    console.error("backup failed:", error);
    process.exitCode = 1;
  }
}

main();
