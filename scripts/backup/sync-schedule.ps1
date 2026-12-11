# Crea/actualiza o elimina la tarea programada de Windows (schtasks) que ejecuta
# el respaldo automático. Lo invoca POST /api/backup/sync-schedule; también puede
# correrse a mano.
#
# IMPORTANTE: el /TR NO lleva comillas incrustadas ni parámetros de Drive:
# schtasks solo acepta comillas escapadas (\") dentro de /TR y con ellas corta
# el comando. El runner (backup-runner.ts) lee scope/remoto/carpeta de
# backup_settings en cada corrida, así que no hace falta hornearlos en la tarea.
#
# Ejemplos:
#   .\sync-schedule.ps1 -Action sync -Frequency daily -Hour 21 -Minute 0
#   .\sync-schedule.ps1 -Action sync -Frequency weekly -DayOfWeek 1 -Hour 9 -Minute 30
#   .\sync-schedule.ps1 -Action sync -Frequency monthly -DayOfMonth 1 -Hour 22 -Minute 0
#   .\sync-schedule.ps1 -Action remove
param(
  [string]$Action = "sync",            # sync | remove
  [string]$TaskName = "StudioDreamNails-Backup",
  [string]$Frequency = "daily",        # daily | weekly | monthly
  [int]$Hour = 21,
  [int]$Minute = 0,
  [int]$DayOfWeek = 1,                 # 0=Domingo .. 6=Sábado
  [int]$DayOfMonth = 1,                # 1..31
  [string]$Scope = "",                 # (obsoleto, se ignora: el runner lee backup_settings)
  [string]$Remote = "",                # (obsoleto, se ignora)
  [string]$DriveFolder = ""            # (obsoleto, se ignora)
)
$ErrorActionPreference = "Stop"
$self = Join-Path $PSScriptRoot "backup-windows.ps1"
if ($self -match '\s') {
  throw "La ruta del proyecto contiene espacios y schtasks no permite comillas en /TR: mueve el repo o usa BACKUP_BASE_DIR."
}
$dow = @("SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT")[$DayOfWeek]
$time = "{0:D2}:{1:D2}" -f $Hour, $Minute
$tr = "powershell.exe -NoProfile -ExecutionPolicy Bypass -File $self -Type scheduled"

if ($Action -eq "remove") {
  schtasks /Delete /TN $TaskName /F 2>$null | Out-Null
  Write-Output "Tarea '$TaskName' eliminada."
  exit 0
}

switch ($Frequency) {
  "weekly"  { $sched = @("/SC", "WEEKLY", "/D", $dow) }
  "monthly" { $sched = @("/SC", "MONTHLY", "/D", "$DayOfMonth") }
  default   { $sched = @("/SC", "DAILY") }
}
$schtasksOut = schtasks /Create /F /TN $TaskName @sched /ST $time /TR $tr 2>&1
$code = $LASTEXITCODE
if ($code -ne 0) {
  $detail = ($schtasksOut | Out-String).Trim()
  if ($code -eq 5 -or $detail -match 'denegado|denied') {
    throw "schtasks devolvió 'Acceso denegado' (código $code). Windows o el antivirus bloqueó la creación de la tarea desde este proceso: prueba de nuevo, o ejecuta el servidor/terminal como administrador. Detalle: $detail"
  }
  throw "schtasks falló con código ${code}: $detail"
}
Write-Output "Tarea '$TaskName' creada/actualizada ($Frequency, $time)."
