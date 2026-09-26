const fs=require('fs');
const p=process.argv[2];
let lines=fs.readFileSync(p,'utf8').split(String.fromCharCode(10));
const i=lines.findIndex(x=>x.includes('private var enrolled=false'));
if(i<0) throw new Error('line missing');
lines.splice(i,1,'    private var enrolled=false','    private var pendingPermissionCommand:String?=null');
fs.writeFileSync(p,lines.join(String.fromCharCode(10)));
console.log('PENDING_FIXED');
