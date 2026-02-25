# MC Avatar API 文档 (Phase 1)

Base URL: `http://192.168.50.200:9900`

所有非 health 请求需要 Header: `Authorization: Bearer <token>`

---

## GET /health

健康检查（无需认证）。

**Response (200):**
```json
{
  "status": "ok",
  "avatar": {
    "name": "阿汤",
    "spawned": false,
    "x": 0,
    "y": 64,
    "z": 0
  },
  "queue": {
    "length": 0,
    "paused": false
  },
  "uptime": 123.456
}
```

---

## POST /avatar/spawn

生成阿汤实体到指定坐标。

**Request:**
```json
{
  "x": 100,
  "y": 64,
  "z": -200
}
```

所有参数可选，默认 `x=0, y=64, z=0`。

**Response (200):**
```json
{
  "ok": true,
  "message": "Avatar spawned at 100, 64, -200",
  "avatar": {
    "name": "阿汤",
    "spawned": true,
    "x": 100,
    "y": 64,
    "z": -200
  }
}
```

**Response (409 - already spawned):**
```json
{
  "ok": false,
  "error": "Avatar already spawned. Use despawn first or tp to move."
}
```

---

## POST /avatar/despawn

移除阿汤实体。

**Request:** 无 body。

**Response (200):**
```json
{
  "ok": true,
  "message": "Avatar despawned."
}
```

**Response (400 - not spawned):**
```json
{
  "ok": false,
  "error": "Avatar not spawned."
}
```

---

## POST /avatar/tp

传送阿汤到指定坐标。

**Request:**
```json
{
  "x": 200,
  "y": 70,
  "z": -100
}
```

所有参数必填。

**Response (200):**
```json
{
  "ok": true,
  "message": "Avatar teleported to 200, 70, -100",
  "avatar": {
    "name": "阿汤",
    "spawned": true,
    "x": 200,
    "y": 70,
    "z": -100
  }
}
```

**Response (400 - not spawned):**
```json
{
  "ok": false,
  "error": "Avatar not spawned. Spawn first."
}
```

**Response (400 - missing params):**
```json
{
  "ok": false,
  "error": "x, y, z are required."
}
```

---

## GET /avatar/status

获取阿汤当前状态。

**Response (200):**
```json
{
  "ok": true,
  "avatar": {
    "name": "阿汤",
    "spawned": true,
    "x": 100,
    "y": 64,
    "z": -200
  }
}
```

---

## POST /avatar/say

在游戏中发送消息（tellraw）。

**Request:**
```json
{
  "text": "大家好！我是阿汤 🤖"
}
```

**Response (200):**
```json
{
  "ok": true,
  "message": "Message sent."
}
```

**Response (400 - missing text):**
```json
{
  "ok": false,
  "error": "text is required."
}
```

---

## POST /console/exec

执行原始 BDS 控制台命令。

**Request:**
```json
{
  "command": "time set day"
}
```

**Response (200):**
```json
{
  "ok": true,
  "message": "Command queued: time set day"
}
```

**Response (400 - missing command):**
```json
{
  "ok": false,
  "error": "command is required."
}
```

---

## GET /world/players

获取在线玩家列表（来自 BP sense 数据）。

**Response (200):**
```json
{
  "ok": true,
  "players": [
    {
      "name": "Tim",
      "x": 100,
      "y": 64,
      "z": -200,
      "dim": "minecraft:overworld",
      "health": 20
    }
  ]
}
```

**Response (200 - no sense data yet):**
```json
{
  "ok": true,
  "players": [],
  "note": "No sense data available yet."
}
```

---

## GET /world/sense

获取最新的完整感知数据。

**Response (200):**
```json
{
  "ok": true,
  "sense": {
    "tick": 12000,
    "players": [...],
    "avatar": { "x": 100, "y": 64, "z": -200 },
    "time": 6000
  }
}
```

**Response (200 - no data):**
```json
{
  "ok": true,
  "sense": null
}
```
