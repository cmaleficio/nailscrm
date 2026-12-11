param(
  [string]$Root = (Resolve-Path (Join-Path $PSScriptRoot "..\..")).Path,
  [string]$Type = "scheduled"
)
$ErrorActionPreference = "Stop"
Set-Location $Root
npx tsx scripts/backup/backup-runner.ts --root $Root --type $Type
exit $LASTEXITCODE
