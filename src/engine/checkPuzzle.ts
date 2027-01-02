import type { PhysicsSimulation } from './simulation';
import type { createPuzzle } from './puzzle';

export async function checkPuzzle(Simulation: typeof PhysicsSimulation, { level, solution }: ReturnType<typeof createPuzzle>,
  signal: AbortSignal) {
  // Check in player order with the locked scenery first. Use the same step
  // and automatic reset window as Play, yielding periodically on long runs.
  async function wins(board: typeof solution) {
    const sim = new Simulation(board.parts, board.links, level.objectives, { detectFailure: true });
    try {
      let start = performance.now();
      for (let frame = 0; frame < level.autoResetAfter * 60; frame++) {
        signal.throwIfAborted();
        sim.step();
        if (sim.isWon()) return true;
        const failure = sim.getRunFailure();
        if (failure && sim.getElapsedSeconds() >= failure.at + 2) break;
        if (performance.now() - start > 12) {
          await new Promise(resolve => setTimeout(resolve, 0));
          start = performance.now();
        }
      }
      return false;
    } finally {
      sim.destroy();
    }
  }
  if (!await wins(solution)) throw new Error('The full machine misses a goal. Check the goals or adjust the sandbox build.');
  if (await wins(level)) throw new Error('The puzzle solves itself. Unlock another essential piece in Sandbox.');
}
