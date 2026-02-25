export class Avatar {
  constructor(bds, queue, state, config) {
    this.bds = bds;
    this.queue = queue;
    this.state = state;
    this.name = config.avatarName || '阿汤';
    this.spawned = false;
    this.x = 0;
    this.y = 64;
    this.z = 0;
  }

  restoreFromState(data) {
    this.spawned = data.spawned || false;
    this.x = data.x || 0;
    this.y = data.y || 64;
    this.z = data.z || 0;
  }

  async spawn(x, y, z) {
    if (this.spawned) {
      return { ok: false, error: 'Avatar already spawned. Use despawn first or tp to move.' };
    }
    await this.queue.enqueue(`summon npc "${this.name}" ${x} ${y} ${z}`, 10);
    this.spawned = true;
    this.x = x; this.y = y; this.z = z;
    await this.saveState();
    return { ok: true, message: `Avatar spawned at ${x}, ${y}, ${z}`, avatar: this.getStatus() };
  }

  async despawn() {
    if (!this.spawned) {
      return { ok: false, error: 'Avatar not spawned.' };
    }
    await this.queue.enqueue(`kill @e[type=npc,name="${this.name}"]`, 10);
    this.spawned = false;
    await this.saveState();
    return { ok: true, message: 'Avatar despawned.' };
  }

  async tp(x, y, z) {
    if (!this.spawned) {
      return { ok: false, error: 'Avatar not spawned. Spawn first.' };
    }
    await this.queue.enqueue(`tp @e[type=npc,name="${this.name}"] ${x} ${y} ${z}`, 10);
    this.x = x; this.y = y; this.z = z;
    await this.saveState();
    return { ok: true, message: `Avatar teleported to ${x}, ${y}, ${z}`, avatar: this.getStatus() };
  }

  async say(text) {
    await this.queue.enqueue(`tellraw @a {"rawtext":[{"text":"§b[${this.name}] §f${text}"}]}`, 10);
    return { ok: true, message: 'Message sent.' };
  }

  getStatus() {
    return {
      name: this.name,
      spawned: this.spawned,
      x: this.x,
      y: this.y,
      z: this.z
    };
  }

  async saveState() {
    this.state.data = {
      spawned: this.spawned,
      x: this.x,
      y: this.y,
      z: this.z
    };
    await this.state.save();
  }
}
