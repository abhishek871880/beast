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
if(-not $keeper){
  if(Test-Path (Join-Path $cfdir 'config.yml')){
    Log 'Starting named Cloudflare Tunnel from config.yml'
    Start-Process -FilePath $cloudflared -ArgumentList 'tunnel --config C:\Users\MPEZ\.cloudflared\config.yml run' -WorkingDirectory $root -WindowStyle Hidden -RedirectStandardOutput (Join-Path $root 'cloudflared-named.out.log') -RedirectStandardError (Join-Path $root 'cloudflared-named.err.log')
  } else {
    Log 'Starting temporary Quick Tunnel -> 127.0.0.1:8789'
    Start-Process -FilePath $cloudflared -ArgumentList 'tunnel --url http://127.0.0.1:8789' -WorkingDirectory $root -WindowStyle Hidden -RedirectStandardOutput (Join-Path $root 'cloudflared-quick.out.log') -RedirectStandardError (Join-Path $root 'cloudflared-quick.err.log')
  }
  Start-Sleep -Seconds 5
}
# Do not auto-create a new ngrok TCP tunnel here.
# A new ngrok tunnel gets a different public port and would make enrolled
# Android clients point at the wrong Beast Core instance.
if(Get-Process ngrok -ErrorAction SilentlyContinue){
  Log 'Existing ngrok gRPC tunnel detected; preserving canonical endpoint 0.tcp.in.ngrok.io:28682'
}else{
  Log 'No ngrok gRPC tunnel detected; canonical 28682 endpoint must be started/reserved before remote Android use'
}
Log 'Beast startup check complete'

