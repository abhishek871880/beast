
$ErrorActionPreference='Stop'
$root='C:\Users\MPEZ\.beast-workspace\chain'
function Replace-Text($p,$a,$b){
 $s=Get-Content -Raw (Join-Path $root $p)
 if(-not $s.Contains($a)){throw "pattern not found: $p"}
 Set-Content -Path (Join-Path $root $p) -Value $s.Replace($a,$b) -NoNewline
 Write-Host "patched $p"
}
Replace-Text 'admin\user.html' "let rtcWs=null,rtcPc=null,rtcDevice=null;let cameraZoom=1;let cameraFacing='back';let rtcIntentionalClose=false,rtcReconnectTimer=null;let rtcRemoteSet=false,rtcPendingIce=[];let rtcSession=0;" "let rtcWs=null,rtcPc=null,rtcDevice=null;let cameraZoom=1;let cameraFacing='back';let rtcIntentionalClose=false,rtcReconnectTimer=null;let rtcRemoteSet=false,rtcPendingIce=[];let rtcSession=0;let rtcViewerSession='';let rtcHandshakeTimer=null;let rtcHandshakeAttempts=0;"
Replace-Text 'admin\user.html' "const session=rtcSession;
  const proto=location.protocol==='https:'?'wss':'ws';" "const session=rtcSession;
  rtcViewerSession=crypto.randomUUID();
  rtcHandshakeAttempts=0;
  const proto=location.protocol==='https:'?'wss':'ws';"
Replace-Text 'admin\user.html' "if(m.type==='camera_ready'){
        if(ws===rtcWs&&ws.readyState===1)ws.send(JSON.stringify({type:'start'}));
        return;
      }" "if(m.type==='camera_ready'){
        if(m.viewerSession&&m.viewerSession!==rtcViewerSession)return;
        beginRtcHandshake(ws,session);
        return;
      }"
Replace-Text 'admin\user.html' "if(m.type==='signal'){
        const s=m.signal;" "if(m.type==='signal'){
        const s=m.signal;
        if(s.viewerSession&&s.viewerSession!==rtcViewerSession)return;"
Replace-Text 'admin\user.html' "await pc.setRemoteDescription(s);
          rtcRemoteSet=true;" "await pc.setRemoteDescription(s);
          clearRtcHandshake();
          rtcRemoteSet=true;"
Replace-Text 'admin\user.html' "ws.onclose=()=>{
    if(ws!==rtcWs||rtcIntentionalClose)return;
    rtcWs=null;rtcPc?.close();rtcPc=null;rtcRemoteSet=false;rtcPendingIce=[];
    scheduleWebRtcReconnect(id);
  };" "ws.onclose=()=>{
    if(ws!==rtcWs||rtcIntentionalClose)return;
    clearRtcHandshake();
    rtcWs=null;rtcPc?.close();rtcPc=null;rtcRemoteSet=false;rtcPendingIce=[];
    scheduleWebRtcReconnect(id);
  };"
Replace-Text 'admin\user.html' "function scheduleWebRtcReconnect(id){" "function clearRtcHandshake(){if(rtcHandshakeTimer){clearTimeout(rtcHandshakeTimer);rtcHandshakeTimer=null}rtcHandshakeAttempts=0}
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
function scheduleWebRtcReconnect(id){"
Replace-Text 'admin\user.html' "if((state==='failed'||state==='disconnected'||state==='closed')&&rtcDevice===id&&!rtcIntentionalClose)scheduleWebRtcReconnect(id);" "if(state==='connected')clearRtcHandshake();
            if((state==='failed'||state==='disconnected'||state==='closed')&&rtcDevice===id&&!rtcIntentionalClose)scheduleRtcRecovery(id);"
Replace-Text 'admin\user.html' "function closeWebRtc(){
  rtcIntentionalClose=true;" "function closeWebRtc(){
  rtcIntentionalClose=true;
  clearRtcHandshake();
  rtcViewerSession='';"
Replace-Text 'admin\user.html' "ws.send(JSON.stringify({type:'switch_camera',facing:target}))" "ws.send(JSON.stringify({type:'switch_camera',facing:target,viewerSession:rtcViewerSession}))"
Replace-Text 'admin\user.html' "ws.send(JSON.stringify({type:'answer',sdp:answer.sdp}))" "ws.send(JSON.stringify({type:'answer',sdp:answer.sdp,viewerSession:rtcViewerSession}))"
Replace-Text 'admin\user.html' ".camera-controls button{border:0;border-radius:9px;padding:8px 11px;background:#202733;color:#fff;font-weight:700;transition:background .12s,transform .12s}.camera-controls button.active,.camera-controls button.primary{background:#2563eb}.camera-controls button:active{transform:scale(.97)}" ".camera-controls button{border:1px solid #303a49;border-radius:11px;padding:9px 12px;background:linear-gradient(180deg,#232b38,#1a202a);color:#f5f7fa;font-weight:750;cursor:pointer;transition:transform .08s ease,background .16s ease,border-color .16s ease,box-shadow .16s ease}.camera-controls button:hover{background:#2a3443;border-color:#465366}.camera-controls button:active{transform:translateY(1px) scale(.97);box-shadow:inset 0 2px 5px rgba(0,0,0,.35)}.camera-controls button.active,.camera-controls button.primary{background:linear-gradient(180deg,#3478ff,#2563eb);border-color:#4d8cff;box-shadow:0 0 0 2px rgba(37,99,235,.16)}"
Replace-Text 'android\app\src\main\java\com\beast\agent\camera\WebRtcCameraStreamer.kt' 'private var currentFront = facing.equals("front",true)' 'private var currentFront = facing.equals("front",true)
    private var viewerSession: String? = null'
Replace-Text 'android\app\src\main\java\com\beast\agent\camera\WebRtcCameraStreamer.kt' 'override fun onIceCandidate(c:IceCandidate){ onSignal(JSONObject().put("type","ice").put("sdpMid",c.sdpMid ?: "").put("sdpMLineIndex",c.sdpMLineIndex).put("candidate",c.sdp).toString()) }' 'override fun onIceCandidate(c:IceCandidate){ emitSignal(JSONObject().put("type","ice").put("sdpMid",c.sdpMid ?: "").put("sdpMLineIndex",c.sdpMLineIndex).put("candidate",c.sdp)) }'
Replace-Text 'android\app\src\main\java\com\beast\agent\camera\WebRtcCameraStreamer.kt' 'override fun onSetSuccess(){onSignal(JSONObject().put("type","offer").put("sdp",d.description).toString())}' 'override fun onSetSuccess(){emitSignal(JSONObject().put("type","offer").put("sdp",d.description))}'
Replace-Text 'android\app\src\main\java\com\beast\agent\camera\WebRtcCameraStreamer.kt' '"start"->{
                // Every viewer session gets a fresh PeerConnection. The camera
                // capture stays alive, but the old browser peer is never reused.
                resetPeerForViewer()
                createOffer()
            }' '"start"->{
                // Every viewer session gets a fresh PeerConnection. The camera
                // capture stays alive, but the old browser peer is never reused.
                viewerSession=j.optString("viewerSession","").takeIf{it.isNotBlank()}
                resetPeerForViewer()
                createOffer()
            }'
Replace-Text 'android\app\src\main\java\com\beast\agent\camera\WebRtcCameraStreamer.kt' 'private fun cleanup(){
        try{capturer?.stopCapture()}catch(_:Throwable){}' 'private fun emitSignal(obj:JSONObject){
        viewerSession?.let{obj.put("viewerSession",it)}
        onSignal(obj.toString())
    }

    private fun cleanup(){
        viewerSession=null
        try{capturer?.stopCapture()}catch(_:Throwable){}'
Replace-Text 'android\app\src\main\java\com\beast\agent\CameraAgentService.kt' 'val raw=String(payload);val j=JSONObject(raw)
            val signal=if(j.has("signal"))j.optJSONObject("signal")?.toString()?:raw else raw' 'val raw=String(payload);val j=JSONObject(raw)
            val signalObj=if(j.has("signal"))j.optJSONObject("signal")?:JSONObject(raw) else j
            val signal=signalObj.toString()'
Write-Host 'CLIENT_PATCH_OK'
