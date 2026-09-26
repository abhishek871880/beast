$ErrorActionPreference='Stop'
$root='C:\Users\MPEZ\.beast-workspace\chain'
Set-Location $root
$git=Get-Command git -ErrorAction SilentlyContinue
if(-not $git){ Add-Content (Join-Path $root 'beast-backup.log') ((Get-Date -Format s)+' Git not installed; backup skipped'); exit 2 }
if(-not (Test-Path (Join-Path $root '.git'))){ Add-Content (Join-Path $root 'beast-backup.log') ((Get-Date -Format s)+' Git repository not initialized; backup skipped'); exit 3 }
& git add -- .
$pending = (& git status --porcelain)
if([string]::IsNullOrWhiteSpace(($pending -join "`n"))){ Add-Content (Join-Path $root 'beast-backup.log') ((Get-Date -Format s)+' No source changes'); exit 0 }
$stamp=Get-Date -Format 'yyyy-MM-dd HH:mm:ss'
& git commit -m "Beast auto-backup $stamp"
if($LASTEXITCODE -ne 0){ Add-Content (Join-Path $root 'beast-backup.log') ((Get-Date -Format s)+' Commit failed'); exit $LASTEXITCODE }
& git push origin main
if($LASTEXITCODE -ne 0){ Add-Content (Join-Path $root 'beast-backup.log') ((Get-Date -Format s)+' Push failed'); exit $LASTEXITCODE }
Add-Content (Join-Path $root 'beast-backup.log') ((Get-Date -Format s)+' Backup pushed successfully')
