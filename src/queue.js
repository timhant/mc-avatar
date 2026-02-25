export class CommandQueue {
  constructor(bds, config) {
    this.bds = bds;
    this.intervalMs = config.commandIntervalMs || 50;
    this.queue = [];
    this.timer = null;
    this.paused = false;
  }

  enqueue(command, priority = 0) {
    return new Promise((resolve, reject) => {
      this.queue.push({ command, priority, resolve, reject });
      this.queue.sort((a, b) => b.priority - a.priority);
    });
  }

  start() {
    this.timer = setInterval(() => this.tick(), this.intervalMs);
  }

  stop() {
    if (this.timer) clearInterval(this.timer);
  }

  pause() { this.paused = true; }
  resume() { this.paused = false; }

  async tick() {
    if (this.paused || this.queue.length === 0) return;
    const item = this.queue.shift();
    try {
      await this.bds.sendCommand(item.command);
      item.resolve();
    } catch (e) {
      item.reject(e);
    }
  }

  get length() { return this.queue.length; }
  get isPaused() { return this.paused; }
}
