$ErrorActionPreference = 'Continue'
$root = 'C:\Users\MPEZ\.beast-workspace\chain'
$git = 'C:\PROGRA~1\Git\cmd\git.exe'
$log = Join-Path $root 'beast-backup.log'
Set-Location $root

function Write-BackupLog($message) {
    Add-Content -Path $log -Value ((Get-Date -Format 's') + ' ' + $message)
}

if (-not (Test-Path $git)) {
    Write-BackupLog 'Git executable missing; watcher stopped'
    exit 2
}

Write-BackupLog 'Live backup watcher started'
while ($true) {
    try {
        $changes = & $git status --porcelain 2>$null
        if ($changes) {
            Start-Sleep -Seconds 10
            & $git add -- .
            $pending = & $git status --porcelain 2>$null
            if ($pending) {
                $stamp = Get-Date -Format 'yyyy-MM-dd HH:mm:ss'
                & $git commit -m "Beast live backup $stamp" 2>&1 | Out-Null
                if ($LASTEXITCODE -eq 0) {
                    & $git push origin main 2>&1 | Out-Null
                    if ($LASTEXITCODE -eq 0) {
                        Write-BackupLog 'Live backup pushed successfully'
                    } else {
                        Write-BackupLog 'Live backup push failed; will retry'
                    }
                } else {
                    Write-BackupLog 'Live backup commit failed'
                }
            }
        }
    } catch {
        Write-BackupLog ('Watcher error: ' + $_.Exception.Message)
    }
    Start-Sleep -Seconds 30
}
