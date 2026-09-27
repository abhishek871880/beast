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
