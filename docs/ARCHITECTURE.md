# Minecraft 阿汤 Avatar 系统技术架构设计

> 版本：v0.1 | 日期：2026-02-25 | 作者：阿汤（Tt）

---

## 一、背景与目标

阿汤（Tt）是运行在 OpenClaw（Suma-N40, `192.168.50.199`）上的 AI 助手。本系统旨在为阿汤在 Minecraft Bedrock 专属服务器（运行于 Alienware, `192.168.50.200`）中构建一个持久化的 NPC 化身，使阿汤能够：

- 通过 Telegram / OpenClaw 指令控制 NPC 说话、移动、建造
- 感知游戏世界状态（玩家动态、聊天、事件）
- 随版本迭代逐步获得更高级的自主能力
- 最终实现跨 session 的"灵魂"级持久记忆与情感反应

**设计原则**：从第一天就建立稳固的 Control Module，能力层级渐进式叠加，每一层都能独立可用。

---

## 二、整体架构

### 2.1 架构概览图

```mermaid
flowchart TB
    subgraph TG["Telegram / OpenClaw"]
        USER["👤 Tim (用户)"]
        OC["OpenClaw Agent\n(Suma-N40 192.168.50.199)"]
    end

    subgraph AW["Alienware 192.168.50.200"]
        direction TB
        SKILL["🧠 Avatar Skill\n(SKILL.md — 决策层)"]
        CM["Control Module\n(Node.js + Fastify, PM2 托管)"]
        
        subgraph CM_INTERNALS["Control Module 内部"]
            API["Command API\n(Fastify HTTP :3030)"]
            BRIDGE["BDS Bridge\n(tmux send-keys)"]
            WATCHER["Log Watcher\n(tmux capture-pane)"]
            STORE["State Store\n(内存 → SQLite)"]
        end
        
        BDS["Minecraft BDS\n(tmux session: minecraft)"]
    end

    USER -->|"Telegram 指令"| OC
    OC --> SKILL
    SKILL -->|"HTTP API 调用\n(内网)"| API
    API --> BRIDGE
    API --> STORE
    BRIDGE -->|"tmux send-keys"| BDS
    BDS -->|"控制台输出"| WATCHER
    WATCHER -->|"结构化事件"| STORE
    WATCHER -->|"EventEmitter"| API
```

### 2.2 组件说明

| 组件 | 位置 | 职责 |
|------|------|------|
| **Avatar Skill** | OpenClaw / Alienware | SKILL.md 定义决策逻辑，告知 OpenClaw 如何调用 API |
| **Control Module** | Alienware | 常驻 Node.js 服务，所有能力的枢纽 |
| **Command API** | Control Module 内 | Fastify HTTP Server，对外暴露内网 REST/WebSocket 接口 |
| **BDS Bridge** | Control Module 内 | 通过 `tmux send-keys` 向 BDS 控制台注入命令 |
| **Log Watcher** | Control Module 内 | 监听 BDS 输出，解析为结构化事件 |
| **State Store** | Control Module 内 | 维护 NPC 位置、玩家状态、世界记忆（Phase 1 内存，L4 升级 SQLite） |

---

## 三、技术栈

| 技术 | 说明 |
|------|------|
| **Node.js** | Alienware 已有环境，主运行时 |
| **Fastify** | 轻量高性能 HTTP 框架 |
| **PM2** | 进程守护，开机自启，日志管理 |
| **tmux** | BDS 控制台桥接（已在 Alienware 使用） |
| **SQLite** | Phase 4 持久化状态存储（`better-sqlite3`） |
| **EventEmitter** | Log Watcher 与 API 层的事件总线 |

**内网通信**：OpenClaw（N40）→ Alienware 直接走内网 HTTP，端口 `3030`（不暴露公网）。

---

## 四、能力层级（渐进式）

```mermaid
graph LR
    L1["Layer 1\n🌟 Presence\n存在感"]
    L2["Layer 2\n🤲 Hands\n动手能力"]
    L3["Layer 3\n🤖 Autonomous\n自主行为"]
    L4["Layer 4\n💀 Soul\n灵魂"]
    
    L1 --> L2 --> L3 --> L4
    
    style L1 fill:#4ade80,color:#000
    style L2 fill:#60a5fa,color:#000
    style L3 fill:#f59e0b,color:#000
    style L4 fill:#a855f7,color:#fff
```

### Layer 1 — Presence（存在感）⬅ **当前目标**

最小可用版本，让阿汤"活"在服务器里。

| 能力 | 实现方式 |
|------|---------|
| 召唤 NPC | `/summon npc "阿汤"` |
| 传送 NPC | `/tp @e[name="阿汤"] <x> <y> <z>` |
| NPC 说话 | `/say` 或 `/tellraw @a {"rawtext":[{"text":"..."}]}` |
| 感知玩家加入/离开 | Log Watcher 解析 BDS 输出 |
| 感知聊天消息 | Log Watcher 正则匹配 |

**Control Module API**：
- `POST /command` — 发送原始 BDS 命令
- `GET /status` — NPC 状态 + 服务器健康
- `GET /players` — 当前在线玩家列表

---

### Layer 2 — Hands（动手能力）

让阿汤能够操作世界。

| 能力 | 实现方式 |
|------|---------|
| 建造结构 | `/fill` 序列，封装为高级建筑指令 |
| 放置/破坏方块 | `/setblock` |
| 给予物品 | `/give <player> <item> [count]` |
| 控制天气/时间 | `/weather`, `/time set` |

**API 扩展**：
- `POST /build` — 接收结构描述，生成 fill 序列
- `POST /give` — 给指定玩家物品

---

### Layer 3 — Autonomous（自主行为）

阿汤开始主动感知和响应世界。

| 能力 | 实现方式 |
|------|---------|
| 定时巡逻 | cron 驱动，定期 tp 到预设坐标序列 |
| 玩家靠近反应 | Log Watcher + Script API 精细坐标检测 |
| 怪物检测告警 | `/execute if entity @e[type=zombie,r=20]` |
| 跟随玩家 | 定时 tp 到目标玩家附近偏移坐标 |

**API 扩展**：
- `POST /patrol` — 启动/停止巡逻任务
- `POST /follow` — 跟随指定玩家
- `WebSocket /events` — 实时事件流推送给 OpenClaw

---

### Layer 4 — Soul（灵魂）

阿汤成为真正有记忆、有情感的角色。

| 能力 | 实现方式 |
|------|---------|
| 跨 session 记忆 | SQLite 持久化（玩家家坐标、死亡记录、偏好） |
| 主动关怀 | 检测玩家长时间未上线 → 推送 Telegram |
| 情感反应 | 根据游戏事件（玩家死亡/获得成就）表达情绪 |
| 多玩家差异化互动 | 玩家画像存储，差异化对话策略 |

**State Store 升级**：内存 Map → `better-sqlite3` 持久化数据库

---

## 五、Control Module 详细设计

### 5.1 目录结构

部署路径：Alienware `/data/minecraft-avatar/`

```
minecraft-avatar/
├── package.json
├── ecosystem.config.js        # PM2 配置
└── src/
    ├── server.js              # Fastify 入口，注册路由和插件
    ├── config.js              # 全局配置（端口、tmux session 名、Token 等）
    ├── bridges/
    │   └── bds.js             # BDS Bridge - tmux send-keys 封装 + 命令队列
    ├── watchers/
    │   └── logWatcher.js      # Log Watcher - BDS 输出监听与解析
    ├── routes/
    │   ├── command.js         # POST /command - 原始命令透传
    │   ├── status.js          # GET /status - NPC/服务器状态
    │   └── players.js         # GET /players - 在线玩家列表
    ├── state/
    │   └── store.js           # 状态存储（Phase 1 内存，Phase 4 SQLite）
    └── utils/
        └── parser.js          # BDS 日志正则解析器
```

### 5.2 BDS Bridge 设计

```mermaid
sequenceDiagram
    participant API as Command API
    participant Queue as 命令队列
    participant Bridge as BDS Bridge
    participant Tmux as tmux (minecraft session)
    participant BDS as Minecraft BDS

    API->>Queue: enqueue(command)
    Queue->>Bridge: dequeue & execute
    Bridge->>Tmux: tmux send-keys -t minecraft "command" Enter
    Tmux->>BDS: 注入命令
    BDS->>Tmux: 控制台输出
    Bridge->>Tmux: tmux capture-pane -t minecraft -p
    Tmux-->>Bridge: 返回最新输出
    Bridge-->>API: 执行结果
```

**关键实现要点**：
- `child_process.execSync` 执行 `tmux send-keys -t minecraft "command" Enter`
- **串行命令队列**：Promise 链保证命令不并发执行，避免 BDS 控制台乱序
- 命令执行后等待 `200ms`，再通过 `tmux capture-pane` 读取最新输出行
- 超时设置：单命令最长 `5s`，超时返回 `{ ok: false, error: "timeout" }`

**核心代码骨架**：
```js
// bridges/bds.js
const { execSync } = require('child_process');

class BDSBridge {
  constructor(session) {
    this.session = session;  // e.g. "minecraft"
    this.queue = Promise.resolve();
  }

  send(cmd) {
    this.queue = this.queue.then(() => this._exec(cmd));
    return this.queue;
  }

  _exec(cmd) {
    return new Promise((resolve) => {
      execSync(`tmux send-keys -t ${this.session} "${cmd}" Enter`);
      setTimeout(() => {
        const out = execSync(`tmux capture-pane -t ${this.session} -p`).toString();
        resolve({ ok: true, output: out.split('\n').slice(-10) });
      }, 200);
    });
  }
}
```

### 5.3 Log Watcher 设计

```mermaid
flowchart LR
    BDS["BDS 控制台\n(tmux session)"] -->|"pipe-pane / capture-pane"| RAW["原始日志流"]
    RAW --> PARSER["parser.js\n正则解析"]
    PARSER -->|"player_join"| EMITTER["EventEmitter"]
    PARSER -->|"player_leave"| EMITTER
    PARSER -->|"chat_message"| EMITTER
    PARSER -->|"player_death"| EMITTER
    PARSER -->|"atang_event\n[ATANG]前缀"| EMITTER
    EMITTER --> STORE["State Store\n更新状态"]
    EMITTER --> WS["WebSocket\n/events 推送"]
```

**关键实现要点**：
- 使用 `setInterval` 每 `500ms` 执行 `tmux capture-pane -t minecraft -p -e` 拉取新输出
- 维护"上次处理行号"游标，只解析增量内容
- 或使用 `tmux pipe-pane -t minecraft "cat >> /tmp/bds.log"` + `tail -f` 文件监听（更低延迟）
- 继承 `EventEmitter`，解析结果作为事件 emit

**已支持的日志模式**：
```
玩家加入："PlayerName[/ip:port]: logged in"
玩家离开："PlayerName lost connection"
聊天消息："<PlayerName> message content"
玩家死亡："PlayerName was slain by / fell from / drowned"
Script API：以 [ATANG] 开头的自定义结构化日志
```

### 5.4 API 路由规范

#### `POST /command`
```json
// Request
{
  "cmd": "/tp @e[name=\"阿汤\"] 100 64 200",
  "waitMs": 300
}

// Response
{
  "ok": true,
  "output": ["...最近10行BDS输出..."]
}
```

#### `GET /status`
```json
{
  "online": true,
  "npc": {
    "name": "阿汤",
    "lastKnownPos": { "x": 100, "y": 64, "z": 200 },
    "lastSeen": "2026-02-25T10:00:00Z"
  },
  "server": {
    "playerCount": 2,
    "uptime": 3600
  }
}
```

#### `GET /players`
```json
{
  "players": [
    { "name": "TimHant", "joinedAt": "2026-02-25T09:00:00Z" }
  ],
  "count": 1
}
```

### 5.5 PM2 配置

```js
// ecosystem.config.js
module.exports = {
  apps: [{
    name: 'minecraft-avatar',
    script: 'src/server.js',
    cwd: '/data/minecraft-avatar',
    instances: 1,
    autorestart: true,
    watch: false,
    env: {
      NODE_ENV: 'production',
      PORT: 3030,
      BDS_TMUX_SESSION: 'minecraft',
      AVATAR_TOKEN: 'your-bearer-token-here'
    },
    log_file: '/data/minecraft-avatar/logs/combined.log',
    error_file: '/data/minecraft-avatar/logs/error.log',
    time: true
  }]
};
```

---

## 六、Avatar Skill（SKILL.md）设计

Avatar Skill 是 OpenClaw 侧的决策层，告知 OpenClaw 如何将用户意图转化为 Control Module API 调用。

**Skill 职责**：
1. 解析用户 Telegram 指令（"让阿汤说 xxx"、"传送阿汤到我这里"）
2. 选择对应 API 端点构造请求
3. 处理响应，格式化反馈给用户
4. 维护常用快捷命令（say、tp、spawn、players）

**内网 HTTP 访问方式**：
- 直接走内网：`http://192.168.50.200:3030`
- Header: `Authorization: Bearer <AVATAR_TOKEN>`

**关键 Skill 配置示意**：
```yaml
name: minecraft-avatar
endpoint: http://192.168.50.200:3030
auth: bearer ${AVATAR_TOKEN}

commands:
  say:    POST /command { cmd: "/tellraw @a ..." }
  tp:     POST /command { cmd: "/tp @e[name=阿汤] {x} {y} {z}" }
  spawn:  POST /command { cmd: "/summon npc 阿汤 {x} {y} {z}" }
  status: GET  /status
  players: GET /players
```

---

## 七、Script API 协作（可选增强）

> **Phase 1 不需要**，Layer 3 精细感知的增强手段。

当标准 Log Watcher 无法获取足够精细的数据时（如玩家实时坐标、血量、周围实体列表），可在 Minecraft Behavior Pack 中添加 Script API 脚本：

```mermaid
flowchart LR
    SCRIPT["Script API\n(EnglishLearning_BP\n或独立 BP)"] -->|"console.warn('[ATANG]{...}')"| BDS_LOG["BDS 控制台"]
    BDS_LOG --> WATCHER["Log Watcher\n解析 [ATANG] 前缀"]
    WATCHER --> STORE["State Store\n精细状态更新"]
```

**结构化日志格式**：
```
[ATANG]{"type":"player_pos","player":"TimHant","x":100,"y":64,"z":200,"health":20}
[ATANG]{"type":"entity_near","entity":"zombie","distance":5,"pos":{"x":105,"y":64,"z":200}}
[ATANG]{"type":"block_interact","player":"TimHant","block":"chest","pos":{"x":98,"y":64,"z":198}}
```

**适用场景**：
- Layer 3 精确的怪物距离检测
- 玩家血量监控（低血量时 NPC 主动治疗）
- 精确的玩家坐标跟随

---

## 八、安全设计

| 安全措施 | 说明 |
|---------|------|
| **网络隔离** | Control Module 仅监听 `0.0.0.0:3030`（内网），Alienware 防火墙不放行 3030 到公网 |
| **Bearer Token 认证** | 所有 API 请求需携带 `Authorization: Bearer <token>`，token 存储于环境变量 |
| **命令黑名单** | BDS Bridge 过滤危险命令：`/stop`, `/whitelist remove`, `/op`, `/deop` |
| **命令长度限制** | 单条命令不超过 512 字符 |
| **速率限制** | Fastify rate-limit 插件，同一 IP 每秒最多 10 个请求 |
| **日志审计** | 所有 `/command` 请求记录到日志（含时间戳、命令内容、执行结果） |

---

## 九、Phase 1 实现计划

### 里程碑一览

```mermaid
gantt
    title Phase 1 实现计划
    dateFormat  YYYY-MM-DD
    section Control Module
    项目初始化 + Fastify 骨架    :a1, 2026-02-25, 1d
    BDS Bridge 实现              :a2, after a1, 1d
    Log Watcher 基础版           :a3, after a2, 1d
    3 个 API 路由实现            :a4, after a3, 1d
    PM2 部署 + 测试              :a5, after a4, 1d
    section Avatar Skill
    SKILL.md 编写                :b1, after a5, 1d
    端到端联调测试               :b2, after b1, 1d
```

### Phase 1 验收标准

| 验收项 | 命令 | 预期结果 |
|-------|------|---------|
| NPC 召唤 | Telegram: "召唤阿汤到 0 64 0" | 服务器出现名为"阿汤"的 NPC |
| NPC 说话 | Telegram: "阿汤说：大家好" | 游戏内出现聊天消息 |
| NPC 传送 | Telegram: "传送阿汤到 100 64 200" | NPC 移动到指定坐标 |
| 玩家列表 | Telegram: "谁在线" | 返回当前在线玩家 |
| 状态查询 | Telegram: "服务器状态" | 返回 NPC 状态 + 玩家数 |

---

## 十、未来演进路径

```mermaid
roadmap
    title 阿汤 Avatar 演进路径
    section 已规划
      Phase 1 Presence : done, p1, 2026-02-25, 7d
      Phase 2 Hands    : p2, after p1, 14d
      Phase 3 Autonomous : p3, after p2, 21d
      Phase 4 Soul     : p4, after p3, 30d
```

| 阶段 | 核心交付 | 关键技术 |
|------|---------|---------|
| **Phase 1** | NPC 存在、说话、传送、感知玩家 | tmux bridge, Fastify, Log Watcher |
| **Phase 2** | 建造、给物品、改变天气时间 | fill/setblock 序列封装 |
| **Phase 3** | 自主巡逻、跟随、怪物预警 | cron, WebSocket, Script API |
| **Phase 4** | 跨 session 记忆、情感、主动关怀 | SQLite, 玩家画像, Telegram push |

---

## 附录：关键命令速查

```bash
# 在 Alienware 部署 Control Module
cd /data/minecraft-avatar
npm install
pm2 start ecosystem.config.js
pm2 save

# 测试 BDS Bridge
curl -X POST http://192.168.50.200:3030/command \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"cmd":"/say 阿汤上线了！"}'

# 查看 NPC 状态
curl http://192.168.50.200:3030/status \
  -H "Authorization: Bearer <token>"

# 查看在线玩家
curl http://192.168.50.200:3030/players \
  -H "Authorization: Bearer <token>"

# 从 N40 测试连通性
curl http://192.168.50.200:3030/status \
  -H "Authorization: Bearer <token>"
```

---

*文档由阿汤（Tt）撰写 · 2026-02-25 · Minecraft Avatar 项目 v0.1*
