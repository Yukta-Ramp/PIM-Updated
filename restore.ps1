# Point-in-time restore of the UnoPim database from C:\backups\unopim (made by backup.ps1 + the WAL archive).
#   .\restore.ps1 -To '2026-11-09 14:30'          restore into a side copy on 127.0.0.1:5433 to inspect; live is untouched
#   .\restore.ps1 -To '2026-11-09 14:30' -Live    replace the live database (asks first; the current data is saved to a .tgz)
#   .\restore.ps1 [-Live]                          no -To: everything in the archive (use when the live database is lost)
# -To is local time. Uploaded files are not rolled back: restore C:\backups\unopim\files\storage-*.tgz by hand if needed.
[CmdletBinding(SupportsShouldProcess, ConfirmImpact = 'High')]
param([datetime]$To, [switch]$Live)
$ErrorActionPreference = 'Stop'
$Root = 'C:\backups\unopim'
$Compose = 'C:\git\unopim'
$Pg = 'unopim-unopim-pgsql-1'
$stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
function Run { & $args[0] $args[1..($args.Count - 1)]; if ($LASTEXITCODE) { throw "$($args -join ' ') failed ($LASTEXITCODE)" } }

if ($To -gt (Get-Date)) { throw "-To $To is in the future" }
$latest = -not $To
if ($latest) { $To = (Get-Date).AddYears(100) }  # newest base backup, then replay the whole archive
# Newest base backup taken before the target (folder names are local yyyyMMdd-HHmm, the start time of the backup).
$base = Get-ChildItem "$Root\pg\base" -Directory | Where-Object { [datetime]::ParseExact($_.Name, 'yyyyMMdd-HHmm', $null) -lt $To } |
  Sort-Object Name -Descending | Select-Object -First 1
if (-not $base) { throw "No base backup older than $To. Oldest kept: $((Get-ChildItem "$Root\pg\base" -Directory | Sort-Object Name | Select-Object -First 1).Name)" }
$target = $To.ToString('yyyy-MM-dd HH:mm:sszzz')
"Restoring to $(if ($latest) { 'the end of the archive' } else { $target }) from base backup $($base.Name)"
$recovery = if ($latest) { '' } else { "recovery_target_time = '$target'\nrecovery_target_action = 'promote'\n" }

# Recovery only stops at a time once it sees a COMMIT after it, which a quiet database may not have written.
# txid_current() commits an empty transaction (changes no data); switching WAL then archives it. Skipped when live is down.
if (docker exec $Pg psql -U unopim -d unopim -Atc 'select txid_current()' -c 'select pg_switch_wal()' 2>$null) { Start-Sleep 5 }
elseif (-not $latest) { Write-Warning 'Live database is down: if nothing was written after -To, recovery fails; then run without -To.' }

# Unpacks the base backup into a volume and tells Postgres to replay the WAL archive up to the target, then open read-write.
function Prepare($volume) {
  Run docker run --rm -v "${volume}:/var/lib/postgresql/data" -v "${Root}\pg:/backup:ro" postgres:16-alpine sh -c "
    set -e; D=/var/lib/postgresql/data; find `$D -mindepth 1 -delete
    tar xzf /backup/base/$($base.Name)/base.tar.gz -C `$D; tar xzf /backup/base/$($base.Name)/pg_wal.tar.gz -C `$D/pg_wal
    printf `"restore_command = 'cp /backup/wal/%%f %%p'\n$recovery`" >> `$D/postgresql.auto.conf
    touch `$D/recovery.signal; chown -R postgres:postgres `$D; chmod 700 `$D"
}
function WaitOpen($container) {
  for ($i = 0; $i -lt 120; $i++) {
    if ((docker exec $container psql -U unopim -d unopim -Atc 'select pg_is_in_recovery()' 2>$null) -eq 'f') { return }
    if ((docker inspect -f '{{.State.Running}}' $container) -ne 'true') { docker logs --tail 15 $container; throw "Recovery failed, see log above" }
    Start-Sleep 2
  }
  throw 'Recovery did not finish in 4 minutes'
}
function Report($container) {
  docker logs $container 2>&1 | Select-String 'recovery stopping|last completed transaction' | Select-Object -Last 1 | ForEach-Object { "  $_" }
  "  products: $(docker exec $container psql -U unopim -d unopim -Atc 'select count(*) from products')"
}

if (-not $Live) {
  $vol = "unopim-restore-$stamp"; $name = 'unopim-restore'
  if (docker ps -aq -f "name=^$name$") { throw "A side copy '$name' already exists. Remove it first: docker rm -f $name; docker volume rm <its volume>" }
  Prepare $vol
  Run docker run -d --name $name -p 127.0.0.1:5433:5432 -v "${vol}:/var/lib/postgresql/data" -v "${Root}\pg:/backup:ro" postgres:16-alpine | Out-Null
  WaitOpen $name; Report $name
  "Side copy is up on 127.0.0.1:5433 (same user and password as live). Remove it when done:"
  "  docker rm -f $name; docker volume rm $vol"
  return
}

if (-not $PSCmdlet.ShouldProcess('live UnoPim database', "replace with its state at $target")) { return }
Push-Location $Compose
try {
  Run docker compose stop unopim unopim-queue unopim-scheduler unopim-pgsql
  # Never destroy the current data: keep it so this restore itself can be undone.
  Run docker run --rm -v unopim_unopim-pgsql-data:/src:ro -v "${Root}:/out" alpine tar czf "/out/pre-restore-$stamp.tgz" -C /src .
  "Current database saved to $Root\pre-restore-$stamp.tgz"
  Prepare 'unopim_unopim-pgsql-data'
  Run docker compose up -d unopim-pgsql
  WaitOpen $Pg; Report $Pg
  # The recovery settings are only read with recovery.signal present, but clear them so nobody trips over them later.
  Run docker exec $Pg psql -U unopim -d unopim -qc 'alter system reset restore_command' -c 'alter system reset recovery_target_time' -c 'alter system reset recovery_target_action'
  Run docker compose up -d unopim unopim-queue unopim-scheduler
} finally { Pop-Location }
# The search index still holds the pre-restore products.
Run docker exec unopim-unopim-1 php artisan unopim:product:index
Run docker exec unopim-unopim-1 php artisan unopim:category:index
"Restored. Restart the Clane PIM API (node server.mjs) so its cached catalogue reloads, then run backup.ps1 for a fresh base backup."
