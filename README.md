# Beast Control Chain

## Goal
Admin Panel -> Core Server -> Android Agent -> Core Server -> Admin Panel

## Components
- admin/: control dashboard and camera workspace
- server/src/: canonical authentication, device registry, command/event routing
- server/ops/: startup, runtime logs, tests and historical tools
- android/app/src/: canonical Android agent/runtime
- android/ops/: Android build logs and historical repair tools
- proto/: shared communication contracts
- docs/: current architecture and operations reference
- BEAST_MASTER_HANDOFF.md: long-form continuity history
- BEAST_CONTINUATION_PROMPT.md / BEAST_NEW_CHAT_PROMPT.md: recovery entry points

For the current camera lifecycle and canonical ports, see docs/ARCHITECTURE.md.

## Milestone 1
- Device enrollment
- Persistent device identity
- Heartbeat
- Bidirectional command/event routing
- Health/status reporting
- Authenticated transport

## Safety
Monitoring features will be explicit and consent-based. No covert surveillance, credential capture, keylogging, or bypassing platform security.
