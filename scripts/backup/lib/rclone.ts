import { spawn } from "child_process";

export type RcloneResult = { code: number | null; out: string; err: string };

function runRclone(args: string[], timeoutMs: number): Promise<RcloneResult> {
  return new Promise((res) => {
    const p = spawn("rclone", args, { windowsHide: true });
    let out = "";
    let err = "";
    const timer = setTimeout(() => {
      try {
        p.kill();
      } catch {
        /* ya murió */
      }
    }, timeoutMs);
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
}

/** Prueba de conectividad: `rclone lsd remote:folder` (timeout 60s). */
export function rcloneTest(remote: string, folder: string): Promise<RcloneResult> {
  return runRclone(["lsd", `${remote}:${folder}`], 60_000);
}

/** Copia recursiva a Drive: `rclone copy <src> <dest>` (timeout 5 min). */
export function rcloneCopy(src: string, dest: string): Promise<RcloneResult> {
  return runRclone(["copy", src, dest, "--transfers", "4"], 5 * 60_000);
}
