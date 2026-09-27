# BEAST MASTER HANDOFF

## 1. Project Identity
Beast is a control/monitoring chain:
Admin Panel -> Core Server -> Android Agent -> Core Server -> Admin Panel.
The camera feature is a module inside Beast, not a standalone camera app.
Project root: C:\Users\MPEZ\.beast-workspace\chain

README states the intended first milestone includes device enrollment, persistent identity, heartbeat, bidirectional command/event routing, health/status reporting and authenticated transport.
Monitoring features are intended to be explicit and consent-based.

## 2. Actual Project Layout
Root:
C:\Users\MPEZ\.beast-workspace\chain

Important directories:
- admin\
- android\
- server\
- proto\

Important root files include:
- README.md
- BeastStart.ps1
- BeastStart.vbs
- beast-server.out.log
- beast-server.err.log
- beast-startup.log
- many camera/debug/repair patch scripts

Android project:
C:\Users\MPEZ\.beast-workspace\chain\android
App:
C:\Users\MPEZ\.beast-workspace\chain\android\app

Server:
C:\Users\MPEZ\.beast-workspace\chain\server

Admin:
C:\Users\MPEZ\.beast-workspace\chain\admin

## 3. Android Implementation
Package/application:
- namespace: com.beast.agent
- applicationId: com.beast.agent
- compileSdk: 36
- minSdk: 26
- targetSdk: 36
- versionCode: 5
- versionName: 0.5.0-camera
- Java 21
- Kotlin JVM toolchain 21

Important Android classes currently present:
- MainActivity.kt
- GrpcAgentClient.kt
- CameraAgentService.kt
- BeastCompanionService.kt
- BeastCompanionManager.kt
- BeastManagement.kt
- BeastBootReceiver.kt
- BeastDeviceAdminReceiver.kt
- QrScannerActivity.kt
- camera\CameraStreamer.kt

MainActivity is the visible Beast Agent UI. It contains DEVICE, CAMERA MODULE and ENROLLMENT sections.
It requests Android CAMERA permission when required and handles administrator camera requests with explicit user confirmation unless the device is managed/device-owner.

## 4. Android Dependencies
Current build.gradle.kts contains:
- protobuf protoc 4.31.1
- protoc-gen-grpc-java 1.75.0
- grpc-okhttp 1.75.0
- grpc-protobuf-lite 1.75.0
- grpc-stub 1.75.0
- protobuf-javalite 4.31.1
- ZXing core 3.5.3
- kotlinx-coroutines-android 1.10.2
- androidx.activity 1.13.0
- lifecycle-service 2.9.2
- CameraX camera-camera2/core/lifecycle/view 1.6.2

## 5. Camera Pipeline
Current intended flow:
Android CameraX
 -> CameraStreamer
 -> JPEG frames
 -> GrpcAgentClient CommandStream
 -> Beast server grpc-server.js
 -> in-memory cameraFrames map
 -> camera-module.js/admin API
 -> Beast admin panel.

CameraStreamer uses CameraX Preview + ImageAnalysis and KEEP_ONLY_LATEST.
The analyzer throttles frame sending to approximately one frame every 150 ms.
Frames are converted to JPEG and sent with width/height.

The server keeps the latest frame per device in cameraFrames.
camera-module.js reports:
- enabled
- connected
- permissionGranted
- permissionCheckedAt
- active
- lastFrameAt
- lastError
- lastErrorAt
- width
- height

It also supports camera start/stop and snapshot operations.

## 6. gRPC / Protobuf
Shared contract exists at:
C:\Users\MPEZ\.beast-workspace\chain\server\proto\beast.proto
and Android generated-source input:
C:\Users\MPEZ\.beast-workspace\chain\android\app\src\main\proto\beast.proto

DeviceService includes:
- Enroll
- Heartbeat
- CommandStream

AgentMessage oneof includes:
- heartbeat
- command_result
- event
- camera_frame

CameraFrame contains:
- device_id
- jpeg
- unix_ms
- width
- height

The server grpc implementation keeps a stream per device and sends commands through it.

## 7. Server
Server source:
C:\Users\MPEZ\.beast-workspace\chain\server\src

Important:
- server.js
- grpc-server.js
- camera-module.js
- db.js
- grpc-e2e.js
- grpc-smoke.js
- smoke.js
- tenant-data.json
- admin-auth.json

package.json:
name: beast-core-server
version: 0.1.0
type: module
start: node src/server.js
dependencies include @grpc/grpc-js and @grpc/proto-loader.

There are two server layers:
1. basic core HTTP server.js on 127.0.0.1:8787 by default;
2. grpc-server.js, which also serves the authenticated admin HTTP API/UI and gRPC.

The development environment has also used ngrok/cloudflared to expose the gRPC endpoint.

## 8. Admin Panel
Admin files:
C:\Users\MPEZ\.beast-workspace\chain\admin\index.html
C:\Users\MPEZ\.beast-workspace\chain\admin\user.html

grpc-server.js serves the admin UI and authenticated API.
It has login/session handling, clients/users/devices, enrollment codes, audit logging, camera commands and APK debug download endpoints.

Important current APK endpoints in grpc-server.js:
GET /api/debug-apk-info
GET /api/debug-apk

The APK endpoint reads:
C:\Users\MPEZ\.beast-workspace\chain\android\app\build\outputs\apk\debug\app-debug.apk
and exposes it as beast-client-latest.apk for an authenticated platform admin.

## 9. Device/Camera State
Server stores device records in:
C:\Users\MPEZ\.beast-workspace\chain\server\src\tenant-data.json

Database:
C:\Users\MPEZ\.beast-workspace\chain\server\data\beast.db
plus -shm and -wal.

Media directory:
C:\Users\MPEZ\.beast-workspace\chain\server\data\media

Camera snapshots can be persisted under media\images\<deviceId>.

## 10. Verified Runtime Evidence
Recent runtime history is important.

The Android camera pipeline produced real frames.
Historical logs included:
BeastCamera: FRAME_OK #90 1280x960 jpeg=57838
BeastCamera: FRAME_OK #120 1280x960 jpeg=57790
BeastGrpc: SEND_FRAME with observer=true
BeastGrpc: SEND_HEARTBEAT with observer=true
BeastGrpc: SEND_EVENT device.info with observer=true

Later server-side diagnostics showed repeated:
STREAM_DATA <device> [ 'cameraFrame', 'payload' ]
and:
CAMERA_RAW <device> true object [ 'deviceId', 'jpeg', 'unixMs', 'width', 'height' ] <~57KB>

This proves the Android-to-gRPC transport was reaching the server with real JPEG camera payloads.
Do not assume the dashboard presentation is therefore fixed; that was the remaining area being debugged.

## 11. Latest Server Camera Handler
grpc-server.js currently contains a cameraFrame handler that:
- receives m.cameraFrame
- converts jpeg to Buffer
- stores the latest frame in cameraFrames
- records width/height/unixMs/receivedAt
- clears camera errors
- updates device lastSeen
- persists tenant state
- logs FRAME_RECEIVED
- catches and logs FRAME_HANDLER_ERROR

Recent debugging patches were created around frame handling because the server was seeing raw cameraFrame messages but the visible panel still needed verification.

## 12. Camera Permission / Consent Model
MainActivity explicitly requests Android CAMERA permission.
For a remote camera command:
- if permission is absent, it prompts the user to grant Android camera access;
- after permission, the pending command can be confirmed;
- there is an additional Beast camera remote-consent preference;
- managed/device-owner flow can avoid repeated user confirmation according to the current implementation.

The panel must distinguish:
- Android permission state
- Beast consent/approval state
- connected stream
- active live frame state
- last frame/error.

Do not reduce the camera UI to only a generic "request camera" button.

## 13. Latest Build
A clean build was performed from the real Beast Android project.

Command:
gradle clean assembleDebug --no-daemon

Result:
BUILD SUCCESSFUL in 35s
43 actionable tasks: 20 executed, 23 from cache.

APK:
C:\Users\MPEZ\.beast-workspace\chain\android\app\build\outputs\apk\debug\app-debug.apk

Verified size:
8,948,863 bytes.

A copied desktop build also existed at:
C:\Users\MPEZ\Desktop\Beast-clean-debug.apk

The clean-build log is:
C:\Users\MPEZ\.beast-workspace\chain\android\clean-build-recovery.log

## 14. Server Runtime Ports
A recent verified port check showed gRPC listening on:
0.0.0.0:50051
and the development/admin HTTP server on:
127.0.0.1:8787

The project has also used an exposed gRPC endpoint in Android configuration:
0.tcp.in.ngrok.io:18654

MainActivity currently contains:
SERVER_HOST = 0.tcp.in.ngrok.io
SERVER_PORT = 18654
SERVER_TLS = false

Verify live connectivity before changing these values.

## 15. Latest Debugging Situation
The core transport is much further along than the visible panel suggested.
Real frames were being produced and received as cameraFrame messages.
The remaining task was to make the Beast panel accurately represent the camera state and actually display/use the received frame rather than appearing stuck around permission/request state.

The correct debugging strategy is:
1. inspect current admin HTML and grpc-server APIs;
2. verify the authenticated device page calls camera status/snapshot/live endpoints;
3. verify the latest frame is accessible from the server;
4. verify browser-side rendering receives the frame;
5. only then modify UI/server code;
6. rebuild only the Android app if Android code changes;
7. restart server after server changes;
8. test end-to-end again.

Do not rewrite the entire Beast architecture.

## 16. Important Patch/Repair History
The root and android directories contain many historical patch scripts. Important examples include:
- patch-camera-consent.js
- patch-camera-consent2.js
- patch-camera-error-server.js
- patch-camera-info.js
- patch-camera-stop-main.js
- patch-camera-watchdog.js
- patch-client-errors.js
- patch-client-sendlogs.js
- patch-frame-debug.js
- patch-frame-handler.js
- patch-grpc-logs.js
- patch-ready-stream.js
- patch-serialize-grpc.js
- repair-camera-newlines.js
- repair-camera-package.js
- repair-frame-handler.js
- repair-main.js
- fix-grpc-observer.js
- fix-grpc-methods.js
- replace-commandstream.cjs

These are historical tooling. Do not blindly rerun them. Inspect current source first.

## 17. Important Project Decisions
- Beast is one project.
- Camera is a Beast module.
- Existing implementation must be preserved and repaired rather than replaced wholesale.
- Actual files/logs are the source of truth.
- Build/test/debug repeatedly instead of assuming a fix worked.
- Do not ask the user to repeat project information that can be recovered from the workspace/history.
- Do not confuse the Beast dashboard with the ChatGPT attachment panel.
- APK generation and APK presentation/download are separate concerns.

## 18. APK / Artifact Management
The current Beast server already has authenticated debug APK endpoints:
- /api/debug-apk-info
- /api/debug-apk

The server serves the latest debug APK from the Android build output and names the download:
beast-client-latest.apk

This is the correct Beast-panel-side mechanism for making the current APK available through the Beast admin panel.
The ChatGPT conversation's own file attachment panel is a separate platform capability and is not the same thing as the Beast admin panel.

## 19. Important Historical Tool Evidence
The previous Beast work used the Windows development machine:
D5-112468
device ID:
3a13a29b-3da8-4169-b597-ea9bbcffe212

The workspace and recent tool history confirmed:
- actual Android source files exist;
- actual server source exists;
- actual admin panel exists;
- clean APK exists;
- server was running;
- camera frames were being sent;
- server was receiving cameraFrame messages.

## 20. Known Current Risks / Unknowns
Do not claim the camera dashboard is fully fixed solely because frames reach gRPC.
The exact browser-side live-frame rendering path must still be verified against the current admin HTML and API routes.
Also verify the currently running server process is using the current grpc-server.js after the latest patches.
Avoid assuming an old process is current.

## 21. Exact Next Action
Continue from the existing Beast project.

First inspect:
- admin\index.html
- admin\user.html
- current grpc-server.js camera/admin routes
- current camera-module.js

Trace exactly how the panel gets camera status/frame data.
Then test the live endpoint against the current cameraFrames state.
If the server has the frame but the UI does not display it, fix the panel path/UI rather than changing Android camera capture.

Only after the panel path is confirmed should another Android build be considered.

## 22. Canonical Files
Canonical project root:
C:\Users\MPEZ\.beast-workspace\chain

Canonical Android build:
C:\Users\MPEZ\.beast-workspace\chain\android\app\build.gradle.kts

Canonical Android camera:
C:\Users\MPEZ\.beast-workspace\chain\android\app\src\main\java\com\beast\agent\camera\CameraStreamer.kt

Canonical Android camera service:
C:\Users\MPEZ\.beast-workspace\chain\android\app\src\main\java\com\beast\agent\CameraAgentService.kt

Canonical gRPC client:
C:\Users\MPEZ\.beast-workspace\chain\android\app\src\main\java\com\beast\agent\GrpcAgentClient.kt

Canonical server gRPC:
C:\Users\MPEZ\.beast-workspace\chain\server\src\grpc-server.js

Canonical camera module:
C:\Users\MPEZ\.beast-workspace\chain\server\src\camera-module.js

Canonical admin:
C:\Users\MPEZ\.beast-workspace\chain\admin

Canonical database:
C:\Users\MPEZ\.beast-workspace\chain\server\data\beast.db

Canonical latest debug APK:
C:\Users\MPEZ\.beast-workspace\chain\android\app\build\outputs\apk\debug\app-debug.apk

## 23. Continuity Instructions
This document is the persistent Beast continuity handoff.

The next Beast ChatGPT must inspect this file and the actual workspace before asking the user to repeat anything.

Do not restart Beast.
Do not recreate the project.
Do not assume the camera is broken on Android merely because the panel is wrong.
Use the verified evidence: Android was producing JPEG frames and the server was receiving cameraFrame messages.
Continue from the panel/frame-display debugging state.

THIS IS THE STATE THE NEXT BEAST CHAT SHOULD START FROM.



## 24. WebRTC Camera Architecture (2026-09-26)
Live camera is being migrated from JPEG-over-gRPC display to WebRTC media transport.

Final intended flow:
Admin/User Panel <-> authenticated WebSocket signaling bridge <-> Beast Server <-> gRPC CommandStream <-> Android WebRTC peer
Android Camera2Capturer -> WebRTC VideoTrack -> SRTP/ICE -> browser <video>.

gRPC remains the fundamental Beast device/control/signaling transport. WebRTC carries media only.
Browser signaling is bridged through the Beast HTTP server because normal browsers do not natively consume Beast's native gRPC stream.

Android WebRTC source:
android\app\src\main\java\com\beast\agent\camera\WebRtcCameraStreamer.kt
Dependency:
io.github.webrtc-sdk:android:150.7871.01
Capture target: 1280x720 at 30 FPS.
Current STUN: stun:stun.l.google.com:19302 (development). Production should add controlled STUN/TURN infrastructure.

Snapshots remain JPEG assets. The WebRTC sink periodically refreshes the latest JPEG used by the snapshot endpoint, while live media does not pass through the server.

## 25. WebRTC Signaling Contract
Browser connects to /ws/camera/<deviceId> using the authenticated Beast session cookie.
Server forwards browser start/answer/ICE messages to Android through gRPC command type WEBRTC_SIGNAL.
Android sends SDP/ICE back as the existing gRPC Event type webrtc.signal.
Android sends camera.webrtc.ready when the WebRTC camera peer is initialized.
Server forwards the ready event to the browser, which then requests the Android SDP offer.

Current server implementation:
server\src\grpc-server.js
server dependency: ws
camera state is exposed through camera-module.js and cameraWebRtcActive.

Current APK build after WebRTC integration:
android\app\build\outputs\apk\debug\app-debug.apk
Desktop copy:
C:\Users\MPEZ\Desktop\Beast-webrtc-debug.apk

Build verification:
gradle assembleDebug --no-daemon -> BUILD SUCCESSFUL
APK size verified: 57,338,422 bytes.

Important: end-to-end WebRTC media has not yet been verified against a newly installed APK on the phone. The next test must install this build, start an explicit camera session, and verify SDP offer/answer, ICE connectivity, browser video frames, latency, and snapshot freshness.


## 26. WebRTC Test Runtime + APK Size Fix (2026-09-26)
The first WebRTC APK appeared offline in the panel because the Android client was hardcoded to the old ngrok gRPC endpoint 0.tcp.in.ngrok.io:18654, while no ngrok tunnel was running on the PC. A temporary tunnel was created, then a fresh runtime was started on separate ports so the new WebRTC server code could run without killing the existing protected process.

New development runtime:
- Admin HTTP: 127.0.0.1:8788
- gRPC: 0.0.0.0:50052
- Cloudflare panel tunnel: https://cookbook-milwaukee-twelve-continuous.trycloudflare.com
- Current ngrok gRPC endpoint: 0.tcp.in.ngrok.io:25961
- Android MainActivity and test-camera settings now point to port 25961.

The new runtime is confirmed READY for both admin HTTP and gRPC and contains the WebRTC signaling changes.

APK size optimization:
- WebRTC universal APK was 57,338,422 bytes because native WebRTC libraries for arm64-v8a, armeabi-v7a, x86 and x86_64 were bundled.
- For the current TECNO LK7k test device, defaultConfig now filters to arm64-v8a only.
- New APK: android\\app\\build\\outputs\\apk\\debug\\app-debug.apk
- New APK size: 21,325,604 bytes (~21.3 MB), a major reduction.
- Desktop copy: C:\\Users\\MPEZ\\Desktop\\Beast-webrtc-debug.apk
- Verified native libraries are only under lib/arm64-v8a/.

Important: this is a development tunnel/runtime. The ngrok TCP port is ephemeral. Before treating the client as a stable build, replace the hardcoded tunnel endpoint with a stable production endpoint/configuration and keep ABI-specific packaging for direct APK distribution. WebRTC end-to-end media still needs phone installation/testing.


## 27. Offline Fix — CameraAgentService Endpoint Mismatch (2026-09-26)
The v6 APK still showed the enrolled TECNO device as offline. Root cause was confirmed in source: MainActivity had been changed to the new ngrok gRPC port 25961, but the actual long-running CameraAgentService (the component that maintains the persistent command stream after enrollment) still had its fallback constants at 0.tcp.in.ngrok.io:18654. Since enrolled devices start CameraAgentService, the phone was attempting the dead old endpoint and the new Beast runtime saw no device stream.

Fix:
- CameraAgentService fallback HOST remains 0.tcp.in.ngrok.io.
- CameraAgentService fallback PORT changed 18654 -> 25961.
- versionCode 7, versionName 0.5.2-webrtc.
- arm64-only ABI remains enabled.
- Build: BUILD SUCCESSFUL in 33s.
- APK: android\\app\\build\\outputs\\apk\\debug\\app-debug.apk
- APK size: 21,285,588 bytes (~20.3 MiB).
- Desktop copy refreshed: C:\\Users\\MPEZ\\Desktop\\Beast-webrtc-debug.apk

The active development gRPC tunnel is 0.tcp.in.ngrok.io:25961 -> local 50052, and the new Beast runtime is 127.0.0.1:8788 for admin plus 0.0.0.0:50052 for gRPC. The next phone test must install this v7 APK; no source-side camera/WebRTC rebuild is needed for this offline issue.


## 28. WebRTC Reconnect + Live Camera Controls (2026-09-26)
User testing confirmed the first WebRTC session could show live video, but reopening the camera view after closing the panel viewer did not restore video even though the Android camera indicator showed the camera remained active.

Root cause: the server WebSocket close handler was incorrectly setting cameraWebRtcActive=false when only the browser viewer disconnected. The Android WebRTC camera session was still active. The server now preserves WebRTC-active state across browser viewer reconnects, stores the latest camera.webrtc.ready details, and sends camera_ready immediately to a newly connected authorized viewer. Android emits camera.webrtc.stopped when the camera session actually stops.

New live controls:
- Back / Front camera switching from the viewer.
- Zoom 1x to 3x using viewer-side video scaling plus +/- and slider controls.
- Fullscreen viewer.
- Snapshot button directly inside the live viewer.
- Existing snapshot API remains the source for saved snapshots.

Android WebRTC now supports CameraVideoCapturer.switchCamera with explicit requested facing state.
Server WebSocket accepts switch_camera and forwards it through the existing gRPC WEBRTC_SIGNAL command path.

New development runtime:
- Admin HTTP: 127.0.0.1:8789
- gRPC: 0.0.0.0:50053
- gRPC ngrok endpoint: 0.tcp.in.ngrok.io:28682
- Cloudflare panel: https://ebook-liz-sheffield-viewers.trycloudflare.com
- Cloudflare tunnel verified HTTP 200.

Android build:
- versionCode 8
- versionName 0.5.3-webrtc-controls
- arm64-v8a only
- APK: android\\app\\build\\outputs\\apk\\debug\\app-debug.apk
- APK size: 21,285,596 bytes (~20.3 MiB)
- Build verified BUILD SUCCESSFUL in 47s.
- Desktop copy refreshed: C:\\Users\\MPEZ\\Desktop\\Beast-webrtc-debug.apk

Required next test: install v0.5.3-webrtc-controls, open the new panel, start camera once, close/reopen the device viewer without stopping the camera, verify WebRTC reconnect, then test Back/Front, zoom, fullscreen and Snapshot.


## 29. Permanent Android Endpoint Stability Fix (2026-09-26)
A repeated offline condition after new APK builds was traced to transport endpoint drift, not the camera/WebRTC implementation.

Root cause:
- Android stores server_host/server_port in SharedPreferences.
- Earlier development builds were pointed at different temporary ngrok TCP ports (for example 25961 and 28682) while different Beast server instances were running on different local ports.
- Installing a new build did not automatically migrate an already-enrolled device's persisted endpoint, so the phone could report "Connected to Beast Core" while connected to a different Beast server instance than the panel was reading.
- The panel then correctly showed that device as offline because its canonical server had no active gRPC command stream for the device.

Permanent code fix:
- Added android/app/src/main/java/com/beast/agent/BeastServerConfig.kt as the single source of truth for the Beast Core endpoint.
- Current canonical development endpoint: 0.tcp.in.ngrok.io:28682 -> local gRPC 50053.
- Added CONFIG_VERSION=3 endpoint migration.
- MainActivity now migrates persisted server_host/server_port/server_tls whenever the endpoint config version changes, before starting the agent service.
- CameraAgentService uses BeastServerConfig instead of its own duplicated host/port constants.
- Enrollment/test connections also use BeastServerConfig.
- Ordinary APK builds must no longer change the endpoint. A transport change is an explicit endpoint migration.
- Version: 0.5.4-stable-endpoint, versionCode 9.

Canonical runtime currently running for this fix:
- Admin HTTP 127.0.0.1:8789
- gRPC 0.0.0.0:50053
- ngrok TCP 0.tcp.in.ngrok.io:28682 -> 50053
- Panel Quick Tunnel: https://ebook-liz-sheffield-viewers.trycloudflare.com

Build verification:
- BUILD SUCCESSFUL in 44s.
- APK: android\\app\\build\\outputs\\apk\\debug\\app-debug.apk
- APK size: 21,285,592 bytes.
- Desktop copy refreshed: C:\\Users\\MPEZ\\Desktop\\Beast-webrtc-debug.apk

Important infrastructure note:
- The current ngrok TCP endpoint is a development endpoint. It remains stable while that tunnel process remains alive, but a future ngrok tunnel restart can allocate a different public port.
- The actual production-grade permanent solution is a stable server hostname/tunnel rather than a Quick Tunnel/ephemeral TCP endpoint. Cloudflare's current documentation says Quick Tunnels generate random trycloudflare.com hostnames and are intended for development, while stable named tunnels require a domain; Cloudflare's current public-hostname documentation also notes public gRPC hostname deployment is not currently supported. Therefore the code now prevents APK-build drift, while permanent deployment still needs a stable gRPC transport endpoint.

Next test:
1. Install 0.5.4-stable-endpoint from the panel.
2. Open Beast Agent once so endpoint migration v3 executes.
3. Confirm the phone still says Connected to Beast Core.
4. Refresh the panel device list; the device should appear online against the same 50053 server.
5. Then test camera reconnect and the new controls.

## 30. Endpoint Fix Hardened in Long-Lived Android Service (2026-09-26)

- The offline panel state was traced to a real lifecycle gap in the previous endpoint fix.
- MainActivity migrated SharedPreferences to `0.tcp.in.ngrok.io:28682`, but the long-lived `CameraAgentService` could already be running after an APK update and therefore did not necessarily execute MainActivity migration before reconnecting.
- `CameraAgentService.connect()` is now hardened to write the canonical `BeastServerConfig` endpoint into SharedPreferences immediately before opening the gRPC stream.
- This removes the dependency on the Activity being opened after an APK update.
- `GrpcAgentClient` version reporting was also corrected to `0.5.4` for enrollment, heartbeat, and device-info metadata. Previous stale values were `0.5.3` / `0.5.0`.
- New build completed successfully with APK size `21,326,368` bytes and timestamp `2026-09-26 20:29:03`.
- APK copied to `C:\Users\MPEZ\Desktop\Beast-webrtc-debug.apk`.
- Canonical development transport remains `0.tcp.in.ngrok.io:28682 -> 127.0.0.1:50053`.
- Existing old runtimes still present during debugging: server `50051`, server `50052`, and new server `50053`; do not treat the old runtimes as the canonical Beast Core.
- Required validation: install the newly built APK, open Beast Agent once, confirm the panel changes from offline to online, then test camera/WebRTC. The app's service itself now enforces the endpoint even if MainActivity is not opened.
## 31. WebRTC Viewer Reconnect Hardening + APK 0.5.5 (2026-09-26)

- Reproduced/diagnosed the intermittent second-open video failure path: Android kept the camera capture alive but reused the previous browser PeerConnection after the viewer disconnected.
- WebRtcCameraStreamer now creates a fresh PeerConnection for every viewer `start` signal while preserving the active camera capture/track.
- Admin user portal now reconnects WebSocket/WebRTC automatically after signaling or peer disconnection when the device and camera are still active.
- Browser signaling uses the current socket instance checks so stale sockets cannot send answers/ICE into a newer viewer session.
- Video playback now explicitly retries `play()` after metadata and connection-state failures schedule a reconnect.
- Camera controls remain Back/Front, Snapshot, 1x, +/- zoom, slider 1-3x, and Fullscreen.
- Android version bumped to `0.5.5-webrtc-reconnect`, versionCode 10.
- Build succeeded at 20:43:38 with APK size `21,285,600` bytes.
- APK copied to `C:\Users\MPEZ\Desktop\Beast-webrtc-debug.apk` and is served by `/api/debug-apk`.
- Local panel verification confirmed `/user.html` contains the WebRTC reconnect logic.
- Canonical Beast Core remains 50053 and panel remains 8789; old 50051/8787 runtime was terminated during this debugging session.
- Endpoint enforcement in CameraAgentService remains active, so the Android service writes the canonical endpoint before each gRPC connection cycle.
- Next validation: install 0.5.5, verify panel stays Online, start camera, close/reopen viewer multiple times, then test Back/Front, Snapshot, zoom and Fullscreen.

## 32. Reliable WebRTC Camera + Media UI Fix (2026-09-26)

User testing of v0.5.5 found three concrete problems: live video worked on the first session but could fail after stop/reopen while the Android camera indicator remained active; Back/Front button active state could lag or jump incorrectly; and snapshots were being appended directly into the live viewer instead of being organized as media.

Root causes/fixes:
- Browser ICE candidates could arrive before the offer was applied. user.html now buffers remote ICE candidates until setRemoteDescription succeeds, then flushes them into the new RTCPeerConnection.
- Browser viewer sessions now have a local session generation guard so stale WebSocket messages cannot affect a newer viewer session.
- camera.webrtc.ready is now emitted by Android only after the first WebRTC camera frame, instead of immediately after starting capture. This prevents the browser from negotiating before the camera is actually producing frames.
- Camera switch acknowledgements now use a dedicated camera.webrtc.camera_switched event. A switch no longer reuses camera.webrtc.ready, so switching cannot accidentally trigger a second viewer start/offer cycle.
- The panel Back/Front buttons now use explicit active state driven by the confirmed camera-facing event.
- The 3-second device refresh no longer overwrites live WebRTC status messages while a viewer session is active.
- Snapshot results are no longer inserted into the live viewer. A dedicated Media button opens a saved-snapshot list with one row per photo; selecting a row opens the full image in a modal viewer.
- Existing server GET /api/device/:id/camera/snapshots and /api/media/:id routes are now used by the Media UI.

Current source changes:
- admin\\user.html: WebRTC ICE buffering/session guard, camera button state, media list/modal, snapshot UI cleanup.
- android\\app\\src\\main\\java\\com\\beast\\agent\\CameraAgentService.kt: first-frame ready event and camera-switched event.
- server\\src\\grpc-server.js: camera.webrtc.camera_switched forwarding and state persistence.

New Android build:
- versionCode 11
- versionName 0.5.6-webrtc-reliable-camera
- APK: android\\app\\build\\outputs\\apk\\debug\\app-debug.apk
- APK size: 21,285,600 bytes
- Desktop copy: C:\\Users\\MPEZ\\Desktop\\Beast-webrtc-debug.apk
- BUILD SUCCESSFUL in 46s.

Current development runtime:
- Admin HTTP: 127.0.0.1:8789
- gRPC: 0.0.0.0:50053
- Canonical Android gRPC endpoint: 0.tcp.in.ngrok.io:28682 -> 50053
- Current Cloudflare quick panel tunnel for port 8789: https://ebook-liz-sheffield-viewers.trycloudflare.com

Server source syntax check passed with node --check after the changes. The server was restarted on the current 8789/50053 runtime after the source changes.

Required end-to-end test for v0.5.6:
1. Install v0.5.6 on the test phone.
2. Open the current panel and start the camera.
3. Verify live video appears after first-frame readiness.
4. Stop camera, wait for the camera indicator to disappear, start again, and verify live video returns.
5. Repeat open/close/reopen viewer multiple times without reinstalling.
6. Switch Back -> Front -> Back and verify the blue active state follows the confirmed physical camera.
7. Test 1x, +, -, slider, and fullscreen without visible UI lag or state jumps.
8. Take several snapshots; confirm they do not appear in the live viewer.
9. Open Media; confirm each saved photo appears as a separate row and opens as the actual full image.
10. Check server logs and camera state if any live session fails; do not assume snapshot success means WebRTC is healthy.


Startup hardening added after this camera fix:
- BeastStart.ps1 had a malformed historical ngrok block containing literal escape text and empty command arguments.
- That block was replaced with a valid guard that deliberately does not create a new ephemeral ngrok TCP tunnel, because a new port would break the canonical Android endpoint.
- BeastStart.ps1 now starts/keeps the 8789 admin server and Cloudflare tunnel, while preserving an already-running canonical ngrok 28682 gRPC tunnel.
- GrpcAgentClient enrollment/heartbeat/device-info version reporting is now 0.5.6.
- The v0.5.6 APK was rebuilt after this version-reporting change and the APK timestamp advanced to 2026-09-26 21:11:50; size remains 21,285,600 bytes.


## 33. Continuity + Backup Infrastructure (2026-09-26)

A dedicated continuation/recovery system was added so a new ChatGPT session can recover Beast without restarting the project.

New files:
- BEAST_CONTINUATION_PROMPT.md — 639-line operational continuation prompt covering architecture, current runtime, exact paths, WebRTC, camera behavior, debugging method, build/signing tools, startup behavior, testing and tool roles.
- BEAST_BACKUP_RECOVERY.md — source/state/secret backup architecture, new-PC recovery procedure, APK signing recovery, GitHub/private-repository plan and live-backup procedure.
- .gitignore — initial safe source-repository exclusions for build output, APKs, logs, databases, media, secrets and keystores.
- BeastAutoBackup.ps1 — prepared scheduled Git commit/push script. It intentionally does nothing until Git is installed and the local repository/remote are initialized.

Current backup status:
- Git is NOT installed/available in PATH on the development PC yet.
- Therefore a live GitHub backup is NOT active yet.
- The recommended permanent solution is a private GitHub repository for source/documentation plus a separate encrypted backup for release keystore, credentials, database/state and private media.
- After Git installation and private-repository creation, configure BeastAutoBackup.ps1 in Windows Task Scheduler every 10-15 minutes.

Signing documentation:
- Current Beast build is debug-signed only; no custom release signingConfig exists yet.
- keytool is available from the installed Microsoft JDK.
- Android SDK Build Tools provide apksigner and zipalign for the future release-signing pipeline.
- Release keystore must never be committed to Git and must have at least two encrypted backups.

Current Android build environment observed:
- Gradle 8.14.2
- Microsoft OpenJDK 17.0.20.1 system installation
- Android project Java/Kotlin toolchain 21
- Android SDK Build Tools 35.0.0 and 36.1.0 installed
- compileSdk/targetSdk 36, minSdk 26, arm64-v8a

The next Beast collaborator must read BEAST_CONTINUATION_PROMPT.md and BEAST_BACKUP_RECOVERY.md before asking the user to repeat project information.

## 2026-09-26 CONTINUITY CHECKPOINT — BACKUP CHAT HANDOFF

The user now has a separate backup ChatGPT conversation for Beast continuity. This workspace remains the authoritative source of truth.

Before ending any Beast work session:
1. Save the actual code/config changes in the workspace.
2. Update BEAST_CONTINUATION_PROMPT.md with the latest verified state and exact stopping point.
3. Update BEAST_MASTER_HANDOFF.md with significant progress, tests, unresolved issues, and next action.
4. Update BEAST_BACKUP_RECOVERY.md when backup/build/recovery infrastructure changes.
5. Confirm the automatic Git backup has committed/pushed the latest source and documentation.
6. Do not claim the backup is current until Git status/history/remote state or the backup log provides evidence.

If another ChatGPT session takes over, it should read the latest versions of these documents and inspect the workspace/Git state before doing work. It must continue from the actual stopping point rather than restarting Beast.

Current known development checkpoint:
- Beast architecture remains Admin Panel -> Core Server -> Android Agent -> Core Server -> Admin Panel.
- Camera remains a Beast module, not the whole project.
- gRPC remains the control/signaling transport; WebRTC carries live camera media.
- Android versionCode 11 / versionName 0.5.6-webrtc-reliable-camera is the documented current Android source state.
- Canonical Android endpoint is 0.tcp.in.ngrok.io:28682 -> local gRPC 50053.
- Current known WebRTC investigation endpoint is final browser/panel visual playback verification; do not rebuild camera capture blindly.
- Private GitHub repository is abhishek871880/beast on main.
- Automatic live source/documentation backup is configured through BeastLiveBackup.ps1 and the Windows Startup launcher.
- Build artifacts, APKs, logs, databases/media, credentials/tokens, and keystores remain excluded from normal Git source backup.

Resume command for a future ChatGPT:
"Continue Beast from the latest state. Read the continuation and handoff files, inspect Git/runtime, and tell me exactly where the previous session stopped before changing anything."


## 2026-09-26 23:20:13 +05:30 — WEBRTC RELIABILITY / PANEL UI CHECKPOINT

Latest development work:
- Investigated the repeated live-camera failure after the first successful WebRTC session.
- Server WebRTC signaling now has explicit viewer-session tracking per device.
- A new browser WebSocket replaces/ closes the previous viewer socket for the same device.
- start creates/refreshes a viewer session; answer/ICE/switch messages are validated against the active viewer session.
- Android WebRTC signals forwarded by the server are tagged with the current viewer session.
- Server clears the viewer session when the camera stops or the viewer socket closes.
- Admin panel now creates a viewer session and has a bounded WebRTC negotiation retry/ recovery loop instead of a single start attempt.
- Browser clears the negotiation watchdog after remote SDP is accepted or the peer reaches connected.
- WebRTC reconnect/recovery no longer blindly rebuilds the whole Beast camera module.
- Admin /user.html is explicitly served with no-store/no-cache headers so the old cached portal cannot mask the current UI.
- Current served panel was verified HTTP 200 and contains the Media control, WebRTC handshake logic, viewerSession logic, and tactile button styling.
- Camera controls now have hover/pressed/active visual feedback and smoother transitions.
- General panel buttons also have tactile pressed feedback.
- BeastStart.ps1 was corrected so a server started by the startup script receives the canonical ADMIN_PORT=8789 and GRPC_ADDR=0.0.0.0:50053 environment instead of silently falling back to historical 8787/50051.
- Current server syntax check passed.
- Current admin JavaScript syntax check passed.
- Current runtime is listening on 127.0.0.1:8789 and 0.0.0.0:50053.
- Current Beast server error log is empty at this checkpoint.
- No Android source change was required for this server/admin reliability pass, so the existing versionCode 11 / versionName 0.5.6-webrtc-reliable-camera APK remains the current Android artifact.
- Final phone/browser WebRTC playback still requires real user-side interaction; do not claim the repeated live session is fixed until start -> stop -> start -> live has been exercised on the actual phone/panel.

NEXT TEST:
1. Hard-refresh/reopen the current panel URL.
2. Confirm Media is visible.
3. Start camera and confirm live video.
4. Stop and wait for the camera status to leave Live streaming.
5. Start again.
6. Repeat start/stop at least 3 times.
7. Test Back -> Front -> Back.
8. Test Snapshot -> Media -> open full image.
9. Verify pressed/active button feedback feels consistent.
10. If any WebRTC attempt fails, inspect the current server logs and browser signaling state before changing Android capture code.

CONTINUITY RULE:
Update this checkpoint and the master/backup/new-chat documents after each significant debugging step. Verify Git/live-backup state before ending the session.


## 2026-09-26 — Canonical panel/tunnel checkpoint
- Canonical public Beast Quick Tunnel remains: https://ebook-liz-sheffield-viewers.trycloudflare.com
- Canonical user camera panel is /user.html; root / is the platform-admin Beast Control panel by design.
- Verified live /user.html returns HTTP 200 and contains Media UI, WebRTC handshake/recovery, and viewer-session logic.
- Old field-viewers.trycloudflare.com was tested and no longer resolves.
- BeastStart.ps1 was hardened to keep exactly one canonical Cloudflare tunnel and clean stale cloudflared processes before starting a replacement.
- Current local Beast runtime remains Admin 8789 / gRPC 50053.
- Do not claim the camera/WebRTC reliability issue is fixed until the current /user.html is tested from the real phone/browser.
- Next real-device test: open canonical /user.html, verify Media is visible, then test Start -> live video -> Stop -> Start repeatedly, Back/Front switching, Snapshot -> Media, and tactile controls.


## 2026-09-27 — SINGLE CANONICAL PANEL
- Beast testing is now standardized to ONE public URL only: https://ebook-liz-sheffield-viewers.trycloudflare.com/
- Root `/` now serves the canonical combined Beast Control Panel based on the latest camera/user UI.
- The canonical panel includes device control, camera, WebRTC live viewer, snapshot, Media, camera controls, and Download latest APK.
- Platform-admin sessions are supported directly by the canonical panel; no separate user panel is needed for testing.
- `/user.html` is retired and returns HTTP 410. Do not use it.
- Old `field-viewers.trycloudflare.com` tunnel was verified dead.
- Old admin index is no longer served at `/`; root is the only public panel route for testing.
- Canonical server runtime is `server/src/grpc-server-canonical.js`, Admin 8789, gRPC 50053. BeastStart.ps1 now launches the canonical server.
- Latest APK on server: 21,285,600 bytes, built 2026-09-26 21:11:50. Download is exposed through the canonical panel after authentication.
- Public root verified HTTP 200 and contains canonical panel, Media, WebRTC handshake, and APK download UI.
- Do not claim camera reliability fixed until the phone is updated to the latest APK and the single canonical panel is tested.

## Checkpoint 2026-09-27 00:50 +05:30 — Canonical camera panel source fixed
- Root cause found: server was serving admin/index.html, but index.html was an older camera UI implementation missing viewerSession/bounded WebRTC handshake/Media implementation.
- admin/canonical.html contained the newer WebRTC reliability + Media implementation.
- Replaced admin/index.html with canonical.html; SHA-256 now C421DD8FD527BCFBDECFDB373A21F118D16B66DDFFBB42FBF88CE0EB75185852.
- Restarted Beast Core on canonical 8789/50053.
- Verified public ngrok panel HTTP 200 and that served HTML contains viewerSession, beginRtcHandshake, Media, switch_camera, crypto.randomUUID.
- The Android agent was already producing cameraFrame traffic and WebRTC signaling, so the immediate mismatch was the stale browser panel, not absence of camera capture.
- Do not claim WebRTC fully proven until user tests the newly served canonical panel.


## Checkpoint 2026-09-27 — Canonical panel and server ops cleanup
- Root cause of User Portal confusion: admin/index.html had been replaced with admin/canonical.html, which is the user portal. This was corrected: admin/index.html is now the actual Beast Admin panel and contains the updated WebRTC reliability code and camera Media UI.
- Old panel copies moved under admin/archive; user.html remains a deliberate retired-panel page and is not the canonical panel.
- Cloudflare Quick Tunnel is disabled for Beast panel to eliminate URL/panel confusion. Current canonical public panel tunnel is ngrok HTTP -> 127.0.0.1:8789. gRPC remains ngrok TCP -> 50053.
- Server operations reorganized under server/ops: start scripts, tunnel binaries/material, server/tunnel/test logs, active tools, and archived repair scripts.
- server/ops/README.md documents the layout and restart procedure.
- Verified public root currently returns title Beast Admin, contains Beast Control, viewerSession and Media/WebRTC code; /user.html returns the retired page.
- Do not claim live WebRTC fully proven until the user tests the corrected Beast Admin panel.



### 2026-09-27 WebRTC refresh bug checkpoint
- Reproduced/diagnosed the remaining live-camera refresh failure.
- Root cause: a newly opened admin WebSocket was receiving the previous viewerSession in camera_ready, and admin/index.html was overwriting its freshly generated viewer session with that stale session. Android intentionally ignores a repeated start for the same completed viewer session, so after browser refresh the phone camera remained active but no new offer/track negotiation occurred.
- Fix applied: admin no longer adopts viewerSession from camera_ready; server no longer sends the previous viewerSession in camera_ready. Each new browser page now starts with a fresh viewerSession and forces a fresh Android peer/offer.
- Server restarted after patch on HTTP 8789 / gRPC 50053. node --check server/src/grpc-server.js passed.
- Android APK does not need rebuilding for this server/admin-only fix.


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

## 2026-09-27 — Physical session-reuse fix VERIFIED
- User physically tested the latest camera session-reuse fix and confirmed the camera behavior is now working perfectly.
- Refresh while Camera is active now reconnects to the existing Android/WebRTC session instead of forcing a stop/start.
- Back then immediate Camera re-entry also reuses the active session.
- The Android camera/session remains warm during the valid lease; the browser viewer is the disposable layer.
- Re-entry starts a fresh browser-side 60-second inactivity window.
- The existing untouched 60-second inactivity expiry remains the real session shutdown path.
- No Android/APK change was required for this fix; the verified Android baseline remains 0.5.10-media-toggle.
- The final server fix is in server/src/grpc-server.js: an already-active camera prepare returns reused=true/state=active without moving lifecycle to preparing.
- The final admin navigation fix is in admin/index.html: same-device navigation closes only the browser viewer; physical stop is reserved for changing devices.
- Pre-change backup: admin/archive/pre-session-reuse-fix-20260927-053004/.
- Server syntax, Admin JavaScript syntax, canonical runtime ports, HTTP health and empty server error output were verified before physical testing.

## 2026-09-27 — Repository organization pass
- Created docs/ARCHITECTURE.md as the concise current architecture reference.
- Created docs/OPERATIONS.md as the canonical workspace organization/validation guide.
- Updated README.md to point to the organized layout and continuity entry points.
- Archived historical Android build logs under android/ops/logs/build/.
- Archived one-off Android repair/test scripts under android/ops/tools/archive/.
- Moved Android device-owner provisioning into android/ops/tools/.
- Archived historical server patch scripts under server/ops/tools/archive/.
- Moved server test utilities into server/ops/tools/tests/.
- Existing active server startup/runtime structure was preserved.
- A Git backup branch was created before cleanup: backup/pre-organization-20260927.
- Nothing was intentionally deleted; historical material remains recoverable.
- Some live root tunnel/control logs remain at the root because active processes currently hold those files open; they are ignored/generated and will be relocated only when safe.

## 2026-09-27 - Background camera research/test build
- Created pre-test backup at admin/archive/pre-background-camera-research-20260927-062515/ before experimental changes.
- Verified current Android documentation: high-priority FCM can exempt background FGS start, but camera FGS still has separate while-in-use restrictions; FCM alone does not grant cold-background camera access.
- Verified Device Admin is eligible for systemExempted FGS use on Android 14+, but Device Admin is not itself a documented camera while-in-use exemption.
- Experimental test change: CameraAgentService now treats active Device Admin like Device Owner when selecting systemExempted FGS type. This is TEST ONLY and not yet physically verified.
- Experimental test UI now exposes Device Admin enablement and Companion Device association instead of hiding the Companion option. This is TEST ONLY.
- Clean Gradle assembleDebug completed successfully after the changes.
- Test APK: android/app/build/outputs/apk/debug/app-debug.apk; SHA-256 EC13C39D877AF35991347026E93BDD5E531A9AF5EBBAB4363775BFC0896FF930.
- Physical Android testing is currently blocked because adb reports no connected device. No claim of phone-side success has been made.
- Next physical tests: Device Admin + systemExempted, Companion association/background survival, visible-start camera FGS then lock/background, remote gRPC media toggle, and FCM wake/reconnect.
- Accessibility will not be used to invisibly auto-tap notification controls to bypass Android's camera/user-interaction boundary. A normal user notification interaction remains a legitimate fallback to test.


## 2026-09-27 - Physical-device-admin test APK staged in server panel
- User correctly reminded that Beast APK delivery is through the existing Platform Owner panel, not a manual Desktop APK handoff.
- Rebuilt the current Android test APK after reapplying the normal Device Admin -> systemExempted FGS test change. Device Owner remains excluded.
- Fresh APK: android/app/build/outputs/apk/debug/app-debug.apk
- Fresh SHA-256: A0A7863BC852C24B97061603749716875A5FAB6661AB083D2F9EB2BF1059AF7E
- Size: 21,285,592 bytes; build timestamp: 2026-09-27 06:54:13 +05:30.
- Existing server APK routes were verified in server/src/grpc-server.js: /api/debug-apk-info and /api/debug-apk. They read the canonical build output directly, so rebuilding automatically stages the fresh APK for the Platform Owner panel.
- Canonical HTTP 8789 and gRPC 50053 are listening. Unauthenticated direct APK-info access correctly returns 403; the route remains platform-admin/session protected as designed.
- Platform Owner panel already contains the Client APK card and Download latest APK action pointing to /api/debug-apk; no separate upload/copy route is required.
- Physical phone test is still pending. Do not claim Device Admin camera background success until the user tests this fresh APK on the real phone.


## 2026-09-27 - Device Admin camera-FGS experiment validated and thread fix verified
- Added a real MainActivity Device Admin activation control using Android ACTION_ADD_DEVICE_ADMIN; Device Owner remains excluded.
- Fixed CameraStreamer LifecycleRegistry threading: both lifecycle start and stop transitions now execute on the Android main executor.
- Android 16 emulator validation: normal Device Admin active, Device Owner Type -1, systemExempted selected with owner=false/admin=true, camera FGS active, camera opened, and JPEG frames produced.
- Final emulator background validation: after HOME, CameraAgentService remained foreground with FGS types 0x440 and the camera remained an active com.beast.agent camera client. No recent Beast fatal exception was present after the lifecycle stop fix.
- Final APK build: android/app/build/outputs/apk/debug/app-debug.apk; SHA-256 DA344C9520271019D9D34DDE3086F6CDBCA7FE58CAD3C078BE39556F3953AB30; size 21,285,592 bytes; build timestamp 2026-09-27 07:10:23 +05:30.
- Existing Platform Owner Client APK panel route serves this canonical build output directly; no manual upload/copy step is required.
\n## 2026-09-27 - Device Admin agent autostart fix\n- Root cause of physical panel Offline state: CameraAgentService was only started from MainActivity; Device Admin activation previously called provision() but did not start the agent service.\n- DeviceAdminReceiver now starts CameraAgentService on onEnabled and onProfileProvisioningComplete.\n- BootReceiver now starts the agent for either Device Owner or active Device Admin, while camera remains separate from the normal agent service.\n- Final debug APK rebuilt successfully at 2026-09-27 07:25:19 +05:30; size 21,285,592 bytes; SHA-256 285AD8523665CD701E48C45B705CDD28BDD069CEFCD7D2333158DFCE90233853.\n- Platform Owner Client APK panel continues to serve android/app/build/outputs/apk/debug/app-debug.apk directly; no manual upload is required.
\n## 2026-09-27 - Physical offline diagnosis and agent FGS correction\n- Panel online state is based on active gRPC command stream presence (streams.has(deviceId)), not lastSeenMs.\n- Root cause path: Device Admin caused the normal agent service to request SYSTEM_EXEMPTED FGS. This is unnecessary for gRPC transport and can fail on real OEM builds.\n- Corrected CameraAgentService: normal persistent agent uses DATA_SYNC FGS; SYSTEM_EXEMPTED remains only for Device Owner; CAMERA is added only when camera is actually active.\n- Android 16 emulator with Device Admin active and no Device Owner verified: service foreground type DATA_SYNC, CONNECT, STREAM_CONNECTED, STREAM_READY, SEND_HEARTBEAT, and persistent service state.\n- Final corrected APK: 2026-09-27 07:33:02 +05:30, 21,327,840 bytes, SHA-256 0587ebb81d3a460127c8aedd051bbdc7c78249033c0649c97c22fff1a7ceacce.\n- Existing Device Admin is not re-enabled by APK update; one normal app launch is required to start the service on an already-installed/updated device. After that, the service owns gRPC independently of MainActivity; BootReceiver handles future reboot when Device Admin is active.
 
## 2026-09-27 - Physical Offline regression: evidence correction 
- Earlier handoff entries described the Device Admin SYSTEM_EXEMPTED selection as the root cause of the physical Offline state. That was not proven and must not be treated as a confirmed root cause. 
- The corrected 07:33:02 APK changed the normal non-Device-Owner agent FGS selection to DATA_SYNC; the Android 16 emulator with Device Admin active then verified STREAM_CONNECTED, STREAM_READY, heartbeat activity, and a foreground service. 
- The user subsequently installed the 07:33:02 APK on the physical TECNO LK7k. The panel showed the device Online briefly, then later showed it Offline again. Therefore the corrected build can connect at least once, but physical persistence remains unresolved. 
- Current GrpcAgentClient source has explicit stream onError/onCompleted callbacks. CameraAgentService.connect waits on the command-stream latch and retries with exponential backoff up to 30 seconds. The existence of reconnect code is verified; successful physical reconnection is not. 
- No Android-side service-stop event, gRPC stream error/completion event, network transition, or OEM process-management event has yet been captured for the physical Offline transition. Therefore no root cause has been identified yet. 
- Do not infer TECNO battery optimization, autostart policy, network instability, server state, or panel caching as the cause without evidence. 
- Next investigation must correlate the same physical device across Android CameraAgentService lifetime/logs, Android BeastGrpc stream events, and server-side stream connect/disconnect events before another implementation change.
 
## 2026-09-27 - Camera visible-request fix and Device Admin transport correction 
- Fixed Android visible-camera request path: when CameraAgentService receives a remote camera request while MainActivity is visible and explicit remote-camera consent plus CAMERA permission already exist, the service now calls approve directly instead of relying on SINGLE_TOP Activity intent delivery. MainActivity also handles onNewIntent for pending camera requests. 
- Corrected long-lived agent FGS selection: Android 14+ explicitly permits Device Admin apps to use SYSTEM_EXEMPTED, so active Device Admin now uses SYSTEM_EXEMPTED for the persistent control transport. DATA_SYNC remains fallback for unmanaged devices. CAMERA is ORed only when camera is actually active. 
- Added Android transport diagnostics: SERVICE_CREATE, SERVICE_DESTROY, last_grpc_disconnect, last_grpc_connected_at, STREAM_ERROR/STREAM_COMPLETED persistence, and last disconnect visibility on next connect. 
- Added server stream diagnostics: STREAM_OPEN, STREAM_DISCONNECT with reason/error, STREAM_CLOSE. 
- Final corrected APK build 2026-09-27 07:59:02, size 21,285,628 bytes, SHA-256 22e8330adfa1c47e5303813edaf907b44585d43a89ad04302a836a4d44a1c0e4. 
- Physical TECNO transport root cause is still not declared solved solely from emulator evidence. The server previously captured the physical device stream ending with reason=end after real heartbeats; the next physical run should use the new persistent Android diagnostics to identify the preceding Android event if the stream drops again.

## 2026-09-27 - Device Admin lifecycle hardening
- Added BeastDeviceAdminService using Android's DeviceAdminService API and declared it with BIND_DEVICE_ADMIN + ACTION_DEVICE_ADMIN_SERVICE. When an active Device Admin is present, it requests the normal CameraAgentService start without requiring MainActivity.
- This is an Android-supported lifecycle anchor; Android documents DeviceAdminService as a mechanism for active admin integrations to keep the process bound/foreground and notes that non-DPC admins can use it starting Android 14.
- Final debug APK build completed successfully at 2026-09-27 08:12:14 +05:30; size 21,285,672 bytes.
- Emulator validation showed the existing Device Admin remains active and the agent connects with SYSTEM_EXEMPTED; however, after a reboot of the emulator the app remained in Android's stopped state until explicitly launched, so no service was running. This confirms the first-launch/stopped-state requirement must be distinguished from persistent post-initialization behavior.
- Current physical TECNO screenshot showed Offline while the newly installed APK had not been opened. Android documents that a stopped package cannot self-start until explicit user action removes it from the stopped state. Therefore one manual launch of a freshly installed/updated client is required for initialization; this is not a camera test.
- After that one initialization, MainActivity should not be required for normal gRPC transport. If the physical TECNO goes Offline again while the client UI remains closed, continue correlating Android transport diagnostics with server STREAM_DISCONNECT events before changing architecture.


## 2026-09-27 transport persistence follow-up
- Physical TECNO still reported Offline; server evidence showed the gRPC stream repeatedly connecting, then ending cleanly, so the panel was reflecting the actual missing live stream.
- Android transport hardening added `CameraAgentService.onTaskRemoved()` restart and `START_REDELIVER_INTENT`; `CameraAgentService` remains in the normal app process after a separate-process experiment exposed gRPC class-loading failure and was reverted.
- Battery-optimization exemption prompt from the previous build remains in source.
- Build was isolated into a clean temporary Android tree because the canonical Gradle build directory became file-locked after an interrupted clean; isolated build completed successfully.
- Emulator validation of the isolated build: service created, `SYSTEM_EXEMPTED` FGS eligibility detected with Device Admin, gRPC connected, and 10-second heartbeat/device-info traffic continued after the UI was sent Home.
- Canonical APK was refreshed from the isolated successful build. SHA-256: `1D290F6EF525B28F3024F2AA2DE0514EBCFC23A3C9E069C2A000BE98E563D680`.
- Physical TECNO validation is still pending; do not claim the phone-side Offline issue is solved until the new APK is installed and the phone remains Online after closing the UI.


## 2026-09-27 - TECNO background transport hardening v2
- User reported the physical TECNO still goes Offline after closing the Beast UI. Live server evidence remains: the device stream connects, sends device.info/camera.permission/heartbeats, then ends cleanly with reason=end and no server error.
- Research was refreshed against current Android documentation. Android 15+ imposes a six-hour/24-hour limit on dataSync FGS for target 35+, while systemExempted is explicitly valid for active Device Admin apps. Android also documents CompanionDeviceService/CompanionDeviceManager as a supported background-priority mechanism for associated companion apps.
- Added specialUse FGS as the Android 14+ fallback for the long-lived Beast control transport when the app is neither Device Owner nor active Device Admin. This avoids using dataSync as the indefinite transport type on Android 15/16. Manifest now declares FOREGROUND_SERVICE_SPECIAL_USE and the required service-level PROPERTY_SPECIAL_USE_FGS_SUBTYPE. Camera FGS still adds CAMERA only while camera is actually active.
- Restored CameraAgentService to START_STICKY because the long-lived transport does not need intent redelivery; this avoids replaying transient service intents after process recreation. onTaskRemoved restart remains as an additional best-effort lifecycle hook.
- Existing DeviceAdminService remains in place. Active Device Admin uses SYSTEM_EXEMPTED, giving the normal control transport the Android-supported exempted FGS class documented for Device Admin apps.
- Companion management is now visible in MainActivity instead of hidden. Existing user-approved self-managed CompanionDeviceManager association can grant background execution/FGS-start capabilities. Battery exemption remains explicit and user-controlled.
- Added modern Android 16/API 36 CompanionDeviceService onDevicePresenceEvent handling for self-managed/BLE/BT appearance events, while retaining the existing callbacks for compatibility.
- Added a visible Battery reliability control in the Agent UI and retained the one-time user prompt. No hidden accessibility clicks, security bypass, or covert camera start was added.
- Clean isolated build succeeded after canonical app/build remained file-locked. Final canonical APK: android/app/build/outputs/apk/debug/app-debug.apk; SHA-256 36724CBC5A7BFE75C6C0D16B5B2F195D60FB0F323CAD20D503B66D341445469E; size 21,330,943 bytes; build timestamp 2026-09-27 15:45:54 +05:30.
- Isolated build log: android/ops/logs/build/background-isolated-20260927.log. Temporary isolation tree: android-build-isolation. Physical TECNO validation of this new APK is still pending; do not claim the Offline issue is solved until the user installs it and confirms the panel stays Online after closing the UI.
- Important limitation: OEM firmware can still terminate apps even after Android-standard exemptions. Current TECNO evidence from third-party 2026 reports is consistent with aggressive HiOS process management, while TECNO's own support material documents per-app Unrestricted battery behavior. The next physical test should therefore include Beast Background Management/Companion association, Device Admin, and unrestricted battery settings before judging the new transport layer.

## 2026-09-27 - Background management correction / Android 16 Companion API audit
- Physical TECNO screenshot exposed a concrete implementation error: MainActivity was calling AssociationRequest.Builder().setSelfManaged(true).
- Android's current AOSP Android 16 manifest defines REQUEST_COMPANION_SELF_MANAGED as signature|privileged, so a normal third-party Beast APK cannot hold it. The installed APK declared the permission but dumpsys package showed it was NOT granted. This exactly explains the Android error: "Application does not hold android.permission.REQUEST_COMPANION_SELF_MANAGED".
- Therefore self-managed CompanionDeviceManager association is NOT a valid generic Beast background mechanism. It has been removed from the production client rather than trying to bypass the platform permission.
- Removed REQUEST_COMPANION_SELF_MANAGED and the other unused Companion background permissions/feature declaration from AndroidManifest.xml. Removed the BeastCompanionManager.kt and BeastCompanionService.kt production sources; originals are preserved under .beast-backups/background-management-fix-20260927/.
- Replaced the broken "ENABLE BACKGROUND MANAGEMENT" association button with "OPEN BACKGROUND SETTINGS". It first uses Android ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS when applicable, then ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS, then the app details screen as a safe fallback. There is no assumed universal OEM API.
- The existing explicit one-time battery reliability prompt remains. Android documents that direct battery-optimization exemption is a special-case mechanism and must be user approved; the app cannot silently grant it.
- Current Android research confirms there is no universal Android API that can force every OEM's proprietary Auto-start/Never-sleep/Phone Master controls. Manufacturer restrictions vary; the app should use standard Android controls first and provide OEM-specific guidance/adapters where reliable APIs exist. Samsung, for example, publishes a supported deeplink for its Never sleeping apps list.
- Version bumped to 0.5.11-background-hardening, versionCode 16.
- Clean isolated build succeeded: 42 actionable tasks, 39s. Build log: android/ops/logs/build/background-fix-20260927.log.
- Final APK copied to canonical path and installed successfully on development emulator. SHA-256: 13E5BBF286414FCDD5784212AF2EAA93FB2DE24700D22868D5815243D121E034. Size: 21,285,596 bytes.
- Emulator package verification: versionCode 16 / versionName 0.5.11-background-hardening; REQUEST_COMPANION_SELF_MANAGED no longer appears in requested permissions. UI hierarchy shows OPEN BACKGROUND SETTINGS instead of the failed association control.
- The development ADB targets are both Android 16 emulators; the physical TECNO is currently not ADB-connected, so physical TECNO validation remains pending.
- This correction supersedes the previous handoff statements that described self-managed Companion association as available to Beast. Do not reintroduce that mechanism unless Beast later becomes a privileged/system app or a real supported companion-device association is designed.

## 2026-09-27 - OEM Background Reliability Manager v0.5.12
- Implemented BackgroundReliabilityManager as the next-generation background reliability layer instead of another generic battery button.
- Architecture now detects the device manufacturer and selects an adapter path for Samsung, Xiaomi/HyperOS, OPPO/ColorOS, realme, vivo/iQOO, Huawei/HONOR, Transsion/TECNO/Infinix/itel, or generic Android.
- The adapter probes OEM activities with PackageManager.resolveActivity before exposing them, so unsupported firmware variants fall back safely instead of assuming a proprietary activity exists.
- Transsion/TECNO specifically probes Auto-start Management / Phone Master candidates, then exposes Android battery and per-app settings as fallbacks.
- MainActivity now shows a live BACKGROUND RELIABILITY panel with OEM adapter, Android Doze state, FGS readiness, Device Admin, and Device Owner state.
- Replaced the single generic background button with an OEM-aware control chooser and a refresh action.
- No privileged/signature-only permission was added and no hidden OEM toggle/security bypass was attempted. Device Admin/Device Owner remain supported Android mechanisms; OEM settings still require the user to approve the visible controls.
- Version bumped to 0.5.12-oem-background-reliability, versionCode 17.
- Clean isolated build succeeded after syncing the canonical source tree into android-build-isolation: 42 actionable tasks.
- Canonical APK refreshed: android/app/build/outputs/apk/debug/app-debug.apk.
- APK SHA-256: B751392C7C8E7CF2F8F3F9ECA7FB68C94789660E47BC777702C3F1B5160D056A.
- APK size: 21,285,600 bytes.
- APK was installed successfully on development emulator 127.0.0.1:5555; package verification reports versionCode 17 / versionName 0.5.12-oem-background-reliability.
- Physical TECNO validation is still the decisive test. The next step is to install this APK on the TECNO, open Beast once, enroll/initialize if required, enable Device Admin, use the OEM Background Controls flow, then close the UI and correlate panel status with Android/server stream diagnostics.
- A copy was placed on the development PC desktop as Beast-0.5.12-OEM-Background-Reliability.apk.


## 2026-09-27 - Server gRPC transport reliability hardening
- Physical TECNO settings were verified before this change: Beast Agent is Allowed in App Launch, Android background usage is already unrestricted, and Android battery optimization is unavailable/exempt. Those controls are no longer treated as the active blocker.
- Server evidence showed the physical device repeatedly opening the bidi CommandStream, sending device.info/camera.permission/heartbeat traffic, then ending cleanly with reason=end and no server-side transport error.
- Hardened server/src/grpc-server.js with explicit @grpc/grpc-js HTTP/2 keepalive policy: 20s keepalive, 10s timeout, permitted without calls, unlimited ping allowance, 10s minimum ping interval, and 8 MiB message limits.
- Added per-device streamMeta tracking with connection/disconnection timestamps, reason, peer and a 15-second liveness grace window. Admin device APIs now expose connected/online and last stream transition diagnostics instead of relying only on streams.has().
- Fixed stream replacement cleanup race: when a new CommandStream replaces an old one, the old stream's late end/error/close callback cannot delete the new active stream.
- Added STREAM_REPLACED diagnostics and enriched STREAM_OPEN/STREAM_DISCONNECT records with peer and stream duration.
- Server startup was restarted successfully on canonical ADMIN_PORT=8789 and GRPC_ADDR=0.0.0.0:50053; no startup errors were present.
- Local gRPC smoke test succeeded against the real DeviceService: STREAM_OPEN -> heartbeat received -> clean STREAM_DISCONNECT reason=end after ~1.2s -> STREAM_CLOSE. This validates the new cleanup path and confirms no exception is produced by the keepalive configuration.
- This is a server-side robustness improvement; it cannot by itself prevent an Android/TECNO process from intentionally closing its own gRPC stream. The next physical test must observe whether the TECNO now maintains/re-establishes the stream and correlate any remaining drop with Android-side STREAM_ERROR/STREAM_COMPLETED diagnostics.

## 2026-09-27 - gRPC transport diagnostic build 0.5.13
- Server gRPC reliability hardening was verified first: canonical server runs on 8789/50053, conservative HTTP/2 keepalive policy is active, stream replacement cleanup is race-safe, and a 15-second reconnect liveness grace is exposed through device status.
- Physical TECNO test after that server change lasted about 25.7 seconds before the same clean server-side stream reason=end. This improved timing slightly but did not solve the underlying Android-side disconnect.
- Inspected CameraAgentService and GrpcAgentClient. The Android reconnect loop exists; GrpcAgentClient.close() is the explicit client-side half-close path. The service previously had an empty onDisconnected callback and only coarse last disconnect persistence.
- Added persistent Android transport diagnostics: unique stream attempt ID, stream start timestamp, PID, gRPC Status code, exception/cause/message, stream_error/stream_completed/stream_close classification, and a persistent last_grpc_diag JSON record.
- Coordinated Android gRPC keepalive with server at 20s/10s.
- device.info now carries service PID/start time and the latest gRPC diagnostic/service-event fields so the server persists the previous transport state on the next reconnect.
- Added CameraAgentService process recreation detection: if a new service process PID differs from the previous stored PID, it records last_service_event=process_recreated_previous_pid=... and logs PROCESS_RECREATED before reconnecting.
- Final diagnostic APK: versionCode 18, versionName 0.5.13-transport-diagnostics, size 21,334,917 bytes, SHA-256 2C3FEDD30CDE1547DDB070F1092922E1259E7A20778201A57F3E1A283C56A8FE.
- Isolated Android build completed successfully: 42 actionable tasks, 4 executed, 38 up-to-date.
- Final emulator runtime verification deliberately force-stopped/restarted the app and confirmed PROCESS_RECREATED with previousPid=23543/currentPid=23721, followed by stream_start, STREAM_CONNECTED and STREAM_READY. Therefore the new diagnostic path is operational.
- Canonical APK output was refreshed from the successful isolated build. Physical TECNO validation of 0.5.13 is still required; do not claim the underlying Offline problem is solved until that test identifies the actual disconnect class.


## 2026-09-27 - gRPC reliability investigation checkpoint / diagnostic work paused
- User tested the server gRPC hardening build/runtime. TECNO stayed Online noticeably longer than before, but still went Offline. Latest observed physical pattern remained repeated CommandStream termination with server-side reason=end and no server transport error.
- Server reliability hardening is complete and remains active in server/src/grpc-server.js:
  - @grpc/grpc-js keepalive policy: 20s keepalive, 10s timeout, permit without calls, conservative HTTP/2 ping policy, 8 MiB message limits.
  - streamMeta per-device diagnostics.
  - 15s liveness grace.
  - STREAM_REPLACED protection so an old stream cannot delete a newer replacement stream.
  - boundDeviceId cleanup instead of scanning the streams map after disconnect.
  - device APIs expose connected/online and last stream transition diagnostics.
- Server was restarted successfully on canonical 127.0.0.1:8789 and 0.0.0.0:50053. A local DeviceService smoke test previously succeeded: open -> heartbeat -> clean end -> close with no server exception.
- Android diagnostic work was STARTED but intentionally PAUSED at the user's request. A backup was created at .beast-backups/grpc-client-diagnostics-20260927-180659 containing the pre-diagnostic GrpcAgentClient.kt and CameraAgentService.kt.
- Current GrpcAgentClient.kt contains these diagnostic changes and they are present in the current committed workspace:
  - imports io.grpc.Status and java.util.UUID.
  - Android keepalive changed from 30s/10s to 20s/10s to coordinate with server.
  - streamAttemptId and streamStartedAt fields.
  - recordTransport() persists last_grpc_disconnect, last_grpc_disconnect_at and last_grpc_diag including event, attempt, PID, gRPC Status code, exception, message and cause.
  - stream_start is recorded when a command stream is created.
  - stream_error and stream_completed now call recordTransport().
  - close(reason) records stream_close before completing/shutting down the channel.
- Current CameraAgentService.kt contains only the safe service-start diagnostic portion from this attempt: service_started_at and service_pid are persisted and SERVICE_CREATE includes the PID. The intended disconnected callback and richer device.info diagnostic payload were NOT successfully applied and must not be assumed present.
- Several patch-script attempts failed because of Windows newline/escaping/anchor mismatches. They were temporary scripts and were removed. No failed script should be treated as source of truth.
- IMPORTANT: before continuing, run a clean Android compile/syntax/build validation. Do not install or claim a new APK until the current GrpcAgentClient.kt and CameraAgentService.kt compile successfully.
- The physical TECNO is not ADB-accessible from the development PC, so physical phone logcat cannot currently be read directly. The next diagnostic build should persist enough information in SharedPreferences and/or send it in device.info for server correlation.
- Diagnostic objective remains to distinguish exactly among: (A) TECNO/HiOS kills or recreates CameraAgentService, (B) gRPC transport fails with a non-OK Status/error, or (C) Beast explicitly closes the stream. Do not continue tuning keepalive blindly until this distinction is observed.
- Do not change camera/WebRTC code for this issue. Camera 0.5.10 media-toggle baseline is physically verified and should remain untouched unless new evidence directly implicates it.
- Current HEAD at checkpoint: 1535c45 (live backup 2026-09-27 18:31:16), working tree was clean when checkpoint inspection was performed.


## 2026-09-27 - DIAGNOSTIC STATE CORRECTION / SOURCE-OF-TRUTH OVERRIDE

This entry supersedes the older wording in the preceding `gRPC reliability investigation checkpoint / diagnostic work paused` section that said the richer Android diagnostic/device.info implementation was not successfully applied.

- Direct inspection of the CURRENT committed workspace shows that the richer diagnostic implementation IS present and operational in `android/app/src/main/java/com/beast/agent/GrpcAgentClient.kt`.
- `GrpcAgentClient.recordTransport()` persists `last_grpc_disconnect`, `last_grpc_disconnect_at`, and `last_grpc_diag`. The JSON diagnostic contains event, detail, timestamp, stream attempt ID, stream start time, Android PID, gRPC Status code, exception class, message, and cause.
- `connectCommandStream()` records `stream_start`; `onError()` records `stream_error`; `onCompleted()` records `stream_completed`; `close(reason)` records `stream_close`.
- `CameraAgentService.kt` persists `service_started_at` and `service_pid`, detects process recreation through PID comparison, and records `last_service_event` / `last_service_event_at` when recreation is detected.
- `sendDeviceInfo()` includes service PID/start time, last gRPC disconnect state/time, full `lastGrpcDiag`, and last service-event fields in the `device.info` payload.
- The server's `device.info` handler persists this metadata into the device record.
- The final 0.5.13 diagnostic APK was successfully built (versionCode 18, versionName `0.5.13-transport-diagnostics`) and emulator verification confirmed process recreation diagnostics followed by stream_start, STREAM_CONNECTED and STREAM_READY.
- Physical TECNO evidence from the subsequent 0.5.13 run is preserved in the current server/runtime state. Device `ff5b80952d99f9e0` reported metadata including model TECNO LK7k, Android 16, mobile data, service PID 16153, service start time, and the persisted `lastGrpcDiag` stream_start record.
- Server logs show the physical TECNO CommandStream received heartbeats/device.info/camera events and then ended with `STREAM_DISCONNECT reason=end`, `error=null`, duration about 22.9 seconds for the latest captured run. This proves the server did not observe a gRPC transport exception for that termination.
- The final Android-side disconnect diagnostic for that exact run was NOT returned to the server before the stream disappeared. Therefore the diagnostic system is present, but that particular run does not identify whether Android completed/errored/closed the stream immediately before disconnect. Do not claim a root cause from `reason=end` alone.
- The correct current investigation state is: server-side cause is not an observed transport exception; Android-side final disconnect classification remains the missing evidence.
- The next diagnostic improvement should make the final local event recoverable/observable after a disconnect, not blindly tune keepalive or change camera/WebRTC code.
- Historical notes remain intentionally preserved for chronology. Future collaborators MUST use this correction and the current source/runtime evidence as the authoritative state when interpreting the older paused/failed diagnostic note.


## 2026-09-27 - CURRENT ANDROID BUILD STATE CORRECTION
- The older sections that call versionCode 11 / 0.5.6-webrtc-reliable-camera the current Android build are historical and are superseded by the actual current source.
- Current canonical Android source reports versionCode 18 and versionName 0.5.13-transport-diagnostics in android/app/build.gradle.kts.
- The physically verified camera architecture remains the 0.5.10-media-toggle baseline: reusable camera session, media transmission toggle, WebRTC stats, and 60-second inactivity shutdown.
- The 0.5.13 build is a transport-diagnostics evolution of that Android source; it was not a camera architecture rewrite.
- Do not confuse the physically verified camera baseline version with the current diagnostic APK version.


## 2026-09-27 - Background camera request hardening / APK 0.5.14
- Root cause of the current background-camera request failure was confirmed in CameraAgentService.requestCamera(): when the Activity was backgrounded, the service intentionally posted a notification unless the app was Device Owner. Active Device Admin alone could keep the agent FGS alive but was not allowed into the approved remote-camera path.
- Minimal fix: if CAMERA permission is already granted and explicit Beast remote-camera consent was previously granted, an active Device Admin may now accept an administrator-approved camera request while MainActivity is backgrounded. Device Owner behavior is preserved.
- The existing foreground-service/WebRTC architecture was not replaced. startAgentForeground(true) still promotes the already-running service with the CAMERA FGS type, then the existing WebRtcCameraStreamer/session lifecycle is used.
- Without prior explicit remote-camera consent, the normal notification/user-review path remains. No Accessibility auto-clicking or hidden camera permission bypass was added.
- Android source build version is now versionCode 19 / versionName 0.5.14-background-camera.
- Direct canonical Gradle build hit a Windows AccessDenied lock on the old merged-manifest intermediate; source compilation itself was not failing. A clean temporary copy of the same Android source built successfully with assembleDebug.
- Built APK was copied back to the canonical output: android/app/build/outputs/apk/debug/app-debug.apk.
- APK SHA-256: d4aa384fb916495023ffabe4c2bb5c8e539d67ded788d7c94d9fbb39518f75e4.
- This build is NOT yet physically verified for background camera on the TECNO phone. Required physical test: grant CAMERA + explicit remote-camera consent, enable Device Admin, close/background Beast, issue an approved Camera request from the panel, verify the camera starts without opening MainActivity, remains active while the app UI is backgrounded, and still obeys the existing 60-second inactivity shutdown.
- If the physical test fails, collect the new Android/server transport and camera diagnostics before changing the lifecycle architecture.

## 2026-09-27 - BACKGROUND CAMERA ROOT-CAUSE CORRECTION / APK 0.5.17
- Physical test of 0.5.14 showed the device going Offline when Camera was tapped. Source inspection plus current Android documentation identified the deeper issue: CameraAgentService was attempting to add the CAMERA foreground-service type at the moment a remote background camera request arrived.
- Android 14+ treats CAMERA as a while-in-use capability. Ordinary Device Admin can qualify for SYSTEM_EXEMPTED FGS, but Device Admin does NOT make a cold background CAMERA FGS start equivalent to Device Owner. The documented camera while-in-use exemptions are narrower; Device Owner is the supported managed-device route.
- The previous 0.5.14 Device Admin-only background-start change is therefore superseded and must not be treated as a reliable solution.
- New solution: while Beast MainActivity is visibly running and CAMERA permission is granted, CameraAgentService is promoted once to a CAMERA-capable foreground service using ACTION_PREPARE_CAMERA_FGS. The service then retains that camera FGS capability while the UI goes into the background. Remote camera commands no longer attempt a cold CAMERA FGS promotion; they require the already-prepared camera FGS and start/reuse the existing WebRTC camera session inside it.
- After CAMERA_REQUEST_STOP / the existing 60-second inactivity shutdown, the actual camera/WebRTC session stops but the CAMERA-capable FGS remains prepared, so a later remote request can start the camera without another background FGS-type transition.
- If the Android process is recreated, cameraFgsPrepared is reset to false immediately; the persisted diagnostic state is also reset so the server cannot mistake stale state for a currently prepared camera FGS.
- If a background request arrives without a prepared camera FGS, the agent now returns an explicit camera_background_fgs_not_prepared command error and camera.error event instead of trying the unsupported cold-start path and risking the previous Offline symptom.
- device.info now reports deviceAdmin, cameraFgsPrepared, cameraFgsPreparedAt, lastCameraFgsError, and its timestamp, in addition to the existing transport/process diagnostics.
- Current source/build version: versionCode 22 / versionName 0.5.17-camera-fgs-prewarm-diagnostics.
- Canonical APK: android/app/build/outputs/apk/debug/app-debug.apk
- SHA-256: f9987471b3f4513cfbd42003cc2cb2574ab6f6dcbed83bedb4d7e50fc2eee961
- Clean temporary-copy Gradle build: BUILD SUCCESSFUL.
- Physical TECNO verification remains the decisive test because the physical device is Android 16/TECNO and is not currently ADB-accessible.
- Required physical setup/test: install 0.5.17; open Beast Agent once while visible; grant CAMERA if requested; ensure the Agent shows its persistent Beast Camera-ready notification; then background/lock the app and from the Beast panel tap Camera. Expected: device stays Online, camera starts, WebRTC connects, and the phone privacy indicator appears. After 60 seconds of no camera interaction, the actual camera indicator must disappear while the Beast camera-ready FGS notification can remain. Reopen Camera and verify it starts again without reopening the Agent UI.
- For a fully cold-start camera after process death/reboot without first bringing Beast visibly up, the supported managed-device route is Device Owner provisioning; ordinary Device Admin is not sufficient for that Android camera while-in-use exemption.


## 2026-09-27 - BACKGROUND CAMERA EXPERIMENT C: APK 0.5.18 CAMERA-ONLY FGS
- User reported the 0.5.17 physical TECNO test still went Offline after tapping Camera.
- Research reconciliation: Android documentation says ordinary Device Admin qualifies for SYSTEM_EXEMPTED FGS, but the documented while-in-use camera background-start exemption specifically names Device Owner/DPC. The supported non-Device-Owner model is to create the camera FGS while the activity is visible and continue camera access after backgrounding.
- 0.5.17 used SYSTEM_EXEMPTED|CAMERA when preparing the camera FGS. New hypothesis: isolate the camera FGS type from SYSTEM_EXEMPTED because Android supports updating runtime FGS types and CAMERA has its own permission/type.
- 0.5.18 source change is intentionally one line in CameraAgentService.kt: when includeCamera is true on API 30+, runtime type becomes CAMERA only instead of OR-ing CAMERA into the existing transport type.
- No WebRTC, gRPC, server, admin, camera session reuse, media toggle, or 60-second inactivity architecture was changed.
- Android versionCode 23 / versionName 0.5.18-camera-fgs-camera-only.
- Clean isolated Gradle build succeeded.
- Canonical APK SHA-256: BA11F75ED367B51FEEA6B16E433425EB10A802835326D3FFA7BA2B020FCA43CE.
- Android 16 emulator verification: camera FGS prepared while visible; runtime FGS type was 0x40 (CAMERA); after HOME the service remained foreground with 0x40 and gRPC heartbeats/device.info continued; no AndroidRuntime/FATAL exception observed.
- Physical TECNO verification is still pending. Do not call 0.5.18 physically successful until the user tests the actual phone.
- Full experiment record: docs/CAMERA_BACKGROUND_EXPERIMENTS.md.
- Recovery branch for the physically verified camera baseline: backup/camera-working-0.5.10-20260927 -> 49d378cb0bc6f147bc4ccb7c920567bd64ded7b8.
- Known-good pre-0.5.18 camera-FGS source: 7e26dfc033838c676dfdf6bc1ff0f480db83138a.
- If 0.5.18 fails on TECNO, read persisted device.info/transport diagnostics and PID transitions before another camera architecture change. The next likely investigation is OEM process management versus a camera/WebRTC background-access failure; Device Owner remains the documented cold-start route.


## 2026-09-27 — CURRENT HANDOFF CHECKPOINT: camera timeout exposes transport/FGS lifecycle bug

This is the newest source-of-truth checkpoint. It supersedes older sections that describe 0.5.10/0.5.17/0.5.20 as current.

### Physical test just completed
- TECNO LK7k physical device successfully opened the WebRTC camera.
- User pressed Home while camera was active.
- After roughly 60 seconds with no camera interaction, the Android camera/privacy indicator disappeared automatically. This confirms the real 60-second camera shutdown path is functioning physically.
- Immediately after that automatic camera shutdown, the Beast device went Offline.
- Therefore the 60-second camera stop itself is not the only problem: camera shutdown is currently coupled to/triggering loss of the long-lived Beast control transport on the physical TECNO.

### Evidence / diagnosis
- Android CameraAgentService.stopCamera() previously stopped WebRTC/camera and then only updated the notification while leaving the camera-FGS readiness state active.
- The physical Offline transition occurs immediately after the timeout shutdown sequence.
- GrpcAgentClient is intended to own the persistent gRPC CommandStream; camera/WebRTC shutdown must never intentionally terminate that stream.
- Server-side session reuse also had a separate stale-state bug: a prior WebRTC session could leave cameraWebRtcActive=true while the gRPC stream was gone, causing /camera/prepare to return reused:true without sending CAMERA_REQUEST_PREPARE. This made the browser signal against a nonexistent Android camera session.

### Android changes now in canonical source
File: android/app/src/main/java/com/beast/agent/CameraAgentService.kt
- stopCamera() was hardened so camera/WebRTC resources are explicitly released first, then the service is returned to the non-camera control FGS via startAgentForeground(false).
- Camera preparation state is reset/persisted as false after camera shutdown so the next camera request can explicitly re-promote the camera FGS.
- The persistent Beast agent notification is restored to Beast Agent active • Connected.
- Camera stop sends camera.webrtc.stopped only after the local camera/WebRTC resources have been released.
- approve() now allows the camera-FGS reprepare path when the app is visible or when the already-granted managed/remote-consent conditions allow an approved background request; it does not attempt an unsupported cold camera-FGS start without preparation.

### Server changes now in canonical source
File: server/src/grpc-server.js
- gRPC stream cleanup now invalidates WebRTC readiness immediately when the agent CommandStream disconnects: cameraWebRtcActive=false, cached WebRTC state deleted, lifecycle moved to stopped unless already stopping, viewer sessions cleared.
- /api/device/:id/camera/prepare reuse is now hardened to require streams.has(id) in addition to active WebRTC state. A stale in-memory WebRTC record can therefore never be reused without a live Android command stream.

### Current Android build
- versionCode: 26
- versionName: 0.5.21-camera-control-lifecycle
- Build method: isolated copy at C:\Users\MPEZ\.beast-workspace\beast-build-camera-fix
- gradle :app:assembleDebug --no-daemon -> BUILD SUCCESSFUL in 46s
- Canonical APK copied to android/app/build/outputs/apk/debug/app-debug.apk
- SHA-256: d5395e7c340a28c1d9d913e8c6291df00740b1c1e6d8a7edc14c3b5506d86dd0
- This build has NOT yet been physically tested on the TECNO after these latest changes.

### Runtime
- Canonical server remains HTTP 127.0.0.1:8789 and gRPC 0.0.0.0:50053.
- Canonical startup script: server/ops/start/BeastStart.ps1.
- The server was restarted through the canonical startup script after the server patch; server output confirms BEAST_ADMIN_READY http://127.0.0.1:8789 and BEAST_GRPC_READY 0.0.0.0:50053.
- Startup reported Access Denied while trying to stop an old cloudflared.exe; do not interpret that as a Beast server failure. Verify tunnel/process state before remote panel testing.

### Important unresolved issues
1. Physical TECNO transport persistence after the 60-second camera timeout is NOT fixed/proven yet. This is the immediate next test target.
2. The new 0.5.21 Android lifecycle fix must be installed on the TECNO and tested through: camera works -> Home -> wait 60s -> camera indicator disappears -> device MUST remain Online -> reopen Camera -> camera must work again.
3. Also retest: active camera -> refresh -> immediate Camera re-entry; active camera -> Back -> immediate Camera re-entry. Preserve session reuse during the lease.
4. Verify Camera ON/OFF still controls media transmission rather than destroying/recreating the WebRTC session.
5. Do not redesign WebRTC until the transport/FGS lifecycle issue is isolated.
6. Do not claim the device Offline cause is fully solved until Android-side stream diagnostics and server stream events remain consistent after the timeout.

### Exact next-chat starting instruction
Start by reading this checkpoint and inspecting the current canonical CameraAgentService.kt, GrpcAgentClient.kt, grpc-server.js, camera-module.js, and runtime process/log state. Then install/test 0.5.21 on the physical TECNO. The primary question is: does camera timeout now release only camera resources while the persistent Beast gRPC/control service remains Online?

## 2026-09-27 - PHYSICAL TECNO TEST: 0.5.21 SECOND-SESSION / TRANSPORT RACE

### User physical result
- 0.5.21 was physically tested on TECNO LK7k.
- First camera session: camera opened successfully while the panel was being used.
- User pressed Home; Beast remained in background.
- After the first ~60-second inactivity lease, the camera/privacy indicator turned off as expected. This confirms the real camera timeout/shutdown still works in this build.
- User then requested Camera again.
- Second attempt showed "Preparing camera session..." while the Android camera privacy indicator was ON.
- The second attempt did not automatically release the camera after another ~60 seconds.
- Removing Beast from Recents finally turned the camera indicator off.
- After that the device could still appear Online, so the persistent-control/FGS state and actual camera state were not synchronized.
- Screenshot from the second-session state showed Camera permission granted, OFF UI, "Preparing camera session...", and the Android camera privacy indicator active.

### Server evidence correlated to this test
- Canonical server remained healthy on 127.0.0.1:8789 / 0.0.0.0:50053 with no server error output.
- Relevant server event sequence observed:
  - STREAM_OPEN
  - CAMERA_REQUEST_PREPARE
  - camera.webrtc.ready
  - WebRTC signaling/media-state events
  - STREAM_DISCONNECT reason=end
  - STREAM_OPEN
  - CAMERA_REQUEST_STOP
  - CAMERA_REQUEST_PREPARE
  - camera.webrtc.stopped
  - CAMERA_STOP_STALE_IGNORED
  - camera.webrtc.ready
  - further WebRTC signaling/media-state events
  - later STREAM_DISCONNECT reason=end
  - final STREAM_OPEN lasted ~6.3 seconds and then STREAM_DISCONNECT reason=end
- One long stream duration was ~263244 ms (~4.39 min), followed by a new stream. Another stream lasted ~6353 ms (~6.35 sec).
- The server source only explicitly calls previous.end() when replacing an existing stream; no independent periodic server-side command-stream shutdown was found.
- Therefore the observed stream churn is not yet attributed to a server-requested shutdown. Android-side transport/service lifecycle remains the primary investigation target.

### Important race discovered
- The admin panel's 60-second inactivity timer is in admin/index.html and calls:
  setCameraUi(false) -> setCameraMediaEnabled(false) -> closeWebRtc() -> requestStopCameraSession(id).
- The same admin code's openCameraModule() performs requestPrepareCameraSession(id), then immediately openWebRtc(id).
- The device-detail refresh path can also call openWebRtc()/requestPrepareCameraSession() based on its current state.
- During the physical test, CAMERA_REQUEST_STOP and the next CAMERA_REQUEST_PREPARE reached the server back-to-back.
- The old camera.webrtc.stopped event then arrived after the new lifecycle was already "preparing", so the server correctly logged CAMERA_STOP_STALE_IGNORED.
- This proves there is a real old-session-stop/new-session-prepare ordering race. It must be resolved carefully without destroying the intended session-reuse behavior.

### Current diagnosis status
- Do NOT claim the 0.5.21 transport/FGS issue solved.
- Do NOT redesign WebRTC.
- Do NOT change the 60-second requirement.
- Next investigation should trace Android CameraAgentService lifecycle around stopCamera(), startAgentForeground(false), subsequent CAMERA_REQUEST_PREPARE, and GrpcAgentClient stream reconnect/disconnect events.
- Specifically determine whether the Android service/process is being recreated or the gRPC stream is being closed during the old-session stop/new-session prepare overlap.
- Any fix must preserve: first-session timeout physically stops camera; Beast control transport remains alive; second Camera request starts a fresh session; stale old stop cannot terminate or corrupt the new session; 60-second timeout applies again to the new session.

## 2026-09-27 - WEBRTC REPEATED-SESSION RESOURCE CLEANUP FIX

### Source finding
- File: android/app/src/main/java/com/beast/agent/camera/WebRtcCameraStreamer.kt
- The per-session cleanup() already disposed CameraVideoCapturer, PeerConnection, VideoTrack, VideoSource, and SurfaceTextureHelper.
- It did NOT dispose the PeerConnectionFactory created in the constructor and did NOT release the per-session EglBase.
- Every new WebRtcCameraStreamer therefore created another native WebRTC factory/EGL context while old factory/EGL resources could remain allocated after stop.
- This is a concrete repeated-session lifecycle leak and is a plausible contributor to the second-session "camera indicator ON / Preparing" behavior.
- This change is intentionally narrow: no gRPC, FGS, WebRTC signaling, media ON/OFF semantics, server lifecycle, or 60-second timer logic was redesigned.

### Change made
cleanup() now:
1. releases camera capturer/resources as before;
2. disposes the PeerConnectionFactory;
3. nulls the factory reference;
4. releases the EglBase;
5. resets the existing session state.

### Build verification
- Isolated build workspace: C:\Users\MPEZ\.beast-workspace\beast-build-camera-fix
- Command: gradle :app:assembleDebug --no-daemon
- Result: BUILD SUCCESSFUL in 33s
- Canonical APK replaced at: android/app/build/outputs/apk/debug/app-debug.apk
- New SHA-256: 44E76F86571E032F505EB720E95797F751D18A713280DD1DE8116D10CA22ECD3
- Physical TECNO test of this new APK is NOT done yet.

### Next physical acceptance test
- Install this exact APK.
- Session 1: open camera -> Home -> wait 60s -> camera/privacy indicator must turn off.
- Session 2: immediately reopen Camera -> it must establish a fresh WebRTC session without hanging at Preparing.
- Session 2: wait 60s without interaction -> camera/privacy indicator must turn off again.
- Device must remain Online throughout both timeout cycles.
- Then test active camera refresh/re-entry and Back/re-entry.
- Do not mark this fix successful until the physical TECNO confirms all of the above.

## 2026-09-27 - SECOND PHYSICAL TEST: ROOT CAUSE NARROWED TO TRANSPORT/LIFECYCLE COUPLING

### User physical result
- Current 0.5.21 APK test:
  - Camera opened successfully while Beast was open.
  - User waited about 1 minute, but the camera did NOT automatically stop in this run.
  - Panel refresh -> camera opened again.
  - Another refresh -> camera opened again.
  - Another refresh -> camera opened again.
  - On the fourth attempt the panel eventually remained at camera preparation.
  - Removing Beast from Recents finally turned the camera indicator off.
  - A subsequent camera request while Beast was not open did not start the camera.
  - During most of the sequence the physical camera remained active.

### Server log evidence
- At 23:05:29 a camera session prepared successfully.
- The Android command stream disconnected at 23:06:19 after only 50.074 seconds.
- The server then opened a new stream at 23:06:21 and received CAMERA_REQUEST_STOP followed immediately by CAMERA_REQUEST_PREPARE.
- The old camera.webrtc.stopped arrived after the new prepare and was logged CAMERA_STOP_STALE_IGNORED.
- A later command stream lasted about 4m08s while camera/WebRTC remained active, then disconnected normally.
- Later stream churn included a short ~12s stream and duplicate CAMERA_REQUEST_PREPARE commands.
- The exact 50-second disconnect explains why the browser-owned 60-second lease could disappear before its timeout: server stream cleanup was previously converting a transport disconnect into camera lifecycle stopped.

### Root cause identified
- gRPC command-stream disconnect is a transport event, not proof that the Android camera/WebRTC session stopped.
- Previous server cleanup immediately cleared cameraWebRtc state, deleted viewer state, and changed camera lifecycle to stopped on every stream disconnect.
- If the Android service survived the transport reconnect, the WebRTC session could remain physically active while the server forgot it.
- A later PREPARE could then target an already-running WebRTC session. Android startWebRtc() correctly returns SESSION_ALREADY_PREPARED, but that path does not emit a fresh camera.webrtc.ready event, leaving the server/browser lifecycle vulnerable to a permanent Preparing state.
- This also explains the earlier observed "camera indicator ON but Preparing camera session" behavior.

### Server/admin fix now applied
- grpc-server.js:
  - Transport disconnect no longer automatically stops/invalidates the camera session.
  - Existing camera/WebRTC state and lifecycle are preserved across transient gRPC reconnects.
  - device.info now compares the Android service PID. A real service/process recreation invalidates the old camera/WebRTC state and increments the lifecycle generation.
  - The 60-second camera inactivity lease is now server-authoritative.
  - Lease resets only on camera/user activity such as prepare/reuse, viewer connection/start, answer/ICE/media-state/switch-camera messages.
  - If the control stream is temporarily unavailable at timeout, the server retries the STOP instead of abandoning the lease.
  - Browser refresh no longer sends a second CAMERA_REQUEST_STOP from its local timer; the server owns the actual stop, preventing duplicate STOP/PREPARE races.
  - Lifecycle generation checks prevent an old timeout from stopping a newer camera session.
- Android WebRTC cleanup fix from the previous checkpoint remains in place: PeerConnectionFactory and EglBase are now released during cleanup.

### Runtime verification
- node --check passed for grpc-server.js and camera-module.js.
- Canonical server was force-restarted after the patch.
- Live ports confirmed: 127.0.0.1:8789 and 0.0.0.0:50053.
- New server process PID observed: 33380.
- cloudflared stop warning remains an unrelated startup-script issue (Access Denied); server itself starts correctly.

### Next physical test
- No new APK installation is required for this server/admin fix; use the currently installed 0.5.21 APK.
- Refresh the admin panel once so it loads the new server/admin code.
- Open Camera.
- Verify camera works.
- Leave it completely untouched for 60 seconds: camera/privacy indicator MUST turn off.
- Device/control connection should remain usable across any gRPC reconnect.
- Immediately reopen Camera after timeout: it must prepare and work.
- Refresh the panel during an active camera session: it must not physically stop/recreate the Android camera session.
- Repeat refresh/re-entry several times; no duplicate PREPARE-induced Preparing hang.
- Remove Beast from Recents only as a separate background-retention test, not as part of the normal 60-second test.
- If failure occurs, the most useful evidence is the exact time of the failure so server STREAM_OPEN/DISCONNECT and CAMERA_IDLE_TIMEOUT events can be correlated.


## 2026-09-28 — LONG-LIVED CONTROL FGS ARCHITECTURE CHECKPOINT

User requirement: CameraAgentService is the permanent Beast control owner. Start it once when Beast is first opened; keep it running in the background until Android/OEM kills it; camera requests must talk to this existing FGS rather than starting a new service.

Implemented in canonical Android source:
- MainActivity now has startAgentServiceOnce() and a persisted first-start gate.
- Activity onStart/onResume no longer calls startForegroundService for routine lifecycle signaling.
- Activity visible/hidden and camera-FGS preparation now send commands to the existing service with startService().
- CameraAgentService remains START_STICKY.
- CameraAgentService onCreate() promotes itself to foreground and owns the persistent gRPC reconnect loop.
- Android 14+ ordinary control transport now uses SPECIAL_USE instead of DATA_SYNC; managed/admin eligibility can use SYSTEM_EXEMPTED under the current logic.
- Camera promotion remains separate and uses CAMERA FGS when camera capability is actually prepared.

Architecture result: one control FGS owns gRPC; MainActivity is only UI; camera is a module handled by the existing service.

Important limitation: START_STICKY is not an absolute guarantee against Android/OEM process kills. If Android kills the service and does not recreate it, the current persisted one-time launcher flag also means reopening Beast will not request a new start. This is a known lifecycle edge case and must be tested before calling this architecture final.

Build verification:
- Isolated workspace: C:\Users\MPEZ\.beast-workspace\beast-build-fgs
- gradle.bat --no-daemon :app:assembleDebug -> BUILD SUCCESSFUL
- Canonical APK replaced at android\app\build\outputs\apk\debug\app-debug.apk
- SHA-256: F87DBDAA86121362D58B968E7151E214490BB6A63DCFC12416BB7E6D9D2CF340
- Detailed architecture record: docs\FGS_CONTROL_ARCHITECTURE.md

Acceptance test still pending on physical TECNO: open Beast once, verify FGS notification and gRPC connectivity, leave UI, request camera through panel, verify camera uses existing FGS, stop camera, and verify control FGS remains alive. Then separately test Android/OEM process kill and START_STICKY recreation.
