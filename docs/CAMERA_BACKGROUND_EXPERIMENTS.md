# Beast Camera Background Experiments
## 2026-09-27 — Android 16 / Device Admin / background camera

### Objective
Achieve the existing Beast requirement: an enrolled Android agent can remain in the background, receive an administrator-approved camera request, start the existing WebRTC camera session without reopening MainActivity, keep gRPC online, and still obey the existing 60-second inactivity shutdown.

This document records experiments and evidence. It does not replace the canonical source or Git history.

### Verified working baseline
- Camera/WebRTC architecture baseline: Android versionCode 15, versionName 0.5.10-media-toggle.
- Physically verified behaviors from that baseline: reusable camera session, WebRTC media ON/OFF without destroying the session, WebRTC stats, and 60-second physical camera/session shutdown.
- Recovery branch: `backup/camera-working-0.5.10-20260927`.
- Baseline commit: `49d378cb0bc6f147bc4ccb7c920567bd64ded7b8`.

### Important distinction
There are two separate Android requirements:
1. A foreground service must already have a valid lifecycle/background capability.
2. A camera foreground service must have CAMERA while-in-use access.

Android's current documentation explicitly says a camera FGS cannot normally be *created* from background on Android 14+, because CAMERA is a while-in-use permission. It also says an FGS started while the activity is visible can continue the camera use after the app moves to background. Device Owner is one documented exemption for cold/background camera-FGS creation.

Official references:
- https://developer.android.com/develop/background-work/services/fgs/restrictions-bg-start
- https://developer.android.com/develop/background-work/services/fgs/service-types
- https://developer.android.com/about/versions/14/changes/fgs-types-required
### Experiment A — Device Admin + SYSTEM_EXEMPTED
- Android documentation confirms active Device Admin is eligible for the SYSTEM_EXEMPTED FGS type.
- This does NOT by itself appear in Android's documented while-in-use camera exemption list; that list names Device Owner/DPC, not ordinary Device Admin.
- Beast history nevertheless contains an Android 16 emulator test where Device Admin + a camera FGS started while visible survived Home. That result is consistent with the supported "started while visible, continue in background" model.
- 0.5.14 attempted a different approach: accept a remote camera command while backgrounded when Device Admin + explicit consent were present. Physical TECNO testing failed: tapping Camera produced no camera and the device became Offline. That approach is superseded.
- Do not treat the 0.5.14 failure as proof that Device Admin cannot be useful. It tested a different lifecycle.

### Experiment B — 0.5.17 camera-FGS prewarm
VersionCode 22, versionName `0.5.17-camera-fgs-prewarm-diagnostics`.
- MainActivity prepares the camera-capable FGS while visible and CAMERA permission is granted.
- CameraAgentService records `camera_fgs_prepared`, preparation timestamp, FGS errors, service PID/start time, and gRPC diagnostics.
- Background camera start refuses a cold start if the camera FGS was not prepared; this prevents an unsupported background promotion attempt.
- WebRTC camera startup then uses the already-prepared camera FGS.
- Physical TECNO result: after the latest test, the device went Offline. Server evidence showed the CommandStream ended cleanly after about 28.98 seconds with no gRPC error reported by the server. Android's final transport classification for that exact run was not received.
- Therefore 0.5.17 was NOT declared physically successful.

### Experiment C — 0.5.18 CAMERA-only FGS prewarm
VersionCode 23, versionName `0.5.18-camera-fgs-camera-only`.
Hypothesis: the TECNO regression may be related to combining SYSTEM_EXEMPTED and CAMERA in one runtime FGS type set. Android supports changing runtime FGS types by calling startForeground again; camera has its own CAMERA FGS type and permission.

Change from 0.5.17:
```
if(includeCamera)
    type = type or FOREGROUND_SERVICE_TYPE_CAMERA
```
became:
```
if(includeCamera && Build.VERSION.SDK_INT >= 30)
    type = FOREGROUND_SERVICE_TYPE_CAMERA
```
No WebRTC, gRPC, server, browser, session-reuse, media-toggle, or 60-second camera lifecycle code was changed.

Build:
- Clean isolated Gradle build: SUCCESSFUL.
- Canonical APK SHA-256: `BA11F75ED367B51FEEA6B16E433425EB10A802835326D3FFA7BA2B020FCA43CE`.
- APK output: `android/app/build/outputs/apk/debug/app-debug.apk`.
### 0.5.18 emulator evidence
On Android 16 emulator with active Device Admin and CAMERA permission:
- Service prepared successfully while MainActivity was visible.
- Runtime FGS type after preparation was `0x00000040` = CAMERA only.
- After HOME, the same CameraAgentService remained foreground with `types=0x00000040`.
- gRPC STREAM_CONNECTED / STREAM_READY continued and heartbeats/device.info continued after Home.
- No AndroidRuntime/FATAL exception was observed in the tested log window.
This verifies that the type isolation does not break the Android 16 emulator transport/prewarm lifecycle.

### Current interpretation
1. Device Admin is sufficient for Android's SYSTEM_EXEMPTED FGS eligibility, but official Android documentation does not grant ordinary Device Admin the Device Owner camera while-in-use exemption.
2. The supported non-Device-Owner model for Beast is therefore: prepare the camera FGS while Beast Agent is visibly open, then background it and use that already-created FGS to access the camera.
3. Device Owner remains the documented route for a truly cold camera-FGS start from background.
4. DATA_SYNC was historically tested as a transport fallback and survived Home on an Android 16 emulator, but Android 15+ limits DATA_SYNC to six total hours per 24 hours, so it is not an acceptable permanent always-on Beast transport architecture.
5. A TECNO/HiOS-specific process-management problem remains a serious hypothesis because the physical failure was a clean stream end and the device is not ADB-accessible. Third-party 2026 evidence also reports aggressive Transsion/TECNO foreground-service process termination. This is evidence about OEM behavior, not proof of the Beast-specific root cause.
6. Do not change WebRTC or the verified 0.5.10 camera architecture until the 0.5.18 physical result is known.

### Physical TECNO test for 0.5.18
1. Install 0.5.18.
2. Open Beast Agent visibly once.
3. Ensure CAMERA permission is granted and Device Admin remains active.
4. Wait for the persistent notification: "Beast Camera ready • camera inactive".
5. Press Home; do not reopen Beast Agent.
6. Confirm the Beast panel still shows the device Online.
7. Tap Camera from the panel.
8. Expected: camera starts, privacy indicator appears, WebRTC connects, and device stays Online.
9. Leave the camera workspace untouched for 60 seconds. Expected: actual camera/privacy indicator stops while the camera-ready FGS notification may remain.
10. Tap Camera again without reopening Agent UI. Expected: camera starts again.

### If 0.5.18 fails
Read the new diagnostics before another architecture change:
- `device.info.cameraFgsPrepared`
- `device.info.lastCameraFgsError`
- service PID/start-time transition
- `lastGrpcDiag`
- server STREAM_DISCONNECT timing
- server COMMAND/RESULT/camera.error events
If the service PID changes exactly at camera request, investigate TECNO process death/restart.
If PID stays stable but camera errors, investigate Camera2/WebRTC background access.
If FGS type is lost before the request, investigate FGS lifecycle/OEM policy.
If gRPC ends with Android-side `stream_close`, investigate Beast lifecycle code rather than Android camera policy.

### Recovery points
- Physically verified camera baseline: `backup/camera-working-0.5.10-20260927` -> `49d378cb0bc6f147bc4ccb7c920567bd64ded7b8`.
- Known-good pre-0.5.18 camera-FGS source: `7e26dfc033838c676dfdf6bc1ff0f480db83138a`.
- 0.5.18 experiment is intentionally limited to the one FGS runtime-type change.

## 2026-09-28 — NOTIFICATION FALLBACK / ACCESSIBILITY TEST TRACK

### Scope
- This is a separate fallback experiment. The verified WebRTC camera architecture is not being redesigned.
- Goal: test Android's user-mediated notification path when Beast is backgrounded.
- Accessibility is NOT used to silently click, approve, or activate the camera.
- The notification itself is the user-visible handoff; the user must interact with it.

### Existing implementation discovered
- CameraAgentService.requestCamera() already creates a high-priority camera-request notification when Beast is not visible.
- The notification currently opens Beast MainActivity via a PendingIntent.
- The notification path stores the pending command ID/facing in Beast preferences.
- MainActivity already has the explicit camera permission / remote-consent review flow.
- Therefore the notification mechanism can be tested independently before making any further camera changes.

### Test procedure
1. Install/use the current Beast APK.
2. Grant normal Beast camera permission and the existing explicit remote-camera consent as appropriate.
3. If desired, enable Beast's Accessibility service on the phone; it is not required for notification delivery and must not be used for silent approval.
4. Open Beast once so its control FGS is established.
5. Put Beast in the background; do not leave its Activity visible.
6. From the Admin Panel request Camera.
7. Verify the Android notification "Camera session requested" appears.
8. Tap the notification.
9. Verify Beast comes to the foreground and the pending camera request is presented/handled.
10. Record whether the existing camera FGS/WebRTC path starts or which Android error occurs.

### Interpretation
- Notification appears: background command delivery + Android notification posting are working.
- Notification appears but tapping it does not foreground Beast: investigate PendingIntent/activity delivery.
- Beast foregrounds but camera cannot start: notification mechanism is working; remaining failure is the camera/FGS restriction and should not be attributed to Accessibility.
- No notification: inspect POST_NOTIFICATIONS permission and service/process state.

### Boundary
- Accessibility is not a documented Android camera while-in-use exemption and is not being used as a covert activation mechanism.
- This experiment deliberately preserves explicit user interaction and the existing consent model.
