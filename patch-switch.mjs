import fs from "node:fs";
const p="C:/Users/MPEZ/.beast-workspace/chain/admin/user.html";
let s=fs.readFileSync(p,"utf8");
const a="rtcWs.send(JSON.stringify({type:'switch_camera',facing:target}))";
const b="rtcWs.send(JSON.stringify({type:'switch_camera',facing:target,viewerSession:rtcViewerSession}))";
if(!s.includes(a))throw new Error("switch pattern not found");
fs.writeFileSync(p,s.replace(a,b),"utf8");
console.log("SWITCH_PATCH_OK");
