import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { CommandQueue } from '../src/queue.js';

function makeFakeBDS() {
  const sent = [];
  return {
    sent,
    sendCommand(cmd) { sent.push(cmd); return Promise.resolve(); }
  };
}

describe('CommandQueue', () => {
  let bds, queue;

  beforeEach(() => {
    bds = makeFakeBDS();
    queue = new CommandQueue(bds, { commandIntervalMs: 10 });
  });

  it('enqueues and processes commands', async () => {
    queue.start();
    await queue.enqueue('say hi', 0);
    // tick already fired since interval is 10ms and enqueue awaits
    assert.ok(bds.sent.includes('say hi'));
    queue.stop();
  });

  it('sorts by priority (higher first)', () => {
    // Don't start processing, just enqueue
    queue.enqueue('low', 0);
    queue.enqueue('high', 10);
    queue.enqueue('mid', 5);
    assert.equal(queue.queue[0].command, 'high');
    assert.equal(queue.queue[1].command, 'mid');
    assert.equal(queue.queue[2].command, 'low');
  });

  it('pause stops processing', async () => {
    queue.start();
    queue.pause();
    assert.equal(queue.isPaused, true);
    queue.enqueue('nope', 0);
    // Wait a tick cycle
    await new Promise(r => setTimeout(r, 30));
    assert.equal(bds.sent.length, 0);
    queue.stop();
  });

  it('resume continues processing', async () => {
    queue.start();
    queue.pause();
    queue.enqueue('yes', 0);
    await new Promise(r => setTimeout(r, 30));
    assert.equal(bds.sent.length, 0);
    queue.resume();
    await new Promise(r => setTimeout(r, 30));
    assert.ok(bds.sent.includes('yes'));
    queue.stop();
  });

  it('reports length', () => {
    queue.enqueue('a', 0);
    queue.enqueue('b', 0);
    assert.equal(queue.length, 2);
  });
});
