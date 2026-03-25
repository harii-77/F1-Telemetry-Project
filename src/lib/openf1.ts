/**
 * OpenF1 API Fetcher
 *
 * Pulls car_data, laps, positions, stints, drivers, and sessions
 * from api.openf1.org. All calls are simple GETs with query-string filters.
 *
 * Rate-limit: the public API is unauthenticated; we self-throttle with
 * POLL_INTERVAL_MS between batch fetches.
 */

import type {
  CarData,
  LapData,
  PositionData,
  StintData,
  DriverInfo,
  SessionInfo,
} from "./types";

const BASE = "https://api.openf1.org/v1";

// Tolerate corporate proxy / self-signed certs (set at process level)
if (typeof process !== "undefined") {
  process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0";
}

async function fetchJSON<T>(path: string, params: Record<string, string | number> = {}): Promise<T[]> {
  const url = new URL(`${BASE}${path}`);
  for (const [k, v] of Object.entries(params)) {
    url.searchParams.set(k, String(v));
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5_000); // 5s timeout

  let res: Response;
  try {
    res = await fetch(url.toString(), {
      headers: { Accept: "application/json" },
      next: { revalidate: 0 },
      signal: controller.signal,
    });
  } catch (err) {
    clearTimeout(timer);
    if ((err as Error).name === "AbortError") {
      console.error(`[OpenF1] Timeout – ${url}`);
    } else {
      console.error(`[OpenF1] Network error – ${url}: ${(err as Error).message}`);
    }
    return [];
  }
  clearTimeout(timer);

  if (!res.ok) {
    console.error(`[OpenF1] ${res.status} ${res.statusText} – ${url}`);
    return [];
  }

  return res.json() as Promise<T[]>;
}

// ── Public API ────────────────────────────────────────────────────

/** Get the most recent (or a specific) session. */
export async function fetchLatestSession(): Promise<SessionInfo | null> {
  const sessions = await fetchJSON<SessionInfo>("/sessions", {
    session_type: "Race",
  });
  return sessions.at(-1) ?? null;
}

export async function fetchSession(sessionKey: number): Promise<SessionInfo | null> {
  const sessions = await fetchJSON<SessionInfo>("/sessions", {
    session_key: sessionKey,
  });
  return sessions[0] ?? null;
}

/** Fetch driver list for a session. */
export async function fetchDrivers(sessionKey: number): Promise<DriverInfo[]> {
  return fetchJSON<DriverInfo>("/drivers", { session_key: sessionKey });
}

/**
 * Fetch car telemetry for a session.
 * `dateGte` is an ISO string – only return data newer than this timestamp
 * to avoid pulling the entire session on every poll.
 */
export async function fetchCarData(
  sessionKey: number,
  dateGte?: string
): Promise<CarData[]> {
  const params: Record<string, string | number> = { session_key: sessionKey };
  if (dateGte) params["date>"] = dateGte;
  return fetchJSON<CarData>("/car_data", params);
}

/** Fetch laps (optionally only newer ones). */
export async function fetchLaps(
  sessionKey: number,
  dateGte?: string
): Promise<LapData[]> {
  const params: Record<string, string | number> = { session_key: sessionKey };
  if (dateGte) params["date_start>"] = dateGte;
  return fetchJSON<LapData>("/laps", params);
}

/** Fetch latest positions. */
export async function fetchPositions(sessionKey: number): Promise<PositionData[]> {
  return fetchJSON<PositionData>("/position", { session_key: sessionKey });
}

/** Fetch stint / tyre data. */
export async function fetchStints(sessionKey: number): Promise<StintData[]> {
  return fetchJSON<StintData>("/stints", { session_key: sessionKey });
}
