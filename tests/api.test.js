import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import Fastify from 'fastify';
import { registerRoutes } from '../src/api.js';

function makeCtx() {
  const cmds = [];
  const avatar = {
    spawned: false, name: '阿汤', x: 0, y: 64, z: 0,
    async spawn(x, y, z) {
      if (this.spawned) return { ok: false, error: 'Already spawned.' };
      this.spawned = true; this.x = x; this.y = y; this.z = z;
      return { ok: true, message: `Spawned at ${x},${y},${z}`, avatar: this.getStatus() };
    },
    async despawn() {
      if (!this.spawned) return { ok: false, error: 'Not spawned.' };
      this.spawned = false;
      return { ok: true, message: 'Despawned.' };
    },
    async tp(x, y, z) {
      if (!this.spawned) return { ok: false, error: 'Not spawned.' };
      this.x = x; this.y = y; this.z = z;
      return { ok: true, message: 'Moved.', avatar: this.getStatus() };
    },
    async say(t) { return { ok: true, message: 'Sent.' }; },
    getStatus() { return { name: this.name, spawned: this.spawned, x: this.x, y: this.y, z: this.z }; }
  };
  const queue = {
    length: 0, isPaused: false,
    async enqueue(c, p) { cmds.push(c); }
  };
  const logWatcher = { getLatestSense() { return null; } };
  const config = { authToken: 'test-token' };
  return { avatar, bds: {}, queue, logWatcher, config, cmds };
}

describe('API routes', () => {
  let app, ctx;

  before(async () => {
    app = Fastify();
    ctx = makeCtx();
    app.addHook('onRequest', async (req, reply) => {
      if (req.url === '/health') return;
      const token = req.headers.authorization?.replace('Bearer ', '');
      if (token !== ctx.config.authToken) {
        reply.code(401).send({ ok: false, error: 'Unauthorized' });
      }
    });
    registerRoutes(app, ctx);
    await app.ready();
  });

  after(async () => { await app.close(); });

  const auth = { authorization: 'Bearer test-token' };

  it('GET /health without auth', async () => {
    const res = await app.inject({ method: 'GET', url: '/health' });
    assert.equal(res.statusCode, 200);
    const body = res.json();
    assert.equal(body.status, 'ok');
  });

  it('401 without token', async () => {
    const res = await app.inject({ method: 'GET', url: '/avatar/status' });
    assert.equal(res.statusCode, 401);
  });

  it('POST /avatar/spawn', async () => {
    const res = await app.inject({
      method: 'POST', url: '/avatar/spawn',
      headers: { ...auth, 'content-type': 'application/json' },
      payload: { x: 10, y: 64, z: -20 }
    });
    assert.equal(res.statusCode, 200);
    assert.equal(res.json().ok, true);
  });

  it('POST /avatar/spawn duplicate rejects', async () => {
    const res = await app.inject({
      method: 'POST', url: '/avatar/spawn',
      headers: { ...auth, 'content-type': 'application/json' },
      payload: { x: 0, y: 0, z: 0 }
    });
    assert.equal(res.json().ok, false);
  });

  it('GET /avatar/status', async () => {
    const res = await app.inject({ method: 'GET', url: '/avatar/status', headers: auth });
    assert.equal(res.json().ok, true);
    assert.equal(res.json().avatar.spawned, true);
  });

  it('POST /avatar/tp', async () => {
    const res = await app.inject({
      method: 'POST', url: '/avatar/tp',
      headers: { ...auth, 'content-type': 'application/json' },
      payload: { x: 50, y: 70, z: 50 }
    });
    assert.equal(res.json().ok, true);
  });

  it('POST /avatar/tp missing params', async () => {
    const res = await app.inject({
      method: 'POST', url: '/avatar/tp',
      headers: { ...auth, 'content-type': 'application/json' },
      payload: { x: 50 }
    });
    assert.equal(res.json().ok, false);
  });

  it('POST /avatar/say', async () => {
    const res = await app.inject({
      method: 'POST', url: '/avatar/say',
      headers: { ...auth, 'content-type': 'application/json' },
      payload: { text: 'hello' }
    });
    assert.equal(res.json().ok, true);
  });

  it('POST /avatar/say missing text', async () => {
    const res = await app.inject({
      method: 'POST', url: '/avatar/say',
      headers: { ...auth, 'content-type': 'application/json' },
      payload: {}
    });
    assert.equal(res.json().ok, false);
  });

  it('POST /console/exec', async () => {
    const res = await app.inject({
      method: 'POST', url: '/console/exec',
      headers: { ...auth, 'content-type': 'application/json' },
      payload: { command: 'time set day' }
    });
    assert.equal(res.json().ok, true);
    assert.ok(ctx.cmds.includes('time set day'));
  });

  it('POST /avatar/despawn', async () => {
    const res = await app.inject({ method: 'POST', url: '/avatar/despawn', headers: auth });
    assert.equal(res.json().ok, true);
  });

  it('GET /world/players', async () => {
    const res = await app.inject({ method: 'GET', url: '/world/players', headers: auth });
    assert.equal(res.json().ok, true);
    assert.ok(Array.isArray(res.json().players));
  });

  it('GET /world/sense', async () => {
    const res = await app.inject({ method: 'GET', url: '/world/sense', headers: auth });
    assert.equal(res.json().ok, true);
  });
});
