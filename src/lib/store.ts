/**
 * In-Memory Telemetry Store
 *
 * Singleton that holds a rolling window of telemetry data.
 * Caps itself at MAX_SNAPSHOTS to prevent RAM overflow.
 * Each snapshot is ~2 KB for 20 drivers → 5 000 snapshots ≈ 10 MB ceiling.
 */

import type {
  TelemetrySnapshot,
  DriverTelemetry,
  LapData,
  PositionData,
  StintData,
  DriverInfo,
  SessionInfo,
} from "./types";

// ── Tunables ────────────────────────────────────────────────────────
const MAX_SNAPSHOTS = 5_000; // rolling window size
const MAX_LAPS_PER_DRIVER = 10; // keep last N laps per driver

class TelemetryStore {
  // ── Time-series ring buffer ─────────────────────────────────────
  private snapshots: TelemetrySnapshot[] = [];

  // ── Per-driver latest state ─────────────────────────────────────
  private latestByDriver = new Map<number, DriverTelemetry>();
  private lapsByDriver = new Map<number, LapData[]>();
  private positionsByDriver = new Map<number, number>();
  private stintsByDriver = new Map<number, StintData>();
  private drivers = new Map<number, DriverInfo>();

  // ── Current session ─────────────────────────────────────────────
  private sessionKey: number | null = null;
  private sessionInfo: SessionInfo | null = null;

  // ── Snapshot ingestion ──────────────────────────────────────────
  pushSnapshot(snapshot: TelemetrySnapshot): void {
    this.snapshots.push(snapshot);
    // Evict oldest if we exceed the cap (keeps memory bounded)
    if (this.snapshots.length > MAX_SNAPSHOTS) {
      this.snapshots.splice(0, this.snapshots.length - MAX_SNAPSHOTS);
    }
    // Update per-driver latest
    for (const [numStr, tel] of Object.entries(snapshot.drivers)) {
      this.latestByDriver.set(Number(numStr), tel);
    }
  }

  // ── Lap ingestion ───────────────────────────────────────────────
  pushLaps(laps: LapData[]): void {
    for (const lap of laps) {
      const existing = this.lapsByDriver.get(lap.driver_number) ?? [];
      // Deduplicate by lap_number
      if (!existing.some((l) => l.lap_number === lap.lap_number)) {
        existing.push(lap);
      }
      // Trim to rolling window
      if (existing.length > MAX_LAPS_PER_DRIVER) {
        existing.splice(0, existing.length - MAX_LAPS_PER_DRIVER);
      }
      this.lapsByDriver.set(lap.driver_number, existing);
    }
  }

  // ── Position ingestion ──────────────────────────────────────────
  pushPositions(positions: PositionData[]): void {
    for (const pos of positions) {
      this.positionsByDriver.set(pos.driver_number, pos.position);
    }
  }

  // ── Stint / tyre ingestion ──────────────────────────────────────
  pushStints(stints: StintData[]): void {
    for (const stint of stints) {
      this.stintsByDriver.set(stint.driver_number, stint);
    }
  }

  // ── Driver metadata ─────────────────────────────────────────────
  setDrivers(list: DriverInfo[]): void {
    for (const d of list) {
      this.drivers.set(d.driver_number, d);
    }
  }

  // ── Session ─────────────────────────────────────────────────────
  setSessionKey(key: number): void {
    this.sessionKey = key;
  }

  getSessionKey(): number | null {
    return this.sessionKey;
  }

  setSessionInfo(info: SessionInfo): void {
    this.sessionInfo = info;
  }

  getSessionInfo(): SessionInfo | null {
    return this.sessionInfo;
  }

  // ── Reads ───────────────────────────────────────────────────────
  getLatestSnapshot(): TelemetrySnapshot | null {
    return this.snapshots.at(-1) ?? null;
  }

  /** Return the last `n` snapshots (most recent last). */
  getRecentSnapshots(n = 200): TelemetrySnapshot[] {
    return this.snapshots.slice(-n);
  }

  getDriverTelemetry(driverNumber: number): DriverTelemetry | undefined {
    return this.latestByDriver.get(driverNumber);
  }

  getDriverLaps(driverNumber: number): LapData[] {
    return this.lapsByDriver.get(driverNumber) ?? [];
  }

  getPosition(driverNumber: number): number | undefined {
    return this.positionsByDriver.get(driverNumber);
  }

  getStint(driverNumber: number): StintData | undefined {
    return this.stintsByDriver.get(driverNumber);
  }

  getDriverInfo(driverNumber: number): DriverInfo | undefined {
    return this.drivers.get(driverNumber);
  }

  getAllDrivers(): DriverInfo[] {
    return [...this.drivers.values()];
  }

  /** Full ordered leaderboard built from in-memory state. */
  getLeaderboard(): DriverTelemetry[] {
    return [...this.latestByDriver.values()].sort(
      (a, b) => a.position - b.position
    );
  }

  /** Snapshots for a given driver pair (for head-to-head charts). */
  getDriverPairHistory(
    d1: number,
    d2: number,
    n = 200
  ): { timestamp: string; d1: DriverTelemetry | null; d2: DriverTelemetry | null }[] {
    return this.getRecentSnapshots(n).map((s) => ({
      timestamp: s.timestamp,
      d1: s.drivers[d1] ?? null,
      d2: s.drivers[d2] ?? null,
    }));
  }

  // ── Diagnostics ─────────────────────────────────────────────────
  stats() {
    return {
      snapshotCount: this.snapshots.length,
      driverCount: this.drivers.size,
      estimatedMemoryMB: (
        (this.snapshots.length * 2) / 1024
      ).toFixed(1),
    };
  }

  // ── Drain for persistence ───────────────────────────────────────
  drainSnapshots(): TelemetrySnapshot[] {
    const copy = [...this.snapshots];
    return copy;
  }
}

// ── Singleton ─────────────────────────────────────────────────────
// `globalThis` ensures a single instance across hot-reloads in dev.
const globalStore = globalThis as unknown as { __telemetryStore?: TelemetryStore };
export const store = globalStore.__telemetryStore ??= new TelemetryStore();
