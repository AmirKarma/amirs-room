export type SpatialVisitState<Snapshot, Detail> =
  | { phase: 'idle' }
  | { phase: 'approaching' | 'active' | 'nested'; origin: Snapshot; detail?: Detail }
  | { phase: 'returning'; origin: Snapshot };

export type SpatialVisitMove<Snapshot, Detail> =
  | { destination: 'visit'; detail?: Detail }
  | { destination: 'room'; origin: Snapshot };

/** The visit owns one origin. The caller owns the single camera transition. */
export class SpatialVisit<Snapshot, Detail> {
  private current: SpatialVisitState<Snapshot, Detail> = { phase: 'idle' };

  get state(): SpatialVisitState<Snapshot, Detail> { return this.current; }
  get engaged(): boolean { return this.current.phase !== 'idle'; }

  open(detail: Detail | undefined, snapshot: () => Snapshot): SpatialVisitMove<Snapshot, Detail> | undefined {
    const current = this.current;
    if (current.phase !== 'idle' && current.phase !== 'returning' && current.detail === detail) return;
    this.current = { phase: 'approaching', origin: current.phase === 'idle' ? snapshot() : current.origin, detail };
    return { destination: 'visit', detail };
  }

  back(toRoom = false): SpatialVisitMove<Snapshot, Detail> | undefined {
    const current = this.current;
    if (current.phase === 'idle' || current.phase === 'returning') return;
    if (current.detail !== undefined && !toRoom) {
      this.current = { phase: 'approaching', origin: current.origin };
      return { destination: 'visit' };
    }
    this.current = { phase: 'returning', origin: current.origin };
    return { destination: 'room', origin: current.origin };
  }

  arrive(): { destination: 'visit' } | { destination: 'room'; origin: Snapshot } | undefined {
    const current = this.current;
    if (current.phase === 'approaching') {
      this.current = { ...current, phase: current.detail === undefined ? 'active' : 'nested' };
      return { destination: 'visit' };
    }
    if (current.phase === 'returning') {
      this.current = { phase: 'idle' };
      return { destination: 'room', origin: current.origin };
    }
  }

  reset(): Snapshot | undefined {
    const current = this.current;
    this.current = { phase: 'idle' };
    return current.phase === 'idle' ? undefined : current.origin;
  }
}
