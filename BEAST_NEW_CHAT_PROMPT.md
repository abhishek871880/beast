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
