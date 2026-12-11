import Database from "better-sqlite3";
import { join, dirname, basename } from "path";
import { mkdirSync, copyFileSync, existsSync } from "fs";

/**
 * Copia consistente de la base SQLite vía la API de backup online de SQLite
 * (`better-sqlite3` → `db.backup()`): el archivo resultante es una instantánea
 * consolidada, segura aunque la app esté escribiendo con WAL activo.
 * Los sidecars -wal/-shm se copian solo como evidencia adicional; la
 * restauración usa exclusivamente el .db consolidado.
 */
export async function backupDb(srcDb: string, outDir: string): Promise<string> {
  mkdirSync(outDir, { recursive: true });
  const db = new Database(srcDb, { readonly: true });
  const target = join(outDir, basename(srcDb));
  try {
    await db.backup(target);
  } finally {
    db.close();
  }
  const dir = dirname(srcDb);
  for (const suffix of ["-wal", "-shm"]) {
    const side = srcDb + suffix;
    if (existsSync(side)) copyFileSync(side, join(outDir, basename(srcDb) + suffix));
  }
  return target;
}
