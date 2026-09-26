const fs=require('fs');
const p='C:\\Users\\MPEZ\\.beast-workspace\\chain\\android\\app\\src\\main\\java\\com\\beast\\agent\\MainActivity.kt';
let lines=fs.readFileSync(p,'utf8').split(/\\r?\\n/);
const i=lines.findIndex(x=>x.includes('private const val CAMERA_PERMISSION=1001'));
if(i<0) throw new Error('line not found');
lines.splice(i,1,'        private const val CAMERA_PERMISSION=1001','        private const val CAMERA_REMOTE_CONSENT="camera_remote_consent"');
fs.writeFileSync(p,lines.join('\\n'));
console.log('REPAIRED_LINES');
