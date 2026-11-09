# Daily base backup of the UnoPim database plus a copy of the uploaded files. Together with the WAL archive
# (C:\git\unopim\compose.override.yaml) this gives point-in-time restore to any minute in the last $Keep days.
# Run: powershell -File C:\git\clane-pim\backup.ps1   (registered as the scheduled task "Clane PIM backup")
# shortcut: backups sit on the same C: disk as the database, so a lost disk loses both; copy C:\backups off the machine (Blob) before real use.
$ErrorActionPreference = 'Stop'
$Root = 'C:\backups\unopim'
$Keep = 7
$stamp = Get-Date -Format 'yyyyMMdd-HHmm'

# Base backup (tar + gzip); the WAL archive carries every change made after it.
docker exec unopim-unopim-pgsql-1 pg_basebackup -U unopim -D "/backup/base/$stamp" -Ft -z -X stream --checkpoint=fast
if ($LASTEXITCODE) { throw "pg_basebackup failed ($LASTEXITCODE)" }

# Uploaded images and files: no point-in-time for these, a daily copy.
New-Item -ItemType Directory -Force "$Root\files" | Out-Null
docker run --rm -v unopim_unopim-storage:/src:ro -v "${Root}\files:/out" alpine tar czf "/out/storage-$stamp.tgz" -C /src .
if ($LASTEXITCODE) { throw "file copy failed ($LASTEXITCODE)" }

# Retention: keep the newest $Keep base backups, and only the WAL the oldest kept one still needs.
$bases = Get-ChildItem "$Root\pg\base" -Directory | Sort-Object Name -Descending
$bases | Select-Object -Skip $Keep | Remove-Item -Recurse -Force
Get-ChildItem "$Root\files" -Filter 'storage-*.tgz' | Sort-Object Name -Descending | Select-Object -Skip $Keep | Remove-Item -Force
$oldest = Get-ChildItem "$Root\pg\base" -Directory | Sort-Object Name | Select-Object -First 1
$label = Get-ChildItem "$Root\pg\wal" -Filter '*.backup' | Where-Object LastWriteTime -le $oldest.LastWriteTime.AddMinutes(5) | Sort-Object Name -Descending | Select-Object -First 1
if ($label) { docker exec unopim-unopim-pgsql-1 pg_archivecleanup /backup/wal $label.Name }

"Backup $stamp done. Base backups: $((Get-ChildItem "$Root\pg\base" -Directory).Count), WAL files: $((Get-ChildItem "$Root\pg\wal").Count)"
