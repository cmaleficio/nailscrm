import Database from "better-sqlite3";
import { existsSync } from "fs";
import { join, resolve } from "path";
import { readManifest, type Manifest } from "../../../src/lib/backup-manifest";
import { getBasePath, isPathSafe } from "../../../src/lib/backup-paths";
import { restoreUploads } from "./files-restore";

export type RestoreCoreOptions = {
  repoRoot: string;
  /** Ruta completa (o relativa a la base de respaldos) de la carpeta del respaldo. */
  folder: string;
};

export type RestoreCoreResult = {
  manifest: Manifest;
};

/**
 * Restaura un respaldo sobre el repo actual:
 * - DB: abre el dev.db DEL RESPALDO en modo readonly y usa la API de backup
 *   online de SQLite para escribir DENTRO del dev.db vivo (`live.backup()`).
 *   Así no se pisa un archivo abierto por el servidor con copyFileSync: la
 *   escritura pasa por SQLite, respetando WAL y locks.
 * - Imágenes: reemplaza por completo public/uploads y private-uploads con lo
 *   que haya en el respaldo (rm + copy).
 * Exige manifest.json con status 'completed' y que la carpeta viva dentro de
 * la base de respaldos (sin path traversal).
 */
export async function restoreFromBackup(opts: RestoreCoreOptions): Promise<RestoreCoreResult> {
  const folder = resolve(opts.folder);
  if (!folder.startsWith(resolve(getBasePath()))) {
    throw new Error("La carpeta de respaldo no pertenece al directorio de respaldos");
  }
  if (!isPathSafe(folder)) {
    throw new Error("Ruta de restauración insegura");
  }
  const manifestPath = join(folder, "manifest.json");
  if (!existsSync(manifestPath)) {
    throw new Error("manifest.json no encontrado: la carpeta no es un respaldo válido");
  }
  const manifest = readManifest(manifestPath);
  if (manifest.status !== "completed") {
    throw new Error("El respaldo no está completo (manifest status != 'completed')");
  }
  const backupDbPath = join(folder, "db", "dev.db");
  if (!existsSync(backupDbPath)) {
    throw new Error("El respaldo no contiene la base de datos (db/dev.db)");
  }

  const source = new Database(backupDbPath, { readonly: true });
  try {
    await source.backup(join(opts.repoRoot, "dev.db"));
  } finally {
    source.close();
  }

  restoreUploads(
    join(folder, "public", "uploads"),
    join(folder, "private", "uploads"),
    join(opts.repoRoot, "public", "uploads"),
    join(opts.repoRoot, "private-uploads"),
  );

  return { manifest };
}
