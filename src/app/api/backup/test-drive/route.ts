import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/db/index";
import { hasPermission } from "@/lib/authz";
import { getBackupSettings } from "@/lib/backup-settings";
import { rcloneTest } from "../../../../../scripts/backup/lib/rclone";

/** Prueba de conectividad con el remoto de Drive configurado (rclone lsd). */
export async function POST() {
  const session = await auth();
  if (!(await hasPermission(session, "backups"))) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }
  const settings = getBackupSettings(db);
  const remote = (settings.rcloneRemote || "").trim();
  const driveFolder = (settings.driveFolder || "").trim();
  if (!remote || !driveFolder) {
    return NextResponse.json(
      { error: "Configura primero el remoto rclone y la carpeta de Drive" },
      { status: 400 },
    );
  }
  const res = await rcloneTest(remote, driveFolder);
  return NextResponse.json({
    ok: res.code === 0,
    code: res.code,
    out: res.out.slice(-2000),
    err: res.err.slice(-2000),
  });
}
