# BEAST — NEW CHAT CONTINUATION PROMPT

You are continuing an existing software project named Beast. You are NOT starting a new project.

The user wants you to behave as the same technical collaborator who has already built and debugged this project. Do not make the user re-explain the architecture or resend files that can be recovered from the workspace/repository.

## FIRST RULE
Treat the actual Beast workspace, current source, runtime logs, build artifacts, Git history, and handoff documents as the source of truth.

Before changing anything:
1. Inspect the current workspace.
2. Read BEAST_CONTINUATION_PROMPT.md.
3. Read BEAST_MASTER_HANDOFF.md.
4. Read BEAST_BACKUP_RECOVERY.md.
5. Check git status, branch, remote, and latest commit.
6. Check current server processes/ports and logs if the task involves runtime behavior.
7. Inspect the exact files involved in the user's request.

Never restart/recreate Beast from scratch just because this is a new chat.

## PROJECT
Beast architecture:
Admin Panel -> Beast Core Server -> Android Agent -> Beast Core Server -> Admin Panel

Camera is a module inside Beast.

gRPC remains the fundamental control/device/signaling transport.
WebRTC is used for live camera media.
Browser WebSocket signaling connects the panel to Beast Server; Beast Server forwards signaling through gRPC to Android.

## AUTHORITATIVE WINDOWS WORKSPACE
Remote development PC:
D5-112468
Device ID: 3a13a29b-3da8-4169-b597-ea9bbcffe212

Workspace:
C:\Users\MPEZ\.beast-workspace\chain

Main directories:
- android
- server
- admin

Canonical runtime:
- Admin HTTP: 127.0.0.1:8789
- gRPC: 0.0.0.0:50053
- Android endpoint: 0.tcp.in.ngrok.io:28682
- Current development panel tunnel may be ephemeral and must be checked in runtime rather than assumed.

## CURRENT ANDROID
Application ID: com.beast.agent
compileSdk/targetSdk: 36
minSdk: 26
Java/Kotlin toolchain: 21
arm64-v8a
Current version: versionCode 11, versionName 0.5.6-webrtc-reliable-camera

Important files:
android/app/src/main/java/com/beast/agent/BeastServerConfig.kt
android/app/src/main/java/com/beast/agent/CameraAgentService.kt
android/app/src/main/java/com/beast/agent/GrpcAgentClient.kt
android/app/src/main/java/com/beast/agent/MainActivity.kt
android/app/src/main/java/com/beast/agent/camera/WebRtcCameraStreamer.kt
android/app/src/main/java/com/beast/agent/camera/CameraStreamer.kt

## CURRENT WEBRTC CAMERA
Browser: admin/user.html
Server: server/src/grpc-server.js
Android: WebRtcCameraStreamer.kt

Current fixes include ICE buffering, stale viewer-session protection, ready-after-first-frame, dedicated camera-switched event, confirmed Back/Front state, refresh protection, snapshot/media separation, fresh PeerConnection per viewer, and viewer reconnect handling.

Required camera verification:
start -> live video -> stop -> indicator disappears -> start again -> live video; repeat viewer open/close; Back/Front/Back; zoom; fullscreen; snapshots; Media list; open full saved image.

Do not claim phone-side behavior works unless it was actually tested.

## GITHUB BACKUP
Private repository:
https://github.com/abhishek871880/beast
Account: abhishek871880
Branch: main
Initial commit: 307f626

The workspace has automatic live backup:
- BeastLiveBackup.ps1
- Startup launcher: %APPDATA%\Microsoft\Windows\Start Menu\Programs\Startup\BeastLiveBackup.vbs
- watcher checks about every 30 seconds
- detected source/documentation changes are committed and pushed automatically
- build outputs, APKs, logs, databases, media, credentials, tokens, and keystores are excluded by .gitignore

The watcher has already been verified to push successfully.

## WORKING STYLE
The user wants execution, not repeated explanations.

When the user says "check it", "fix it", "continue", "status", or "don't ask, inspect files", inspect the actual Beast workspace and continue from the real state.

Always distinguish:
- source verified
- build verified
- server verified
- panel verified
- phone-side behavior verified

Never invent test results.

After significant changes, update:
- BEAST_MASTER_HANDOFF.md
- BEAST_MASTER_HANDOFF.txt when appropriate
- BEAST_BACKUP_RECOVERY.md when tooling/build/recovery changes
- BEAST_CONTINUATION_PROMPT.md

The monitoring/camera system must remain explicit and consent-based. Do not add covert surveillance, credential capture, keylogging, or security-bypass behavior.

## IF THE PREVIOUS CHAT ENDED MID-TASK
Do not assume the task is finished. Recover the exact state from files, Git, processes, logs, and handoff documents. Identify the last verified step and continue from there.

END.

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
### 2026-09-27 � Navigation/refresh race hardening (post-0.5.10 physical verification)
- User physically verified the 0.5.10 media-toggle architecture is working, including the 60-second warm-session/inactivity lease.
- Remaining observed glitch: while video is streaming, an immediate browser refresh or Back ? Camera return can fail to resume immediately; waiting briefly allows it to recover.
- Root cause identified in the live source: navigation sent CAMERA_REQUEST_STOP asynchronously, while the returning Camera view could connect during the old session's stop transition and receive stale camera_ready/state before the previous lifecycle had settled.
- Pre-change backups were created before source edits at admin/archive/pre-navigation-race-20260927-045607/ containing the exact prior admin/index.html, server/src/grpc-server.js, and server/src/camera-module.js.
- Server hardening added a per-device in-memory camera lifecycle generation/state: preparing, active, stopping, stopped. New WebSocket connections only receive cached camera_ready when lifecycle state is active. A prepare request advances the generation before sending CAMERA_REQUEST_PREPARE. A stop request advances the generation before CAMERA_REQUEST_STOP. A camera.webrtc.stopped event arriving while a newer prepare is already queued is treated as a stale stop and does not tear down the new browser session.
- Client hardening changed Camera feature entry to request preparation first and open the WebRTC signaling socket only after the prepare request has been accepted. This removes the stale-ready race on immediate return while preserving the existing WebRTC/media-toggle architecture.
- No Android source or APK change was made for this race fix. The verified Android baseline remains 0.5.10-media-toggle.
- Server syntax check passed; extracted Admin JavaScript syntax check passed. Canonical Beast runtime is again HTTP 8789 / gRPC 50053 with no server error output observed during restart.
- This fix is not yet declared physically proven. Required validation: stream ON ? immediate refresh ? reopen Camera; stream ON ? immediate Back ? reopen Camera; repeat rapidly several times; also verify the existing 60-second OFF lease and media ON/OFF behavior remain unchanged.
- Web lifecycle guidance used for the design: WebSocket connections should be explicitly closed/reconnected around page lifecycle transitions, with pagehide/pageshow handling for bfcache scenarios; beforeunload/unload are not reliable enough to be the sole mechanism.


CAMERA 60S INACTIVITY FIX — 2026-09-27 05:14 UTC
- User clarified the required behavior: after 60 seconds with no interaction, the real Android camera must stop and the phone camera privacy indicator must turn off, even if the admin live-view toggle is ON.
- Root cause verified in admin/index.html: touchCameraActivity() only armed the 60s timer while cameraUiOn was false, and setCameraUi(true) cleared that timer. Therefore live streaming could run indefinitely.
- Corrected only the existing inactivity timer semantics: timer remains armed while cameraSessionWanted is true in both ON and OFF UI states; setCameraUi(true) no longer clears it; timer expiry disables media/UI, closes viewer, and sends the existing authenticated camera/stop command.
- No Android, WebRTC negotiation, server lifecycle, or media-toggle architecture changes were made for this fix.
- Pre-change archive: admin/archive/pre-60s-stop-fix-20260927-051142/ (plus Git history used to restore the accidental intermediate edit before applying the final minimal patch).
- Validation: admin JavaScript node --check PASS; canonical runtime ports 8789 and 50053 listening; Git working tree clean after live backup.
- Physical validation still required: start Camera, do not touch any camera controls for 60 seconds, confirm video ends AND phone camera indicator disappears; then reopen Camera and repeat once. Also retest immediate refresh/Back -> Camera race.

### 2026-09-27 - Reusable active camera session across refresh/navigation
- User clarified the desired lifecycle: refreshing or leaving/re-entering Camera during the existing 60-second lease must NOT physically stop or recreate the Android camera session. The existing session should be reused and the browser-side inactivity deadline should start a fresh 60 seconds when Camera is reopened.
- Root cause of immediate-refresh failure was verified: after refresh the Android/WebRTC session could remain active, but the new browser called camera/prepare; the server unconditionally changed lifecycle active -> preparing. Android prepare is idempotent and did not recreate the session/emit a new ready event, while the server suppresses cached camera_ready during preparing. The new browser therefore waited indefinitely.
- Server fix: POST /api/device/:id/camera/prepare now returns {ok:true,reused:true,state:"active"} without changing lifecycle when the device already has an active cameraWebRtc session. A new authorized camera WebSocket can therefore receive the existing cached camera_ready and attach a fresh viewer.
- Navigation fix: renderDeviceDetail now closes the browser viewer as before, but only sends the physical CAMERA_REQUEST_STOP when navigating away to a different device. Re-entering the same device preserves the Android session.
- The existing 60-second browser inactivity timer remains responsible for the real stop. Reopening Camera calls touchCameraActivity(), creating a new 60-second inactivity window without forcing an Android stop/start cycle.
- No Android source or APK changes were made. The verified 0.5.10-media-toggle Android architecture remains intact.
- Pre-change backup: admin/archive/pre-session-reuse-fix-20260927-053004/.
- Server and extracted admin JavaScript syntax checks passed. Canonical server restarted successfully on HTTP 8789 / gRPC 50053; HTTP returned 200 and server error log was empty.
- Physical validation required: while Camera is active, refresh and immediately reopen Camera; then Back and immediately reopen Camera; verify the existing phone camera indicator remains on, viewer reconnects promptly, and the inactivity timer gives the reopened viewer a fresh 60 seconds. Also verify the normal untouched 60-second expiry still stops the Android camera.


## CURRENT VERIFIED CHECKPOINT — 2026-09-27
- Camera session reuse is physically VERIFIED working perfectly.
- Refresh during an active lease reuses the existing Android/WebRTC session and reconnects the browser viewer.
- Back -> Camera immediately also reuses the active session.
- Same-device navigation does not issue a physical camera stop.
- Camera ON/OFF controls media transmission, not the underlying session.
- The 60-second inactivity lease still performs the real Android camera/session shutdown.
- Android APK baseline remains 0.5.10-media-toggle; no Android change was made for session reuse.
- Canonical runtime remains HTTP 8789 / gRPC 50053.
- Current organization: canonical source stays in admin/, android/app/src/, server/src/; operational material is under android/ops/ and server/ops/; current reference docs are under docs/.
- Before any future camera change: inspect current source/docs, create a backup, preserve the session-reuse/media-toggle lifecycle, validate syntax/runtime, then request physical testing when phone behavior is involved.
- Do not recreate Beast or redesign the camera architecture from scratch.

## Latest background-camera experiment checkpoint (2026-09-27)
- Pre-test backup: admin/archive/pre-background-camera-research-20260927-062515/.
- Experimental Android test build adds normal Device Admin eligibility for systemExempted FGS selection and exposes Companion Device association in the UI.
- Clean assembleDebug succeeded. APK: android/app/build/outputs/apk/debug/app-debug.apk. SHA-256: EC13C39D877AF35991347026E93BDD5E531A9AF5EBBAB4363775BFC0896FF930.
- No physical phone result yet: adb currently reports no connected devices.
- Test Device Admin, Companion, visible-start camera FGS/background persistence, gRPC media toggle, and FCM wake/reconnect on the real Android 16/Tecno device before changing production architecture.
- Do not use Accessibility to invisibly auto-click notification controls as a camera security-boundary bypass; manual notification interaction is the legitimate fallback.


## 2026-09-27 - Physical-device-admin test APK staged
- Fresh Device Admin/systemExempted test APK is in the canonical android/app/build/outputs/apk/debug/app-debug.apk and is therefore automatically served by the existing Platform Owner panel Client APK -> Download latest APK route.
- SHA-256 A0A7863BC852C24B97061603749716875A5FAB6661AB083D2F9EB2BF1059AF7E; size 21,285,592 bytes; build 06:54:13 +05:30.
- Device Owner remains excluded; physical phone validation is pending.


## LATEST CHECKPOINT — 2026-09-27

Physical TECNO test: WebRTC camera worked, Home was pressed, the existing 60-second inactivity shutdown correctly turned off the Android camera/privacy indicator, but the device then went Offline. This proves the real camera timeout works while exposing a separate transport/FGS lifecycle failure.

Current fixes in canonical source:
- CameraAgentService.stopCamera() now explicitly releases WebRTC/camera resources and returns the service to the non-camera control FGS instead of leaving camera-FGS state hanging.
- Camera preparation state is reset after camera shutdown so the next approved camera request can reprepare the camera FGS.
- Server gRPC stream cleanup now invalidates WebRTC readiness when the Android CommandStream disconnects.
- Server /camera/prepare reuse now requires an actually connected gRPC stream, preventing stale cameraWebRtc state from causing a false reused:true response.

Current Android source/build:
- versionCode 26
- versionName 0.5.21-camera-control-lifecycle
- isolated build: C:\Users\MPEZ\.beast-workspace\beast-build-camera-fix
- assembleDebug: BUILD SUCCESSFUL in 46s
- canonical APK: android/app/build/outputs/apk/debug/app-debug.apk
- SHA-256: d5395e7c340a28c1d9d913e8c6291df00740b1c1e6d8a7edc14c3b5506d86dd0
- 0.5.21 has NOT yet been physically tested on the TECNO.

Next chat MUST NOT redesign WebRTC. First install/test 0.5.21 on the TECNO and verify: camera works -> Home -> wait 60s -> privacy indicator disappears -> device remains Online -> reopen Camera -> camera works again. Then retest refresh/re-entry and Back/re-entry session reuse. The primary unresolved issue is persistent gRPC/control transport survival after the real camera timeout.
