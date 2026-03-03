'use strict';

const Fastify = require('fastify');
const rateLimit = require('@fastify/rate-limit');
const config = require('./config');
const store = require('./state/store');
const watcher = require('./watchers/logWatcher');

// --- Build Fastify app ---
const fastify = Fastify({
  logger: {
    level: 'info',
    transport: {
      target: 'pino/file',
      options: { destination: 1 }  // stdout; PM2 captures to log file
    }
  }
});

// --- Rate limiting ---
fastify.register(rateLimit, {
  max: config.rateLimit.max,
  timeWindow: config.rateLimit.timeWindow,
  errorResponseBuilder: (request, context) => ({
    ok: false,
    error: 'rate_limit_exceeded',
    message: `Too many requests. Limit: ${context.max} per ${context.after}`
  })
});

// --- Bearer Token Authentication (preHandler hook on all routes) ---
fastify.addHook('preHandler', async (request, reply) => {
  // Skip auth for health check
  if (request.url === '/health') return;

  const auth = request.headers['authorization'];
  if (!auth || !auth.startsWith('Bearer ')) {
    reply.code(401).send({ ok: false, error: 'missing_token' });
    return;
  }

  const token = auth.slice(7);
  if (token !== config.avatarToken) {
    reply.code(403).send({ ok: false, error: 'invalid_token' });
    return;
  }
});

// --- Health check (no auth) ---
fastify.get('/health', async () => ({ ok: true, service: 'minecraft-avatar' }));

// --- Register routes ---
fastify.register(require('./routes/command'));
fastify.register(require('./routes/batch'));
fastify.register(require('./routes/status'));
fastify.register(require('./routes/players'));

// --- Wire Log Watcher events to State Store ---
watcher.on('player_join', (event) => {
  store.playerJoin(event.name, event.xuid);
  fastify.log.info({ event }, 'Player joined');
});

watcher.on('player_leave', (event) => {
  store.playerLeave(event.name, event.xuid);
  fastify.log.info({ event }, 'Player left');
});

watcher.on('chat_message', (event) => {
  store.addEvent(event);
  fastify.log.info({ event }, 'Chat message');
});

watcher.on('player_death', (event) => {
  store.addEvent(event);
  fastify.log.info({ event }, 'Player death');
});

watcher.on('atang_event', (event) => {
  store.addEvent(event);
  // Handle special events (e.g., NPC position update)
  if (event.data && event.data.type === 'player_pos' && event.data.player === config.npcName) {
    store.updateNpcPos({ x: event.data.x, y: event.data.y, z: event.data.z });
  }
  fastify.log.info({ event }, 'Atang Script API event');
});

// --- Start server ---
async function start() {
  try {
    await fastify.listen({ port: config.port, host: config.host });
    fastify.log.info(`🎮 Minecraft Avatar Control Module running on ${config.host}:${config.port}`);
    fastify.log.info(`🎯 BDS tmux session: "${config.bdsSession}"`);

    // Start log watcher
    watcher.start();
    fastify.log.info('👀 Log Watcher started');
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
}

// --- Graceful shutdown ---
process.on('SIGTERM', async () => {
  fastify.log.info('SIGTERM received, shutting down gracefully...');
  watcher.stop();
  await fastify.close();
  process.exit(0);
});

process.on('SIGINT', async () => {
  fastify.log.info('SIGINT received, shutting down gracefully...');
  watcher.stop();
  await fastify.close();
  process.exit(0);
});

start();
