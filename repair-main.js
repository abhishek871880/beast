const fs=require('fs');
const p='C:\\Users\\MPEZ\\.beast-workspace\\chain\\android\\app\\src\\main\\java\\com\\beast\\agent\\MainActivity.kt';
let s=fs.readFileSync(p,'utf8');
s=s.replace('1001\\\\n        private const val','1001\\n        private const val');
s=s.replace('private const val SERVER_PORT=16082','private const val SERVER_PORT=18654');
fs.writeFileSync(p,s);
console.log('REPAIRED_MAIN_ACTIVITY');
