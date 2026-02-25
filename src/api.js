export function registerRoutes(app, ctx) {
  const { avatar, bds, queue, logWatcher, config } = ctx;

  // --- Health ---
  app.get('/health', async () => {
    return {
      status: 'ok',
      avatar: avatar.getStatus(),
      queue: { length: queue.length, paused: queue.isPaused },
      uptime: process.uptime()
    };
  });

  // --- Avatar ---
  app.post('/avatar/spawn', async (req) => {
    const { x = 0, y = 64, z = 0 } = req.body || {};
    return avatar.spawn(x, y, z);
  });

  app.post('/avatar/despawn', async () => {
    return avatar.despawn();
  });

  app.post('/avatar/tp', async (req) => {
    const { x, y, z } = req.body || {};
    if (x === undefined || y === undefined || z === undefined) {
      return { ok: false, error: 'x, y, z are required.' };
    }
    return avatar.tp(x, y, z);
  });

  app.get('/avatar/status', async () => {
    return { ok: true, avatar: avatar.getStatus() };
  });

  app.post('/avatar/say', async (req) => {
    const { text } = req.body || {};
    if (!text) return { ok: false, error: 'text is required.' };
    return avatar.say(text);
  });

  // --- Console ---
  app.post('/console/exec', async (req) => {
    const { command } = req.body || {};
    if (!command) return { ok: false, error: 'command is required.' };
    await queue.enqueue(command, 5);
    return { ok: true, message: `Command queued: ${command}` };
  });

  // --- World ---
  app.get('/world/players', async () => {
    const sense = logWatcher.getLatestSense();
    if (sense && sense.players) {
      return { ok: true, players: sense.players };
    }
    return { ok: true, players: [], note: 'No sense data available yet.' };
  });

  app.get('/world/sense', async () => {
    const sense = logWatcher.getLatestSense();
    return { ok: true, sense: sense || null };
  });
}
