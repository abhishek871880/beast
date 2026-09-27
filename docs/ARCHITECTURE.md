# Beast Architecture — Current

Updated: 2026-09-27

## Runtime chain
Admin Panel → Beast Core Server → Android Agent → Beast Core Server → Admin Panel

- gRPC is the Beast control/device/signaling backbone.
- WebRTC carries live camera media.
- Browser camera signaling uses authenticated WebSocket /ws/camera/<deviceId>.
- Android camera/WebRTC session is reusable during its 60-second lease.

## Canonical runtime
- Admin HTTP: 127.0.0.1:8789
- gRPC: 0.0.0.0:50053
- Android development endpoint: 0.tcp.in.ngrok.io:28682
- Startup: server/ops/start/BeastStart.ps1

## Camera lifecycle
1. Camera entry prepares the Android/WebRTC session.
2. Session starts with media transmission OFF.
3. ON/OFF changes media transmission only; it does not rebuild PeerConnection.
4. Refresh or same-device Back/re-entry closes only the browser viewer and reuses the active Android session.
5. Re-entry gets cached camera_ready and starts a fresh browser inactivity lease.
6. After 60 seconds without camera interaction, the existing stop path closes the real Android camera/WebRTC session.

## State separation
- cameraSessionWanted: browser wants the camera workspace/session available.
- cameraUiOn: presentation/live-view switch.
- cameraMediaEnabled: actual media transmission state.
- Server lifecycle: preparing, active, stopping, stopped.

## Persistent agent transport
- The Android `CameraAgentService` is the long-lived Beast transport owner; `MainActivity` is not intended to own the gRPC stream.
- `GrpcAgentClient.connectCommandStream()` reports stream errors/completion through callbacks; `CameraAgentService.connect()` waits on the stream latch and has an exponential reconnect loop (1s → 30s).
- The persistent agent FGS uses `SYSTEM_EXEMPTED` when Device Owner or active Device Admin is present; Android 14+ explicitly permits Device Admin for this FGS type. `DATA_SYNC` is the fallback for unmanaged devices. `CAMERA` is added only while the camera is actually started.
- Device Admin activation/startup and boot/update startup paths have been added, but **physical-phone persistence is not yet proven**.
- Do not infer an OEM process kill, battery restriction, network failure, or gRPC failure from an Offline badge alone. The next investigation must capture the Android service/stream event and the server stream disconnect event before assigning a root cause.

## Current physical-device transport status — 2026-09-27
- The physical TECNO LK7k was observed by the user as Online briefly after installing the 07:33:02 build, then later displayed Offline again.
- This proves the device can reach the current Beast runtime at least once with the corrected build.
- It does **not** by itself identify why the stream later disappeared.
- No OEM battery/background setting change has been performed as part of the verified Beast investigation.

## Canonical source
- Admin: admin/index.html
- Server: server/src/grpc-server.js
- Camera module: server/src/camera-module.js
- Android service: android/app/src/main/java/com/beast/agent/CameraAgentService.kt
- Android WebRTC: android/app/src/main/java/com/beast/agent/camera/WebRtcCameraStreamer.kt
- Android gRPC: android/app/src/main/java/com/beast/agent/GrpcAgentClient.kt
- Shared proto: proto/ and Android app proto copy

## Safety
Camera features are explicit/consent-based. Do not add covert capture or bypass platform security.