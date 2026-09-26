import fs from 'node:fs';

const file='C:/Users/MPEZ/.beast-workspace/chain/admin/index.html';
const src=fs.readFileSync(file,'utf8');

const newFn=String.raw`async function renderDeviceDetail(encoded,platformMode){
  if(deviceDetailTimer){clearInterval(deviceDetailTimer);deviceDetailTimer=null}
  const id=decodeURIComponent(encoded),d=await api('/api/device/'+encoded);
  const target=platformMode?document.querySelector('#ownerContent'):clientArea;
  if(!target)return;
  const back=platformMode?"ownerTab('devices')":"refreshClient()";
  cameraModuleOpen=false;
  if(cameraIdleTimer){clearTimeout(cameraIdleTimer);cameraIdleTimer=null}
  closeWebRtc();
  target.innerHTML='<div class="client-back"><button class="btn ghost" onclick="'+back+'">← Back</button></div>'+
    '<div class="device-hero"><div class="hero-row"><div><div class="eyebrow">Device</div><h2 style="margin:4px 0">'+esc(d.name)+'</h2><div class="muted small">'+esc(d.metadata?.model||d.name)+' · '+esc(d.metadata?.manufacturer||'Unknown manufacturer')+'</div></div><span id="deviceOnlinePill" class="pill">'+(d.online?'● Connected':'Offline')+'</span></div><div class="device-meta"><span class="meta-chip">🔋 <span id="batteryValue">'+esc(d.metadata?.battery!=null?d.metadata.battery+'%':'—')+'</span></span><span class="meta-chip">◉ <span id="networkValue">'+esc(d.metadata?.network||'Unknown')+'</span></span><span class="meta-chip">Android '+esc(d.metadata?.android||'—')+'</span></div></div>'+
    '<div class="card"><div class="eyebrow">Available features</div><h2 style="margin:5px 0 4px">Control center</h2><div class="muted small">Choose a feature to open its controls.</div><div class="feature-grid" style="margin-top:14px">'+
      '<div id="feature-camera" class="feature-card" onclick="openCameraModule(\''+encodeURIComponent(id)+'\')"><div class="feature-icon">◉</div><div class="feature-title">Camera</div><div class="feature-desc">Live video, front/back, zoom, snapshots and Media.</div></div>'+
      '<div class="feature-card disabled"><span class="coming">Coming soon</span><div class="feature-icon">▣</div><div class="feature-title">Screen</div><div class="feature-desc">Remote screen view and session controls.</div></div>'+
      '<div class="feature-card disabled"><span class="coming">Coming soon</span><div class="feature-icon">⌖</div><div class="feature-title">Location</div><div class="feature-desc">Device location and connection context.</div></div>'+
      '<div class="feature-card disabled"><span class="coming">Coming soon</span><div class="feature-icon">◫</div><div class="feature-title">Files</div><div class="feature-desc">Device file access and transfer tools.</div></div>'+
    '</div></div>'+
    '<div id="cameraWorkspace" class="camera-workspace"><div class="camera-shell">'+
      '<div class="camera-shell-head"><div><div class="camera-shell-title">Camera</div><div id="cameraPermission" class="camera-shell-state">Checking permission…</div></div><div class="camera-toggle-wrap"><span id="cameraStateLabel" class="camera-shell-state">OFF</span><button id="cameraToggle" class="switch" aria-label="Toggle camera" onclick="toggleCam(\''+encodeURIComponent(id)+'\')"><span class="thumb"></span></button></div></div>'+
      '<div id="cameraMessage" class="muted small" style="margin-bottom:8px">Camera is ready.</div>'+
      '<div id="cameraViewer"><div class="camera-stage"><div id="cameraPlaceholder" class="camera-placeholder"><div><b>Camera is OFF</b><span>Select the switch when you want live video.</span></div></div><div class="camera-controls" onclick="touchCameraActivity()"><button data-facing="back" onclick="switchCameraView(\'back\')">Back</button><button data-facing="front" onclick="switchCameraView(\'front\')">Front</button><button onclick="takeSnapshotDetail()">Snapshot</button><button onclick="setZoom(1)">1x</button><button onclick="setZoom(Math.min(3,cameraZoom+0.25))">+</button><button onclick="setZoom(Math.max(1,cameraZoom-0.25))">−</button><span class="zoom-label" id="zoomValue">1x</span><input type="range" min="1" max="3" step="0.05" value="1" oninput="setZoom(this.value);touchCameraActivity()"><button onclick="fullscreenCamera()">Fullscreen</button></div></div></div>'+
      '<div class="row" style="margin-top:10px"><button class="btn ghost" onclick="openMedia(\''+encodeURIComponent(id)+'\');touchCameraActivity()">Media</button></div>'+
      '<div id="mediaPanel" class="card section" style="display:none;background:#0c1015"><div class="row"><h3 style="margin:0">Camera media</h3><button class="btn ghost" onclick="closeMedia()">Close</button></div><div id="mediaList" class="media-list"></div></div>'+
    '</div></div>'+
    '<div class="card section"><div class="eyebrow">Connection</div><div id="lastSeen" class="muted small" style="margin-top:5px">Last seen: '+esc(d.lastSeenMs?new Date(Number(d.lastSeenMs)).toLocaleString():'—')+'</div><div class="muted small" style="margin-top:4px">Agent '+esc(d.agentVersion||'—')+'</div></div>';
  await refreshDeviceDetail(id);
  deviceDetailTimer=setInterval(()=>refreshDeviceDetail(id),3000);
}

`;
const out=src.replace(/async function renderDeviceDetail[\s\S]*?\nasync function refreshDeviceDetail/,newFn+'async function refreshDeviceDetail');
if(out===src)throw new Error('renderDeviceDetail replacement did not match');
fs.writeFileSync(file,out,'utf8');
console.log('UI function replaced');
// keep this helper script intentionally small and auditable
