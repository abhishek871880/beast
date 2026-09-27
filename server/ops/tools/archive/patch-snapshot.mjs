import fs from 'node:fs';
const p='C:\\Users\\MPEZ\\.beast-workspace\\chain\\server\\src\\grpc-server.js';
let s=fs.readFileSync(p,'utf8');
const marker="  const stop=url.pathname.match(/^\\/api\\/device\\/([^/]+)\\/camera\\/stop$/);";
const route="  const snap=url.pathname.match(/^\\/api\\/device\\/([^/]+)\\/camera\\/snapshot$/);\n  if(req.method==='GET'&&snap){const id=decodeURIComponent(snap[1]);if(!allowedDevice(sess,id))return json(res,403,{ok:false,error:'forbidden'});const f=cameraFrames.get(id);if(!f)return json(res,404,{ok:false,error:'no_frame'});res.writeHead(200,{'content-type':'image/jpeg','cache-control':'no-store'});return res.end(f.jpeg);}\n";
s=s.replace(marker,route+marker);
fs.writeFileSync(p,s);
console.log('snapshot route added');
