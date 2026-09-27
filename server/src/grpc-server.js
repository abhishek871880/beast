import grpc from '@grpc/grpc-js';
import protoLoader from '@grpc/proto-loader';
import crypto from 'node:crypto';
import http from 'node:http';
import fs from 'node:fs';
import {WebSocketServer,WebSocket} from 'ws';
import QRCode from 'qrcode';
import {loadState,persistState,DB_PATH,MEDIA_DIR,saveMediaAsset,listMediaAssets} from './db.js';
import {CameraModule} from './camera-module.js';

const ROOT='C:\\Users\\MPEZ\\.beast-workspace\\chain';
const PROTO=ROOT+'\\server\\proto\\beast.proto';
const ADMIN=ROOT+'\\admin\\index.html';
const TENANT_DATA=ROOT+'\\server\\src\\tenant-data.json';
const def=protoLoader.loadSync(PROTO,{keepCase:false,longs:String,enums:String,defaults:true,oneofs:true});
const pkg=grpc.loadPackageDefinition(def).beast.v1;

const tenantData=JSON.parse(fs.readFileSync(TENANT_DATA,'utf8'));
const devices=new Map((tenantData.devices||[]).map(d=>[d.deviceId,d])),streams=new Map(),streamMeta=new Map(),tokens=new Map(),cameraFrames=new Map(),sessions=new Map(),cameraSockets=new Map(),cameraViewerSessions=new Map(),cameraLifecycle=new Map();
const STREAM_LIVENESS_GRACE_MS=15000;
const CAMERA_IDLE_TIMEOUT_MS=60000;
const cameraIdleTimers=new Map();
function clearCameraIdleTimer(id){const t=cameraIdleTimers.get(id);if(t){clearTimeout(t);cameraIdleTimers.delete(id)}}
function armCameraIdleTimer(id,reason="activity"){
  clearCameraIdleTimer(id);
  const life=cameraLifecycle.get(id);
  if(!life||!["preparing","active"].includes(life.state))return;
  const generation=life.generation;
  cameraIdleTimers.set(id,setTimeout(()=>{
    cameraIdleTimers.delete(id);
    const current=cameraLifecycle.get(id);
    if(!current||current.generation!==generation||!["preparing","active"].includes(current.state))return;
    console.log("CAMERA_IDLE_TIMEOUT",id,JSON.stringify({generation,reason,at:Date.now()}));
    if(!streams.has(id)){
      console.warn("CAMERA_IDLE_WAITING_FOR_STREAM",id);
      armCameraIdleTimer(id,"retry_no_stream");
      return;
    }
    cameraLifecycle.set(id,{state:"stopping",generation:generation+1,updatedAt:Date.now()});
    const r=cameraModule?.requestStop(id);
    if(!r.ok){
      cameraLifecycle.set(id,{state:current.state,generation:generation,updatedAt:Date.now()});
      console.warn("CAMERA_IDLE_STOP_FAILED",id,r.error||"unknown");
      armCameraIdleTimer(id,"retry_stop_failed");
    }
  },CAMERA_IDLE_TIMEOUT_MS));
}
function cameraActivity(id,reason){
  const life=cameraLifecycle.get(id);
  if(life&&["preparing","active"].includes(life.state))armCameraIdleTimer(id,reason);
}
function streamOnline(id){const s=streams.get(id);if(s)return true;const meta=streamMeta.get(id);return !!meta&&meta.disconnectedAt>0&&(Date.now()-meta.disconnectedAt)<STREAM_LIVENESS_GRACE_MS}
function streamStatus(id){const meta=streamMeta.get(id);return {online:streamOnline(id),connected:!!streams.get(id),lastConnectedAt:meta?.connectedAt||0,lastDisconnectedAt:meta?.disconnectedAt||0,lastDisconnectReason:meta?.disconnectReason||null}}

for(const d of devices.values())d.cameraWebRtcActive=false;
const clients=new Map(tenantData.clients.map(c=>[c.clientId,c]));
const users=new Map(tenantData.users.map(u=>[u.userId,u]));
const enrollmentCodes=new Map(tenantData.enrollmentCodes||[]);
const auditLog=tenantData.auditLog||[];
let cameraModule;
function saveTenantData(){fs.writeFileSync(TENANT_DATA,JSON.stringify({clients:[...clients.values()],users:[...users.values()],devices:[...devices.values()],enrollmentCodes:[...enrollmentCodes.entries()],auditLog:auditLog.slice(-5000)},null,2));}
function audit(action,details={}){auditLog.push({id:crypto.randomUUID(),at:new Date().toISOString(),action,...details});saveTenantData();}

function verifyUser(username,password){
  const u=[...users.values()].find(x=>x.username===username);
  if(!u||typeof password!=='string'||password.length>256)return null;
  const actual=crypto.scryptSync(password,Buffer.from(u.salt,'base64'),64);
  const expected=Buffer.from(u.hash,'base64');
  return crypto.timingSafeEqual(actual,expected)?u:null;
}
function sessionFrom(req){const raw=req.headers.cookie||'';const m=raw.match(/(?:^|; )beast_session=([^;]+)/);return m?sessions.get(m[1]):null;}
function secureReq(req){return req.headers['x-forwarded-proto']==='https'||String(req.headers['cf-visitor']||'').includes('https');}
function setSession(res,req,u){
  const id=crypto.randomBytes(32).toString('base64url');
  sessions.set(id,{userId:u.userId,clientId:u.clientId,role:u.role,createdAt:Date.now()});
  res.setHeader('Set-Cookie',`beast_session=${id}; Path=/; HttpOnly; SameSite=Strict; Max-Age=43200${secureReq(req)?'; Secure':''}`);
}
function clearSession(res){res.setHeader('Set-Cookie','beast_session=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0');}
function json(res,status,body){res.writeHead(status,{'content-type':'application/json; charset=utf-8','cache-control':'no-store'});res.end(JSON.stringify(body));}
function securityHeaders(res){
  res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('X-Frame-Options','DENY');
  res.setHeader('Referrer-Policy','no-referrer');res.setHeader('Permissions-Policy','camera=(),microphone=(),geolocation=()');
  res.setHeader('Cache-Control','no-store');
  res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'");
}
function enroll(call,cb){
  const r=call.request,id=r.deviceId||crypto.randomUUID(),old=devices.get(id);
  let clientId=old?.clientId||'';
  if(!clientId){
    const code=String(r.enrollmentCode||'').trim().toUpperCase();
    const inv=enrollmentCodes.get(code);
    if(!inv||inv.expiresAt<Date.now()||inv.used||!clients.has(inv.clientId)){cb(null,{ok:false,error:'invalid_or_expired_enrollment_code'});return;}
    clientId=inv.clientId;inv.used=true;inv.deviceId=id;inv.usedAt=new Date().toISOString();audit('device_enrolled',{deviceId:id,clientId,method:'enrollment_code'});
  }
  const d={deviceId:id,name:r.name||'Android Device',agentVersion:r.agentVersion||'',modules:r.modules||[],lastSeenMs:Date.now(),clientId,createdAt:old?.createdAt||new Date().toISOString(),cameraPermissionGranted:old?.cameraPermissionGranted===true,lastCameraPermissionCheckAt:old?.lastCameraPermissionCheckAt||0};
  const token=crypto.randomBytes(32).toString('hex');devices.set(id,d);tokens.set(id,token);saveTenantData();
  cb(null,{ok:true,deviceToken:token,device:d});
}
function heartbeat(call,cb){
  const r=call.request,d=devices.get(r.deviceId);
  if(d){d.agentVersion=r.agentVersion;d.modules=r.modules;d.lastSeenMs=Date.now();}
  cb(null,{ok:!!d,serverUnixMs:Date.now()});
}
function commandStream(call){
  let boundDeviceId=null;
  const connectedAt=Date.now();
  call.on('data',m=>{
    const id=m.deviceId;
    if(!boundDeviceId)boundDeviceId=id;
    const keys=Object.keys(m).filter(k=>k!=="deviceId");
    console.log("STREAM_DATA",id,keys);
    if(!devices.has(id))return;
    const previous=streams.get(id);
    if(previous&&previous!==call){console.warn("STREAM_REPLACED",JSON.stringify({deviceId:id,at:Date.now()}));try{previous.end()}catch{}}
    streams.set(id,call);
    streamMeta.set(id,{connectedAt,disconnectedAt:0,disconnectReason:null,peer:typeof call.getPeer==="function"?call.getPeer():null});
    const d=devices.get(id);
    d.lastSeenMs=Date.now();
    d.lastStreamConnectedAt=connectedAt;
    delete d.lastStreamDisconnectedAt;
    delete d.lastStreamDisconnectReason;

    if(m.commandResult){
      console.log("RESULT",id,m.commandResult.commandId,"ok="+m.commandResult.ok);
      if(!m.commandResult.ok) console.log("RESULT_ERROR",id,m.commandResult.commandId,m.commandResult.error||"unknown");
      if(m.commandResult.payloadJson?.length){
        try{
          const p=JSON.parse(Buffer.from(m.commandResult.payloadJson).toString("utf8"));
          if(p.camera==="webrtc"){d.cameraWebRtcActive=true;d.cameraWebRtc=p;saveTenantData();}
          if(p.module==="camera"&&typeof p.permission==="boolean"){
            d.cameraPermissionGranted=p.permission;
            d.lastCameraPermissionCheckAt=Date.now();
            saveTenantData();
          }
        }catch{}
      }
    }

    if(m.event){
      console.log("EVENT",id,m.event.type);
      if(m.event.type==="device.info"&&m.event.payloadJson?.length){
        try{
          const p=JSON.parse(Buffer.from(m.event.payloadJson).toString("utf8"));
          const previousPid=d.metadata?.servicePid;
          const processRecreated=previousPid!=null&&p.servicePid!=null&&String(previousPid)!==String(p.servicePid);
          d.metadata={...(d.metadata||{}),...p};
          d.lastSeenMs=Date.now();
          if(processRecreated){
            clearCameraIdleTimer(id);
            d.cameraWebRtcActive=false;
            delete d.cameraWebRtc;
            cameraViewerSessions.delete(id);
            const life=cameraLifecycle.get(id);
            cameraLifecycle.set(id,{state:"stopped",generation:(life?.generation||0)+1,updatedAt:Date.now()});
            console.log("CAMERA_PROCESS_RECREATED_RESET",id,JSON.stringify({previousPid,currentPid:p.servicePid}));
          }else if(cameraLifecycle.get(id)?.state==="active"){
            cameraActivity(id,"transport_reconnected");
          }
          saveTenantData();
        }catch{}
      }
      if(m.event.type==="camera.error"&&m.event.payloadJson?.length){
        try{
          const p=JSON.parse(Buffer.from(m.event.payloadJson).toString("utf8"));
          d.cameraError=p.message||"camera_error";
          d.cameraErrorAt=Date.now();
          d.lastSeenMs=Date.now();
          saveTenantData();
          console.log("CAMERA_ERROR",id,d.cameraError);
        }catch{}
      }
      if(m.event.type==="webrtc.signal"&&m.event.payloadJson?.length){
        try{
          const ws=cameraSockets.get(id);
          const signal=JSON.parse(Buffer.from(m.event.payloadJson).toString("utf8"));
          const viewerSession=cameraViewerSessions.get(id);
          if(viewerSession) signal.viewerSession=viewerSession;
          if(ws?.readyState===WebSocket.OPEN)ws.send(JSON.stringify({type:"signal",signal}));
          d.cameraWebRtcActive=true;
          d.lastSeenMs=Date.now();
          saveTenantData();
        }catch(e){console.error("WEBRTC_SIGNAL_FORWARD_ERROR",id,e?.message||e);}
      }
      if(m.event.type==="camera.webrtc.ready"&&m.event.payloadJson?.length){
        try{const p=JSON.parse(Buffer.from(m.event.payloadJson).toString("utf8"));const life=cameraLifecycle.get(id);if(life?.state!=="stopping"){cameraLifecycle.set(id,{state:"active",generation:life?.generation||0,updatedAt:Date.now()});armCameraIdleTimer(id,"camera_ready");d.cameraWebRtc=p;d.cameraWebRtcActive=true;d.lastSeenMs=Date.now();saveTenantData();const ws=cameraSockets.get(id);const viewerSession=cameraViewerSessions.get(id);if(ws?.readyState===WebSocket.OPEN)ws.send(JSON.stringify({type:"camera_ready",details:p,viewerSession}));}}catch{}
      }
      if(m.event.type==="camera.webrtc.camera_switched"&&m.event.payloadJson?.length){
        try{const p=JSON.parse(Buffer.from(m.event.payloadJson).toString("utf8"));d.cameraWebRtc={...(d.cameraWebRtc||{}),...p};d.cameraWebRtcActive=true;d.lastSeenMs=Date.now();saveTenantData();const ws=cameraSockets.get(id);const viewerSession=cameraViewerSessions.get(id);if(ws?.readyState===WebSocket.OPEN)ws.send(JSON.stringify({type:"camera_switched",facing:p.facing,viewerSession}));}catch{}
      }
      if(m.event.type==="camera.webrtc.media_state"&&m.event.payloadJson?.length){
        try{const p=JSON.parse(Buffer.from(m.event.payloadJson).toString("utf8"));d.cameraWebRtc={...(d.cameraWebRtc||{}),mediaEnabled:!!p.enabled};d.cameraWebRtcActive=true;d.lastSeenMs=Date.now();saveTenantData();const ws=cameraSockets.get(id);const viewerSession=cameraViewerSessions.get(id);if(ws?.readyState===WebSocket.OPEN)ws.send(JSON.stringify({type:"media_state_ack",enabled:!!p.enabled,viewerSession}));}catch{}
      }
      if(m.event.type==="camera.webrtc.stopped"){
        const life=cameraLifecycle.get(id);
        if(life?.state==="preparing"){
          console.log("CAMERA_STOP_STALE_IGNORED",id,life.generation);
        }else{
          cameraLifecycle.set(id,{state:"stopped",generation:life?.generation||0,updatedAt:Date.now()});
          clearCameraIdleTimer(id);
          d.cameraWebRtcActive=false;delete d.cameraWebRtc;cameraViewerSessions.delete(id);d.lastSeenMs=Date.now();saveTenantData();
          const ws=cameraSockets.get(id);if(ws?.readyState===WebSocket.OPEN)ws.send(JSON.stringify({type:"camera_stopped"}));
        }
      }
      if(m.event.type==="camera.permission"&&m.event.payloadJson?.length){
        try{
          const p=JSON.parse(Buffer.from(m.event.payloadJson).toString("utf8"));
          if(typeof p.permission==="boolean"){
            d.cameraPermissionGranted=p.permission;
            d.lastCameraPermissionCheckAt=Date.now();
            saveTenantData();
          }
        }catch{}
      }
    }

    if(keys.includes("cameraFrame")){
      try{
        const f=m.cameraFrame;
        console.log("FRAME_HANDLER_ENTER",id,!!f,f?Object.keys(f):[],f?.jpeg?.length||0);
        if(f&&f.jpeg){
          const jpeg=Buffer.from(f.jpeg);
          cameraFrames.set(id,{
            jpeg,
            width:Number(f.width),
            height:Number(f.height),
            unixMs:Number(f.unixMs),
            receivedAt:Date.now()
          });
          delete d.cameraError;
          delete d.cameraErrorAt;
          d.lastSeenMs=Date.now();
          saveTenantData();
          console.log("FRAME_RECEIVED",id,jpeg.length);
        }
      }catch(e){
        console.error("FRAME_HANDLER_ERROR",id,e?.stack||e);
      }
    }
  });

  const cleanup=(reason,error)=>{
    const id=boundDeviceId;
    const at=Date.now();
    const durationMs=at-connectedAt;
    const meta={connectedAt,disconnectedAt:at,disconnectReason:reason,peer:typeof call.getPeer==='function'?call.getPeer():null};
    if(id)streamMeta.set(id,meta);
    const d=id&&devices.get(id);
    if(d){
      d.lastStreamDisconnectedAt=at;
      d.lastStreamDisconnectReason=reason;
      // A transient gRPC transport disconnect is NOT a camera-session stop.
      // Keep the Android/WebRTC session and its 60s lease alive. When the
      // stream reconnects, device.info compares the service PID; only a real
      // Android service/process recreation invalidates the old WebRTC state.
      if(cameraLifecycle.get(id)?.state!=="stopping"){
        d.cameraTransportLostAt=at;
      }
      saveTenantData();
    }
    if(id&&streams.get(id)===call)streams.delete(id);
    console.log('STREAM_DISCONNECT',JSON.stringify({deviceId:id,reason,durationMs,error:error?{message:error.message,code:error.code,details:error.details}:null,at,peer:meta.peer}));
  };
  console.log('STREAM_OPEN',JSON.stringify({at:connectedAt,peer:typeof call.getPeer==='function'?call.getPeer():null}));
  call.on("end",()=>{cleanup('end');call.end();});
  call.on("error",e=>cleanup('error',e));
  call.on("close",()=>console.log('STREAM_CLOSE',JSON.stringify({deviceId:boundDeviceId,at:Date.now()})));
}
function sendCommand(deviceId,type,payload={}){
  const s=streams.get(deviceId);if(!s)return null;const commandId=crypto.randomUUID();
  s.write({command:{commandId,type,payloadJson:Buffer.from(JSON.stringify(payload))}});
  console.log('COMMAND_SENT',deviceId,type,commandId);return commandId;
}
async function readBody(req){let data='';for await(const c of req){data+=c;if(data.length>16384)throw Error('body_too_large');}return data;}
function allowedDevice(sess,id){const d=devices.get(id);return !!d&&(sess.role==='platform_admin'||d.clientId===sess.clientId);}
function saveCameraSnapshot(deviceId){
  const d=devices.get(deviceId),f=cameraFrames.get(deviceId);
  if(!d||!f)return null;
  const id=crypto.randomUUID(),dir=MEDIA_DIR+'\\images\\'+deviceId;
  fs.mkdirSync(dir,{recursive:true});
  const filename=id+'.jpg',relative='images\\'+deviceId+'\\'+filename,filePath=dir+'\\'+filename;
  fs.writeFileSync(filePath,f.jpeg);
  const sha256=crypto.createHash('sha256').update(f.jpeg).digest('hex');
  saveMediaAsset({id,clientId:d.clientId,deviceId,kind:'camera_snapshot',filePath:relative,mimeType:'image/jpeg',sizeBytes:f.jpeg.length,sha256,metadata:{width:f.width,height:f.height,unixMs:f.unixMs,source:'live_frame'}});
  audit('camera_snapshot_saved',{deviceId,clientId:d.clientId,mediaId:id});
  return {id,filePath:relative,sizeBytes:f.jpeg.length,createdAt:new Date().toISOString(),width:f.width,height:f.height};
}
function attachCameraWebSocket(server){
  const wss=new WebSocketServer({noServer:true});
  server.on("upgrade",(req,socket,head)=>{
    try{
      const u=new URL(req.url,"http://localhost");
      const m=u.pathname.match(/^\/ws\/camera\/([^/]+)$/);
      const sess=sessionFrom(req),id=m&&decodeURIComponent(m[1]);
      if(!m||!sess||!allowedDevice(sess,id)){socket.destroy();return;}
      wss.handleUpgrade(req,socket,head,ws=>{
        const previous=cameraSockets.get(id);
        if(previous&&previous!==ws){try{previous.close(4000,"replaced")}catch{}}
        cameraSockets.set(id,ws);
        const d=devices.get(id);
        ws.send(JSON.stringify({type:"ready",deviceId:id}));
        const life=cameraLifecycle.get(id);if(d?.cameraWebRtcActive&&d.cameraWebRtc&&life?.state==="active"){ws.send(JSON.stringify({type:"camera_ready",details:d.cameraWebRtc}));armCameraIdleTimer(id,"viewer_connected");}
        ws.on("message",raw=>{
          try{
            const msg=JSON.parse(raw.toString());
            if(["start","answer","ice","switch_camera","media_state"].includes(msg.type)){
              if(msg.type==="start"){
                const viewerSession=String(msg.viewerSession||crypto.randomUUID());
                cameraViewerSessions.set(id,viewerSession);
                msg.viewerSession=viewerSession;
              }else{
                const activeSession=cameraViewerSessions.get(id);
                if(!activeSession||msg.viewerSession!==activeSession){
                  ws.send(JSON.stringify({type:"error",error:"stale_viewer_session"}));return;
                }
              }
              cameraActivity(id,"viewer_"+msg.type);
              const sent=sendCommand(id,"WEBRTC_SIGNAL",msg);
              if(!sent)ws.send(JSON.stringify({type:"error",error:"device_not_connected"}));
            }else if(msg.type==="stop"){
              cameraViewerSessions.delete(id);
              sendCommand(id,"CAMERA_REQUEST_STOP",{requestedAt:Date.now()});
            }
          }catch(e){ws.send(JSON.stringify({type:"error",error:"invalid_signal"}));}
        });
        ws.on("close",()=>{
          if(cameraSockets.get(id)===ws){
            cameraSockets.delete(id);
            cameraViewerSessions.delete(id);
          }
          const d2=devices.get(id);if(d2){saveTenantData();}
        });
      });
    }catch{socket.destroy();}
  });
  return wss;
}
function adminServer(){return http.createServer(async(req,res)=>{
  securityHeaders(res);const url=new URL(req.url,'http://localhost');
  if(req.method==='GET'&&url.pathname==='/'){res.writeHead(200,{'content-type':'text/html; charset=utf-8'});return res.end(fs.readFileSync(ADMIN));}
  if(req.method==='GET'&&url.pathname==='/user.html'){res.writeHead(200,{'content-type':'text/html; charset=utf-8','cache-control':'no-store, no-cache, must-revalidate','pragma':'no-cache'});return res.end(fs.readFileSync(ROOT+'\\admin\\user.html'));}
  if(req.method==='POST'&&url.pathname==='/api/auth/login'){
    try{const b=JSON.parse(await readBody(req));const u=verifyUser(String(b.username||''),b.password);
      if(!u)return json(res,401,{ok:false,error:'invalid_credentials'});setSession(res,req,u);
      return json(res,200,{ok:true,user:{username:u.username,displayName:u.displayName,role:u.role,clientId:u.clientId},client:clients.get(u.clientId)||null});
    }catch{return json(res,400,{ok:false,error:'invalid_request'});}
  }
  if(req.method==='POST'&&url.pathname==='/api/auth/logout'){const s=sessionFrom(req);if(s){for(const [k,v] of sessions)if(v===s)sessions.delete(k);}clearSession(res);return json(res,200,{ok:true});}
  if(req.method==='GET'&&url.pathname==='/api/auth/session'){const s=sessionFrom(req);const u=s&&users.get(s.userId);return json(res,200,{authenticated:!!s,user:u?{username:u.username,displayName:u.displayName,role:u.role,clientId:u.clientId}:null,client:u?clients.get(u.clientId)||null:null});}
  if(req.method==='GET'&&url.pathname==='/api/debug-apk-info'){const s=sessionFrom(req);if(!s||s.role!=='platform_admin')return json(res,403,{ok:false,error:'forbidden'});const file=ROOT+'\\android\\app\\build\\outputs\\apk\\debug\\app-debug.apk';if(!fs.existsSync(file))return json(res,404,{ok:false,error:'apk_not_found'});const st=fs.statSync(file);return json(res,200,{ok:true,name:'Beast Client APK',filename:'beast-client-latest.apk',size:st.size,updatedAt:st.mtimeMs,download:'/api/debug-apk'});}
  if(req.method==='GET'&&url.pathname==='/api/debug-apk'){const s=sessionFrom(req);if(!s||s.role!=='platform_admin')return json(res,403,{ok:false,error:'forbidden'});const file=ROOT+'\\android\\app\\build\\outputs\\apk\\debug\\app-debug.apk';if(!fs.existsSync(file))return json(res,404,{ok:false,error:'apk_not_found'});res.writeHead(200,{'content-type':'application/vnd.android.package-archive','content-disposition':'attachment; filename=beast-client-latest.apk','cache-control':'no-store'});return fs.createReadStream(file).pipe(res);}
  const sess=sessionFrom(req);if(url.pathname.startsWith('/api/')&&!sess)return json(res,401,{ok:false,error:'unauthorized'});

  if(req.method==='GET'&&url.pathname==='/api/clients'){
    if(sess.role!=='platform_admin')return json(res,403,{ok:false,error:'forbidden'});
    return json(res,200,{clients:[...clients.values()].map(c=>({...c,deviceCount:[...devices.values()].filter(d=>d.clientId===c.clientId).length,userCount:[...users.values()].filter(u=>u.clientId===c.clientId).length}))});
  }
  if(req.method==='GET'&&url.pathname==='/api/audit'){
    if(sess.role!=='platform_admin')return json(res,403,{ok:false,error:'forbidden'});
    return json(res,200,{events:auditLog.slice(-500)});
  }
  if(req.method==='POST'&&url.pathname==='/api/enrollment-codes'){
    if(sess.role!=='platform_admin')return json(res,403,{ok:false,error:'forbidden'});
    try{const b=JSON.parse(await readBody(req));const clientId=String(b.clientId||'');if(!clients.has(clientId))return json(res,400,{ok:false,error:'client_not_found'});
      const code=crypto.randomBytes(4).toString('hex').toUpperCase();const inv={clientId,createdAt:Date.now(),expiresAt:Date.now()+Number(b.ttlMs||86400000),used:false};
      enrollmentCodes.set(code,inv);saveTenantData();audit('enrollment_code_created',{clientId,code});const qrDataUrl=await QRCode.toDataURL('BEAST1:'+code,{width:640,margin:2,errorCorrectionLevel:'M'});return json(res,201,{ok:true,code,clientId,expiresAt:inv.expiresAt,qrDataUrl});
    }catch{return json(res,400,{ok:false,error:'invalid_request'});}
  }
  if(req.method==='GET'&&url.pathname==='/api/enrollment-codes'){
    if(sess.role!=='platform_admin')return json(res,403,{ok:false,error:'forbidden'});
    return json(res,200,{codes:[...enrollmentCodes.entries()].map(([code,v])=>({code,...v,clientName:clients.get(v.clientId)?.name||'Unknown'}))});
  }
  if(req.method==='POST'&&url.pathname==='/api/clients'){
    if(sess.role!=='platform_admin')return json(res,403,{ok:false,error:'forbidden'});
    try{const b=JSON.parse(await readBody(req));const name=String(b.name||'').trim();
      if(!name||name.length>100)return json(res,400,{ok:false,error:'invalid_name'});
      const c={clientId:'client-'+crypto.randomBytes(6).toString('hex'),name,createdAt:new Date().toISOString()};
      clients.set(c.clientId,c);audit('client_created',{clientId:c.clientId,name:c.name});return json(res,201,{ok:true,client:c});
    }catch{return json(res,400,{ok:false,error:'invalid_request'});}
  }
  if(req.method==='GET'&&url.pathname==='/api/devices'){
    return json(res,200,{devices:[...devices.values()].filter(d=>d.clientId===sess.clientId).map(d=>({...d,...streamStatus(d.deviceId)}))});
  }
  if(req.method==='GET'&&url.pathname==='/api/all-devices'){
    if(sess.role!=='platform_admin')return json(res,403,{ok:false,error:'forbidden'});
    return json(res,200,{devices:[...devices.values()].map(d=>({...d,...streamStatus(d.deviceId),clientName:clients.get(d.clientId)?.name||'Unknown'}))});
  }
  const clientDevices=url.pathname.match(/^\/api\/clients\/([^/]+)\/devices$/);
  if(req.method==='GET'&&clientDevices){const cid=decodeURIComponent(clientDevices[1]);if(cid!==sess.clientId&&sess.role!=='platform_admin')return json(res,403,{ok:false,error:'forbidden'});return json(res,200,{devices:[...devices.values()].filter(d=>d.clientId===cid).map(d=>({...d,...streamStatus(d.deviceId)}))});}
  const usersMatch=url.pathname.match(/^\/api\/clients\/([^/]+)\/users$/);
  if(usersMatch){
    const cid=decodeURIComponent(usersMatch[1]);if(cid!==sess.clientId&&sess.role!=='platform_admin')return json(res,403,{ok:false,error:'forbidden'});
    if(req.method==='GET')return json(res,200,{users:[...users.values()].filter(u=>u.clientId===cid).map(u=>({userId:u.userId,username:u.username,displayName:u.displayName,role:u.role,clientId:u.clientId}))});
    if(req.method==='POST'){
      try{const b=JSON.parse(await readBody(req));const username=String(b.username||'').trim(),displayName=String(b.displayName||username).trim(),password=String(b.password||'');
        const role=['owner','admin','viewer'].includes(b.role)?b.role:'viewer';
        if(!username)return json(res,400,{ok:false,error:'username_required'});
        if(password.length<8)return json(res,400,{ok:false,error:'password_too_short'});
        if(password.length>256)return json(res,400,{ok:false,error:'password_too_long'});
        if([...users.values()].some(u=>u.username===username))return json(res,409,{ok:false,error:'username_exists'});
        const salt=crypto.randomBytes(16),hash=crypto.scryptSync(password,salt,64);
        const u={userId:'user-'+crypto.randomBytes(6).toString('hex'),username,displayName,role,clientId:cid,salt:salt.toString('base64'),hash:hash.toString('base64')};
        users.set(u.userId,u);audit('user_created',{userId:u.userId,username,role,clientId:cid});return json(res,201,{ok:true,user:{userId:u.userId,username,displayName,role,clientId:cid}});
      }catch{return json(res,400,{ok:false,error:'invalid_request'});}
    }
  }
  const assign=url.pathname.match(/^\/api\/device\/([^/]+)\/assign$/);
  if(req.method==='POST'&&assign){
    if(sess.role!=='platform_admin')return json(res,403,{ok:false,error:'forbidden'});
    const id=decodeURIComponent(assign[1]),d=devices.get(id);if(!d)return json(res,404,{ok:false,error:'device_not_found'});
    try{const b=JSON.parse(await readBody(req));if(!clients.has(b.clientId))return json(res,400,{ok:false,error:'client_not_found'});const previousClient=d.clientId;d.clientId=b.clientId;audit('device_assigned',{deviceId:id,fromClientId:previousClient,toClientId:b.clientId});return json(res,200,{ok:true,device:d});}catch{return json(res,400,{ok:false,error:'invalid_request'});}
  }
  const deviceDetails=url.pathname.match(/^\/api\/device\/([^/]+)$/);
  if(req.method==='GET'&&deviceDetails){
    const id=decodeURIComponent(deviceDetails[1]),d=devices.get(id);
    if(!d||!allowedDevice(sess,id))return json(res,404,{ok:false,error:'device_not_found'});
    return json(res,200,{...d,...streamStatus(id),camera:cameraModule.info(id)});
  }
  const cameraMatch=url.pathname.match(/^\/api\/camera\/([^/]+)\/live$/);
  if(req.method==='GET'&&cameraMatch){
    const id=decodeURIComponent(cameraMatch[1]);if(!allowedDevice(sess,id))return json(res,403,{ok:false,error:'forbidden'});
    res.writeHead(200,{'content-type':'multipart/x-mixed-replace; boundary=frame','cache-control':'no-cache, no-store','connection':'keep-alive'});
    let closed=false,last=0;req.on('close',()=>{closed=true});
    const tick=()=>{if(closed)return;const f=cameraFrames.get(id);if(f&&f.receivedAt!==last){last=f.receivedAt;res.write('--frame\r\nContent-Type: image/jpeg\r\nContent-Length: '+f.jpeg.length+'\r\n\r\n');res.write(f.jpeg);res.write('\r\n');}setTimeout(tick,80);};return tick();
  }
  const prepare=url.pathname.match(/^\/api\/device\/([^/]+)\/camera\/prepare$/);
  if(req.method==='POST'&&prepare){
    const id=decodeURIComponent(prepare[1]);if(!allowedDevice(sess,id))return json(res,403,{ok:false,error:'forbidden'});
    let body={};try{const raw=await readBody(req);if(raw)body=JSON.parse(raw)}catch{return json(res,400,{ok:false,error:'invalid_request'})}
    const previous=cameraLifecycle.get(id);
    const device=devices.get(id);
    // A reusable camera session is valid only while the agent's command stream
    // is actually connected. Never trust persisted/in-memory WebRTC readiness alone.
    const reusable=previous?.state==="active"&&streams.has(id)&&device?.cameraWebRtcActive&&device?.cameraWebRtc;
    if(reusable){cameraActivity(id,"prepare_reuse");return json(res,200,{ok:true,reused:true,state:"active"});}const generation=(previous?.generation||0)+1;cameraLifecycle.set(id,{state:"preparing",generation,updatedAt:Date.now()});const r=cameraModule.requestPrepare(id,body.facing);if(r.ok)armCameraIdleTimer(id,"prepare");else cameraLifecycle.set(id,{state:previous?.state||"stopped",generation,updatedAt:Date.now()});return json(res,r.ok?202:409,r);
  }
  const start=url.pathname.match(/^\/api\/device\/([^/]+)\/camera\/start$/);
  if(req.method==='POST'&&start){
    const id=decodeURIComponent(start[1]);if(!allowedDevice(sess,id))return json(res,403,{ok:false,error:'forbidden'});
    let body={};try{const raw=await readBody(req);if(raw)body=JSON.parse(raw)}catch{return json(res,400,{ok:false,error:'invalid_request'})}
    const r=cameraModule.requestStart(id,body.facing);return json(res,r.ok?202:409,r);
  }
  const snapshotPost=url.pathname.match(/^\/api\/device\/([^/]+)\/camera\/snapshot$/);
  if(req.method==='POST'&&snapshotPost){
    const id=decodeURIComponent(snapshotPost[1]);if(!allowedDevice(sess,id))return json(res,403,{ok:false,error:'forbidden'});
    const f=cameraFrames.get(id);if(!f||Date.now()-f.receivedAt>3000)return json(res,409,{ok:false,error:'camera_not_streaming'});
    const saved=saveCameraSnapshot(id);return saved?json(res,201,{ok:true,snapshot:saved}):json(res,409,{ok:false,error:'no_frame'});
  }
  const snapshots=url.pathname.match(/^\/api\/device\/([^/]+)\/camera\/snapshots$/);
  if(req.method==='GET'&&snapshots){
    const id=decodeURIComponent(snapshots[1]);if(!allowedDevice(sess,id))return json(res,403,{ok:false,error:'forbidden'});
    return json(res,200,{snapshots:listMediaAssets(id,'camera_snapshot')});
  }
  const media=url.pathname.match(/^\/api\/media\/([^/]+)$/);
  if(req.method==='GET'&&media){
    const id=decodeURIComponent(media[1]),assetId=id;
    const rows=[...devices.values()].filter(d=>allowedDevice(sess,d.deviceId));
    if(!rows.length)return json(res,403,{ok:false,error:'forbidden'});
    const assets=rows.flatMap(d=>listMediaAssets(d.deviceId,'camera_snapshot')).filter(x=>x.id===assetId);
    const asset=assets[0];if(!asset)return json(res,404,{ok:false,error:'media_not_found'});
    const file=ROOT+'\\server\\data\\media\\'+asset.file_path.replace(/\\/g,'\\');
    if(!fs.existsSync(file))return json(res,404,{ok:false,error:'media_file_missing'});
    res.writeHead(200,{'content-type':asset.mime_type||'image/jpeg','cache-control':'private, max-age=3600'});return fs.createReadStream(file).pipe(res);
  }
  const snap=url.pathname.match(/^\/api\/device\/([^/]+)\/camera\/snapshot$/);
  if(req.method==='GET'&&snap){const id=decodeURIComponent(snap[1]);if(!allowedDevice(sess,id))return json(res,403,{ok:false,error:'forbidden'});const f=cameraFrames.get(id);if(!f)return json(res,404,{ok:false,error:'no_frame'});res.writeHead(200,{'content-type':'image/jpeg','cache-control':'no-store'});return res.end(f.jpeg);}
  const stop=url.pathname.match(/^\/api\/device\/([^/]+)\/camera\/stop$/);
  if(req.method==='POST'&&stop){const id=decodeURIComponent(stop[1]);if(!allowedDevice(sess,id))return json(res,403,{ok:false,error:'forbidden'});clearCameraIdleTimer(id);const previous=cameraLifecycle.get(id);const generation=(previous?.generation||0)+1;cameraLifecycle.set(id,{state:"stopping",generation,updatedAt:Date.now()});const r=cameraModule.requestStop(id);if(!r.ok)cameraLifecycle.set(id,{state:previous?.state||"stopped",generation,updatedAt:Date.now()});return json(res,r.ok?202:409,r);}
  if(req.method==='GET'&&url.pathname.startsWith('/api/camera/')){
    const id=decodeURIComponent(url.pathname.split('/')[3]||'');if(!allowedDevice(sess,id))return json(res,403,{ok:false,error:'forbidden'});
    return json(res,200,cameraModule.info(id));
  }
  return json(res,404,{ok:false,error:'not_found'});
});}

cameraModule=new CameraModule({sendCommand,cameraFrames,devices,streams});
const grpcServer=new grpc.Server({
  'grpc.keepalive_time_ms':20000,
  'grpc.keepalive_timeout_ms':10000,
  'grpc.keepalive_permit_without_calls':1,
  'grpc.http2.max_pings_without_data':0,
  'grpc.http2.min_time_between_pings_ms':10000,
  'grpc.http2.max_ping_strikes':0,
  'grpc.max_receive_message_length':8*1024*1024,
  'grpc.max_send_message_length':8*1024*1024
});
grpcServer.addService(pkg.DeviceService.service,{enroll,heartbeat,commandStream});
const grpcAddr=process.env.GRPC_ADDR||'0.0.0.0:50051';
grpcServer.bindAsync(grpcAddr,grpc.ServerCredentials.createInsecure(),(err)=>{if(err)throw err;console.log('BEAST_GRPC_READY '+grpcAddr);});
const httpHost=process.env.ADMIN_HOST||'127.0.0.1',httpPort=Number(process.env.ADMIN_PORT||8787);
const adminHttp=adminServer();
attachCameraWebSocket(adminHttp);
adminHttp.listen(httpPort,httpHost,()=>console.log('BEAST_ADMIN_READY http://'+httpHost+':'+httpPort));
export {grpcServer,devices,streams,cameraFrames,sendCommand};




