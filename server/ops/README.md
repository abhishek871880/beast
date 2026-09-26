# Beast Server Operations

## Runtime
- HTTP Admin Panel: 127.0.0.1:8789
- gRPC Core: 0.0.0.0:50053
- Android canonical gRPC endpoint: 0.tcp.in.ngrok.io:28682

## Canonical panel
- Source: `..\..\..\admin\index.html` from this folder
- Public panel currently exposed through the single ngrok HTTP endpoint forwarding to 8789.
- `/user.html` is intentionally retired.
- Old panel copies live under `admin\archive` and are not served.

## Operations layout
- `ops\start\` — one-click Beast startup scripts
- `ops\tunnels\cloudflared\` — Cloudflare binary only; Quick Tunnel is disabled
- `ops\tunnels\ngrok\` — local ngrok archive/config material; ngrok executable is installed system-wide
- `ops\logs\server\` — Beast Core logs
- `ops\logs\tunnels\` — tunnel logs
- `ops\logs\tests\` — historical/e2e logs
- `ops\tools\` — active maintenance tools
- `ops\tools\archive\` — historical repair/patch scripts
- `src\` — actual Beast server source
- `data\` — Beast data/media

## Restart
Run:
`server\ops\start\BeastStart.ps1`

Or double-click:
`server\ops\start\BeastStart.vbs`

The startup script starts Core only when 8789 is not already listening and deliberately does not create Cloudflare Quick Tunnels or duplicate ngrok endpoints.

## Important
Do not create another HTTP panel tunnel or another server port. Do not copy the panel into another HTML file. `admin\index.html` is the canonical admin panel source.


### 2026-09-27 WebRTC session/on-off investigation checkpoint
- User reports the refresh/session patch is still failing: first live session works, second activation does not. This means viewer-session handling is still not robust across camera OFF/ON cycles and must be treated as a state-machine problem rather than a retry-only problem.
- New requested UX/architecture direction: camera module should have an explicit persistent ON/OFF control; the live-screen container must remain visible at all times even when streaming is inactive/reconnecting; Media must remain available independently of live streaming state.
- Next debugging priority: trace one complete OFF -> ON -> OFF -> ON sequence across Admin WebSocket, server cameraViewerSessions, gRPC WEBRTC_SIGNAL, Android WebRtcCameraStreamer lifecycle, and camera.webrtc.ready/stopped events. Do not declare the fix complete until repeated ON/OFF cycles work.
- Important: preserve gRPC as the Beast control/signaling transport and WebRTC as media transport. Do not revert to JPEG-over-gRPC as the primary live stream.


### 2026-09-27 Exact OFF→ON root cause and patch
- Exact second-cycle bug identified in Admin state handling: after OFF, the server emits camera_stopped, but the Admin kept rtcDevice/rtcWs alive. On the next ON, refreshDeviceDetail saw active=true but !rtcDevice was false, so it never opened a new WebSocket/session. This made first ON work and second ON fail.
- Additional Android bug fixed: repeated start for the same viewer session while an offer was pending now resends the exact pending offer instead of generating another competing SDP offer.
- Admin camera UI was changed to a persistent camera stage with an ON/OFF toggle. The live-screen area remains visible when OFF/reconnecting, and Media remains independent of live WebRTC state.
- Admin now explicitly handles camera_stopped, closes stale WebRTC state, and leaves the persistent camera stage ready for the next ON cycle.
- Android version source bumped to 0.5.8-webrtc-session-toggle (versionCode 13); debug APK rebuilt/copied to Desktop as Beast-webrtc-session-toggle-0.5.8-debug.apk.
- Server restarted on canonical HTTP 8789 / gRPC 50053 after the Admin patch. Do not declare repeated physical ON/OFF testing complete until the new APK is installed and tested on the phone.


### 2026-09-27 — Client UI rebuild / staged device flow
- User confirmed the difficult repeated camera ON/OFF WebRTC cycle is now working; this checkpoint preserves that working camera architecture and does not replace the Android WebRTC pipeline.
- Rebuilt the client-facing UI inside the canonical root panel. Normal client roles now render directly in `/`; the old redirect to retired `/user.html` was removed.
- New client flow is intentionally simple: Authentication → Available Devices → Device → Feature.
- Available-device cards now show only compact essentials: device name/connectivity, model, and battery.
- Device detail now has a compact device summary plus a feature grid. Camera is the implemented feature; Screen, Location, and Files are visibly marked Coming soon without pretending they are implemented.
- Camera opens as its own workspace only after the Camera feature card is selected. The live screen remains persistent inside that workspace.
- Camera ON/OFF is now a small switch control instead of a text button. The UI updates immediately while the existing Beast camera control/signaling path remains authoritative.
- Opening the Camera feature pre-opens the authenticated camera WebSocket/signaling connection in the background. Full media prewarming is deliberately left for the next camera-latency pass so the working Android/session implementation is not disturbed.
- Added a 1-minute idle timer for the background camera link when the camera is not active. Camera interaction resets the timer; an active camera session is not auto-closed by this UI timer.
- Existing Media, snapshots, front/back, zoom and fullscreen controls remain in the camera workspace.
- UI source was syntax-checked with Node and the running local Beast panel served the new UI successfully. Runtime remains HTTP 8789 / gRPC 50053; no server restart was required for the HTML-only change.
- A pre-change UI copy is archived at `admin/archive/index.pre-ui-redesign-20260927.html`. Temporary repair/check scripts were moved to `server/ops/tools/archive/`.
- Phone-side visual testing of the redesigned UI is still pending. Do not treat the new client UI as phone-verified until the user opens it and exercises the full staged flow.
- Next camera pass: reduce remaining ON/first-frame delay by prewarming the Android/WebRTC media path while preserving gRPC as control/signaling and the now-working ON/OFF/session lifecycle.


### 2026-09-27 — Camera session prewarm / low-latency interaction pass
- User identified the remaining glitch source: camera ON/OFF was causing real start/stop WebRTC lifecycle transitions, so delayed command responses could overlap and make the switch appear broken.
- Camera control is now split into two layers: **camera session** (actual Android/WebRTC connection) and **camera UI state** (viewer ON/OFF presentation).
- New intended state flow:
  1. User opens Camera feature → authenticated browser WebSocket opens immediately and server sends a camera-prepare command through gRPC.
  2. Android prepares/starts one reusable WebRTC camera session. The existing gRPC transport remains the control/signaling backbone.
  3. Browser completes the WebRTC handshake while the user-facing switch can remain OFF.
  4. Once the session is ready, switching UI ON/OFF no longer sends camera start/stop commands. It only shows/hides the already-negotiated live view.
  5. If UI is OFF, a 60-second inactivity lease keeps the warm session available. Any interaction resets the lease. If UI is ON, the session is kept alive.
  6. After the 60-second idle lease expires while UI is OFF, the browser closes its WebRTC state and sends the actual camera stop command to Android. This releases the camera instead of leaving a background camera session indefinitely.
  7. Leaving the device/camera page explicitly closes the viewer and requests an actual camera stop; this prevents a stale session from surviving navigation.
- Added server API `POST /api/device/:id/camera/prepare` and `CAMERA_REQUEST_PREPARE` command. Existing start/stop endpoints remain for compatibility.
- Android CameraAgentService now accepts CAMERA_REQUEST_PREPARE and makes WebRTC session startup idempotent: a second prepare does not destroy/recreate an already prepared WebRtcCameraStreamer.
- This avoids the previous delayed ON/OFF race because the physical camera session is no longer coupled to the UI switch. WebRTC media setup is performed early, consistent with WebRTC guidance that media tracks can be added before peer connection completion and setup can be performed as early as possible.
- Browser UI state no longer derives the ON/OFF switch from server `camera.active`; it maintains its own `cameraUiOn` state. Server activity indicates session readiness, not the user's presentation toggle.
- The live video element is retained during UI OFF rather than tearing down the MediaStream/PeerConnection. The next ON therefore reuses the existing session instead of renegotiating. WebRTC/Media Capture supports keeping a media track/connection alive while controlling presentation separately; track `enabled` is also available for a true media mute/pause layer if we later want to reduce camera work while preserving the connection.
- Android build bumped to versionCode 14 / versionName `0.5.9-camera-prewarm`. Debug APK rebuilt at `android\\app\\build\\outputs\\apk\\debug\\app-debug.apk` and copied to Desktop as `Beast-camera-prewarm-0.5.9-debug.apk`.
- Server restarted successfully on canonical HTTP 8789 / gRPC 50053 with the new prepare route loaded.
- Local served-admin verification confirmed the new camera-prewarm strings and JavaScript are being served. Static Node syntax checks passed for server and extracted admin JavaScript.
- A pre-change UI backup is archived at `admin/archive/index.pre-camera-prewarm-20260927.html`.
- Git live backup was pushed successfully after this change. The backup log records the successful push at 2026-09-27T03:45:57.
- Physical repeated ON/OFF latency testing with APK 0.5.9 is still required. Do not declare the latency problem solved until the user tests: Camera open → wait ready → ON → OFF → ON repeatedly, including rapid toggles.
- Next optimization only if needed: use WebRTC connection/track state as the UI readiness signal and, if measured latency remains high, keep the Android capture pipeline warm while muting the video track rather than recreating the camera. Do not redesign the working session architecture without measured evidence.


## 2026-09-27 — WebRTC media transmission toggle pass
- Physical testing showed the Camera UI switch was only hiding/showing the browser view; Android WebRTC media transmission itself was still active.
- Corrected the architecture: Camera feature open/prewarm still creates the long-lived WebRTC/camera session; the UI switch now controls media transmission state only.
- Android WebRTC now retains PeerConnection, camera capturer, source and VideoTrack while toggling the RtpSender track with setTrack(null,false) / setTrack(track,false), without SDP renegotiation.
- MediaStreamTrack.setEnabled is also synchronized so the retained track is disabled while OFF and re-enabled when ON.
- Browser sends media_state through the existing authenticated WebSocket -> gRPC WEBRTC_SIGNAL path; gRPC remains the fundamental control/signaling transport.
- Browser answer includes mediaEnabled so the initial OFF state is applied immediately after the first SDP answer instead of waiting for a later toggle.
- Server forwards media-state acknowledgements and records cameraWebRtc.mediaEnabled for diagnostics.
- Browser retains the remote track reference and disables its rendering when the UI is OFF.
- 60-second OFF/inactivity lease still closes the actual camera/WebRTC session; leaving the device page still explicitly stops the session.
- WebRTC research: enabled=false is a mute/pause mechanism that emits empty video frames; for Beast's stronger “no media transmission” requirement, RtpSender track=null is the better transport-level control. MDN/W3C and upstream Android WebRTC sources support this design.
- Added room for objective validation with WebRTC outbound/inbound stats in future testing; stats can verify whether bytes/frames continue after OFF.
- Android version bumped to versionCode 15 / versionName 0.5.10-media-toggle.
- Debug APK: Desktop\\Beast-camera-media-toggle-0.5.10-debug.apk.
- Build completed successfully after the media-toggle changes; server restarted and syntax checks passed.
- Next physical test: Camera feature -> wait WARM -> ON -> verify live -> OFF -> verify video stops and Android media_state=off -> ON -> verify instant resume -> repeat rapidly -> leave OFF for 60s and verify actual session stop.


### Final hardening after review
- Important correction: the Android WebRTC VideoSink also produced JPEG compatibility frames over gRPC; OFF now gates that path with the same mediaSending state, so OFF stops both RTP media and periodic JPEG frame transmission while the WebRTC/camera session remains warm.
- mediaSending is volatile because capture/sink and signaling callbacks run on different WebRTC threads.
- Final debug build remains versionCode 15 / 0.5.10-media-toggle; APK rebuilt successfully at 2026-09-27 04:07.


## 2026-09-27 — Camera media-control decoupling + WebRTC stats
- Physical test reported that Camera still appeared dependent on the ON/OFF switch. Re-inspection found the browser had two concerns conflated: camera UI state and actual media state. They are now separate variables: cameraUiOn vs cameraMediaEnabled.
- Opening the Camera feature explicitly creates/prepares the WebRTC/camera session while media starts disabled. The ON/OFF switch no longer creates or destroys the session.
- ON calls setCameraMediaEnabled(true), which sends media_state through the authenticated WebSocket -> gRPC WEBRTC_SIGNAL path; OFF calls setCameraMediaEnabled(false). UI rendering is handled separately by setCameraUi.
- Initial media state is sent on WebSocket ready, on each handshake start, and in the WebRTC answer. This closes the previous timing gap where the Android agent could remain transmitting until the browser received its first remote track.
- Android already implements sender track detachment via RtpSender.setTrack(null,false) and reattachment via setTrack(track,false), plus MediaStreamTrack.setEnabled. The JPEG compatibility frame sink is gated by mediaSending as well, so OFF stops both RTP camera media and compatibility frame transmission while retaining the session.
- Browser now exposes live WebRTC inbound statistics under the camera controls: receive kbps, decoded/received FPS and packet count, updated every second via RTCPeerConnection.getStats(). This provides objective performance evidence instead of relying only on visual state.
- The 60-second OFF/inactivity lease still closes the real session. Leaving the device page still explicitly stops the session.
- Admin JavaScript and server syntax checks passed. Server restarted on canonical ports 8789/50053 and served page was verified to contain cameraMediaEnabled, media-state signaling and stats code.
- Android APK source/build remains versionCode 15 / versionName 0.5.10-media-toggle. No Android source change was needed for this browser-side decoupling pass; existing APK already contains the Android sender-control implementation.
- Next physical validation must verify: open Camera with switch OFF -> camera session becomes WARM without transmitted media; stats should remain ~0 RX; ON -> stats rise and live video appears; OFF -> stats drop to ~0 while session remains connected; ON again -> stats resume without a new camera session; rapid toggles; 60-second idle -> actual session stops.
