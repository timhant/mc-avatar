'use strict';

/**
 * In-memory state store (Phase 1)
 * Phase 4: upgrade to SQLite with better-sqlite3
 */
class StateStore {
  constructor() {
    this.startTime = Date.now();

    // NPC state
    this.npc = {
      name: '阿汤',
      lastKnownPos: null,    // { x, y, z }
      lastSeen: null         // ISO timestamp
    };

    // Online players map: name -> { name, joinedAt }
    this.players = new Map();

    // Recent events log (last 100)
    this.recentEvents = [];
    this.maxEvents = 100;
  }

  // --- NPC ---
  updateNpcPos(pos) {
    this.npc.lastKnownPos = pos;
    this.npc.lastSeen = new Date().toISOString();
  }

  getNpc() {
    return { ...this.npc };
  }

  // --- Players ---
  playerJoin(name, xuid) {
    this.players.set(name, {
      name,
      xuid: xuid || null,
      joinedAt: new Date().toISOString()
    });
    this._addEvent({ type: 'player_join', name, xuid });
  }

  playerLeave(name, xuid) {
    this.players.delete(name);
    this._addEvent({ type: 'player_leave', name, xuid });
  }

  getPlayers() {
    return Array.from(this.players.values());
  }

  getPlayerCount() {
    return this.players.size;
  }

  // --- Events ---
  _addEvent(event) {
    event.ts = new Date().toISOString();
    this.recentEvents.push(event);
    if (this.recentEvents.length > this.maxEvents) {
      this.recentEvents.shift();
    }
  }

  addEvent(event) {
    this._addEvent(event);
  }

  getRecentEvents(limit = 20) {
    return this.recentEvents.slice(-limit);
  }

  // --- Server info ---
  getUptime() {
    return Math.floor((Date.now() - this.startTime) / 1000);
  }
}

// Singleton
const store = new StateStore();
module.exports = store;
