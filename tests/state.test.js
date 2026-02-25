import { describe, it, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { StateManager } from '../src/state.js';
import { unlinkSync } from 'fs';
import { join } from 'path';
import { tmpdir } from 'os';

const tmpFile = join(tmpdir(), `mc-avatar-test-state-${Date.now()}.json`);

describe('StateManager', () => {
  afterEach(() => {
    try { unlinkSync(tmpFile); } catch {}
  });

  it('defaults when file missing', async () => {
    const sm = new StateManager({ stateFilePath: '/tmp/nonexistent-xyz-999.json' });
    await sm.load();
    assert.equal(sm.data.spawned, false);
    assert.equal(sm.data.y, 64);
  });

  it('saves and loads', async () => {
    const sm = new StateManager({ stateFilePath: tmpFile });
    sm.data = { spawned: true, x: 1, y: 2, z: 3 };
    await sm.save();

    const sm2 = new StateManager({ stateFilePath: tmpFile });
    await sm2.load();
    assert.equal(sm2.data.spawned, true);
    assert.equal(sm2.data.x, 1);
  });
});
