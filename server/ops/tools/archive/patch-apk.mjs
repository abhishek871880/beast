import fs from 'node:fs';
const p='C:\\Users\\MPEZ\\.beast-workspace\\chain\\server\\src\\grpc-server.js';
let s=fs.readFileSync(p,'utf8');
const marker="  const sess=sessionFrom(req);if(url.pathname.startsWith('/api/')&&!sess)return json(res,401,{ok:false,error:'unauthorized'});";
const route="  if(req.method==='GET'&&url.pathname==='/api/debug-apk'){const s=sessionFrom(req);if(!s||s.role!=='platform_admin')return json(res,403,{ok:false,error:'forbidden'});const file=ROOT+'\\\\android\\\\app\\\\build\\\\outputs\\\\apk\\\\debug\\\\app-debug.apk';if(!fs.existsSync(file))return json(res,404,{ok:false,error:'apk_not_found'});res.writeHead(200,{'content-type':'application/vnd.android.package-archive','content-disposition':'attachment; filename=beast-camera-debug.apk','cache-control':'no-store'});return fs.createReadStream(file).pipe(res);}\n";
s=s.replace(marker,route+marker);
fs.writeFileSync(p,s);
console.log('apk route added');
