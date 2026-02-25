import { execSync, exec } from 'child_process';

export class BDS {
  constructor(config) {
    this.tmuxSession = config.tmuxSession;
    this.logPath = config.bdsLogPath;
  }

  sendCommand(command) {
    return new Promise((resolve, reject) => {
      const cmd = command.startsWith('/') ? command : '/' + command;
      const escaped = cmd.replace(/'/g, "'\\''");
      exec(
        `tmux send-keys -t ${this.tmuxSession} '${escaped}' Enter`,
        { timeout: 5000 },
        (err, stdout, stderr) => {
          if (err) reject(err);
          else resolve(stdout);
        }
      );
    });
  }

  startLogCapture() {
    try {
      execSync(`tmux pipe-pane -t ${this.tmuxSession} -o "cat >> ${this.logPath}"`);
      console.log(`Log capture started: ${this.tmuxSession} -> ${this.logPath}`);
    } catch (e) {
      console.error('Failed to start log capture:', e.message);
    }
  }

  capturePane(lines = 50) {
    try {
      return execSync(
        `tmux capture-pane -t ${this.tmuxSession} -p -S -${lines}`,
        { encoding: 'utf-8', timeout: 5000 }
      );
    } catch (e) {
      return '';
    }
  }
}
