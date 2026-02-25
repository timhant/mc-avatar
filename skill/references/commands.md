# BDS 命令速查 & 建筑模板

## 目录
- [常用命令速查](#常用命令速查)
- [物品 ID 速查](#物品-id-速查)
- [建筑模板](#建筑模板)

---

## 常用命令速查

### 玩家操作
| 目的 | 命令 |
|------|------|
| 给予物品 | `/give <player> <item> <count>` |
| 传送玩家到坐标 | `/tp <player> <x> <y> <z>` |
| 传送玩家到玩家 | `/tp <player1> <player2>` |
| 设置游戏模式 | `/gamemode <creative\|survival\|adventure> <player>` |
| 治愈玩家 | `/effect <player> instant_health 1 255` |
| 清除效果 | `/effect <player> clear` |
| 设置血量 | `/attribute <player> minecraft:health set 20` |

### 世界操作
| 目的 | 命令 |
|------|------|
| 设置时间 | `/time set <day\|noon\|night\|midnight>` 或 `/time set <0-24000>` |
| 设置天气 | `/weather <clear\|rain\|thunder> [duration]` |
| 设置难度 | `/difficulty <peaceful\|easy\|normal\|hard>` |
| 保持白天 | `/gamerule doDaylightCycle false` |
| 关闭天气变化 | `/gamerule doWeatherCycle false` |

### NPC 操作
| 目的 | 命令 |
|------|------|
| 召唤 NPC | `/summon npc "阿汤" <x> <y> <z>` |
| 删除所有 NPC | `/kill @e[type=npc]` |
| 删除指定 NPC | `/kill @e[name=阿汤]` |
| 传送 NPC 到坐标 | `/tp @e[name=阿汤] <x> <y> <z>` |
| NPC 广播消息 | `/tellraw @a {"rawtext":[{"text":"[阿汤] <msg>"}]}` |
| 私聊玩家 | `/tellraw <player> {"rawtext":[{"text":"<msg>"}]}` |

### 建造命令
| 目的 | 命令 |
|------|------|
| 填充方块 | `/fill <x1> <y1> <z1> <x2> <y2> <z2> <block>` |
| 空心填充 | `/fill <x1> <y1> <z1> <x2> <y2> <z2> <block> hollow` |
| 框架填充 | `/fill <x1> <y1> <z1> <x2> <y2> <z2> <block> outline` |
| 放置单方块 | `/setblock <x> <y> <z> <block>` |
| 清除区域 | `/fill <x1> <y1> <z1> <x2> <y2> <z2> air` |
| 克隆区域 | `/clone <x1> <y1> <z1> <x2> <y2> <z2> <dx> <dy> <dz>` |

### 查询命令
| 目的 | 命令 |
|------|------|
| 列出玩家 | `/list` |
| 查询坐标 | （通过 execute+tp 获取，或 /players API）|
| 查询游戏规则 | `/gamerule` |

---

## 物品 ID 速查

### 资源类
| 物品 | ID |
|------|----|
| 钻石 | `diamond` |
| 绿宝石 | `emerald` |
| 金锭 | `gold_ingot` |
| 铁锭 | `iron_ingot` |
| 煤 | `coal` |
| 石头 | `stone` |
| 木头（橡木原木）| `oak_log` |

### 工具/武器
| 物品 | ID |
|------|----|
| 钻石剑 | `diamond_sword` |
| 钻石镐 | `diamond_pickaxe` |
| 钻石斧 | `diamond_axe` |
| 钻石铲 | `diamond_shovel` |
| 弓 | `bow` |
| 箭 | `arrow` |

### 装备
| 物品 | ID |
|------|----|
| 钻石头盔 | `diamond_helmet` |
| 钻石胸甲 | `diamond_chestplate` |
| 钻石护腿 | `diamond_leggings` |
| 钻石靴子 | `diamond_boots` |

### 建筑方块
| 方块 | ID |
|------|----|
| 橡木木板 | `oak_planks` |
| 石头 | `stone` |
| 圆石 | `cobblestone` |
| 石砖 | `stone_bricks` |
| 玻璃 | `glass` |
| 玻璃板 | `glass_pane` |
| 橡木门 | `oak_door` |
| 橡木楼梯 | `oak_stairs` |
| 石砖楼梯 | `stone_brick_stairs` |
| 火把 | `torch` |
| 草方块 | `grass_block` |
| 泥土 | `dirt` |
| 沙子 | `sand` |
| 地毯（白）| `white_carpet` |
| 石板（石）| `stone_slab` |

### 食物
| 物品 | ID |
|------|----|
| 面包 | `bread` |
| 苹果 | `apple` |
| 金苹果 | `golden_apple` |
| 附魔金苹果 | `enchanted_golden_apple` |
| 牛排 | `cooked_beef` |

---

## 建筑模板

所有模板以 `(bx, by, bz)` 为起始基准坐标（建筑西南角地板位置）。

### 模板 1：5×5 小木屋（高 4）

适合：玩家临时住所

```
# 地板（y=by）
/fill {bx} {by} {bz} {bx+4} {by} {bz+4} oak_planks

# 墙壁（y=by+1 至 by+3，hollow）
/fill {bx} {by+1} {bz} {bx+4} {by+3} {bz+4} oak_planks hollow

# 屋顶（y=by+4）
/fill {bx} {by+4} {bz} {bx+4} {by+4} {bz+4} oak_planks

# 门（南墙中央，双格高）
/setblock {bx+2} {by+1} {bz} oak_door
/setblock {bx+2} {by+2} {bz} oak_door [half=upper]

# 窗户（东西两侧）
/setblock {bx+4} {by+2} {bz+2} glass_pane
/setblock {bx} {by+2} {bz+2} glass_pane

# 火把（内部）
/setblock {bx+2} {by+2} {bz+2} torch
```

### 模板 2：7×7 石屋（高 5）

适合：中型永久居所

```
# 地板
/fill {bx} {by} {bz} {bx+6} {by} {bz+6} cobblestone

# 墙壁（hollow）
/fill {bx} {by+1} {bz} {bx+6} {by+4} {bz+6} stone_bricks hollow

# 屋顶
/fill {bx} {by+5} {bz} {bx+6} {by+5} {bz+6} stone_bricks

# 门
/setblock {bx+3} {by+1} {bz} oak_door
/setblock {bx+3} {by+2} {bz} oak_door [half=upper]

# 窗（四面各一个）
/setblock {bx+6} {by+2} {bz+3} glass_pane
/setblock {bx} {by+2} {bz+3} glass_pane
/setblock {bx+3} {by+2} {bz+6} glass_pane

# 火把（四角内）
/setblock {bx+1} {by+3} {bz+1} torch
/setblock {bx+5} {by+3} {bz+1} torch
/setblock {bx+1} {by+3} {bz+5} torch
/setblock {bx+5} {by+3} {bz+5} torch
```

### 模板 3：瞭望塔（3×3×10）

适合：边界标记/侦查

```
# 塔身（hollow）
/fill {bx} {by} {bz} {bx+2} {by+9} {bz+2} cobblestone hollow

# 顶层平台
/fill {bx-1} {by+10} {bz-1} {bx+3} {by+10} {bz+3} stone_slab

# 顶部围栏（用石砖楼梯代替）
/fill {bx-1} {by+11} {bz-1} {bx+3} {by+11} {bz-1} cobblestone
/fill {bx-1} {by+11} {bz+3} {bx+3} {by+11} {bz+3} cobblestone
/fill {bx-1} {by+11} {bz-1} {bx-1} {by+11} {bz+3} cobblestone
/fill {bx+3} {by+11} {bz-1} {bx+3} {by+11} {bz+3} cobblestone

# 梯子（内部北墙）
/fill {bx+1} {by+1} {bz} {bx+1} {by+9} {bz} ladder

# 火把（顶部四角）
/setblock {bx-1} {by+11} {bz-1} torch
/setblock {bx+3} {by+11} {bz-1} torch
/setblock {bx-1} {by+11} {bz+3} torch
/setblock {bx+3} {by+11} {bz+3} torch
```

### 模板 4：平台/地基（可定制大小）

```
# N×M 平台（N=宽，M=深）
/fill {bx} {by} {bz} {bx+N-1} {by} {bz+M-1} oak_planks
```

### 使用说明

1. 先确定基准坐标 `(bx, by, bz)`：
   - 通过 `/players` API 获取玩家位置
   - 或让玩家告知坐标
   - 或使用 NPC 当前位置偏移

2. 将模板中 `{bx}` `{by}` `{bz}` 替换为实际整数

3. 逐条 POST 到 `/command` 端点

4. 大型建筑（>32768 方块/命令）需拆分 fill 区域
