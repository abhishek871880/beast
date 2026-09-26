
import fs from 'node:fs';
const p='C:/Users/MPEZ/.beast-workspace/chain/server/src/grpc-server.js';
let s=fs.readFileSync(p,'utf8');
const R=(a,b)=>{if(!s.includes(a))throw new Error('not found');s=s.replace(a,b)};
R('cameraFrames=new Map(),sessions=new Map(),cameraSockets=new Map();','cameraFrames=new Map(),sessions=new Map(),cameraSockets=new Map(),cameraViewerSessions=new Map();');
R(`const ws=cameraSockets.get(id);
          const signal=JSON.parse(Buffer.from(m.event.payloadJson).toString("utf8"));
          if(ws?.readyState===WebSocket.OPEN)ws.send(JSON.stringify({type:"signal",signal}));
          d.cameraWebRtcActive=true;`,
`const ws=cameraSockets.get(id);
          const signal=JSON.parse(Buffer.from(m.event.payloadJson).toString("utf8"));
          const viewerSession=cameraViewerSessions.get(id);
          if(viewerSession) signal.viewerSession=viewerSession;
          if(ws?.readyState===WebSocket.OPEN)ws.send(JSON.stringify({type:"signal",signal}));
          d.cameraWebRtcActive=true;`);
R(`try{const p=JSON.parse(Buffer.from(m.event.payloadJson).toString("utf8"));d.cameraWebRtc=p;d.cameraWebRtcActive=true;d.lastSeenMs=Date.now();saveTenantData();const ws=cameraSockets.get(id);if(ws?.readyState===WebSocket.OPEN)ws.send(JSON.stringify({type:"camera_ready",details:p}));}catch{}`,
`try{const p=JSON.parse(Buffer.from(m.event.payloadJson).toString("utf8"));d.cameraWebRtc=p;d.cameraWebRtcActive=true;d.lastSeenMs=Date.now();saveTenantData();const ws=cameraSockets.get(id);const viewerSession=cameraViewerSessions.get(id);if(ws?.readyState===WebSocket.OPEN)ws.send(JSON.stringify({type:"camera_ready",details:p,viewerSession}));}catch{}`);
R(`try{const p=JSON.parse(Buffer.from(m.event.payloadJson).toString("utf8"));d.cameraWebRtc={...(d.cameraWebRtc||{}),...p};d.cameraWebRtcActive=true;d.lastSeenMs=Date.now();saveTenantData();const ws=cameraSockets.get(id);if(ws?.readyState===WebSocket.OPEN)ws.send(JSON.stringify({type:"camera_switched",facing:p.facing}));}catch{}`,
`try{const p=JSON.parse(Buffer.from(m.event.payloadJson).toString("utf8"));d.cameraWebRtc={...(d.cameraWebRtc||{}),...p};d.cameraWebRtcActive=true;d.lastSeenMs=Date.now();saveTenantData();const ws=cameraSockets.get(id);const viewerSession=cameraViewerSessions.get(id);if(ws?.readyState===WebSocket.OPEN)ws.send(JSON.stringify({type:"camera_switched",facing:p.facing,viewerSession}));}catch{}`);
R('d.cameraWebRtcActive=false;delete d.cameraWebRtc;d.lastSeenMs=Date.now();saveTenantData();','d.cameraWebRtcActive=false;delete d.cameraWebRtc;cameraViewerSessions.delete(id);d.lastSeenMs=Date.now();saveTenantData();');
const old=`wss.handleUpgrade(req,socket,head,ws=>{
        cameraSockets.set(id,ws);
        const d=devices.get(id);
        ws.send(JSON.stringify({type:"ready",deviceId:id}));
        if(d?.cameraWebRtcActive&&d.cameraWebRtc)ws.send(JSON.stringify({type:"camera_ready",details:d.cameraWebRtc}));
        ws.on("message",raw=>{
          try{
            const msg=JSON.parse(raw.toString());
            if(["start","answer","ice","switch_camera"].includes(msg.type)){
              const sent=sendCommand(id,"WEBRTC_SIGNAL",msg);
              if(!sent)ws.send(JSON.stringify({type:"error",error:"device_not_connected"}));
            }else if(msg.type==="stop"){
              sendCommand(id,"CAMERA_REQUEST_STOP",{requestedAt:Date.now()});
            }
          }catch(e){ws.send(JSON.stringify({type:"error",error:"invalid_signal"}));}
        });
        ws.on("close",()=>{
          if(cameraSockets.get(id)===ws)cameraSockets.delete(id);
          const d2=devices.get(id);if(d2){saveTenantData();}
        });
      });`;
const neu=`wss.handleUpgrade(req,socket,head,ws=>{
        const previous=cameraSockets.get(id);
        if(previous&&previous!==ws){try{previous.close(4000,"replaced")}catch{}}
        cameraSockets.set(id,ws);
        const d=devices.get(id);
        ws.send(JSON.stringify({type:"ready",deviceId:id}));
        if(d?.cameraWebRtcActive&&d.cameraWebRtc)ws.send(JSON.stringify({type:"camera_ready",details:d.cameraWebRtc,viewerSession:cameraViewerSessions.get(id)||null}));
        ws.on("message",raw=>{
          try{
            const msg=JSON.parse(raw.toString());
            if(["start","answer","ice","switch_camera"].includes(msg.type)){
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
      });`;
R(old,neu);
R("if(req.method==='GET'&&url.pathname==='/user.html'){res.writeHead(200,{'content-type':'text/html; charset=utf-8'});","if(req.method==='GET'&&url.pathname==='/user.html'){res.writeHead(200,{'content-type':'text/html; charset=utf-8','cache-control':'no-store, no-cache, must-revalidate','pragma':'no-cache'});");
fs.writeFileSync(p,s,'utf8');
console.log('SERVER_PATCH_OK');
