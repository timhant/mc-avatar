---
name: minecraft-avatar
description: "Control AI avatar in Minecraft Bedrock. Spawn, move, speak, sense and interact in the game world."
---

# Minecraft Avatar Skill

## Overview

Control your embodied avatar "阿汤" in Minecraft Bedrock world via mc-avatar-server API.

## Server

- **Host**: 192.168.50.200 (Alienware)
- **Port**: 9900
- **Auth**: Bearer token (stored in config)

## Quick Reference

### Check status
```bash
curl -s http://192.168.50.200:9900/health
```

### Spawn avatar
```bash
curl -s -X POST http://192.168.50.200:9900/avatar/spawn \
  -H "Authorization: Bearer TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"x":100,"y":64,"z":-200}'
```

### Teleport
```bash
curl -s -X POST http://192.168.50.200:9900/avatar/tp \
  -H "Authorization: Bearer TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"x":100,"y":64,"z":-200}'
```

### Say something
```bash
curl -s -X POST http://192.168.50.200:9900/avatar/say \
  -H "Authorization: Bearer TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"text":"Hello everyone!"}'
```

### Get online players
```bash
curl -s http://192.168.50.200:9900/world/players \
  -H "Authorization: Bearer TOKEN"
```

### Execute raw command
```bash
curl -s -X POST http://192.168.50.200:9900/console/exec \
  -H "Authorization: Bearer TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"command":"time set day"}'
```

## When to use

- User asks you to do something in Minecraft → use this skill
- User mentions the game world → check /health and /world/players first
- User says "阿汤过来" → get player's position from /world/players, then /avatar/tp
- User says "阿汤说..." → /avatar/say

## Capabilities (Phase 1)

1. **Exist**: Spawn/despawn avatar entity
2. **Move**: Teleport to coordinates
3. **Speak**: Send messages in game chat
4. **Sense**: Read player positions and game state
5. **Command**: Execute any server console command
