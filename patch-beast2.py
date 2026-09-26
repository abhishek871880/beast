
from pathlib import Path

ROOT=Path(r"C:\Users\MPEZ\.beast-workspace\chain")

def replace(rel, old, new):
    p=ROOT/rel
    s=p.read_text(encoding="utf-8")
    if old not in s:
        raise RuntimeError(f"pattern not found: {rel}")
    p.write_text(s.replace(old,new),encoding="utf-8")
    print("patched", rel)

replace(r"server\src\grpc-server.js",
'''cameraFrames=new Map(),sessions=new Map(),cameraSockets=new Map();''',
'''cameraFrames=new Map(),sessions=new Map(),cameraSockets=new Map(),cameraViewerSessions=new Map();''')

replace(r"server\src\grpc-server.js",
'''const ws=cameraSockets.get(id);
          const signal=JSON.parse(Buffer.from(m.event.payloadJson).toString("utf8"));
          if(ws?.readyState===WebSocket.OPEN)ws.send(JSON.stringify({type:"signal",signal}));
          d.cameraWebRtcActive=true;''',
'''const ws=cameraSockets.get(id);
          const signal=JSON.parse(Buffer.from(m.event.payloadJson).toString("utf8"));
          const viewerSession=cameraViewerSessions.get(id);
          if(viewerSession) signal.viewerSession=viewerSession;
          if(ws?.readyState===WebSocket.OPEN)ws.send(JSON.stringify({type:"signal",signal}));
          d.cameraWebRtcActive=true;''')

replace(r"server\src\grpc-server.js",
'''try{const p=JSON.parse(Buffer.from(m.event.payloadJson).toString("utf8"));d.cameraWebRtc=p;d.cameraWebRtcActive=true;d.lastSeenMs=Date.now();saveTenantData();const ws=cameraSockets.get(id);if(ws?.readyState===WebSocket.OPEN)ws.send(JSON.stringify({type:"camera_ready",details:p}));}catch{}''',
'''try{const p=JSON.parse(Buffer.from(m.event.payloadJson).toString("utf8"));d.cameraWebRtc=p;d.cameraWebRtcActive=true;d.lastSeenMs=Date.now();saveTenantData();const ws=cameraSockets.get(id);const viewerSession=cameraViewerSessions.get(id);if(ws?.readyState===WebSocket.OPEN)ws.send(JSON.stringify({type:"camera_ready",details:p,viewerSession}));}catch{}''')

replace(r"server\src\grpc-server.js",
'''try{const p=JSON.parse(Buffer.from(m.event.payloadJson).toString("utf8"));d.cameraWebRtc={...(d.cameraWebRtc||{}),...p};d.cameraWebRtcActive=true;d.lastSeenMs=Date.now();saveTenantData();const ws=cameraSockets.get(id);if(ws?.readyState===WebSocket.OPEN)ws.send(JSON.stringify({type:"camera_switched",facing:p.facing}));}catch{}''',
'''try{const p=JSON.parse(Buffer.from(m.event.payloadJson).toString("utf8"));d.cameraWebRtc={...(d.cameraWebRtc||{}),...p};d.cameraWebRtcActive=true;d.lastSeenMs=Date.now();saveTenantData();const ws=cameraSockets.get(id);const viewerSession=cameraViewerSessions.get(id);if(ws?.readyState===WebSocket.OPEN)ws.send(JSON.stringify({type:"camera_switched",facing:p.facing,viewerSession}));}catch{}''')

replace(r"server\src\grpc-server.js",
'''d.cameraWebRtcActive=false;delete d.cameraWebRtc;d.lastSeenMs=Date.now();saveTenantData();''',
'''d.cameraWebRtcActive=false;delete d.cameraWebRtc;cameraViewerSessions.delete(id);d.lastSeenMs=Date.now();saveTenantData();''')

replace(r"server\src\grpc-server.js",
'''wss.handleUpgrade(req,socket,head,ws=>{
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
      });''',
'''wss.handleUpgrade(req,socket,head,ws=>{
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
      });''')

replace(r"server\src\grpc-server.js",
'''if(req.method==='GET'&&url.pathname==='/user.html'){res.writeHead(200,{'content-type':'text/html; charset=utf-8'});''',
'''if(req.method==='GET'&&url.pathname==='/user.html'){res.writeHead(200,{'content-type':'text/html; charset=utf-8','cache-control':'no-store, no-cache, must-revalidate','pragma':'no-cache'});''')

replace(r"admin\user.html",
'''let rtcWs=null,rtcPc=null,rtcDevice=null;let cameraZoom=1;let cameraFacing='back';let rtcIntentionalClose=false,rtcReconnectTimer=null;let rtcRemoteSet=false,rtcPendingIce=[];let rtcSession=0;''',
'''let rtcWs=null,rtcPc=null,rtcDevice=null;let cameraZoom=1;let cameraFacing='back';let rtcIntentionalClose=false,rtcReconnectTimer=null;let rtcRemoteSet=false,rtcPendingIce=[];let rtcSession=0;let rtcViewerSession='';let rtcHandshakeTimer=null;let rtcHandshakeAttempts=0;''')

replace(r"admin\user.html",
'''const session=rtcSession;
  const proto=location.protocol==='https:'?'wss':'ws';''',
'''const session=rtcSession;
  rtcViewerSession=crypto.randomUUID();
  rtcHandshakeAttempts=0;
  const proto=location.protocol==='https:'?'wss':'ws';''')

replace(r"admin\user.html",
'''if(m.type==='camera_ready'){
        if(ws===rtcWs&&ws.readyState===1)ws.send(JSON.stringify({type:'start'}));
        return;
      }''',
'''if(m.type==='camera_ready'){
        if(m.viewerSession&&m.viewerSession!==rtcViewerSession)return;
        beginRtcHandshake(ws,session);
        return;
      }''')

replace(r"admin\user.html",
'''if(m.type==='signal'){
        const s=m.signal;''',
'''if(m.type==='signal'){
        const s=m.signal;
        if(s.viewerSession&&s.viewerSession!==rtcViewerSession)return;''')

replace(r"admin\user.html",
'''await pc.setRemoteDescription(s);
          rtcRemoteSet=true;''',
'''await pc.setRemoteDescription(s);
          clearRtcHandshake();
          rtcRemoteSet=true;''')

replace(r"admin\user.html",
'''ws.onclose=()=>{
    if(ws!==rtcWs||rtcIntentionalClose)return;
    rtcWs=null;rtcPc?.close();rtcPc=null;rtcRemoteSet=false;rtcPendingIce=[];
    scheduleWebRtcReconnect(id);
  };''',
'''ws.onclose=()=>{
    if(ws!==rtcWs||rtcIntentionalClose)return;
    clearRtcHandshake();
    rtcWs=null;rtcPc?.close();rtcPc=null;rtcRemoteSet=false;rtcPendingIce=[];
    scheduleWebRtcReconnect(id);
  };''')

replace(r"admin\user.html",
'''function scheduleWebRtcReconnect(id){''',
'''function clearRtcHandshake(){if(rtcHandshakeTimer){clearTimeout(rtcHandshakeTimer);rtcHandshakeTimer=null}rtcHandshakeAttempts=0}
function beginRtcHandshake(ws,session){
  if(ws!==rtcWs||ws.readyState!==1||session!==rtcSession)return;
  clearRtcHandshake();
  rtcHandshakeAttempts=0;
  const attempt=()=>{
    if(ws!==rtcWs||ws.readyState!==1||session!==rtcSession)return;
    rtcHandshakeAttempts++;
    ws.send(JSON.stringify({type:'start',viewerSession:rtcViewerSession}));
    if(rtcHandshakeAttempts<5)rtcHandshakeTimer=setTimeout(attempt,1400);
  };
  attempt();
}
function scheduleRtcRecovery(id){
  if(rtcIntentionalClose||rtcDevice!==id||rtcHandshakeTimer)return;
  const ws=rtcWs,session=rtcSession;
  if(!ws||ws.readyState!==1)return;
  rtcHandshakeTimer=setTimeout(()=>{rtcHandshakeTimer=null;beginRtcHandshake(ws,session)},900);
}
function scheduleWebRtcReconnect(id){''')

replace(r"admin\user.html",
'''if((state==='failed'||state==='disconnected'||state==='closed')&&rtcDevice===id&&!rtcIntentionalClose)scheduleWebRtcReconnect(id);''',
'''if(state==='connected')clearRtcHandshake();
            if((state==='failed'||state==='disconnected'||state==='closed')&&rtcDevice===id&&!rtcIntentionalClose)scheduleRtcRecovery(id);''')

replace(r"admin\user.html",
'''function closeWebRtc(){
  rtcIntentionalClose=true;''',
'''function closeWebRtc(){
  rtcIntentionalClose=true;
  clearRtcHandshake();
  rtcViewerSession='';''')

replace(r"admin\user.html",
'''ws.send(JSON.stringify({type:'switch_camera',facing:target}))''',
'''ws.send(JSON.stringify({type:'switch_camera',facing:target,viewerSession:rtcViewerSession}))''')

replace(r"admin\user.html",
'''ws.send(JSON.stringify({type:'answer',sdp:answer.sdp}))''',
'''ws.send(JSON.stringify({type:'answer',sdp:answer.sdp,viewerSession:rtcViewerSession}))''')

replace(r"admin\user.html",
'''.camera-controls button{border:0;border-radius:9px;padding:8px 11px;background:#202733;color:#fff;font-weight:700;transition:background .12s,transform .12s}.camera-controls button.active,.camera-controls button.primary{background:#2563eb}.camera-controls button:active{transform:scale(.97)}''',
'''.camera-controls button{border:1px solid #303a49;border-radius:11px;padding:9px 12px;background:linear-gradient(180deg,#232b38,#1a202a);color:#f5f7fa;font-weight:750;cursor:pointer;transition:transform .08s ease,background .16s ease,border-color .16s ease,box-shadow .16s ease}.camera-controls button:hover{background:#2a3443;border-color:#465366}.camera-controls button:active{transform:translateY(1px) scale(.97);box-shadow:inset 0 2px 5px rgba(0,0,0,.35)}.camera-controls button.active,.camera-controls button.primary{background:linear-gradient(180deg,#3478ff,#2563eb);border-color:#4d8cff;box-shadow:0 0 0 2px rgba(37,99,235,.16)}''')

# ANDROID WEBRTC
replace(r"android\app\src\main\java\com\beast\agent\camera\WebRtcCameraStreamer.kt",
'''private var currentFront = facing.equals("front",true)''',
'''private var currentFront = facing.equals("front",true)
    private var viewerSession: String? = null''')

replace(r"android\app\src\main\java\com\beast\agent\camera\WebRtcCameraStreamer.kt",
'''override fun onIceCandidate(c:IceCandidate){ onSignal(JSONObject().put("type","ice").put("sdpMid",c.sdpMid ?: "").put("sdpMLineIndex",c.sdpMLineIndex).put("candidate",c.sdp).toString()) }''',
'''override fun onIceCandidate(c:IceCandidate){ emitSignal(JSONObject().put("type","ice").put("sdpMid",c.sdpMid ?: "").put("sdpMLineIndex",c.sdpMLineIndex).put("candidate",c.sdp)) }''')

replace(r"android\app\src\main\java\com\beast\agent\camera\WebRtcCameraStreamer.kt",
'''override fun onSetSuccess(){onSignal(JSONObject().put("type","offer").put("sdp",d.description).toString())}''',
'''override fun onSetSuccess(){emitSignal(JSONObject().put("type","offer").put("sdp",d.description))}''')

replace(r"android\app\src\main\java\com\beast\agent\camera\WebRtcCameraStreamer.kt",
'''"start"->{
                // Every viewer session gets a fresh PeerConnection. The camera
                // capture stays alive, but the old browser peer is never reused.
                resetPeerForViewer()
                createOffer()
            }''',
'''"start"->{
                // Every viewer session gets a fresh PeerConnection. The camera
                // capture stays alive, but the old browser peer is never reused.
                viewerSession=j.optString("viewerSession","").takeIf{it.isNotBlank()}
                resetPeerForViewer()
                createOffer()
            }''')

replace(r"android\app\src\main\java\com\beast\agent\camera\WebRtcCameraStreamer.kt",
'''private fun cleanup(){
        try{capturer?.stopCapture()}catch(_:Throwable){}''',
'''private fun emitSignal(obj:JSONObject){
        viewerSession?.let{obj.put("viewerSession",it)}
        onSignal(obj.toString())
    }

    private fun cleanup(){
        viewerSession=null
        try{capturer?.stopCapture()}catch(_:Throwable){}''')

replace(r"android\app\src\main\java\com\beast\agent\CameraAgentService.kt",
'''val raw=String(payload);val j=JSONObject(raw)
            val signal=if(j.has("signal"))j.optJSONObject("signal")?.toString()?:raw else raw''',
'''val raw=String(payload);val j=JSONObject(raw)
            val signalObj=if(j.has("signal"))j.optJSONObject("signal")?:JSONObject(raw) else j
            val signal=signalObj.toString()''')

print("PATCH_OK")
