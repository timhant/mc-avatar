import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { LogWatcher } from '../src/logger.js';

describe('LogWatcher parsing', () => {
  it('parses ATANG_CHAT', () => {
    const lw = new LogWatcher({ bdsLogPath: '/dev/null' });
    let received = null;
    lw.on('chat', (d) => { received = d; });

    lw.parseLine('2026-02-25 [ATANG_CHAT] {"sender":"Tim","message":"hi","tick":100}');
    assert.ok(received);
    assert.equal(received.sender, 'Tim');
    assert.equal(received.message, 'hi');
  });

  it('parses ATANG_SENSE and caches', () => {
    const lw = new LogWatcher({ bdsLogPath: '/dev/null' });
    lw.parseLine('[ATANG_SENSE] {"tick":200,"players":[],"avatar":null,"time":6000}');
    const sense = lw.getLatestSense();
    assert.ok(sense);
    assert.equal(sense.tick, 200);
    assert.equal(sense.time, 6000);
  });

  it('returns null when no sense data', () => {
    const lw = new LogWatcher({ bdsLogPath: '/dev/null' });
    assert.equal(lw.getLatestSense(), null);
  });

  it('emits playerChange on connect/disconnect', () => {
    const lw = new LogWatcher({ bdsLogPath: '/dev/null' });
    let received = null;
    lw.on('playerChange', (d) => { received = d; });
    lw.parseLine('Player connected: Tim, xuid: 123');
    assert.ok(received);
    assert.ok(received.raw.includes('Tim'));
  });

  it('ignores malformed JSON gracefully', () => {
    const lw = new LogWatcher({ bdsLogPath: '/dev/null' });
    // Should not throw
    lw.parseLine('[ATANG_CHAT] not-json');
    lw.parseLine('[ATANG_SENSE] {broken');
  });
});
