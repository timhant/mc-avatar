import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { Avatar } from '../src/avatar.js';

function makeMocks() {
  const cmds = [];
  const bds = { sendCommand(c) { cmds.push(c); return Promise.resolve(); } };
  const queue = {
    enqueue(cmd, pri) { cmds.push(cmd); return Promise.resolve(); }
  };
  const saved = [];
  const state = {
    data: {},
    async save() { saved.push({ ...this.data }); }
  };
  return { bds, queue, state, cmds, saved };
}

describe('Avatar', () => {
  let avatar, mocks;

  beforeEach(() => {
    mocks = makeMocks();
    avatar = new Avatar(mocks.bds, mocks.queue, mocks.state, { avatarName: '阿汤' });
  });

  it('spawn sets state', async () => {
    const res = await avatar.spawn(10, 64, -20);
    assert.equal(res.ok, true);
    assert.equal(avatar.spawned, true);
    assert.equal(avatar.x, 10);
  });

  it('rejects double spawn', async () => {
    await avatar.spawn(0, 64, 0);
    const res = await avatar.spawn(1, 1, 1);
    assert.equal(res.ok, false);
    assert.ok(res.error.includes('already spawned'));
  });

  it('despawn resets state', async () => {
    await avatar.spawn(0, 64, 0);
    const res = await avatar.despawn();
    assert.equal(res.ok, true);
    assert.equal(avatar.spawned, false);
  });

  it('rejects despawn when not spawned', async () => {
    const res = await avatar.despawn();
    assert.equal(res.ok, false);
  });

  it('tp updates coords', async () => {
    await avatar.spawn(0, 64, 0);
    const res = await avatar.tp(100, 70, -50);
    assert.equal(res.ok, true);
    assert.equal(avatar.x, 100);
    assert.equal(avatar.y, 70);
  });

  it('rejects tp when not spawned', async () => {
    const res = await avatar.tp(1, 2, 3);
    assert.equal(res.ok, false);
    assert.ok(res.error.includes('not spawned'));
  });

  it('say sends message', async () => {
    const res = await avatar.say('hello');
    assert.equal(res.ok, true);
    assert.ok(mocks.cmds.some(c => c.includes('hello')));
  });

  it('persists state on spawn', async () => {
    await avatar.spawn(5, 10, 15);
    assert.ok(mocks.saved.length > 0);
    assert.equal(mocks.saved[mocks.saved.length - 1].spawned, true);
  });

  it('restoreFromState works', () => {
    avatar.restoreFromState({ spawned: true, x: 99, y: 88, z: 77 });
    assert.equal(avatar.spawned, true);
    assert.equal(avatar.x, 99);
  });

  it('getStatus returns correct shape', () => {
    const s = avatar.getStatus();
    assert.equal(s.name, '阿汤');
    assert.equal(typeof s.spawned, 'boolean');
    assert.equal(typeof s.x, 'number');
  });
});
