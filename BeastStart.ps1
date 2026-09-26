$root='C:\Users\MPEZ\.beast-workspace\chain'
$server=Join-Path $root 'server'
$cloudflared=Join-Path $root 'cloudflared.exe'
$cfdir='C:\Users\MPEZ\.cloudflared'
$log=Join-Path $root 'beast-startup.log'
function Log($m){Add-Content -Path $log -Value ("{0} {1}" -f (Get-Date -Format s),$m)}
if(-not (Get-NetTCPConnection -LocalPort 8789 -State Listen -ErrorAction SilentlyContinue)){
  Log 'Starting Beast Core server'
  Start-Process -FilePath 'cmd.exe' -ArgumentList '/d /c "set ADMIN_PORT=8789&& set GRPC_ADDR=0.0.0.0:50053&& node src\grpc-server.js"' -WorkingDirectory $server -WindowStyle Hidden -RedirectStandardOutput (Join-Path $root 'beast-server.out.log') -RedirectStandardError (Join-Path $root 'beast-server.err.log')
  Start-Sleep -Seconds 3
}
# Keep exactly one Beast Cloudflare tunnel.
# Reuse the existing canonical tunnel so the Quick Tunnel URL stays stable.
$cf=Get-CimInstance Win32_Process -Filter "name='cloudflared.exe'" -ErrorAction SilentlyContinue
$keeper=$cf | Where-Object { $_.CommandLine -match 'tunnel --url http://127\.0\.0\.1:8789' -or $_.CommandLine -match 'tunnel --config .*config\.yml run' } | Select-Object -First 1
foreach($x in ($cf | Where-Object { -not $keeper -or $_.ProcessId -ne $keeper.ProcessId })){
  try { Stop-Process -Id $x.ProcessId -Force -ErrorAction Stop; Log ("Stopped stale cloudflared PID "+$x.ProcessId) } catch {}
}
