# Beast Operations & Organization

Updated: 2026-09-27

## Start
Use server/ops/start/BeastStart.ps1 for the canonical runtime.
Do not start a second Beast server on alternate ports unless debugging requires isolation.

## Validation
Before declaring a camera or transport change complete:
- Node syntax-check changed JavaScript.
- Confirm HTTP 8789 and gRPC 50053 are listening.
- Check server error output.
- For Android changes, build the real app module and record the result.
- Never claim phone behavior is verified without physical testing.
- For an Offline/Online regression, identify the actual transition before changing code: capture Android service lifetime, BeastGrpc stream events, and the server-side stream connect/disconnect event for the same device.
- An Offline panel badge alone is a symptom, not a root-cause diagnosis.
- Do not prescribe OEM battery/autostart settings as the cause unless Android-side evidence supports that conclusion.

## Layout
- admin/ — panel source and UI archives.
- android/app/src/ — canonical Android source.
- android/ops/logs/build/ — historical Android build logs.
- android/ops/tools/ — operational Android tools; archive/ contains one-off repair scripts.
- server/src/ — canonical server source.
- server/ops/start/ — canonical startup scripts.
- server/ops/logs/ — runtime/server/tunnel logs.
- server/ops/tools/ — operational tools; tests/ and archive/ separate active test tooling from historical patches.
- server/data/ — local runtime database/media; not source-controlled.
- docs/ — current architecture/operations reference.
- BEAST_MASTER_HANDOFF.md — long-form historical continuity record.

## Archive rule
Historical patches, debug scripts, and build logs are retained for recovery but must not be treated as canonical implementation. Inspect current source first.

## Backup rule
Git is the primary source backup. A pre-organization branch was created before this cleanup: backup/pre-organization-20260927.
The live backup watcher remains enabled.