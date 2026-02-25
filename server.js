import Fastify from 'fastify';
import { readFileSync } from 'fs';
import { registerRoutes } from './src/api.js';
import { BDS } from './src/bds.js';
import { Avatar } from './src/avatar.js';
import { CommandQueue } from './src/queue.js';
import { LogWatcher } from './src/logger.js';
import { StateManager } from './src/state.js';

const config = JSON.parse(readFileSync('./config.json', 'utf-8'));

const bds = new BDS(config);
const state = new StateManager(config);
const queue = new CommandQueue(bds, config);
const avatar = new Avatar(bds, queue, state, config);
const logWatcher = new LogWatcher(config);

const app = Fastify({ logger: true });

// Auth middleware
app.addHook('onRequest', async (req, reply) => {
  if (req.url === '/health') return;
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (token !== config.authToken) {
    reply.code(401).send({ ok: false, error: 'Unauthorized' });
  }
});

registerRoutes(app, { avatar, bds, queue, logWatcher, config });

// Start log watcher
logWatcher.start();

// Start command queue processing
queue.start();

// Restore state
await state.load();
if (state.data.spawned) {
  console.log(`Restoring avatar state: spawned at ${state.data.x}, ${state.data.y}, ${state.data.z}`);
  avatar.restoreFromState(state.data);
}

// Start server
await app.listen({ port: config.port, host: config.bind });
console.log(`mc-avatar-server running on ${config.bind}:${config.port}`);

// Graceful shutdown
process.on('SIGTERM', async () => {
  await state.save();
  queue.stop();
  logWatcher.stop();
  await app.close();
  process.exit(0);
});
