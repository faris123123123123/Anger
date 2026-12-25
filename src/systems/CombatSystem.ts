export type AttackPhase = 'IDLE' | 'STARTUP' | 'ACTIVE' | 'RECOVERY';

export interface TimedAttack {
  startup: number;
  active: number;
  recovery: number;
}

export interface AttackRuntime {
  phase: AttackPhase;
  remaining: number;
  definition?: TimedAttack;
  hitRegistered: boolean;
}

export class CombatSystem {
  start(runtime: AttackRuntime, definition: TimedAttack): void {
    runtime.definition = definition;
    runtime.phase = 'STARTUP';
    runtime.remaining = definition.startup;
    runtime.hitRegistered = false;
  }

  advance(runtime: AttackRuntime, delta: number): void {
    if (runtime.phase === 'IDLE' || !runtime.definition) return;
    runtime.remaining -= delta;
    if (runtime.remaining > 0) return;

    if (runtime.phase === 'STARTUP') {
      runtime.phase = 'ACTIVE';
      runtime.remaining = runtime.definition.active;
      runtime.hitRegistered = false;
    } else if (runtime.phase === 'ACTIVE') {
      runtime.phase = 'RECOVERY';
      runtime.remaining = runtime.definition.recovery;
    } else {
      runtime.phase = 'IDLE';
      runtime.definition = undefined;
      runtime.remaining = 0;
    }
  }

  canReach(attackerX: number, facing: number, targetX: number, range: number): boolean {
    const gap = (targetX - attackerX) * facing;
    return gap >= -10 && gap <= range;
  }
}
