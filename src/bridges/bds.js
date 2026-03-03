'use strict';

const { execSync } = require('child_process');
const config = require('../config');

/**
 * BDS Bridge
 * Wraps tmux send-keys to communicate with Minecraft BDS console.
 * Uses a serial Promise queue to prevent concurrent command execution.
 */
class BDSBridge {
  constructor(session) {
    this.session = session || config.bdsSession;
    // Serial queue: all commands chain off this promise
    this.queue = Promise.resolve();
  }

  /**
   * Validate a command before sending
   * @param {string} cmd
   * @throws {Error} if command is invalid
   */
  _validate(cmd) {
    if (!cmd || typeof cmd !== 'string') {
      throw new Error('Command must be a non-empty string');
    }
    if (cmd.length > config.bridge.maxCommandLength) {
      throw new Error(`Command too long (max ${config.bridge.maxCommandLength} chars)`);
    }

    // Check blacklist (case-insensitive prefix match)
    const lower = cmd.trim().toLowerCase();
    for (const banned of config.bridge.blacklist) {
      if (lower === banned || lower.startsWith(banned + ' ') || lower.startsWith(banned + '\t')) {
        throw new Error(`Command '${banned}' is blacklisted`);
      }
    }
  }

  /**
   * Escape a command string for safe use in shell
   * Escapes double quotes within the command
   */
  _escapeCmd(cmd) {
    // Escape double quotes and backticks to prevent shell injection
    return cmd.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/`/g, '\\`').replace(/\$/g, '\\$');
  }

  /**
   * Internal execution: send command, wait, capture output
   * @param {string} cmd - Raw BDS command
   * @param {number} waitMs - Wait time after sending (default: config.bridge.captureDelay)
   * @param {number} retries - Number of retry attempts (default: 0)
   * @returns {Promise<{ok: boolean, output: string[], error?: string, attempts?: number}>}
   */
  async _exec(cmd, waitMs, retries = 0) {
    const delay = waitMs !== undefined ? waitMs : config.bridge.captureDelay;
    const timeout = config.bridge.commandTimeout;
    const session = this.session;
    const maxRetries = retries || config.bridge.maxRetries || 0;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      const result = await new Promise((resolve) => {
        const timer = setTimeout(() => {
          resolve({ ok: false, error: 'timeout', output: [] });
        }, timeout);

        try {
          const escaped = this._escapeCmd(cmd);
          // Send the command to tmux
          execSync(`tmux send-keys -t ${session} "${escaped}" Enter`, {
            timeout: 3000,
            stdio: 'pipe'
          });

          // Wait then capture output
          setTimeout(() => {
            clearTimeout(timer);
            try {
              const raw = execSync(`tmux capture-pane -t ${session} -p`, {
                timeout: 3000,
                stdio: 'pipe'
              }).toString();

              const lines = raw.split('\n').filter(l => l.trim());
              const output = lines.slice(-10); // last 10 non-empty lines

              resolve({ ok: true, output });
            } catch (captureErr) {
              resolve({ ok: false, error: captureErr.message, output: [] });
            }
          }, delay);
        } catch (sendErr) {
          clearTimeout(timer);
          resolve({ ok: false, error: sendErr.message, output: [] });
        }
      });

      // If successful or no more retries, return
      if (result.ok || attempt === maxRetries) {
        return { ...result, attempts: attempt + 1 };
      }

      // Wait before retry (exponential backoff)
      await new Promise(resolve => setTimeout(resolve, 500 * (attempt + 1)));
    }
  }

  /**
   * Send a command to BDS (queued, serial execution)
   * @param {string} cmd - BDS command (e.g. "/say hello")
   * @param {number} [waitMs] - Optional wait time override
   * @returns {Promise<{ok: boolean, output: string[], error?: string}>}
   */
  send(cmd, waitMs) {
    // Validate before queuing
    try {
      // Strip leading slash - BDS console commands dont use it
      if (cmd.startsWith("/")) cmd = cmd.slice(1);
      this._validate(cmd);
    } catch (err) {
      return Promise.resolve({ ok: false, error: err.message, output: [] });
    }

    // Chain onto the serial queue
    const result = this.queue.then(() => this._exec(cmd, waitMs));
    // Update queue (never reject so the chain doesn't break)
    this.queue = result.catch(() => {});
    return result;
  }

  /**
   * Capture current tmux pane output without sending a command
   * @returns {string[]} lines
   */
  capturePane() {
    try {
      const raw = execSync(`tmux capture-pane -t ${this.session} -p`, {
        timeout: 3000,
        stdio: 'pipe'
      }).toString();
      return raw.split('\n');
    } catch (err) {
      return [];
    }
  }

  /**
   * Check if the tmux session exists
   * @returns {boolean}
   */
  sessionExists() {
    try {
      execSync(`tmux has-session -t ${this.session}`, { stdio: 'pipe' });
      return true;
    } catch {
      return false;
    }
  }
}

// Singleton bridge instance
const bridge = new BDSBridge();
module.exports = bridge;
