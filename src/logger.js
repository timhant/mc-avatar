import { spawn } from 'child_process';
import { existsSync, writeFileSync } from 'fs';

export class LogWatcher {
  constructor(config) {
    this.logPath = config.bdsLogPath;
    this.listeners = new Map();
    this.tailProcess = null;
    this._lastSense = null;
  }

  on(eventType, callback) {
    if (!this.listeners.has(eventType)) {
      this.listeners.set(eventType, []);
    }
    this.listeners.get(eventType).push(callback);
  }

  start() {
    if (!existsSync(this.logPath)) {
      writeFileSync(this.logPath, '');
    }

    this.tailProcess = spawn('tail', ['-f', '-n', '0', this.logPath]);
    this.tailProcess.stdout.on('data', (data) => {
      const lines = data.toString().split('\n').filter(Boolean);
      for (const line of lines) {
        this.parseLine(line);
      }
    });

    console.log(`LogWatcher started on ${this.logPath}`);
  }

  stop() {
    if (this.tailProcess) {
      this.tailProcess.kill();
      this.tailProcess = null;
    }
  }

  parseLine(line) {
    if (line.includes('[ATANG_CHAT]')) {
      try {
        const json = line.substring(line.indexOf('[ATANG_CHAT]') + 13);
        const data = JSON.parse(json);
        this.emit('chat', data);
      } catch (e) {}
    } else if (line.includes('[ATANG_SENSE]')) {
      try {
        const json = line.substring(line.indexOf('[ATANG_SENSE]') + 14);
        const data = JSON.parse(json);
        this._lastSense = data;
        this.emit('sense', data);
      } catch (e) {}
    } else if (line.includes('Player connected:') || line.includes('Player disconnected:')) {
      this.emit('playerChange', { raw: line });
    }
  }

  emit(eventType, data) {
    const callbacks = this.listeners.get(eventType) || [];
    for (const cb of callbacks) {
      try { cb(data); } catch (e) {}
    }
  }

  getLatestSense() {
    return this._lastSense || null;
  }
}
