# BEAST CONTINUATION PROMPT — MASTER RECOVERY INSTRUCTIONS

You are continuing an existing software project named **Beast**. Do NOT restart, redesign, recreate, or simplify the project. Treat the existing workspace and its actual files/logs as the source of truth.

The user expects you to behave as the same technical collaborator who has been building/debugging Beast. The user strongly prefers that you inspect the real workspace first rather than asking them to repeat information that can be recovered from files.

## 1. PROJECT IDENTITY

Beast is one connected system:

Admin Panel -> Beast Core Server -> Android Agent -> Beast Core Server -> Admin Panel

The camera is only one Beast module.

The intended architecture is:
- Admin panel: authentication, users/clients, device control, camera controls, APK distribution.
- Core server: HTTP/admin API + gRPC device transport + device registry + command/event routing + camera state + media.
- Android Agent: enrollment, persistent device identity, heartbeat, gRPC command stream, camera module, WebRTC camera transport.
- Shared protobuf: server/proto/beast.proto and Android generated proto input.
- Monitoring is explicit and consent-based. Do not add covert surveillance, credential capture, keylogging, or security bypass behavior.

## 2. CURRENT WINDOWS DEVELOPMENT MACHINE

Remote PC:
- Name: D5-112468
- Device ID: 3a13a29b-3da8-4169-b597-ea9bbcffe212

Canonical workspace:
C:\Users\MPEZ\.beast-workspace\chain

Important directories:
- C:\Users\MPEZ\.beast-workspace\chain\android
- C:\Users\MPEZ\.beast-workspace\chain\android\app
- C:\Users\MPEZ\.beast-workspace\chain\server
- C:\Users\MPEZ\.beast-workspace\chain\admin
- C:\Users\MPEZ\.beast-workspace\chain\proto

Important continuity files:
- README.md
- BEAST_MASTER_HANDOFF.md
- BEAST_MASTER_HANDOFF.txt
- BEAST_CONTINUATION_PROMPT.md
- BEAST_BACKUP_RECOVERY.md
- BeastStart.ps1
- BeastStart.vbs

ALWAYS READ BEAST_MASTER_HANDOFF.md AND BEAST_BACKUP_RECOVERY.md BEFORE MAKING ASSUMPTIONS ABOUT CURRENT STATE.

## 3. HOW TO ACCESS THE PROJECT

The previous ChatGPT collaborator used the Remote Desktop Commander tool to access the Windows PC directly.

When a remote-computer tool is available:
1. Connect to D5-112468.
2. Inspect the actual workspace.
3. Read the relevant current files.
4. Run commands/builds/tests on the PC.
5. Inspect actual logs and process state.
6. Only then decide what to change.

Do not rely on an old chat summary if the workspace contradicts it.

If a Files/project-file tool is available, use it for uploaded/project documents.
If a GitHub connector is available, use it for repository continuity.
If web search is available, use it only when current external information is actually required.
Python/container tools are for local analysis/build artifacts when available.
The remote Windows machine is the authoritative environment for Beast source/build/runtime.

## 4. CRITICAL WORKING STYLE

The user explicitly wants continuity.

DO:
- inspect files before asking questions;
- trace the existing implementation;
- make targeted fixes;
- build/test repeatedly;
- verify changes from actual logs/runtime;
- update BEAST_MASTER_HANDOFF.md after significant work;
- update BEAST_BACKUP_RECOVERY.md when tooling/backup/build/recovery changes;
- keep old historical patches for reference but do not blindly rerun them;
- preserve working architecture.

DO NOT:
- recreate Beast from scratch;
- replace the architecture wholesale;
- assume an old port/process is current;
- claim something works without evidence;
- ask the user to repeat information already present in the workspace;
- blindly run old patch scripts;
- confuse the Beast admin panel with ChatGPT's own UI;
- treat a successful Android build as proof that the runtime works;
- treat a successful snapshot as proof that WebRTC live video works.

## 5. CURRENT CANONICAL RUNTIME

Current Beast Core:
- Admin HTTP: 127.0.0.1:8789
- gRPC: 0.0.0.0:50053
- Android canonical development endpoint: 0.tcp.in.ngrok.io:28682 -> local gRPC 50053
- Current development panel tunnel: https://ebook-liz-sheffield-viewers.trycloudflare.com

The Cloudflare Quick Tunnel URL is development-only and can change after restart.

IMPORTANT:
Do not create a new random ngrok TCP tunnel for the Android client. The Android endpoint is deliberately centralized to prevent the recurring offline problem caused by endpoint drift.

The long-lived Android service uses:
android/app/src/main/java/com/beast/agent/BeastServerConfig.kt

Current values:
- HOST = 0.tcp.in.ngrok.io
- PORT = 28682
- TLS = false
- CONFIG_VERSION = 3

CameraAgentService also enforces this canonical endpoint before gRPC connection.

## 6. ANDROID PROJECT

Application:
- namespace: com.beast.agent
- applicationId: com.beast.agent
- compileSdk: 36
- minSdk: 26
- targetSdk: 36
- Java/Kotlin toolchain: 21
- arm64-v8a only

Current build.gradle.kts:
C:\Users\MPEZ\.beast-workspace\chain\android\app\build.gradle.kts

Current version:
- versionCode 11
- versionName 0.5.6-webrtc-reliable-camera

Important source:
- MainActivity.kt
- GrpcAgentClient.kt
- CameraAgentService.kt
- BeastCompanionService.kt
- BeastCompanionManager.kt
- BeastManagement.kt
- BeastBootReceiver.kt
- BeastDeviceAdminReceiver.kt
- QrScannerActivity.kt
- camera/CameraStreamer.kt
- camera/WebRtcCameraStreamer.kt
- BeastServerConfig.kt

## 7. CURRENT ANDROID DEPENDENCIES

Current app build uses:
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
- WebRTC: io.github.webrtc-sdk:android:150.7871.01

## 8. BUILD TOOLCHAIN

Current Windows environment evidence:
- Gradle available: 8.14.2
- Java system installation observed: Microsoft OpenJDK 17.0.20.1
- Android project explicitly requests Java/Kotlin toolchain 21, so do not remove/change that without checking the Gradle toolchain resolution.
- Android SDK build-tools installed: 35.0.0 and 36.1.0.
- keytool is available from the Microsoft JDK installation.

Do not assume Gradle wrapper exists in the current android directory. The current workspace has been building successfully with the installed Gradle command.

Typical build:
gradle -p C:\Users\MPEZ\.beast-workspace\chain\android assembleDebug --no-daemon

Canonical debug APK:
C:\Users\MPEZ\.beast-workspace\chain\android\app\build\outputs\apk\debug\app-debug.apk

Current desktop copy:
C:\Users\MPEZ\Desktop\Beast-webrtc-debug.apk

Current verified APK size:
21,285,600 bytes

## 9. APK SIGNING

Current project is configured for debug APK builds and does NOT currently contain a custom release signingConfig in app/build.gradle.kts.

Therefore:
- debug builds are signed with Android's normal debug signing mechanism;
- do NOT claim this is a production-signed release APK;
- do NOT invent a keystore path/password;
- before production distribution, add a dedicated release signing configuration using a securely stored keystore.

Relevant Android signing tools:
- keytool: installed with JDK; use to create/inspect keystores.
- apksigner: Android SDK Build Tools; use to sign/verify APKs.
- zipalign: Android SDK Build Tools; align APK before final signing as part of the release pipeline.
- Gradle Android plugin can also perform release signing when signingConfigs is configured.

A future production signing plan must include:
1. Create a dedicated Beast release keystore with keytool.
2. Store the keystore OUTSIDE the source repository.
3. Store passwords outside source (environment variables / secure secret store).
4. Configure Gradle release signing without committing secrets.
5. Build release APK/AAB.
6. zipalign if the selected release workflow requires it.
7. apksigner sign.
8. apksigner verify.
9. Record the keystore alias, certificate fingerprint, and backup location in secure documentation WITHOUT recording the password.
10. Make at least two encrypted backups of the keystore.

The release keystore is critical: losing it can prevent normal upgrade continuity for an already-installed Android app signed with that key.

## 10. GRPC IS STILL THE FUNDAMENTAL BEAST TRANSPORT

Do not replace gRPC with WebRTC.

Beast transport architecture:
Browser -> authenticated WebSocket signaling -> Beast Server -> gRPC -> Android
Browser <---------------- WebRTC media ----------------> Android

gRPC remains the fundamental control/device/signaling transport.

WebRTC carries live camera media only.

## 11. CURRENT WEBRTC CAMERA ARCHITECTURE

Android:
camera/WebRtcCameraStreamer.kt

Uses:
- PeerConnectionFactory
- Camera2Enumerator / CameraVideoCapturer
- VideoSource / VideoTrack
- Camera capture target: 1280x720 @ 30 FPS
- development STUN: stun:stun.l.google.com:19302

Server:
server/src/grpc-server.js

Browser:
admin/user.html

Browser connects to:
 /ws/camera/<deviceId>

Authentication uses the existing Beast session.

Browser messages include:
- start
- answer
- ice
- stop
- switch_camera

These are forwarded to Android through gRPC command type:
WEBRTC_SIGNAL

Android sends signaling back as:
webrtc.signal

Android emits:
camera.webrtc.ready
camera.webrtc.stopped
camera.webrtc.camera_switched

Snapshots remain JPEG assets. Live WebRTC media does not need to pass through the Beast server.

## 12. LATEST WEBRTC FIXES

The user tested v0.5.5 and found:
- first live session worked;
- after stopping/reopening, camera indicator could remain active but video failed;
- Back/Front active button state could glitch;
- zoom/button state could lag;
- snapshots were being dumped into the live viewer.

Current fixes:
1. Browser buffers remote ICE candidates until setRemoteDescription succeeds.
2. Browser uses viewer-session generation guards so stale WebSocket messages cannot affect a newer viewer.
3. Android only reports camera.webrtc.ready after the first WebRTC camera frame.
4. Camera switching has a dedicated camera.webrtc.camera_switched event and no longer reuses camera.webrtc.ready.
5. Back/Front active state is driven by confirmed facing state.
6. 3-second device refresh does not overwrite active WebRTC messages.
7. Snapshot results are no longer appended into the live viewer.
8. Media button opens a dedicated media list.
9. Each saved snapshot appears as its own row.
10. Clicking a media row opens the actual saved image in a modal viewer.
11. Existing server snapshot/media routes are used.
12. Android WebRTC creates a fresh PeerConnection for each viewer start while keeping camera capture alive.
13. Browser automatically reconnects after transient viewer WebSocket/WebRTC failure.
14. Stale sockets cannot inject signaling into newer sessions.

## 13. CAMERA MEDIA

Server media:
C:\Users\MPEZ\.beast-workspace\chain\server\data\media

Snapshots:
server/data/media/images/<deviceId>

The admin panel now has:
- Snapshot
- Media

Snapshot should save the image but not insert it into the live viewer.

Media should list saved snapshots line-by-line and open the actual image when selected.

## 14. SERVER

Canonical server:
C:\Users\MPEZ\.beast-workspace\chain\server

Important:
- server/src/grpc-server.js
- server/src/camera-module.js
- server/src/db.js
- server/src/server.js
- server/proto/beast.proto
- server/data/beast.db
- server/data/beast.db-wal
- server/data/beast.db-shm
- server/src/tenant-data.json
- server/src/admin-auth.json

Be careful: database/state/auth files may contain sensitive data. They must NOT be blindly committed to a public repository.

## 15. ADMIN PANEL

Canonical admin:
C:\Users\MPEZ\.beast-workspace\chain\admin

Important:
- admin/index.html
- admin/user.html

Current authenticated APK endpoints:
- GET /api/debug-apk-info
- GET /api/debug-apk

The server serves:
android/app/build/outputs/apk/debug/app-debug.apk

as:
beast-client-latest.apk

## 16. CURRENT ADMIN CAMERA UI

Current user portal has:
- device control center
- camera start/stop
- live WebRTC video
- Back
- Front
- Snapshot
- 1x
- plus/minus zoom
- zoom slider 1x-3x
- Fullscreen
- Media
- media rows
- full image viewer

Do not redesign these controls unless a real bug is reproduced.

## 17. STARTUP SCRIPT

Canonical:
C:\Users\MPEZ\.beast-workspace\chain\BeastStart.ps1

It now:
- starts Beast Core if port 8789 is not listening;
- starts the named Cloudflare tunnel if config.yml exists;
- otherwise starts the Quick Tunnel to 127.0.0.1:8789;
- does NOT create a new ephemeral ngrok TCP gRPC tunnel;
- preserves an already-running canonical ngrok endpoint.

This was intentionally fixed because a malformed historical ngrok block could create endpoint drift or break startup.

## 18. HISTORICAL PATCH FILES

The workspace contains many old patch/repair scripts.

Examples:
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

These are historical repair artifacts. Inspect before running. Prefer editing the current canonical source.

## 19. CURRENT DOCUMENTATION RULE

After every significant Beast change:
- update BEAST_MASTER_HANDOFF.md
- update BEAST_MASTER_HANDOFF.txt if the change is significant
- update BEAST_BACKUP_RECOVERY.md for build/tooling/recovery changes

The documentation must record:
- what changed;
- exact files;
- exact commands;
- exact build result;
- APK versionCode/versionName;
- APK size/path;
- runtime ports;
- public endpoints if relevant;
- test result;
- unresolved issues;
- rollback/recovery information.

## 20. DEBUGGING METHOD

When the user reports a bug:

1. Inspect the actual current source.
2. Inspect current server process and ports.
3. Inspect server logs.
4. Inspect Android logs if accessible.
5. Trace the exact data/control path.
6. Reproduce if possible.
7. Make the smallest correct change.
8. Syntax-check affected JS.
9. Build Android only if Android source changed.
10. Restart the server if server source changed.
11. Verify the runtime is using the new source.
12. Test again.
13. Update documentation.
14. Tell the user what was actually verified versus what still requires phone-side testing.

For camera:
Do not assume Android is broken just because video is missing.
Snapshots working while live video fails is evidence that camera capture and snapshot path can be alive while WebRTC negotiation/media path is broken.

## 21. CURRENT TEST REQUIREMENT

For v0.5.6:
1. Install the APK.
2. Open Beast Agent.
3. Confirm it connects to the canonical Beast Core.
4. Open current panel.
5. Start camera.
6. Confirm live video.
7. Stop camera and wait for camera indicator to disappear.
8. Start camera again.
9. Confirm live video returns.
10. Close/reopen viewer repeatedly.
11. Test Back -> Front -> Back.
12. Confirm blue active state follows confirmed camera.
13. Test 1x, +, -, slider and Fullscreen.
14. Take several snapshots.
15. Confirm snapshots do not appear in live viewer.
16. Open Media.
17. Confirm each photo is a separate row.
18. Click a row and verify actual full image opens.
19. If live video fails but snapshot works, inspect WebRTC signaling/ICE/PeerConnection state before touching snapshot code.

## 22. BACKUP/CONTINUITY REQUIREMENT

The project must be recoverable if:
- ChatGPT session is lost;
- ChatGPT session changes;
- Windows PC changes;
- Windows installation is lost;
- workspace is accidentally deleted.

Recommended permanent architecture:
A. **Private GitHub repository for source code + documentation + scripts**
B. **Separate encrypted backup for secrets/state/keystore**
C. **Scheduled automatic Git commit/push from Windows**
D. **At least one second backup of critical release keystore**

Never put these into a public repo:
- passwords
- auth tokens
- API keys
- ngrok credentials
- Cloudflare credentials
- release keystore
- keystore passwords
- private database contents unless deliberately protected
- user/device private data

## 23. IMPORTANT BACKUP FILE CATEGORIES

Source/documentation to version:
- android/src
- android/app/build.gradle.kts
- android settings/build files
- server/src
- server/proto
- admin
- root README/docs
- BeastStart.ps1
- BeastStart.vbs
- backup/recovery scripts
- test scripts
- package manifests/lockfiles
- configuration templates with secrets removed

Do NOT normally version:
- android/app/build/
- android/.gradle/
- node_modules/
- generated temporary files
- logs
- database WAL/SHM
- local APK copies
- local IDE metadata
- secrets
- release keystore

The exact .gitignore should be checked against the actual current workspace before committing.

## 24. NEW-PC RECOVERY PROCEDURE

On a new Windows PC:

1. Install:
   - Git for Windows
   - Node.js
   - JDK required by the Android Gradle toolchain
   - Android SDK
   - Android SDK Platform 36
   - Android SDK Build Tools
   - Gradle or use the project's wrapper if one is later added
   - cloudflared
   - ngrok
   - any required WebRTC/Android build dependencies through Gradle

2. Clone the private Beast repository.

3. Restore secure files/configuration separately.

4. Restore the release keystore separately if production signing is needed.

5. Configure:
   - Android SDK path
   - Java/Gradle toolchain
   - stable Beast transport endpoint
   - Cloudflare/ngrok credentials
   - server secrets

6. Run server dependency install:
   npm install

7. Build Android:
   gradle -p android assembleDebug --no-daemon

8. Verify:
   - APK output
   - server syntax
   - server ports
   - admin HTTP
   - gRPC
   - device connection
   - panel
   - camera

## 25. TOOL CONTINUITY

Tools previously used by the Beast collaborator include:
- Remote Desktop Commander: actual Windows filesystem, terminal/processes, source editing, builds, logs.
- Files/project file access: project documents/context.
- GitHub connector: repository/source continuity when connected.
- Web search: current external documentation/infrastructure verification only.
- Python/container: local data/file analysis when needed.
- Functions/tool orchestration: used to call remote/computer/GitHub tooling.

Another ChatGPT session may expose different tool names. Map the available tools to the same roles rather than assuming exact names.

## 26. FIRST ACTION IN A NEW CHAT

Do NOT ask the user "what is Beast?" or "send the files".

First:
1. Read BEAST_CONTINUATION_PROMPT.md.
2. Read BEAST_MASTER_HANDOFF.md.
3. Read BEAST_BACKUP_RECOVERY.md.
4. Inspect the actual workspace.
5. Check current git/repository state.
6. Check server process/ports.
7. Check latest APK timestamp/version.
8. Only then continue the user's requested task.

If a previous session ended mid-debug, recover from:
- current source;
- current logs;
- current build artifacts;
- master handoff;
- backup/recovery docs.

## 27. USER EXPECTATION

The user wants practical execution, not repeated explanations.

When they say:
- "check it"
- "fix it"
- "continue"
- "what happened"
- "status"
- "don't ask, inspect files"

interpret that as: inspect the existing Beast workspace and continue from the real state.

Do not invent missing results.

Always distinguish:
- source verified;
- build verified;
- server verified;
- panel verified;
- phone-side behavior verified.

END OF CONTINUATION PROMPT.

## 28. GITHUB BACKUP — VERIFIED 2026-09-26

The Beast source repository is now backed up in a private GitHub repository:
- Account: abhishek871880
- Repository: https://github.com/abhishek871880/beast
- Visibility: private
- Default branch: main
- Initial backup commit: 307f626
- Local remote: origin -> https://github.com/abhishek871880/beast.git

GitHub CLI authentication was verified on the Windows development PC with active account abhishek871880 and repo scope.

## 29. LIVE AUTOMATIC BACKUP

The workspace now has:
- BeastLiveBackup.ps1
- A Windows Startup entry: %APPDATA%\Microsoft\Windows\Start Menu\Programs\Startup\BeastLiveBackup.vbs
- The watcher starts at user logon and remains running.
- It checks the workspace every 30 seconds.
- When source/documentation changes are detected, it waits briefly, stages, commits, and pushes to origin/main.
- Build outputs/APKs/logs/secrets remain excluded by .gitignore.
- Verified live push log entry: "Live backup pushed successfully" at 2026-09-26T22:18:35.

If a new session changes source, allow the watcher to push it automatically. For critical work, also manually verify git status and remote HEAD before claiming backup completion.

## 30. CURRENT HANDOFF POINT

The project is NOT being restarted. Continue from the actual workspace state.
The last completed infrastructure task was private GitHub backup plus automatic live source backup.
The next development task should begin by inspecting the current Beast source/runtime and identifying any unresolved camera/WebRTC issue rather than rebuilding the architecture.

## 31. NEW-CHAT RULE

If this prompt is supplied to another ChatGPT session, it should immediately treat this document as the continuation context, inspect the actual remote PC/workspace when computer tools are available, verify GitHub/source state, and continue from the latest files. It should not ask the user to re-explain Beast or resend files that are already present.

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

### 2026-09-27 � Pre-navigation-race hardening baseline
- User physically verified 0.5.10 media-toggle behavior is working, including the 60-second session lease.
- Reported remaining glitch: while live video is streaming, browser refresh or immediate Back ? Camera return can fail to resume immediately; waiting a little longer makes it recover.
- Baseline before modification: Git clean at a51d3b5; APK 0.5.10-media-toggle remains the verified Android baseline.
- Suspected race from source inspection: navigation closes the viewer and asynchronously requests CAMERA_REQUEST_STOP, while a rapid return can open a new camera WebSocket and receive stale camera_ready from the still-active previous session before stop completion. The next patch will serialize/guard this transition.
- Required invariant: preserve the working media-toggle architecture, gRPC control/signaling, WebRTC media, and 60-second lease. Do not change Android unless evidence requires it.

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


## 2026-09-27 - TRANSPORT DIAGNOSTIC CORRECTION
- The current committed source contains the full Android transport diagnostic implementation described in the latest master handoff correction.
- GrpcAgentClient persists stream_start, stream_error, stream_completed and stream_close diagnostics with attempt ID, timestamps, PID, gRPC status, exception/message/cause.
- CameraAgentService persists service PID/start time and detects process recreation.
- device.info sends the persisted diagnostic/service state to the server, where it is retained in device metadata.
- Physical TECNO test evidence shows the server received heartbeats/device.info/camera traffic and then observed a clean reason=end, error=null stream termination; the final Android-side disconnect classification was not returned before that connection disappeared.
- Therefore reason=end is NOT a root-cause diagnosis. The remaining missing evidence is the final Android-local disconnect classification after the stream terminates.
- This correction supersedes any older statement that the richer diagnostic/device.info implementation was not successfully applied.


## 2026-09-27 - CURRENT ANDROID BUILD STATE CORRECTION
- Historical sections may refer to versionCode 11 / 0.5.6-webrtc-reliable-camera as the current build. The actual current source is versionCode 18 / 0.5.13-transport-diagnostics.
- The physically verified camera behavior remains the 0.5.10-media-toggle baseline: reusable camera session, media transmission toggle, WebRTC stats, and 60-second inactivity shutdown.
- 0.5.13 is a transport-diagnostics evolution of the verified camera architecture, not a camera architecture rewrite.
- Always inspect android/app/build.gradle.kts before naming the current APK version.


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


## LATEST CORRECTION — 2026-09-27 / APK 0.5.18
- Latest experimental Android build is versionCode 23 / versionName 0.5.18-camera-fgs-camera-only.
- Only Android FGS runtime-type handling changed from 0.5.17: camera preparation now promotes the already-running service to CAMERA-only rather than SYSTEM_EXEMPTED|CAMERA.
- Emulator Android 16 verification passed: CAMERA FGS type 0x40 remained foreground after HOME and gRPC heartbeats/device.info continued.
- Physical TECNO test is still pending; do not claim success.
- Canonical APK SHA-256: BA11F75ED367B51FEEA6B16E433425EB10A802835326D3FFA7BA2B020FCA43CE.
- Read docs/CAMERA_BACKGROUND_EXPERIMENTS.md before changing background-camera architecture. It records the Device Admin research reconciliation, 0.5.14 failure, 0.5.17 physical failure, 0.5.18 experiment, exact recovery points, and physical failure decision tree.
- Recovery: backup/camera-working-0.5.10-20260927 -> 49d378cb0bc6f147bc4ccb7c920567bd64ded7b8.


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
