import { FactorySimulation } from './factorySimulation';
import type { Box, CabinetBlueprint, DeployedCabinet, FactoryWall, WallConveyor } from './types';

export type ExternalCommand =
  | { cmd: 'shutter'; cabinetId: string; portId: string; closed: boolean }
  | { cmd: 'torque'; supplyTorque: number }
  | { cmd: 'drain'; cabinetId: string }
  | { cmd: 'add_cabinet'; cabinet: DeployedCabinet }
  | { cmd: 'replace_cabinet'; cabinetId: string; blueprint: CabinetBlueprint }
  | { cmd: 'move_cabinet'; cabinetId: string; x: number; y: number }
  | { cmd: 'remove_cabinet'; cabinetId: string }
  | { cmd: 'add_conveyor'; conveyor: WallConveyor }
  | { cmd: 'remove_conveyor'; index: number }
  | { cmd: 'add_ramp'; ramp: Box }
  | { cmd: 'remove_ramp'; index: number }
  | { cmd: 'spawners'; spawners: NonNullable<FactoryWall['spawners']> };

export type ReplayableWall = FactorySimulation | ExactReplayRecorder;
export function commandWall(wall: ReplayableWall, c: ExternalCommand) {
  if ('command' in wall) wall.command(c);
  else applyExternalCommand(wall, c);
}

export function applyExternalCommand(sim: FactorySimulation, c: ExternalCommand) {
  switch (c.cmd) {
    case 'shutter':
      return sim.setShutter(c.cabinetId, c.portId, c.closed);
    case 'torque':
      sim.supplyTorque = c.supplyTorque;
      break;
    case 'drain':
      return sim.drainCabinetToRecoveryTray(c.cabinetId);
    case 'add_cabinet':
      return sim.addCabinet(c.cabinet);
    case 'replace_cabinet':
      return sim.replaceCabinet(c.cabinetId, c.blueprint);
    case 'move_cabinet':
      return sim.moveCabinet(c.cabinetId, c.x, c.y);
    case 'remove_cabinet':
      return sim.removeCabinet(c.cabinetId);
    case 'add_conveyor':
      sim.addConveyor(c.conveyor);
      break;
    case 'remove_conveyor':
      return sim.removeConveyor(c.index);
    case 'add_ramp':
      sim.addRamp(c.ramp);
      break;
    case 'remove_ramp':
      return sim.removeRamp(c.index);
    case 'spawners':
      return sim.setSpawners(c.spawners);
  }
}

/** Commands take effect at the current tick, before the next physics step.
 * Seeking includes all commands at the destination. Editing the past branches the log. */
export class ExactReplayRecorder {
  private checkpoints = new Map<number, FactorySimulation>();
  private commands = new Map<number, ExternalCommand[]>();
  private head = 0;
  private oldest = 0;
  private live: FactorySimulation;
  get simulation() {
    return this.live;
  }
  get oldestTick() {
    return this.oldest;
  }
  get latestTick() {
    return this.head;
  }
  constructor(
    wall: FactoryWall,
    readonly windowTicks = 1800,
  ) {
    if (!Number.isSafeInteger(windowTicks) || windowTicks < 1) throw new RangeError('Invalid replay window');
    this.live = new FactorySimulation(wall);
    this.checkpoints.set(0, new FactorySimulation(wall));
  }
  command(command: ExternalCommand) {
    const tick = this.live.currentTick;
    const c = structuredClone(command);
    applyExternalCommand(this.live, c);
    if (tick < this.head) {
      for (const t of this.commands.keys()) if (t > tick) this.commands.delete(t);
      for (const [t, sim] of this.checkpoints)
        if (t > tick) {
          sim.destroy();
          this.checkpoints.delete(t);
        }
      this.head = tick;
    }
    const group = this.commands.get(tick) ?? [];
    group.push(c);
    this.commands.set(tick, group);
  }
  private playCommands() {
    for (const c of this.commands.get(this.live.currentTick) ?? []) applyExternalCommand(this.live, c);
  }
  step(count = 1) {
    for (let i = 0; i < count; i++) {
      this.live.step();
      const tick = this.live.currentTick;
      if (tick <= this.head) {
        this.playCommands();
        continue;
      }
      this.head = tick;
      this.oldest = Math.max(this.oldest, tick - this.windowTicks);
      const interval = Math.min(300, this.windowTicks);
      if (tick % interval === 0) this.checkpoints.set(tick, this.live.fork());
      const floor = Math.floor(this.oldestTick / interval) * interval;
      if (tick % interval === this.windowTicks % interval) {
        for (const [t, sim] of this.checkpoints)
          if (t < floor) {
            sim.destroy();
            this.checkpoints.delete(t);
          }
        for (const t of this.commands.keys()) if (t < floor) this.commands.delete(t);
      }
    }
    return this.live;
  }
  seek(targetTick: number) {
    if (!Number.isSafeInteger(targetTick) || targetTick < this.oldestTick || targetTick > this.head)
      throw new RangeError('Outside replay window');
    const start = Math.max(...[...this.checkpoints.keys()].filter((t) => t <= targetTick));
    const restored = this.checkpoints.get(start)!.fork();
    this.live.destroy();
    this.live = restored;
    this.playCommands();
    return this.step(targetTick - start);
  }
  destroy() {
    this.live.destroy();
    for (const sim of this.checkpoints.values()) sim.destroy();
    this.checkpoints.clear();
    this.commands.clear();
  }
}
