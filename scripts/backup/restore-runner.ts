/**
 * Runner CLI de restauración. Exige confirmación explícita: --confirm RESTAURAR.
 *
 * Uso: npx tsx scripts/backup/restore-runner.ts --root <repoRoot> --folder <YYYY-MM-DD_HH-MM-SS> --confirm RESTAURAR
 */
import { resolve, join } from "path";
import { restoreFromBackup } from "./lib/restore-core";
import { getBasePath } from "../../src/lib/backup-paths";

function arg(name: string): string | undefined {
  const i = process.argv.indexOf("--" + name);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

async function main() {
  const repoRoot = resolve(arg("root") || process.cwd());
  const folderName = arg("folder");
  if (!folderName) {
    console.error("Uso: restore-runner.ts --root <repoRoot> --folder <YYYY-MM-DD_HH-MM-SS> --confirm RESTAURAR");
    process.exitCode = 1;
    return;
  }
  if (arg("confirm") !== "RESTAURAR") {
    console.error('Confirmación requerida: --confirm RESTAURAR');
    process.exitCode = 1;
    return;
  }
  try {
    const result = await restoreFromBackup({
      repoRoot,
      folder: join(getBasePath(), folderName),
    });
    console.log(`restore ok desde ${result.manifest.timestamp} (${folderName})`);
  } catch (err) {
    console.error("restore failed:", String(err instanceof Error ? err.message : err));
    process.exitCode = 1;
  }
}

main();
