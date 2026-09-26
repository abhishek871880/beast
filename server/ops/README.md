# Beast Server Operations

## Runtime
- HTTP Admin Panel: 127.0.0.1:8789
- gRPC Core: 0.0.0.0:50053
- Android canonical gRPC endpoint: 0.tcp.in.ngrok.io:28682

## Canonical panel
- Source: `..\..\..\admin\index.html` from this folder
- Public panel currently exposed through the single ngrok HTTP endpoint forwarding to 8789.
- `/user.html` is intentionally retired.
- Old panel copies live under `admin\archive` and are not served.

## Operations layout
- `ops\start\` — one-click Beast startup scripts
- `ops\tunnels\cloudflared\` — Cloudflare binary only; Quick Tunnel is disabled
- `ops\tunnels\ngrok\` — local ngrok archive/config material; ngrok executable is installed system-wide
- `ops\logs\server\` — Beast Core logs
- `ops\logs\tunnels\` — tunnel logs
- `ops\logs\tests\` — historical/e2e logs
- `ops\tools\` — active maintenance tools
- `ops\tools\archive\` — historical repair/patch scripts
- `src\` — actual Beast server source
- `data\` — Beast data/media

## Restart
Run:
`server\ops\start\BeastStart.ps1`

Or double-click:
`server\ops\start\BeastStart.vbs`

The startup script starts Core only when 8789 is not already listening and deliberately does not create Cloudflare Quick Tunnels or duplicate ngrok endpoints.

## Important
Do not create another HTTP panel tunnel or another server port. Do not copy the panel into another HTML file. `admin\index.html` is the canonical admin panel source.
