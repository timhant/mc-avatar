#!/bin/bash
# avatar-cmd.sh — 阿汤 NPC 控制快捷脚本
#
# Usage:
#   avatar-cmd.sh say "<message>"           NPC 说话（tellraw 广播）
#   avatar-cmd.sh spawn <x> <y> <z>         召唤 NPC 到指定坐标
#   avatar-cmd.sh tp <x> <y> <z>            传送 NPC 到坐标
#   avatar-cmd.sh tp-player <player>         传送 NPC 到玩家身边
#   avatar-cmd.sh give <player> <item> [count]  给予物品（默认 1 个）
#   avatar-cmd.sh players                    查询在线玩家
#   avatar-cmd.sh status                     查询服务器状态
#   avatar-cmd.sh cmd "<command>"            执行任意 BDS 命令
#
# Environment Variables:
#   AVATAR_TOKEN     Bearer token（默认: changeme）
#   AVATAR_ENDPOINT  API 端点（默认: http://192.168.50.200:3030）

set -euo pipefail

TOKEN="${AVATAR_TOKEN:-changeme}"
ENDPOINT="${AVATAR_ENDPOINT:-http://192.168.50.200:3030}"
NPC_NAME="阿汤"

# 颜色输出
GREEN='\033[0;32m'
RED='\033[0;31m'
NC='\033[0m'

usage() {
  grep '^#   avatar-cmd.sh' "$0" | sed 's/^# //'
  exit 1
}

post_cmd() {
  local cmd="$1"
  local response
  response=$(curl -s -X POST "$ENDPOINT/command" \
    -H "Authorization: Bearer $TOKEN" \
    -H "Content-Type: application/json" \
    -d "{\"cmd\":$(printf '%s' "$cmd" | python3 -c 'import json,sys; print(json.dumps(sys.stdin.read()))')}")
  echo "$response"
}

get_api() {
  local path="$1"
  curl -s "$ENDPOINT/$path" -H "Authorization: Bearer $TOKEN"
}

ACTION="${1:-}"

case "$ACTION" in
  say)
    MSG="${2:-}"
    [[ -z "$MSG" ]] && { echo "Usage: avatar-cmd.sh say \"<message>\""; exit 1; }
    echo "📢 NPC 说: $MSG"
    post_cmd "/tellraw @a {\"rawtext\":[{\"text\":\"[$NPC_NAME] $MSG\"}]}"
    ;;

  spawn)
    X="${2:-0}"; Y="${3:-64}"; Z="${4:-0}"
    echo "✨ 召唤 $NPC_NAME 到 ($X, $Y, $Z)"
    post_cmd "/summon npc \"$NPC_NAME\" $X $Y $Z"
    ;;

  tp)
    X="${2:-0}"; Y="${3:-64}"; Z="${4:-0}"
    echo "🚀 传送 $NPC_NAME 到 ($X, $Y, $Z)"
    post_cmd "/tp @e[name=$NPC_NAME] $X $Y $Z"
    ;;

  tp-player)
    PLAYER="${2:-}"
    [[ -z "$PLAYER" ]] && { echo "Usage: avatar-cmd.sh tp-player <player>"; exit 1; }
    echo "🚀 传送 $NPC_NAME 到玩家 $PLAYER 身边"
    post_cmd "/execute as @a[name=$PLAYER] at @s run tp @e[name=$NPC_NAME] ~ ~ ~2"
    ;;

  give)
    PLAYER="${2:-}"; ITEM="${3:-}"; COUNT="${4:-1}"
    [[ -z "$PLAYER" || -z "$ITEM" ]] && { echo "Usage: avatar-cmd.sh give <player> <item> [count]"; exit 1; }
    echo "🎁 给予 $PLAYER: $ITEM x$COUNT"
    post_cmd "/give $PLAYER $ITEM $COUNT"
    ;;

  players)
    echo "👥 在线玩家列表:"
    get_api "players"
    ;;

  status)
    echo "📊 服务器状态:"
    get_api "status"
    ;;

  cmd)
    CMD="${2:-}"
    [[ -z "$CMD" ]] && { echo "Usage: avatar-cmd.sh cmd \"<command>\""; exit 1; }
    echo "⚡ 执行命令: $CMD"
    post_cmd "$CMD"
    ;;

  *)
    usage
    ;;
esac
