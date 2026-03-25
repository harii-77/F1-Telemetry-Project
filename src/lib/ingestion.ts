/**
 * Data Ingestion Engine
 *
 * Polls OpenF1 on an interval, normalises the data into TelemetrySnapshots,
 * and pushes them into the in-memory store. Keeps a high-water-mark
 * timestamp so each poll only fetches *new* data (incremental).
 *
 * Falls back to mock data automatically when the API is unreachable
 * (e.g. corporate proxy, no internet).
 */

import { store } from "./store";
import {
  fetchLatestSession,
  fetchDrivers,
  fetchCarData,
  fetchLaps,
  fetchPositions,
  fetchStints,
} from "./openf1";
import {
  generateMockSnapshot,
  getMockDrivers,
  getMockLaps,
  getMockPositions,
  getMockStints,
} from "./mock-data";
import type { CarData, TelemetrySnapshot, DriverTelemetry, SessionInfo } from "./types";
import { flushToDisk } from "./persistence";

// ── Tunables ────────────────────────────────────────────────────────
const POLL_INTERVAL_MS = 4_000;   // 4 s between API calls
const MOCK_INTERVAL_MS = 2_000;   // 2 s in mock mode
const FLUSH_INTERVAL_MS = 60_000; // flush to disk every 60 s
const API_FAIL_THRESHOLD = 2;     // switch to mock after N consecutive failures (fast fallback)

let running = false;
let useMock = false;
let consecutiveFailures = 0;
let pollTimer: ReturnType<typeof setInterval> | null = null;
let flushTimer: ReturnType<typeof setInterval> | null = null;
let highWaterMark: string | null = null; // ISO timestamp cursor

// ── Helpers ─────────────────────────────────────────────────────────

/** Group raw CarData rows into a single TelemetrySnapshot. */
function buildSnapshot(rows: CarData[]): TelemetrySnapshot | null {
  if (rows.length === 0) return null;

  const drivers: Record<number, DriverTelemetry> = {};

  // Take the LAST reading per driver (most recent)
  const latest = new Map<number, CarData>();
  for (const r of rows) {
    latest.set(r.driver_number, r);
  }

  for (const [num, r] of latest) {
    const info = store.getDriverInfo(num);
    const pos = store.getPosition(num) ?? 0;
    const stint = store.getStint(num);
    const laps = store.getDriverLaps(num);
    const lastLap = laps.at(-1);

    // Compute best lap from history
    const lapTimes = laps.filter(l => l.lap_duration != null).map(l => l.lap_duration!);
    const bestLap = lapTimes.length > 0 ? Math.min(...lapTimes) : null;

    // Tyre age = current lap - stint start lap
    const tyreAge = stint ? (lastLap?.lap_number ?? 0) - stint.lap_start : 0;

    drivers[num] = {
      driverNumber: num,
      nameAcronym: info?.name_acronym ?? `#${num}`,
      fullName: info?.full_name ?? `Driver ${num}`,
      broadcastName: info?.broadcast_name ?? `#${num}`,
      teamName: info?.team_name ?? "Unknown",
      teamColour: info?.team_colour ? `#${info.team_colour}` : "#ffffff",
      speed: r.speed ?? 0,
      throttle: r.throttle ?? 0,
      brake: r.brake ?? 0,
      gear: r.gear ?? 0,
      rpm: r.rpm ?? 0,
      drs: r.drs ?? 0,
      position: pos,
      lastLapTime: lastLap?.lap_duration ?? null,
      bestLapTime: bestLap,
      sectorTimes: [
        lastLap?.duration_sector_1 ?? null,
        lastLap?.duration_sector_2 ?? null,
        lastLap?.duration_sector_3 ?? null,
      ],
      bestSectorTimes: [null, null, null], // TODO: track across laps for live data
      gap: pos === 1 ? "Leader" : "",
      tyreCompound: stint?.compound ?? "UNKNOWN",
      tyreAge: Math.max(0, tyreAge),
      pitStops: 0, // Would need stint history to count accurately
      currentLap: lastLap?.lap_number ?? 0,
    };
  }

  return {
    timestamp: new Date().toISOString(),
    drivers,
  };
}

// ── Mock mode poll ──────────────────────────────────────────────────

function pollMock(): void {
  // Always overwrite session info + drivers when entering mock mode
  // (live API may have set stale info before mock kicked in)
  if (store.getSessionKey() !== 9999) {
    store.setDrivers(getMockDrivers());
    store.setSessionKey(9999);
    store.setSessionInfo({
      session_key: 9999,
      session_name: "Race",
      session_type: "Race",
      meeting_key: 0,
      date_start: new Date().toISOString(),
      date_end: new Date().toISOString(),
      circuit_short_name: "Shanghai",
      country_name: "China",
      year: 2026,
    });
    console.log("[Ingestion] Mock mode – seeded 20 drivers (Chinese GP 2026).");
  }

  store.pushPositions(getMockPositions());
  store.pushStints(getMockStints());
  store.pushLaps(getMockLaps());

  const snapshot = generateMockSnapshot();
  store.pushSnapshot(snapshot);
  broadcastSSE(snapshot);
}

// ── Live API poll ───────────────────────────────────────────────────

async function pollLive(): Promise<void> {
  try {
    let sessionKey = store.getSessionKey();

    // Bootstrap: discover the latest race session
    if (!sessionKey) {
      const session = await fetchLatestSession();
      if (!session) {
        throw new Error("No active session found");
      }
      sessionKey = session.session_key;
      store.setSessionKey(sessionKey);
      store.setSessionInfo(session);
      console.log(`[Ingestion] Locked onto session ${sessionKey} – ${session.circuit_short_name}`);

      // One-time: fetch driver list
      const drivers = await fetchDrivers(sessionKey);
      store.setDrivers(drivers);
    }

    // Fetch incremental data in parallel
    const [carData, laps, positions, stints] = await Promise.all([
      fetchCarData(sessionKey, highWaterMark ?? undefined),
      fetchLaps(sessionKey, highWaterMark ?? undefined),
      fetchPositions(sessionKey),
      fetchStints(sessionKey),
    ]);

    // Update high-water mark
    if (carData.length > 0) {
      highWaterMark = carData.at(-1)!.date;
    }

    // Push into store
    store.pushPositions(positions);
    store.pushStints(stints);
    store.pushLaps(laps);

    const snapshot = buildSnapshot(carData);
    if (snapshot) {
      store.pushSnapshot(snapshot);
      broadcastSSE(snapshot);
      consecutiveFailures = 0; // Real data received
    } else {
      // API reachable but returned no telemetry (404 / empty session)
      consecutiveFailures++;
      console.log(`[Ingestion] Empty data (${consecutiveFailures}/${API_FAIL_THRESHOLD})`);
      if (consecutiveFailures >= API_FAIL_THRESHOLD && !useMock) {
        console.log("[Ingestion] Switching to MOCK mode (no live telemetry available).");
        useMock = true;
        if (pollTimer) clearInterval(pollTimer);
        pollTimer = setInterval(pollMock, MOCK_INTERVAL_MS);
        pollMock();
      }
    }
  } catch (err) {
    consecutiveFailures++;
    console.error(`[Ingestion] API error (${consecutiveFailures}/${API_FAIL_THRESHOLD}):`, (err as Error).message);

    if (consecutiveFailures >= API_FAIL_THRESHOLD && !useMock) {
      console.log("[Ingestion] Switching to MOCK mode (API unreachable).");
      useMock = true;
      // Restart the timer with faster mock interval
      if (pollTimer) clearInterval(pollTimer);
      pollTimer = setInterval(pollMock, MOCK_INTERVAL_MS);
      pollMock(); // immediate first mock tick
    }
  }
}

// ── SSE broadcaster ─────────────────────────────────────────────────
type SSEClient = (snapshot: TelemetrySnapshot) => void;
const sseClients = new Set<SSEClient>();

export function subscribeSSE(cb: SSEClient): () => void {
  sseClients.add(cb);
  return () => sseClients.delete(cb);
}

function broadcastSSE(snapshot: TelemetrySnapshot): void {
  // Attach session info to every broadcast so clients always have it
  const enriched = { ...snapshot, session: store.getSessionInfo() ?? undefined };
  for (const cb of sseClients) {
    try { cb(enriched); } catch { /* client gone */ }
  }
}

// ── Start / Stop ────────────────────────────────────────────────────

export function startIngestion(): void {
  if (running) return;
  running = true;
  console.log("[Ingestion] Starting poll loop…");
  pollLive(); // immediate first tick (tries live API)
  pollTimer = setInterval(pollLive, POLL_INTERVAL_MS);
  flushTimer = setInterval(() => flushToDisk(store.drainSnapshots()), FLUSH_INTERVAL_MS);
}

export function stopIngestion(): void {
  running = false;
  if (pollTimer) clearInterval(pollTimer);
  if (flushTimer) clearInterval(flushTimer);
  console.log("[Ingestion] Stopped.");
}

export function isRunning(): boolean {
  return running;
}

export function isMockMode(): boolean {
  return useMock;
}
