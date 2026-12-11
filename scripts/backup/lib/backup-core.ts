import { statSync, existsSync, writeFileSync, readdirSync } from "fs";
import { join } from "path";
import { randomUUID } from "crypto";
import {
  generateTimestamp,
  getBackupFolder,
  getBasePath,
  ensureDir,
  isPathSafe,
} from "../../../src/lib/backup-paths";
import { writeManifest, type Manifest } from "../../../src/lib/backup-manifest";
import { backupDb } from "./db-backup";
import { copyUploads } from "./files-copy";
import { rcloneCopy } from "./rclone";

export type BackupCoreOptions = {
  /** Raíz del repo (donde vive dev.db, public/uploads y private-uploads). */
  repoRoot: string;
  type: "manual" | "scheduled";
  frequency?: string | null;
  driveScope?: string | null; // 'db' | 'dbImages'
  rcloneRemote?: string | null;
  driveFolder?: string | null;
  triggeredBy?: string | null;
};

export type BackupCoreResult = {
  id: string;
  folder: string;
  timestamp: string;
  dbSizeBytes: number;
  publicSizeBytes: number;
  privateSizeBytes: number;
  driveUploaded: boolean;
  drivePath: string | null;
  driveError: string | null;
  durationMs: number;
};

function dirSize(dir: string): number {
  if (!existsSync(dir)) return 0;
  let total = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, entry.name);
    total += entry.isDirectory() ? dirSize(p) : statSync(p).size;
  }
  return total;
}

/**
 * Ejecuta un respaldo completo: carpeta {YYYY-MM-DD_HH-MM-SS} bajo la base de
 * respaldos con db/ (instantánea SQLite), public/uploads/, private/uploads/,
 * manifest.json; actualiza latest.json; y si hay remoto+carpeta de Drive
 * configurados sube por rclone solo db/ (scope 'db') o la carpeta completa
 * (scope 'dbImages'). No toca la BD: las filas de backup_runs las escribe el
 * llamador (API o CLI runner).
 */
export async function runBackup(opts: BackupCoreOptions): Promise<BackupCoreResult> {
  const startedAt = Date.now();
  const ts = generateTimestamp();
  const folder = getBackupFolder(ts);
  if (!isPathSafe(folder) || !folder.startsWith(getBasePath())) {
    throw new Error("Ruta de respaldo insegura");
  }
  ensureDir(folder);

  const dbTarget = await backupDb(join(opts.repoRoot, "dev.db"), join(folder, "db"));
  copyUploads(
    join(opts.repoRoot, "public", "uploads"),
    join(opts.repoRoot, "private-uploads"),
    folder,
  );

  const manifest: Manifest = {
    id: randomUUID(),
    timestamp: ts,
    type: opts.type,
    frequency: opts.frequency ?? null,
    driveScope: opts.driveScope ?? null,
    backupPath: folder,
    dbSizeBytes: statSync(dbTarget).size,
    publicSizeBytes: dirSize(join(folder, "public", "uploads")),
    privateSizeBytes: dirSize(join(folder, "private", "uploads")),
    status: "completed",
    triggeredBy: opts.triggeredBy ?? null,
  };

  let drivePath: string | null = null;
  let driveError: string | null = null;
  const remote = (opts.rcloneRemote || "").trim();
  const driveFolder = (opts.driveFolder || "").trim();
  if (remote && driveFolder) {
    const src = opts.driveScope === "dbImages" ? folder : join(folder, "db");
    const dest = `${remote}:${driveFolder}/${ts}`;
    const res = await rcloneCopy(src, dest);
    if (res.code === 0) {
      drivePath = dest;
      manifest.driveUploaded = 1;
      manifest.drivePath = dest;
    } else {
      driveError = (res.err || res.out || `rclone exit ${res.code}`).trim().slice(0, 500);
    }
  }

  manifest.durationMs = Date.now() - startedAt;
  writeManifest(join(folder, "manifest.json"), manifest);
  writeFileSync(
    join(getBasePath(), "latest.json"),
    JSON.stringify(
      { latest: ts, id: manifest.id, updatedAt: Math.floor(Date.now() / 1000) },
      null,
      2,
    ),
  );

  return {
    id: manifest.id,
    folder,
    timestamp: ts,
    dbSizeBytes: manifest.dbSizeBytes ?? 0,
    publicSizeBytes: manifest.publicSizeBytes ?? 0,
    privateSizeBytes: manifest.privateSizeBytes ?? 0,
    driveUploaded: drivePath != null,
    drivePath,
    driveError,
    durationMs: manifest.durationMs ?? 0,
  };
}
