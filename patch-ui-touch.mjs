import fs from "node:fs";
const p="C:/Users/MPEZ/.beast-workspace/chain/admin/user.html";
let s=fs.readFileSync(p,"utf8");
const a=".btn{border:0;border-radius:10px;padding:11px 14px;background:#2563eb;color:#fff;font-weight:700;cursor:pointer}";
const b=".btn{border:1px solid rgba(255,255,255,.06);border-radius:11px;padding:11px 14px;background:linear-gradient(180deg,#3478ff,#2563eb);color:#fff;font-weight:750;cursor:pointer;transition:transform .08s ease,filter .16s ease,box-shadow .16s ease,background .16s ease}.btn:hover{filter:brightness(1.06);box-shadow:0 4px 16px rgba(0,0,0,.22)}.btn:active{transform:translateY(1px) scale(.975);filter:brightness(.94);box-shadow:inset 0 2px 5px rgba(0,0,0,.3)}";
if(!s.includes(a))throw new Error("global button style not found");
fs.writeFileSync(p,s.replace(a,b),"utf8");
console.log("UI_TOUCH_PATCH_OK");
