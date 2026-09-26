import fs from "node:fs";
const p="C:/Users/MPEZ/.beast-workspace/chain/BeastStart.ps1";
let s=fs.readFileSync(p,"utf8");
const a="Start-Process -FilePath 'C:\\Program Files\\nodejs\\node.exe' -ArgumentList 'src\\grpc-server.js' -WorkingDirectory $server -WindowStyle Hidden -RedirectStandardOutput (Join-Path $root 'beast-server.out.log') -RedirectStandardError (Join-Path $root 'beast-server.err.log')";
const b="Start-Process -FilePath 'cmd.exe' -ArgumentList '/d /c \\\"set ADMIN_PORT=8789&& set GRPC_ADDR=0.0.0.0:50053&& node src\\grpc-server.js\\\"' -WorkingDirectory $server -WindowStyle Hidden -RedirectStandardOutput (Join-Path $root 'beast-server.out.log') -RedirectStandardError (Join-Path $root 'beast-server.err.log')";
if(!s.includes(a))throw new Error("startup line not found");
fs.writeFileSync(p,s.replace(a,b),"utf8");
console.log("STARTUP_PATCH_OK");
