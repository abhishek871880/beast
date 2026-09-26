import fs from "node:fs";
const p="C:/Users/MPEZ/.beast-workspace/chain/patch-admin2.mjs";
let s=fs.readFileSync(p,"utf8");
s=s.split("\n").filter(x=>!x.includes("switch_camera',facing:target")).join("\n");
fs.writeFileSync(p,s,"utf8");
