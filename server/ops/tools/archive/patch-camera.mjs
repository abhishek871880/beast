import fs from 'node:fs';
const p='C:\\Users\\MPEZ\\.beast-workspace\\chain\\server\\src\\grpc-server.js';
let s=fs.readFileSync(p,'utf8');
s=s.replace("import {loadState,persistState,DB_PATH} from './db.js';","import {loadState,persistState,DB_PATH} from './db.js';\nimport {CameraModule} from './camera-module.js';");
s=s.replace("const auditLog=tenantData.auditLog||[];","const auditLog=tenantData.auditLog||[];\nconst cameraModule=new CameraModule({sendCommand:()=>null,cameraFrames,devices,streams});");
s=s.replace("function sendCommand(deviceId,type,payload={}){\n  const s=streams.get(deviceId);if(!s)return null;const commandId=crypto.randomUUID();",
"function sendCommand(deviceId,type,payload={}){\n  const s=streams.get(deviceId);if(!s)return null;const commandId=crypto.randomUUID();");
s=s.replace("const cameraModule=new CameraModule({sendCommand:()=>null,cameraFrames,devices,streams});",
"let cameraModule;");
s=s.replace("function sendCommand(deviceId,type,payload={}){\n  const s=streams.get(deviceId);if(!s)return null;const commandId=crypto.randomUUID();",
"function sendCommand(deviceId,type,payload={}){\n  const s=streams.get(deviceId);if(!s)return null;const commandId=crypto.randomUUID();");
s=s.replace("  const sess=sessionFrom(req);if(url.pathname.startsWith('/api/')&&!sess)return json(res,401,{ok:false,error:'unauthorized'});",
"  const sess=sessionFrom(req);if(url.pathname.startsWith('/api/')&&!sess)return json(res,401,{ok:false,error:'unauthorized'});");
s=s.replace("  const cameraMatch=url.pathname.match(/^\\/api\\/camera\\/([^/]+)\\/live$/);",
"  const cameraMatch=url.pathname.match(/^\\/api\\/camera\\/([^/]+)\\/live$/);");
s=s.replace("  if(req.method==='GET'&&url.pathname.startsWith('/api/camera/')){",
"  if(req.method==='GET'&&url.pathname.startsWith('/api/camera/')){");
s=s.replace("    const f=cameraFrames.get(id),active=!!f&&(Date.now()-f.receivedAt<3000);return json(res,200,{active,lastFrameAt:f?.receivedAt||0,width:f?.width||0,height:f?.height||0});",
"    return json(res,200,cameraModule.info(id));");
s=s.replace("  const start=url.pathname.match(/^\\/api\\/device\\/([^/]+)\\/camera\\/start$/);",
"  const start=url.pathname.match(/^\\/api\\/device\\/([^/]+)\\/camera\\/start$/);");
s=s.replace("  if(req.method==='POST'&&start){const id=decodeURIComponent(start[1]);if(!allowedDevice(sess,id))return json(res,403,{ok:false,error:'forbidden'});const commandId=sendCommand(id,'CAMERA_REQUEST_START',{requestedAt:Date.now()});if(!commandId)return json(res,409,{ok:false,error:'device_not_connected'});return json(res,202,{ok:true,commandId,requires_user_confirmation:true});}",
"  if(req.method==='POST'&&start){const id=decodeURIComponent(start[1]);if(!allowedDevice(sess,id))return json(res,403,{ok:false,error:'forbidden'});const r=cameraModule.requestStart(id);return json(res,r.ok?202:409,r);}");
s=s.replace("  if(req.method==='POST'&&stop){const id=decodeURIComponent(stop[1]);if(!allowedDevice(sess,id))return json(res,403,{ok:false,error:'forbidden'});const commandId=sendCommand(id,'CAMERA_REQUEST_STOP',{requestedAt:Date.now()});if(!commandId)return json(res,409,{ok:false,error:'device_not_connected'});return json(res,202,{ok:true,commandId});}",
"  if(req.method==='POST'&&stop){const id=decodeURIComponent(stop[1]);if(!allowedDevice(sess,id))return json(res,403,{ok:false,error:'forbidden'});const r=cameraModule.requestStop(id);return json(res,r.ok?202:409,r);}");
s=s.replace("const grpcServer=new grpc.Server();","cameraModule=new CameraModule({sendCommand,cameraFrames,devices,streams});\nconst grpcServer=new grpc.Server();");
fs.writeFileSync(p,s);
console.log('server camera integration patched');
