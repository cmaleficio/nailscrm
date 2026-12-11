import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/db/index";
import { hasPermission } from "@/lib/authz";
import { logActivity } from "@/lib/audit";
import { getBasePath } from "@/lib/backup-paths";
import { restoreFromBackup } from "../../../../../scripts/backup/lib/restore-core";
import { join } from "path";
import { existsSync } from "fs";

const FOLDER_RE = /^\d{4}-\d{2}-\d{2}_\d{2}-\d{2}-\d{2}$/;

/**
 * Restauración desde un respaldo. Requiere doble confirmación: el body debe
 * traer `confirm: "RESTAURAR"` (igual que el modal de la UI). Sobrescribe la
 * BD (vía backup online de SQLite hacia el dev.db vivo) y los uploads.
 */
export async function POST(req: NextRequest) {
  const session = await auth();
  if (!(await hasPermission(session, "backups"))) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }
  const body = await req.json().catch(() => null);
  const folder = body?.folder;
  const confirm = body?.confirm;
  if (typeof folder !== "string" || !FOLDER_RE.test(folder)) {
    return NextResponse.json({ error: "Carpeta de respaldo inválida" }, { status: 400 });
  }
  if (confirm !== "RESTAURAR") {
    return NextResponse.json(
      { error: 'Confirmación requerida: envía confirm = "RESTAURAR"' },
      { status: 400 },
    );
  }
  const full = join(getBasePath(), folder);
  if (!existsSync(join(full, "manifest.json"))) {
    return NextResponse.json({ error: "El respaldo no existe o no tiene manifest.json" }, { status: 404 });
  }
  try {
    const result = await restoreFromBackup({ repoRoot: process.cwd(), folder: full });
    logActivity(db, {
      entity: "backups",
      action: "restore",
      entityId: folder,
      label: `Restauración desde respaldo ${folder}`,
      metadata: { backupPath: result.manifest.backupPath, backupTimestamp: result.manifest.timestamp },
      actorId: session?.user?.id ?? null,
      actorName: session?.user?.name ?? null,
    });
    return NextResponse.json({ ok: true, restoredFrom: result.manifest.timestamp });
  } catch (err) {
    const error = String(err instanceof Error ? err.message : err).slice(0, 500);
    return NextResponse.json({ error: `La restauración falló: ${error}` }, { status: 500 });
  }
}
