# BEAST BACKUP & RECOVERY PLAN

## Goal

Beast must survive:
- ChatGPT session loss/change;
- Windows PC replacement;
- disk failure;
- accidental workspace deletion.

The authoritative source should be a private Git repository containing source code, documentation, build configuration, scripts and tests. Runtime secrets, private state and release signing keys must be backed up separately and securely.

## Current situation

As of 2026-09-26:
- Beast workspace: C:\Users\MPEZ\.beast-workspace\chain
- Git is NOT currently installed/available in PATH on the development PC.
- Therefore the workspace is not yet protected by a local Git history.
- A GitHub connector is available to ChatGPT, but the available connector does not expose repository-creation. The user should create a private GitHub repository once, then the PC can be connected to it with normal Git.
- Do not upload secrets or private runtime databases blindly.

## Recommended permanent backup design

### Layer 1 — Private GitHub repository

Put in private Git:
- android source and Gradle configuration;
- server source;
- admin source;
- protobuf contracts;
- README and all Beast handoff/continuity documentation;
- BeastStart.ps1 / BeastStart.vbs;
- test scripts;
- package manifests/lockfiles;
- safe configuration templates;
- backup/recovery scripts.

Use version history for every significant change.

Recommended repository name: beast-project
The repository should be PRIVATE.

### Layer 2 — Secure secrets backup

Keep outside Git:
- release keystore;
- keystore passwords;
- ngrok auth token/config containing credentials;
- Cloudflare credentials;
- server authentication secrets;
- admin credentials;
- private device data;
- production database;
- sensitive tenant data.

Keep an encrypted backup of critical secrets in at least two locations.

### Layer 3 — Runtime/state backup

Back up separately, preferably encrypted:
- server/data/beast.db
- server/data/beast.db-wal
- server/data/beast.db-shm when relevant
- server/src/tenant-data.json if it contains required deployment state
- server/src/admin-auth.json if it is required for recovery
- required Cloudflare/ngrok configuration
- production media if it must survive PC loss.

Do not put these files into the normal source repository unless they are intentionally sanitized and protected.

## Git installation

Git is currently missing from PATH on the Beast PC.

Install Git for Windows before initial repository setup.

After installation verify:

git --version

Then from:

C:\Users\MPEZ\.beast-workspace\chain

run:

git init

Set identity:

git config user.name "Beast Developer"
git config user.email "<your GitHub email>"

Add the private GitHub remote after creating the private repository:

git remote add origin <PRIVATE_GITHUB_REPO_URL>

Do not put GitHub passwords/tokens into scripts.

## .gitignore policy

At minimum exclude:
- node_modules/
- android/.gradle/
- android/build/
- android/app/build/
- *.apk
- *.aab
- *.log
- local.properties
- server/data/*.db
- server/data/*.db-wal
- server/data/*.db-shm
- server/data/media/
- credential/config files containing secrets
- *.jks
- *.keystore
- .idea/
- generated temporary files

Before committing, inspect the final git status and make sure no secret/keystore/database has slipped in.

## Initial backup procedure

After Git is installed and the private repository exists:

1. Create/verify .gitignore.
2. git init
3. git add .
4. git status
5. Inspect the staged file list carefully.
6. git commit -m "Beast baseline recovery snapshot"
7. git branch -M main
8. git remote add origin <repo>
9. git push -u origin main

Do NOT push until git status confirms secrets are excluded.

## Live/automatic backup

The desired behavior is automatic protection after changes.

Recommended Windows Task Scheduler job:
- run every 10-15 minutes while the PC is logged in;
- working directory: C:\Users\MPEZ\.beast-workspace\chain;
- execute a PowerShell backup script;
- script should:
  1. check git exists;
  2. run git add only on tracked/safe source;
  3. check git status --porcelain;
  4. if changes exist, commit with timestamp;
  5. push to origin;
  6. log success/failure locally.

Do not automatically add ignored secret/state files.

A second manual checkpoint should be made after every major Beast release/build.

## Important limitation

GitHub is excellent for source/documentation/version history, but it should NOT be the only backup of:
- release keystore;
- credentials;
- production DB;
- private media/state.

Those require separate encrypted backup.

## APK signing/release recovery

Current Beast Android project only has debug signing. There is no custom release signingConfig in the current app/build.gradle.kts.

Debug:
- gradle -p android assembleDebug --no-daemon
- debug APK is signed using Android's debug signing mechanism.

Production:
- create a dedicated release keystore with keytool;
- keep it outside Git;
- back it up twice in encrypted storage;
- configure Gradle release signing using environment/secure secret inputs;
- use Android SDK Build Tools apksigner for verification/signing when the release workflow requires it;
- use zipalign before final signing when required by the chosen release workflow;
- record certificate SHA-256 fingerprint in safe documentation;
- never record the keystore password in project docs.

Losing the production signing key can prevent future updates from being accepted as updates to the same installed Android application.

## Current build environment to document/recreate

Observed on the current PC:
- Gradle 8.14.2 available;
- Microsoft OpenJDK 17.0.20.1 installed system-wide;
- Android project explicitly uses Java/Kotlin toolchain 21;
- Android SDK build-tools 35.0.0 and 36.1.0 are installed;
- keytool is available from the Microsoft JDK;
- current app compileSdk/targetSdk: 36;
- minSdk: 26;
- ABI: arm64-v8a.

Always inspect the current machine before assuming exact tool paths.

## Current Beast build

Current version:
- versionCode 11
- versionName 0.5.6-webrtc-reliable-camera

APK:
C:\Users\MPEZ\.beast-workspace\chain\android\app\build\outputs\apk\debug\app-debug.apk

Desktop copy:
C:\Users\MPEZ\Desktop\Beast-webrtc-debug.apk

Current verified size:
21,285,600 bytes

## Recovery on another PC

1. Install Git for Windows.
2. Clone private Beast repository.
3. Restore secure secrets separately.
4. Restore release keystore separately if needed.
5. Install Node.js.
6. Install compatible JDK/Android SDK/Build Tools.
7. Ensure Java/Kotlin 21 toolchain can be resolved.
8. Install server dependencies with npm install.
9. Start server on the canonical configured ports.
10. Configure the stable public gRPC endpoint.
11. Configure Cloudflare/admin access.
12. Build: gradle -p android assembleDebug --no-daemon
13. Verify server syntax: node --check server/src/grpc-server.js
14. Verify admin HTTP.
15. Verify gRPC.
16. Verify Android enrollment/heartbeat.
17. Verify camera/WebRTC.
18. Update BEAST_MASTER_HANDOFF.md with the new machine/runtime information.

## ChatGPT continuity

The repository must contain:
- README.md
- BEAST_MASTER_HANDOFF.md
- BEAST_MASTER_HANDOFF.txt
- BEAST_CONTINUATION_PROMPT.md
- BEAST_BACKUP_RECOVERY.md

A new ChatGPT session should read those files before asking the user to explain Beast again.

## Golden rule

Source code and documentation live in GitHub.
Secrets/keys/state live in encrypted separate backup.
The local PC is a working copy, not the only copy.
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


## 2026-09-27 — Camera control-lifecycle checkpoint
- Canonical Android source is now versionCode 26 / 0.5.21-camera-control-lifecycle.
- Latest APK was built from isolated workspace C:\Users\MPEZ\.beast-workspace\beast-build-camera-fix because the canonical app/build intermediates had a Windows file lock. The isolated build succeeded and the APK was copied back to the canonical output path.
- SHA-256: d5395e7c340a28c1d9d913e8c6291df00740b1c1e6d8a7edc14c3b5506d86dd0.
- Latest physical failure is documented in BEAST_MASTER_HANDOFF.md: the 60-second camera shutdown works, but the TECNO then goes Offline. Do not treat this as solved until 0.5.21 is physically tested.
- Recovery rule: preserve the isolated-build technique if Windows locks canonical Gradle intermediates; do not delete or replace canonical source/build configuration merely to clear a lock.
