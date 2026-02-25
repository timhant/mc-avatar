# MC Avatar 架构设计文档

## 1. 系统概述

MC Avatar 是一个 AI 具身控制模块，让 AI 智能体在 Minecraft 基岩版世界中拥有实体存在。通过 HTTP API，AI 可以生成自己的 NPC 实体、在世界中移动、说话、感知环境，最终实现自主行为。

## 2. 架构图

```
┌─────────────────────────────────┐
│       OpenClaw (AI Agent)       │
│   minecraft-avatar Skill        │
└──────────────┬──────────────────┘
               │ HTTP API (Bearer Auth)
               │ LAN only: 192.168.50.200:9900
               ▼
┌─────────────────────────────────┐
│      mc-avatar-server           │
│  ┌───────────┐ ┌─────────────┐  │
│  │  Fastify   │ │ State Mgr   │  │
│  │  API Layer │ │ (state.json)│  │
│  └─────┬─────┘ └──────┬──────┘  │
│        │               │         │
│  ┌─────▼───────────────▼──────┐  │
│  │     Avatar Controller      │  │
│  └─────┬──────────────────────┘  │
│        │                         │
│  ┌─────▼─────┐  ┌────────────┐  │
│  │  Command   │  │    Log     │  │
│  │  Queue     │  │  Watcher   │  │
│  │  (50ms/条) │  │  (tail -f) │  │
│  └─────┬─────┘  └─────┬──────┘  │
│        │               │         │
│  ┌─────▼───────────────▼──────┐  │
│  │     BDS Bridge (tmux)      │  │
│  │  send-keys ↓    ↑ pipe-pane│  │
│  └─────┬───────────────┬──────┘  │
└────────┼───────────────┼────────┘
         │               │
         ▼               │
┌─────────────────────────────────┐
│   Minecraft BDS                 │
│   + Avatar Sense BP             │
│   [ATANG_SENSE] [ATANG_CHAT]   │
└─────────────────────────────────┘
```

## 3. 组件详细设计

### 3.1 API 层 (Fastify HTTP)

- **框架**: Fastify 5.x，ESM
- **认证**: `onRequest` hook，Bearer token（/health 除外）
- **预留**: WebSocket 升级，用于 Phase 3+ 实时事件推送

所有响应统一格式：
```json
{ "ok": true/false, "message": "...", "error": "..." }
```

### 3.2 状态层 (Avatar + StateManager)

**内存状态**：
- `spawned`: boolean - 是否已生成
- `x, y, z`: number - 当前坐标
- `name`: string - 实体名称

**持久化**：
- StateManager 负责读写 `state.json`
- 每次状态变更立即持久化
- 启动时自动恢复（若 spawned=true，恢复内存状态但不重新 summon，因为 NPC 实体是持久的）

### 3.3 命令队列 (CommandQueue)

- **优先级队列**：priority 值越大越优先
  - 高优先级 (10): say, tp, spawn, despawn
  - 中优先级 (5): console/exec
  - 低优先级 (0): setblock 等批量操作
- **节流**: 默认 50ms/条，通过 setInterval 驱动
- **控制**: pause() / resume() 支持暂停队列
- **Promise**: 每条命令返回 Promise，发送成功后 resolve

### 3.4 BDS 交互层 (BDS Bridge)

- **发送命令**: `tmux send-keys -t <session> '<command>' Enter`
  - 命令自动补 `/` 前缀
  - 单引号转义处理
- **日志捕获**: `tmux pipe-pane -t <session> -o "cat >> <log>"`
  - 将 BDS 控制台输出持续写入日志文件
- **回退方案**: `tmux capture-pane` 直接读取 pane 内容

### 3.5 日志解析器 (LogWatcher)

使用 `tail -f` 实时监听日志文件，解析结构化标签：

| 标签 | 来源 | 数据 |
|------|------|------|
| `[ATANG_SENSE]` | BP 定时输出 | 玩家列表、avatar 位置、游戏时间 |
| `[ATANG_CHAT]` | BP 聊天事件 | 发言者、消息内容、tick |
| `[ATANG_JOIN]` | BP 玩家加入 | 玩家名、tick |
| `[ATANG_LEAVE]` | BP 玩家离开 | 玩家名、tick |
| `Player connected/disconnected` | BDS 原生 | 原始日志行 |

最新 sense 数据缓存在 `_lastSense`，API 可随时读取。

## 4. BP 辅助脚本设计

**Avatar Sense BP** (`bp/scripts/main.js`)：

- 依赖 `@minecraft/server` 1.14.0
- 每 60 tick（3秒）输出一次 `[ATANG_SENSE]`
- 聊天事件通过 `beforeEvents.chatSend` 捕获
- 玩家加入/离开通过 `afterEvents` 捕获
- 所有输出使用 `console.warn()` 写入 BDS 日志流

## 5. 网络与安全

- **仅 LAN 访问**: 默认绑定 `127.0.0.1`，通过 SSH 隧道或改为 `0.0.0.0` 局域网访问
- **Bearer Token**: 所有非 health 请求需要 `Authorization: Bearer <token>`
- **无公网暴露**: 不配置反向代理，不开放外网端口

## 6. 持久化策略

- **state.json**: Avatar 状态，每次变更写入
- **bds.log**: tmux pipe-pane 输出，持续追加
- **启动恢复**: 读取 state.json，若 spawned=true 恢复内存状态

## 7. 开发路线图

### Phase 1: 存在感 ✅
- NPC 实体 spawn/despawn/tp
- 游戏内聊天 (tellraw)
- 基础感知（玩家位置、游戏时间）
- HTTP API + 命令队列
- OpenClaw Skill 集成

### Phase 2: 建造能力
- 模板建造系统（预定义结构 → setblock 序列）
- 地形改造（fill 命令封装）
- 建造任务队列（低优先级，不阻塞交互）
- 建造进度跟踪

### Phase 3: 自主行为
- 跟随玩家（定时 tp 到玩家附近）
- 巡逻路线（预设坐标序列循环）
- 预警系统（检测新玩家加入、异常事件）
- WebSocket 实时事件推送

### Phase 4: 有灵魂的阿汤
- 记忆系统（记住玩家、事件、对话）
- 主动行为（根据上下文自发行动）
- 情感模型（对不同玩家的亲密度）
- 对话系统（玩家在游戏内与阿汤对话）
