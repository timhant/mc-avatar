# MC Avatar - AI 具身控制模块

让 AI 智能体在 Minecraft 基岩版世界中拥有"身体"——生成、移动、说话、感知、建造。

## 架构

```
OpenClaw (AI Agent)
    │ HTTP API
    ▼
mc-avatar-server (Alienware)
    │ tmux pipe-pane / send-keys
    ▼
Minecraft BDS + avatar-sense BP
```

## 组件

| 组件 | 位置 | 职责 |
|------|------|------|
| mc-avatar-server | Alienware `/data/mc-avatar/` | 控制模块：Fastify API + 命令队列 + 状态管理 + 日志流 |
| avatar-sense BP | BDS behavior_pack | 结构化输出游戏状态 |
| minecraft-avatar Skill | OpenClaw skills/ | AI 调用接口文档 |

## Phase 1 API

| Method | Endpoint | 描述 |
|--------|----------|------|
| GET | /health | 健康检查 |
| POST | /avatar/spawn | 生成阿汤实体 |
| POST | /avatar/despawn | 移除阿汤实体 |
| POST | /avatar/tp | 传送到指定坐标 |
| GET | /avatar/status | 获取阿汤状态 |
| POST | /avatar/say | 在游戏中说话 |
| POST | /console/exec | 执行原始控制台命令 |
| GET | /world/players | 获取在线玩家 |
| GET | /world/sense | 获取周围环境信息 |

## 配置

环境变量或 `config.json`：
- `PORT`: API 端口（默认 9900）
- `BIND`: 绑定地址（默认 127.0.0.1）
- `AUTH_TOKEN`: API 认证 token
- `TMUX_SESSION`: BDS tmux session 名（默认 minecraft）
- `BDS_LOG_PATH`: 日志文件路径
- `AVATAR_NAME`: 实体名称（默认 阿汤）

## 安装与运行

```bash
cd /data/mc-avatar
npm install
cp config.example.json config.json  # 编辑配置
node server.js
```

## 开发路线

- [x] Phase 1: 存在感（生成、移动、说话、基础感知）
- [ ] Phase 2: 建造能力（模板建造、地形改造）
- [ ] Phase 3: 自主行为（跟随、巡逻、预警）
- [ ] Phase 4: 有灵魂的阿汤（记忆、主动行为、情感）
