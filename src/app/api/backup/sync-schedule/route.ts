import { NextResponse } from "next/server";
import { spawn } from "child_process";
import { join } from "path";
import { auth } from "@/lib/auth";
import { db } from "@/db/index";
import { hasPermission } from "@/lib/authz";
import { isWindows } from "@/lib/backup-platform";
import { logActivity } from "@/lib/audit";
import { getBackupSettings } from "@/lib/backup-settings";

/**
 * Sincroniza la tarea programada de Windows (schtasks) con backup_settings:
 * crea/actualiza la tarea si enabled=1, la elimina si enabled=0.
 * Delega en scripts/backup/sync-schedule.ps1.
 */
export async function POST() {
  const session = await auth();
  if (!(await hasPermission(session, "backups"))) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }
  if (!isWindows()) {
    return NextResponse.json({ error: "Solo disponible en Windows" }, { status: 400 });
  }
  const settings = getBackupSettings(db);
  const action = settings.enabled ? "sync" : "remove";
  const script = join(process.cwd(), "scripts", "backup", "sync-schedule.ps1");
  const args = [
    "-NoProfile",
    "-ExecutionPolicy",
    "Bypass",
    "-File",
    script,
    "-Action",
    action,
    "-Frequency",
    settings.frequency,
    "-Hour",
    String(settings.hour),
    "-Minute",
    String(settings.minute),
  ];
  if (settings.frequency === "weekly" && settings.dayOfWeek != null) {
    args.push("-DayOfWeek", String(settings.dayOfWeek));
  }
  if (settings.frequency === "monthly" && settings.dayOfMonth != null) {
    args.push("-DayOfMonth", String(settings.dayOfMonth));
  }

  const result = await new Promise<{ code: number | null; out: string; err: string }>((res) => {
    const p = spawn("powershell.exe", args, { windowsHide: true });
    let out = "";
    let err = "";
    const timer = setTimeout(() => {
      try {
        p.kill();
      } catch {
        /* ya murió */
      }
    }, 30_000);
    p.stdout.on("data", (d) => {
      out += d;
    });
    p.stderr.on("data", (d) => {
      err += d;
    });
    p.on("error", (e) => {
      clearTimeout(timer);
      res({ code: -1, out, err: (err + " " + String(e)).trim() });
    });
    p.on("close", (c) => {
      clearTimeout(timer);
      res({ code: c, out, err });
    });
  });

  const ok = result.code === 0;
  if (ok) {
    logActivity(db, {
      entity: "backups",
      action: "update",
      entityId: "schedule",
      label:
        action === "sync"
          ? `Respaldo automático programado (${settings.frequency}, ${settings.hour}:${String(settings.minute).padStart(2, "0")})`
          : "Respaldo automático desprogramado",
      metadata: { action, frequency: settings.frequency, hour: settings.hour, minute: settings.minute },
      actorId: session?.user?.id ?? null,
      actorName: session?.user?.name ?? null,
    });
  }
  return NextResponse.json(
    { ok, out: result.out.slice(-2000).trim(), err: result.err.slice(-2000).trim() },
    { status: ok ? 200 : 500 },
  );
}
