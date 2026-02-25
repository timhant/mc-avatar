import { readFile, writeFile, mkdir } from 'fs/promises';
import { dirname } from 'path';

export class StateManager {
  constructor(config) {
    this.path = config.stateFilePath || '/data/mc-avatar/state.json';
    this.data = { spawned: false, x: 0, y: 64, z: 0 };
  }

  async load() {
    try {
      const raw = await readFile(this.path, 'utf-8');
      this.data = JSON.parse(raw);
      console.log('State loaded:', this.data);
    } catch (e) {
      console.log('No existing state, using defaults.');
    }
  }

  async save() {
    try {
      await mkdir(dirname(this.path), { recursive: true });
      await writeFile(this.path, JSON.stringify(this.data, null, 2));
    } catch (e) {
      console.error('Failed to save state:', e.message);
    }
  }
}
