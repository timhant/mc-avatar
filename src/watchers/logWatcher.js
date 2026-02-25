'use strict';

const { EventEmitter } = require('events');
const { execSync } = require('child_process');
const config = require('../config');
const { parseLine } = require('../utils/parser');

/**
 * Log Watcher
 * Polls tmux capture-pane every 500ms to detect BDS events.
 * Emits: player_join, player_leave, chat_message, player_death, atang_event, server_start
 */
class LogWatcher extends EventEmitter {
  constructor() {
    super();
    this.session = config.bdsSession;
    this.pollInterval = config.watcher.pollInterval;
    this.captureLines = config.watcher.captureLines;

    this._timer = null;
    this._lastLines = new Set();  // Track seen lines to detect new ones
    this._lineBuffer = [];        // Ordered buffer of recent lines
    this._bufferSize = 500;       // Max lines to remember
    this._started = false;
  }

  /**
   * Start polling
   */
  start() {
    if (this._started) return;
    this._started = true;

    // Initial capture to set baseline (don't emit events for existing lines)
    this._initBaseline();

    this._timer = setInterval(() => {
      this._poll();
    }, this.pollInterval);

    console.log(`[LogWatcher] Started polling tmux session "${this.session}" every ${this.pollInterval}ms`);
  }

  /**
   * Stop polling
   */
  stop() {
    if (this._timer) {
      clearInterval(this._timer);
      this._timer = null;
    }
    this._started = false;
    console.log('[LogWatcher] Stopped');
  }

  /**
   * Capture current pane output
   * @returns {string[]} lines
   */
  _capture() {
    try {
      const raw = execSync(
        `tmux capture-pane -t ${this.session} -p -S -${this.captureLines}`,
        { timeout: 3000, stdio: 'pipe' }
      ).toString();
      return raw.split('\n');
    } catch (err) {
      console.error('[LogWatcher] capture error:', err.message);
      return [];
    }
  }

  /**
   * Set baseline: capture existing lines so we don't re-emit old events on startup
   */
  _initBaseline() {
    const lines = this._capture();
    for (const line of lines) {
      const trimmed = line.trim();
      if (trimmed) this._lastLines.add(trimmed);
    }
    // Keep last N lines as buffer
    this._lineBuffer = lines.slice(-this._bufferSize);
    console.log(`[LogWatcher] Baseline set: ${this._lastLines.size} known lines`);
  }

  /**
   * Poll and process new lines
   */
  _poll() {
    const lines = this._capture();
    if (!lines.length) return;

    // Find new lines not seen before
    const newLines = [];
    for (const line of lines) {
      const trimmed = line.trim();
      if (trimmed && !this._lastLines.has(trimmed)) {
        newLines.push(trimmed);
        this._lastLines.add(trimmed);
      }
    }

    // Prevent memory growth: trim lastLines set
    if (this._lastLines.size > this._bufferSize * 2) {
      // Keep only lines from the last capture
      this._lastLines.clear();
      for (const line of lines) {
        const trimmed = line.trim();
        if (trimmed) this._lastLines.add(trimmed);
      }
    }

    // Parse and emit events for new lines
    for (const line of newLines) {
      const event = parseLine(line);
      if (event) {
        this.emit(event.type, event);
        this.emit('any', event); // catch-all listener
      }
    }
  }
}

// Singleton watcher instance
const watcher = new LogWatcher();
module.exports = watcher;
