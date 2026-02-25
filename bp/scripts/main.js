import { world, system } from "@minecraft/server";

const SENSE_INTERVAL = 60; // 3 seconds
const AVATAR_NAME = "阿汤";

// --- Chat monitoring ---
world.beforeEvents.chatSend.subscribe((event) => {
  try {
    console.warn("[ATANG_CHAT] " + JSON.stringify({
      sender: event.sender.name,
      message: event.message,
      tick: system.currentTick
    }));
  } catch (e) {}
});

// --- Periodic sense output ---
system.runInterval(() => {
  try {
    const players = [];
    for (const p of world.getAllPlayers()) {
      players.push({
        name: p.name,
        x: Math.floor(p.location.x),
        y: Math.floor(p.location.y),
        z: Math.floor(p.location.z),
        dim: p.dimension.id,
        health: p.getComponent("minecraft:health")?.currentValue || 0
      });
    }

    let avatarPos = null;
    try {
      const entities = world.getDimension("overworld").getEntities({
        type: "minecraft:npc",
        name: AVATAR_NAME
      });
      if (entities.length > 0) {
        const e = entities[0];
        avatarPos = {
          x: Math.floor(e.location.x),
          y: Math.floor(e.location.y),
          z: Math.floor(e.location.z)
        };
      }
    } catch (e) {}

    console.warn("[ATANG_SENSE] " + JSON.stringify({
      tick: system.currentTick,
      players,
      avatar: avatarPos,
      time: world.getTimeOfDay()
    }));
  } catch (e) {}
}, SENSE_INTERVAL);

// --- Player join/leave ---
world.afterEvents.playerSpawn.subscribe((event) => {
  if (event.initialSpawn) {
    console.warn("[ATANG_JOIN] " + JSON.stringify({
      name: event.player.name,
      tick: system.currentTick
    }));
  }
});

world.afterEvents.playerLeave.subscribe((event) => {
  console.warn("[ATANG_LEAVE] " + JSON.stringify({
    name: event.playerName,
    tick: system.currentTick
  }));
});

console.warn("[Avatar Sense] Module loaded.");
