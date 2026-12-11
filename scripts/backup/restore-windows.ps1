param(
  [string]$Root = (Resolve-Path (Join-Path $PSScriptRoot "..\..")).Path,
  [Parameter(Mandatory = $true)][string]$Folder,
  [Parameter(Mandatory = $true)][string]$Confirm
)
$ErrorActionPreference = "Stop"
Set-Location $Root
npx tsx scripts/backup/restore-runner.ts --root $Root --folder $Folder --confirm $Confirm
exit $LASTEXITCODE
