"use client";

import { useEffect, useState } from "react";

type BackupSettings = {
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
};

type BackupRun = {
  id: string;
  type: string;
  status: string;
  startedAt: number;
  finishedAt: number | null;
  backupPath: string | null;
  dbSizeBytes: number | null;
  driveUploaded: number | null;
  drivePath: string | null;
  error: string | null;
  durationMs: number | null;
};

const DOW_LABELS = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];

function fmtBytes(n: number | null | undefined) {
  if (!n && n !== 0) return "—";
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

function fmtTs(ts: number | null | undefined) {
  if (!ts) return "—";
  return new Date(ts * 1000).toLocaleString("es-VE", { dateStyle: "short", timeStyle: "short" });
}

function statusBadge(status: string) {
  if (status === "completed") return "bg-green-100 text-green-700";
  if (status === "completed_with_errors") return "bg-amber-100 text-amber-700";
  return "bg-red-100 text-red-700";
}

export function BackupRestoreSection() {
  const [settings, setSettings] = useState<BackupSettings | null>(null);
  const [runs, setRuns] = useState<BackupRun[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [restoreTarget, setRestoreTarget] = useState<BackupRun | null>(null);
  const [restoreConfirm, setRestoreConfirm] = useState("");

  async function loadAll() {
    try {
      const [s, r] = await Promise.all([
        fetch("/api/backup/settings").then((x) => x.json()),
        fetch("/api/backup/runs").then((x) => x.json()),
      ]);
      setSettings(s);
      setRuns(r.runs ?? []);
    } catch {
      setMsg({ kind: "err", text: "No se pudo cargar la configuración de respaldos." });
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function manualBackup() {
    setBusy("run");
    setMsg(null);
    try {
      const res = await fetch("/api/backup/run", { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Error desconocido");
      setMsg({
        kind: "ok",
        text: `Respaldo creado: ${data.run.folder} (${data.run.durationMs} ms)${data.run.driveError ? " — Drive falló: " + data.run.driveError : ""}${data.run.driveUploaded ? " — subido a Drive" : ""}`,
      });
      await loadAll();
    } catch (e) {
      setMsg({ kind: "err", text: String(e instanceof Error ? e.message : e) });
    } finally {
      setBusy(null);
    }
  }

  async function saveSettings() {
    if (!settings) return;
    setBusy("save");
    setMsg(null);
    try {
      const res = await fetch("/api/backup/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          enabled: settings.enabled === 1,
          frequency: settings.frequency,
          hour: settings.hour,
          minute: settings.minute,
          dayOfWeek: settings.dayOfWeek,
          dayOfMonth: settings.dayOfMonth,
          driveScope: settings.driveScope,
          rcloneRemote: settings.rcloneRemote ?? "",
          driveFolder: settings.driveFolder ?? "",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Error desconocido");
      setSettings(data);
      setMsg({ kind: "ok", text: "Configuración guardada." });
    } catch (e) {
      setMsg({ kind: "err", text: String(e instanceof Error ? e.message : e) });
    } finally {
      setBusy(null);
    }
  }

  async function action(kind: "test-drive" | "sync-schedule") {
    setBusy(kind);
    setMsg(null);
    try {
      const res = await fetch(`/api/backup/${kind}`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || data.err || "Error desconocido");
      if (kind === "test-drive") {
        setMsg({
          kind: data.ok ? "ok" : "err",
          text: data.ok ? `Drive OK: ${data.out}` : `rclone falló: ${data.err || data.out}`,
        });
      } else {
        setMsg({ kind: "ok", text: data.out || "Tarea programada sincronizada." });
      }
    } catch (e) {
      setMsg({ kind: "err", text: String(e instanceof Error ? e.message : e) });
    } finally {
      setBusy(null);
    }
  }

  async function doRestore() {
    if (!restoreTarget) return;
    setBusy("restore");
    setMsg(null);
    try {
      const res = await fetch("/api/backup/restore", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ folder: restoreTarget.backupPath?.split(/[\\/]/).pop(), confirm: restoreConfirm }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Error desconocido");
      setMsg({ kind: "ok", text: `Restauración completada desde ${data.restoredFrom}.` });
      setRestoreTarget(null);
      setRestoreConfirm("");
    } catch (e) {
      setMsg({ kind: "err", text: String(e instanceof Error ? e.message : e) });
    } finally {
      setBusy(null);
    }
  }

  if (!settings) {
    return (
      <div className="mt-8 rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-bold text-gray-900">Respaldar/restaurar</h2>
        <p className="mt-2 text-sm text-gray-500">Cargando…</p>
      </div>
    );
  }

  const lastRun = runs[0];

  return (
    <div className="mt-8 rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
      <h2 className="text-lg font-bold text-gray-900">Respaldar/restaurar</h2>
      {msg && (
        <p className={`mt-3 rounded-xl px-3 py-2 text-sm ${msg.kind === "ok" ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"}`}>
          {msg.text}
        </p>
      )}

      {/* Estado + manual */}
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button
          onClick={manualBackup}
          disabled={busy !== null}
          className="rounded-xl bg-pink-main px-4 py-2 text-sm font-medium text-white shadow-sm disabled:opacity-50"
        >
          {busy === "run" ? "Creando respaldo…" : "Crear respaldo ahora"}
        </button>
        <span className="text-sm text-gray-500">
          Último respaldo:{" "}
          {lastRun ? (
            <>
              <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${statusBadge(lastRun.status)}`}>
                {lastRun.status}
              </span>{" "}
              {fmtTs(lastRun.startedAt)} · {fmtBytes(lastRun.dbSizeBytes)}
            </>
          ) : (
            "nunca"
          )}
        </span>
      </div>

      {/* Configuración */}
      <div className="mt-6 border-t border-gray-100 pt-4">
        <h3 className="text-sm font-semibold text-gray-900">Respaldo automático</h3>
        <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={settings.enabled === 1}
              onChange={(e) => setSettings({ ...settings, enabled: e.target.checked ? 1 : 0 })}
            />
            Activado
          </label>
          <select
            value={settings.frequency}
            onChange={(e) => setSettings({ ...settings, frequency: e.target.value })}
            className="rounded-lg border border-gray-200 px-2 py-1"
          >
            <option value="daily">Diario</option>
            <option value="weekly">Semanal</option>
            <option value="monthly">Mensual</option>
          </select>
          <span>
            a las{" "}
            <input
              type="number"
              min={0}
              max={23}
              value={settings.hour}
              onChange={(e) => setSettings({ ...settings, hour: Number(e.target.value) })}
              className="w-14 rounded-lg border border-gray-200 px-2 py-1"
            />
            :
            <input
              type="number"
              min={0}
              max={59}
              value={settings.minute}
              onChange={(e) => setSettings({ ...settings, minute: Number(e.target.value) })}
              className="w-14 rounded-lg border border-gray-200 px-2 py-1"
            />
          </span>
          {settings.frequency === "weekly" && (
            <select
              value={settings.dayOfWeek ?? 1}
              onChange={(e) => setSettings({ ...settings, dayOfWeek: Number(e.target.value) })}
              className="rounded-lg border border-gray-200 px-2 py-1"
            >
              {DOW_LABELS.map((d, i) => (
                <option key={i} value={i}>
                  {d}
                </option>
              ))}
            </select>
          )}
          {settings.frequency === "monthly" && (
            <span>
              día{" "}
              <input
                type="number"
                min={1}
                max={31}
                value={settings.dayOfMonth ?? 1}
                onChange={(e) => setSettings({ ...settings, dayOfMonth: Number(e.target.value) })}
                className="w-14 rounded-lg border border-gray-200 px-2 py-1"
              />
            </span>
          )}
        </div>

        <h3 className="mt-4 text-sm font-semibold text-gray-900">Google Drive (rclone)</h3>
        <div className="mt-2 flex flex-wrap items-center gap-3 text-sm">
          <select
            value={settings.driveScope}
            onChange={(e) => setSettings({ ...settings, driveScope: e.target.value })}
            className="rounded-lg border border-gray-200 px-2 py-1"
          >
            <option value="db">Solo base de datos</option>
            <option value="dbImages">Base de datos + imágenes</option>
          </select>
          <input
            placeholder="remoto rclone (ej: gdrive)"
            value={settings.rcloneRemote ?? ""}
            onChange={(e) => setSettings({ ...settings, rcloneRemote: e.target.value })}
            className="w-44 rounded-lg border border-gray-200 px-2 py-1"
          />
          <input
            placeholder="carpeta en Drive (ej: Backups/Nails)"
            value={settings.driveFolder ?? ""}
            onChange={(e) => setSettings({ ...settings, driveFolder: e.target.value })}
            className="w-56 rounded-lg border border-gray-200 px-2 py-1"
          />
        </div>
        <p className="mt-2 text-xs text-gray-400">
          rclone debe estar instalado y el remoto configurado (`rclone config`). Si no, deja los
          campos vacíos: los respaldos quedan solo locales.
        </p>

        <div className="mt-3 flex flex-wrap gap-2">
          <button
            onClick={saveSettings}
            disabled={busy !== null}
            className="rounded-xl bg-pink-main px-4 py-2 text-sm font-medium text-white shadow-sm disabled:opacity-50"
          >
            {busy === "save" ? "Guardando…" : "Guardar configuración"}
          </button>
          <button
            onClick={() => action("test-drive")}
            disabled={busy !== null}
            className="rounded-xl border border-gray-200 px-4 py-2 text-sm shadow-sm disabled:opacity-50"
          >
            {busy === "test-drive" ? "Probando…" : "Probar Drive"}
          </button>
          <button
            onClick={() => action("sync-schedule")}
            disabled={busy !== null}
            className="rounded-xl border border-gray-200 px-4 py-2 text-sm shadow-sm disabled:opacity-50"
            title="Crea/actualiza la tarea de Windows según la configuración (o la elimina si está desactivado)"
          >
            {busy === "sync-schedule" ? "Sincronizando…" : settings.enabled === 1 ? "Aplicar programación (Windows)" : "Quitar programación (Windows)"}
          </button>
        </div>
      </div>

      {/* Historial */}
      <div className="mt-6 border-t border-gray-100 pt-4">
        <h3 className="text-sm font-semibold text-gray-900">Historial</h3>
        {runs.length === 0 ? (
          <p className="mt-2 text-sm text-gray-500">Aún no hay respaldos.</p>
        ) : (
          <div className="mt-2 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="text-xs uppercase text-gray-400">
                  <th className="py-1 pr-3">Fecha</th>
                  <th className="py-1 pr-3">Tipo</th>
                  <th className="py-1 pr-3">Estado</th>
                  <th className="py-1 pr-3">DB</th>
                  <th className="py-1 pr-3">Drive</th>
                  <th className="py-1 pr-3"></th>
                </tr>
              </thead>
              <tbody>
                {runs.map((r) => (
                  <tr key={r.id} className="border-t border-gray-100">
                    <td className="py-1.5 pr-3">{fmtTs(r.startedAt)}</td>
                    <td className="py-1.5 pr-3">{r.type === "manual" ? "Manual" : "Auto"}</td>
                    <td className="py-1.5 pr-3">
                      <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${statusBadge(r.status)}`}>
                        {r.status}
                      </span>
                      {r.error && <span className="ml-1 text-xs text-red-500" title={r.error}>⚠</span>}
                    </td>
                    <td className="py-1.5 pr-3">{fmtBytes(r.dbSizeBytes)}</td>
                    <td className="py-1.5 pr-3">{r.driveUploaded ? "✓" : "—"}</td>
                    <td className="py-1.5 pr-3">
                      <button
                        onClick={() => {
                          setRestoreTarget(r);
                          setRestoreConfirm("");
                        }}
                        disabled={busy !== null}
                        className="text-xs font-medium text-pink-main underline disabled:opacity-50"
                      >
                        Restaurar
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal de restauración */}
      {restoreTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-bold text-red-600">Restaurar respaldo</h3>
            <p className="mt-2 text-sm text-gray-600">
              Esto <strong>sobrescribe</strong> la base de datos y todas las imágenes del salón con
              el respaldo del <strong>{fmtTs(restoreTarget.startedAt)}</strong>. Todo lo hecho
              después de ese respaldo se perderá.
            </p>
            <p className="mt-2 text-sm text-gray-600">
              Escribe <strong>RESTAURAR</strong> para confirmar:
            </p>
            <input
              value={restoreConfirm}
              onChange={(e) => setRestoreConfirm(e.target.value)}
              className="mt-2 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              placeholder="RESTAURAR"
              autoFocus
            />
            <div className="mt-4 flex justify-end gap-2">
              <button
                onClick={() => setRestoreTarget(null)}
                className="rounded-xl border border-gray-200 px-4 py-2 text-sm"
              >
                Cancelar
              </button>
              <button
                onClick={doRestore}
                disabled={restoreConfirm !== "RESTAURAR" || busy !== null}
                className="rounded-xl bg-red-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
              >
                {busy === "restore" ? "Restaurando…" : "Restaurar"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
