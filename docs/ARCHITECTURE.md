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