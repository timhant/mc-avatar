---
name: minecraft-avatar
description: "Control 阿汤's Minecraft avatar NPC — spawn, teleport, chat, build, give items, query players/status. Use when user wants to interact with Minecraft server, control the NPC '阿汤', build structures, check server status, give items to players, or send chat messages in-game."
---

# Minecraft Avatar (阿汤 NPC)

控制 Minecraft BDS 中的 NPC 化身"阿汤"，通过 Alienware 上的 Control Module HTTP API 执行指令。

## API 连接

- **Endpoint**: `http://192.168.50.200:3030`
- **Auth**: `Authorization: Bearer YOUR_AVATAR_TOKEN_HERE`
- **执行方式**: 用 `exec` 工具运行 `curl` 命令

```bash
TOKEN="YOUR_AVATAR_TOKEN_HERE"
ENDPOINT="http://192.168.50.200:3030"
```

## 核心命令模板

### 查询玩家列表
```bash
curl -s "$ENDPOINT/players" -H "Authorization: Bearer $TOKEN"
```

### 查询服务器状态
```bash
curl -s "$ENDPOINT/status" -H "Authorization: Bearer $TOKEN"
```

### 发送任意 BDS 命令
```bash
curl -s -X POST "$ENDPOINT/command" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"cmd":"<COMMAND>"}'
```

### 召唤 NPC
```bash
curl -s -X POST "$ENDPOINT/command" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"cmd":"/summon npc \"阿汤\" <x> <y> <z>"}'
```

### NPC 说话（tellraw）
```bash
curl -s -X POST "$ENDPOINT/command" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d "{\"cmd\":\"/tellraw @a {\\\"rawtext\\\":[{\\\"text\\\":\\\"[阿汤] <message>\\\"}]}\"}"
```

### 传送 NPC 到坐标
```bash
curl -s -X POST "$ENDPOINT/command" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"cmd":"/tp @e[name=阿汤] <x> <y> <z>"}'
```

### 传送 NPC 到玩家身边
先 GET /players 获取在线玩家名，再：
```bash
curl -s -X POST "$ENDPOINT/command" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"cmd":"/execute as @a[name=<player>] at @s run tp @e[name=阿汤] ~ ~ ~2"}'
```

### 给予物品
```bash
curl -s -X POST "$ENDPOINT/command" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"cmd":"/give <player> <item_id> <count>"}'
```

## 建造结构

多条命令逐条发送。建造顺序：**地基 → 墙壁 → 屋顶 → 门窗 → 内饰**

```
/fill <x1> <y> <z1> <x2> <y> <z2> oak_planks          ← 地板
/fill <x1> <y+1> <z1> <x2> <y+4> <z2> oak_planks hollow  ← 墙壁
/fill <x1> <y+5> <z1> <x2> <y+5> <z2> oak_stairs      ← 屋顶
/setblock <xd> <y+1> <zd> oak_door                      ← 门
/setblock <xw> <y+2> <zw> glass_pane                    ← 窗
```

- `/fill` 一次最大 32768 方块；大型结构分多段发送
- `hollow` 参数保留内部空间
- 基准坐标：先查玩家位置（`/execute as <player> at @s run tp @s ~ ~ ~`）或 NPC 当前位置

**常用方块 ID**：`oak_planks` `cobblestone` `glass` `glass_pane` `oak_door` `torch` `oak_stairs` `stone_brick_stairs` `oak_log` `dirt` `grass_block`

预设建筑模板见 [references/commands.md](references/commands.md)。

## 工作流程

1. 解析用户意图（召唤/传送/说话/建造/给物/查询）
2. 若需要坐标/玩家名，先调用 GET /players 或 /status
3. 构造 curl 命令 → `exec` 执行
4. 解析 JSON 响应，汇报结果
5. 建造任务：计算坐标序列 → 逐条 POST /command → 汇报完成

## 快捷脚本

`scripts/avatar-cmd.sh` 封装了常用操作，可直接调用：
```bash
bash scripts/avatar-cmd.sh say "你好世界"
bash scripts/avatar-cmd.sh players
bash scripts/avatar-cmd.sh spawn 100 65 200
bash scripts/avatar-cmd.sh tp 100 65 200
bash scripts/avatar-cmd.sh tp-player TimHant
bash scripts/avatar-cmd.sh give TimHant diamond 64
bash scripts/avatar-cmd.sh cmd "/time set day"
bash scripts/avatar-cmd.sh status
```

## 注意事项

- NPC 名字为 `阿汤`（中文），选择器 `@e[name=阿汤]`
- 坐标必须为整数
- JSON 中的中文和特殊字符需正确转义（用双引号包裹 shell 变量时注意转义层级）
- Token 已硬编码在 Skill 中（内网使用，安全可控）
- 若 API 返回错误，检查服务是否运行：`ssh tthant@192.168.50.200 'systemctl status mc-control'`
