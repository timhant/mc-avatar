'use strict';

/**
 * BDS Log Parser
 * Parses Minecraft Bedrock Dedicated Server console output
 */

// BDS 1.26+ format
const PATTERNS = {
  // Player connected: PlayerName, xuid: 1234567890
  playerJoin: /Player connected: (.+?),\s*xuid:\s*(\d+)/,

  // Player disconnected: PlayerName, xuid: 1234567890
  playerLeave: /Player disconnected: (.+?),\s*xuid:\s*(\d+)/,

  // Chat message: <PlayerName> message
  chat: /^<(.+?)>\s+(.+)$/,

  // Death messages (various patterns)
  death: /^(\S+)\s+(was slain by|was killed by|fell from|drowned|burned to death|starved to death|suffocated|experienced kinetic energy|blew up|hit the ground|fell out of the world|died)/,

  // Script API custom events: [ATANG]{...}
  atangEvent: /\[ATANG\](\{.+\})$/,

  // Server started
  serverStart: /Server started\./,

  // Log line with timestamp: [timestamp] [level] message
  logLine: /^\[(\d{4}-\d{2}-\d{2}\s[\d:]+)\]\s+\[([^\]]+)\]\s+(.+)$/
};

/**
 * Parse a single log line and return a structured event or null
 * @param {string} line - Raw log line
 * @returns {object|null} - Parsed event or null if no match
 */
function parseLine(line) {
  if (!line || !line.trim()) return null;

  const trimmed = line.trim();

  // Extract the actual message from log format if present
  let message = trimmed;
  const logMatch = trimmed.match(PATTERNS.logLine);
  if (logMatch) {
    message = logMatch[3];
  }

  // Player join
  let m = message.match(PATTERNS.playerJoin);
  if (m) {
    return { type: 'player_join', name: m[1].trim(), xuid: m[2] };
  }

  // Player leave
  m = message.match(PATTERNS.playerLeave);
  if (m) {
    return { type: 'player_leave', name: m[1].trim(), xuid: m[2] };
  }

  // Chat message
  m = message.match(PATTERNS.chat);
  if (m) {
    return { type: 'chat_message', player: m[1], text: m[2] };
  }

  // Death
  m = message.match(PATTERNS.death);
  if (m) {
    return { type: 'player_death', player: m[1], cause: m[2] + (message.slice(m[0].length) || '') };
  }

  // Script API [ATANG] event
  m = message.match(PATTERNS.atangEvent);
  if (m) {
    try {
      const data = JSON.parse(m[1]);
      return { type: 'atang_event', data };
    } catch (e) {
      return { type: 'atang_event', raw: m[1] };
    }
  }

  // Server start
  if (PATTERNS.serverStart.test(message)) {
    return { type: 'server_start' };
  }

  return null;
}

/**
 * Parse multiple lines and return array of events
 * @param {string[]} lines
 * @returns {object[]}
 */
function parseLines(lines) {
  const events = [];
  for (const line of lines) {
    const event = parseLine(line);
    if (event) events.push(event);
  }
  return events;
}

module.exports = { parseLine, parseLines, PATTERNS };
