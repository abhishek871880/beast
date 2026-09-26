$ErrorActionPreference='Continue'
$root=(Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path
$server=Join-Path $root 'server'
$ops=Join-Path $server 'ops'
$cloudflared=Join-Path $ops 'tunnels\cloudflared\cloudflared.exe'
$log=Join-Path $ops 'logs\startup.log'
$serverOut=Join-Path $ops 'logs\server\beast-server.out.log'
$serverErr=Join-Path $ops 'logs\server\beast-server.err.log'
function Log($m){Add-Content -Path $log -Value ("{0} {1}" -f (Get-Date -Format s),$m)}
if(-not (Get-NetTCPConnection -LocalPort 8789 -State Listen -ErrorAction SilentlyContinue)){
  Log 'Starting Beast Core server on 8789/50053'
  Start-Process -FilePath 'cmd.exe' -ArgumentList '/d /c "set ADMIN_PORT=8789&& set GRPC_ADDR=0.0.0.0:50053&& node src\grpc-server.js"' -WorkingDirectory $server -WindowStyle Hidden -RedirectStandardOutput $serverOut -RedirectStandardError $serverErr
  Start-Sleep -Seconds 4
}
# Beast uses exactly one public panel tunnel: ngrok HTTP -> 8789.
# Cloudflare Quick Tunnels are intentionally disabled to prevent URL/panel confusion.
Get-CimInstance Win32_Process -ErrorAction SilentlyContinue | Where-Object {$_.Name -eq 'cloudflared.exe'} | ForEach-Object {try{Stop-Process -Id $_.ProcessId -Force}catch{}}
if(Get-Process ngrok -ErrorAction SilentlyContinue){Log 'Existing ngrok tunnel(s) preserved; no duplicate panel tunnel created'}else{Log 'No ngrok process detected; start the canonical ngrok endpoints before remote use'}
Log 'Beast startup check complete'
