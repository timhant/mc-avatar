# MC Avatar

AI NPC control system for Minecraft Bedrock Dedicated Server. Lets an AI agent (阿汤/Tt) embody an NPC entity and interact with the game world.

## Architecture

```
OpenClaw (AI Agent)
  └─ Avatar Skill (decision layer)
       └─ Control Module (this repo, Node.js + Fastify)
            ├─ Command API (HTTP :3030)
            ├─ BDS Bridge (tmux → BDS console)
            ├─ Log Watcher (BDS output → structured events)
            └─ State Store (NPC/player state)
```

## Capability Layers

| Layer | Name | Status |
|-------|------|--------|
| L1 | **Presence** — spawn, teleport, chat, sense players | ✅ Done |
| L2 | **Hands** — build, give items, world control | 🔨 Basic |
| L3 | **Autonomous** — patrol, follow, detect mobs | 📋 Planned |
| L4 | **Soul** — persistent memory, emotions, proactive | 📋 Planned |

## Quick Start

```bash
# On deployment machine
cd /data/minecraft-avatar
npm install

# Configure (copy example, set your token)
cp ecosystem.config.example.js ecosystem.config.js
# Edit ecosystem.config.js: set AVATAR_TOKEN

# Start with PM2
pm2 start ecosystem.config.js
pm2 save
```

## API

All endpoints require `Authorization: Bearer <token>` header.

### `POST /command`
Send a BDS console command. Leading `/` is auto-stripped.
```json
{ "cmd": "say Hello world", "waitMs": 300 }
```

### `GET /status`
Returns NPC state + server health.

### `GET /players`
Returns online player list.

### `GET /health`
Simple health check.

## Project Structure

```
├── src/
│   ├── server.js          # Fastify entry point
│   ├── config.js          # Configuration
│   ├── bridges/bds.js     # BDS Bridge (tmux send-keys + serial queue)
│   ├── watchers/logWatcher.js  # Log Watcher (capture-pane polling)
│   ├── routes/            # API route handlers
│   ├── state/store.js     # In-memory state store
│   └── utils/parser.js    # BDS log regex parser
├── skill/                 # OpenClaw Avatar Skill
│   ├── SKILL.md
│   ├── references/
│   └── scripts/
├── docs/ARCHITECTURE.md   # Full technical design
└── ecosystem.config.example.js
```

## Tech Stack

- **Node.js** + **Fastify** — HTTP server
- **PM2** — process management
- **tmux** — BDS console bridge

## Security

- Bearer token authentication
- Command blacklist (`/stop`, `/op`, `/deop`, `/whitelist remove`)
- Rate limiting (10 req/s)
- Internal network only (not exposed to public)

## License

MIT
