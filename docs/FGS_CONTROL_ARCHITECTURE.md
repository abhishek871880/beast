# Beast Long-Lived Control FGS Architecture

Date: 2026-09-28

## User requirement

The Android foreground service (FGS) is the permanent Beast control owner. It should be started once when Beast is first opened, remain alive in the background, and remain available until Android/OEM actually kills the service/process. Camera is a module that talks to this existing service; opening Camera must not create a second control service.

## Intended lifecycle

1. User opens Beast for the first time.
2. MainActivity requests the long-lived CameraAgentService once.
3. CameraAgentService enters foreground immediately.
4. CameraAgentService owns the persistent gRPC CommandStream and its reconnect loop.
5. MainActivity may disappear, refresh, rotate, or be removed from Recents; the Activity is not the transport owner.
6. Camera requests are delivered to the already-running CameraAgentService.
7. Camera-specific FGS capability is promoted only when camera use requires it.
8. Camera shutdown releases camera/WebRTC resources but returns the service to the non-camera control FGS.
9. START_STICKY allows Android to recreate the service after a system process kill when Android chooses to do so.

## Source changes in this checkpoint

### MainActivity.kt
- Added startAgentServiceOnce().
- Persists control_fgs_start_requested and the first-start timestamp.
- The initial app launch starts CameraAgentService with ACTION_START_SERVICE.
- Activity visible/hidden notifications now use startService() because the control FGS is already running.
- Camera FGS preparation also uses startService() as a command to the existing service instead of starting a new FGS instance.
- Activity lifecycle no longer calls startForegroundService() for every resume/start.

### CameraAgentService.kt
- onCreate() creates the notification channel, promotes the service to foreground, then starts the gRPC reconnect loop.
- onStartCommand() remains START_STICKY.
- The service process records service_pid and service start time for server-side process-recreation detection.
- Control FGS type on Android 14+ is SPECIAL_USE for ordinary unmanaged operation.
- SYSTEM_EXEMPTED remains restricted to the current managed/admin eligibility logic.
- DATA_SYNC is no longer selected for the long-lived control transport on Android 14+.
- Camera promotion remains separate and uses the CAMERA FGS type when camera access is prepared.

## What this DOES achieve

- One Android service is the owner of the Beast control connection.
- Camera commands are handled inside that service instead of depending on MainActivity being alive.
- Refreshing or leaving the UI does not intentionally create another control FGS.
- Camera stop can release camera/WebRTC resources without intentionally shutting down the control transport.
- Android's normal FGS notification remains visible while the service is running.

## What this DOES NOT guarantee

- Android/OEM can still kill the process/service.
- START_STICKY is a request for service recreation, not an absolute survival guarantee.
- A killed process can lose its in-memory camera/WebRTC objects; the recreated service must rebuild control state and camera state separately.
- Background camera startup is still governed by Android's while-in-use camera permission/FGS restrictions. A permanent control FGS does not grant unrestricted background camera creation.

## Important interpretation

"Permanent until Android kills it" means the Beast control service is designed as a long-lived FGS and is not stopped merely because the Activity closes. It does NOT mean the Android OS can be prevented from killing it.

The current implementation also treats the persisted first-start flag as an intentional one-time launcher gate. If Android kills the service and START_STICKY does not recreate it, reopening Beast will not currently clear that flag automatically. That is a known lifecycle edge case and should be tested before calling the architecture final.

## Build verification

The modified source was copied to an isolated build workspace because the canonical Android build directory had a Windows file lock.
The isolated build completed successfully with gradle.bat --no-daemon :app:assembleDebug.
The resulting APK was copied back to the canonical APK path.
SHA-256: F87DBDAA86121362D58B968E7151E214490BB6A63DCFC12416BB7E6D9D2CF340

## Acceptance test

Open Beast once -> verify persistent Beast Agent FGS notification -> leave Beast UI -> wait through normal UI lifecycle -> verify device remains connected -> request Camera -> verify the existing FGS handles the request -> stop Camera -> verify only camera resources stop while the control FGS remains active.

Then separately test process/OEM kill behavior and service recreation. Do not treat an Activity refresh or Recents removal as equivalent to an Android process kill.
