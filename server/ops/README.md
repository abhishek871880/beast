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
