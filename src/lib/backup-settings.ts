import { eq } from "drizzle-orm";
import type { AuditDb } from "@/lib/audit";
import { schema } from "@/db/index";

export const BACKUP_SETTINGS_KEY = "default";

export type BackupSettingsRow = {
  key: string;
  enabled: number;
  frequency: string;
  hour: number;
  minute: number;
  dayOfWeek: number | null;
  dayOfMonth: number | null;
  driveScope: string;
  rcloneRemote: string | null;
  driveFolder: string | null;
  lastRunAt: number | null;
  lastStatus: string | null;
  lastRunId: string | null;
  updatedAt: number;
  updatedBy: string | null;
  notifyOnFailure: number | null;
};

/** Lee el singleton backup_settings; si no existe devuelve los defaults del schema. */
export function getBackupSettings(dbc: AuditDb): BackupSettingsRow {
  const row = dbc
    .select()
    .from(schema.backupSettings)
    .where(eq(schema.backupSettings.key, BACKUP_SETTINGS_KEY))
    .get() as BackupSettingsRow | undefined;
  return (
    row ?? {
      key: BACKUP_SETTINGS_KEY,
      enabled: 0,
      frequency: "daily",
      hour: 21,
      minute: 0,
      dayOfWeek: null,
      dayOfMonth: null,
      driveScope: "db",
      rcloneRemote: "",
      driveFolder: "",
      lastRunAt: null,
      lastStatus: null,
      lastRunId: null,
      updatedAt: 0,
      updatedBy: null,
      notifyOnFailure: 0,
    }
  );
}
