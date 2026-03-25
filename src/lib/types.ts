// ── OpenF1 API response shapes ──────────────────────────────────────
export interface CarData {
  driver_number: number;
  date: string;
  speed: number;
  throttle: number;
  brake: number;
  gear: number;
  rpm: number;
  drs: number;
  session_key: number;
}

export interface LapData {
  driver_number: number;
  lap_number: number;
  lap_duration: number | null;
  duration_sector_1: number | null;
  duration_sector_2: number | null;
  duration_sector_3: number | null;
  is_pit_out_lap: boolean;
  date_start: string;
  session_key: number;
}

export interface DriverInfo {
  driver_number: number;
  broadcast_name: string;
  full_name: string;
  name_acronym: string;
  team_name: string;
  team_colour: string;
}

export interface PositionData {
  driver_number: number;
  position: number;
  date: string;
  session_key: number;
}

export interface StintData {
  driver_number: number;
  compound: string;
  lap_start: number;
  lap_end: number;
  tyre_age_at_start: number;
  session_key: number;
}

export interface SessionInfo {
  session_key: number;
  session_name: string;
  session_type: string;
  meeting_key: number;
  date_start: string;
  date_end: string;
  circuit_short_name: string;
  country_name: string;
  year: number;
}

// ── Internal telemetry snapshot pushed to the frontend ───────────────
export interface TelemetrySnapshot {
  timestamp: string;
  drivers: Record<number, DriverTelemetry>;
  session?: SessionInfo;
  /** Current race/session lap (global) */
  currentLapGlobal?: number;
  /** Total laps in session (race only, 0 for practice/quali) */
  totalLaps?: number;
  /** Fastest lap across all drivers this session */
  fastestLap?: { driver: string; time: number };
  /** Overall best sector times across all drivers [s1, s2, s3] */
  overallBestSectors?: [number, number, number];
  /** Race control messages */
  raceControlMessages?: RaceControlMessage[];
  /** Weather / environmental data */
  weather?: WeatherData;
}

export interface WeatherData {
  trackTemp: number;      // °C
  airTemp: number;        // °C
  humidity: number;       // 0-100 %
  rainfall: number;       // 0 = dry, 1 = light, 2 = heavy
  windSpeed: number;      // m/s
  windDirection: string;  // e.g. "NE", "SW"
}

export interface RaceControlMessage {
  timestamp: string;
  message: string;
  flag?: "GREEN" | "YELLOW" | "RED" | "BLUE" | "CHEQUERED" | "BLACK_AND_WHITE" | "VSC" | "SC";
  driverNumber?: number;
}

export interface DriverTelemetry {
  driverNumber: number;
  nameAcronym: string;
  fullName: string;
  broadcastName: string;
  teamName: string;
  teamColour: string;
  speed: number;
  throttle: number;
  brake: number;
  gear: number;
  rpm: number;
  drs: number;
  position: number;
  lastLapTime: number | null;
  bestLapTime: number | null;
  /** Sector times for last lap [s1, s2, s3] */
  sectorTimes: [number | null, number | null, number | null];
  /** Personal best sector times [s1, s2, s3] */
  bestSectorTimes: [number | null, number | null, number | null];
  gap: string;
  tyreCompound: string;
  /** How many laps old the current tyre set is */
  tyreAge: number;
  /** Number of pit stops so far */
  pitStops: number;
  currentLap: number;
}

// ── SSE event types ─────────────────────────────────────────────────
export type SSEEventType = "telemetry" | "positions" | "laps" | "heartbeat";

export interface SSEMessage {
  type: SSEEventType;
  data: TelemetrySnapshot | PositionData[] | LapData[];
  timestamp: string;
}

// Driver constants for Head-to-Head default
export const LECLERC_NUMBER = 16;
export const VERSTAPPEN_NUMBER = 1;
