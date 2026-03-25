/**
 * Mock Data Generator
 *
 * Produces realistic F1 telemetry when the OpenF1 API is unreachable.
 * Simulates 20 drivers with plausible traces that vary over time.
 */

import type {
  TelemetrySnapshot,
  DriverTelemetry,
  DriverInfo,
  LapData,
  PositionData,
  StintData,
  RaceControlMessage,
} from "./types";

// ── 2026 Grid — Chinese Grand Prix, Shanghai ────────────────────────
const GRID: DriverInfo[] = [
  { driver_number: 1,  broadcast_name: "M VERSTAPPEN", full_name: "Max Verstappen",     name_acronym: "VER", team_name: "Red Bull Racing",     team_colour: "3671C6" },
  { driver_number: 22, broadcast_name: "Y TSUNODA",    full_name: "Yuki Tsunoda",        name_acronym: "TSU", team_name: "Red Bull Racing",     team_colour: "3671C6" },
  { driver_number: 16, broadcast_name: "C LECLERC",    full_name: "Charles Leclerc",     name_acronym: "LEC", team_name: "Ferrari",             team_colour: "E8002D" },
  { driver_number: 44, broadcast_name: "L HAMILTON",   full_name: "Lewis Hamilton",      name_acronym: "HAM", team_name: "Ferrari",             team_colour: "E8002D" },
  { driver_number: 63, broadcast_name: "G RUSSELL",    full_name: "George Russell",      name_acronym: "RUS", team_name: "Mercedes",            team_colour: "27F4D2" },
  { driver_number: 12, broadcast_name: "A ANTONELLI",  full_name: "Andrea Kimi Antonelli", name_acronym: "ANT", team_name: "Mercedes",          team_colour: "27F4D2" },
  { driver_number: 4,  broadcast_name: "L NORRIS",     full_name: "Lando Norris",        name_acronym: "NOR", team_name: "McLaren",             team_colour: "FF8000" },
  { driver_number: 81, broadcast_name: "O PIASTRI",    full_name: "Oscar Piastri",       name_acronym: "PIA", team_name: "McLaren",             team_colour: "FF8000" },
  { driver_number: 14, broadcast_name: "F ALONSO",     full_name: "Fernando Alonso",     name_acronym: "ALO", team_name: "Aston Martin",        team_colour: "229971" },
  { driver_number: 18, broadcast_name: "L STROLL",     full_name: "Lance Stroll",        name_acronym: "STR", team_name: "Aston Martin",        team_colour: "229971" },
  { driver_number: 10, broadcast_name: "P GASLY",      full_name: "Pierre Gasly",        name_acronym: "GAS", team_name: "Alpine",              team_colour: "FF87BC" },
  { driver_number: 5,  broadcast_name: "J DOOHAN",     full_name: "Jack Doohan",         name_acronym: "DOO", team_name: "Alpine",              team_colour: "FF87BC" },
  { driver_number: 23, broadcast_name: "A ALBON",      full_name: "Alexander Albon",     name_acronym: "ALB", team_name: "Williams",            team_colour: "64C4FF" },
  { driver_number: 55, broadcast_name: "C SAINZ",      full_name: "Carlos Sainz",        name_acronym: "SAI", team_name: "Williams",            team_colour: "64C4FF" },
  { driver_number: 31, broadcast_name: "E OCON",       full_name: "Esteban Ocon",        name_acronym: "OCO", team_name: "Haas F1 Team",        team_colour: "B6BABD" },
  { driver_number: 87, broadcast_name: "O BEARMAN",    full_name: "Oliver Bearman",      name_acronym: "BEA", team_name: "Haas F1 Team",        team_colour: "B6BABD" },
  { driver_number: 30, broadcast_name: "L LAWSON",     full_name: "Liam Lawson",         name_acronym: "LAW", team_name: "Racing Bulls",        team_colour: "6692FF" },
  { driver_number: 6,  broadcast_name: "I HADJAR",     full_name: "Isack Hadjar",        name_acronym: "HAD", team_name: "Racing Bulls",        team_colour: "6692FF" },
  { driver_number: 27, broadcast_name: "N HULKENBERG", full_name: "Nico Hulkenberg",     name_acronym: "HUL", team_name: "Audi",                team_colour: "52E252" },
  { driver_number: 7,  broadcast_name: "G BORTOLETO",  full_name: "Gabriel Bortoleto",   name_acronym: "BOR", team_name: "Audi",                team_colour: "52E252" },
];

const COMPOUNDS = ["SOFT", "MEDIUM", "HARD"];
// Shanghai International Circuit — 56 laps
const TOTAL_RACE_LAPS = 56;

// ── Simulation state ────────────────────────────────────────────────
let tick = 0;
let lapNumber = 1;
const driverPhase = new Map<number, number>();
const driverBestLap = new Map<number, number>();
const driverBestSectors = new Map<number, [number, number, number]>();
const driverPitStops = new Map<number, number>();
const raceControlLog: RaceControlMessage[] = [];

// Pre-defined race control message templates
const RC_TEMPLATES: { message: string; flag?: RaceControlMessage["flag"]; minTick: number; chance: number }[] = [
  { message: "GREEN LIGHT — PIT LANE OPEN", flag: "GREEN", minTick: 2, chance: 0 },
  { message: "DRS ENABLED", flag: "GREEN", minTick: 10, chance: 0 },
  { message: "TRACK LIMITS — TURN 11 BEING MONITORED", minTick: 15, chance: 0.008 },
  { message: "WAVED BLUE FLAG FOR CAR {driver}", flag: "BLUE", minTick: 20, chance: 0.012 },
  { message: "BLACK AND WHITE FLAG — CAR {driver} TRACK LIMITS", flag: "BLACK_AND_WHITE", minTick: 25, chance: 0.006 },
  { message: "VIRTUAL SAFETY CAR DEPLOYED", flag: "VSC", minTick: 40, chance: 0.003 },
  { message: "VIRTUAL SAFETY CAR ENDING", flag: "GREEN", minTick: 50, chance: 0.003 },
  { message: "SAFETY CAR DEPLOYED", flag: "SC", minTick: 60, chance: 0.002 },
  { message: "SAFETY CAR IN THIS LAP", flag: "GREEN", minTick: 70, chance: 0.002 },
  { message: "CHEQUERED FLAG", flag: "CHEQUERED", minTick: 200, chance: 0 },
];

function rand(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

function simValue(base: number, amplitude: number, freq: number, phase: number): number {
  return Math.max(0, Math.min(100, base + amplitude * Math.sin(tick * freq + phase)));
}

// ── Public API ──────────────────────────────────────────────────────

export function getMockDrivers(): DriverInfo[] {
  return GRID;
}

export function getMockPositions(): PositionData[] {
  return GRID.map((d, i) => ({
    driver_number: d.driver_number,
    position: i + 1,
    date: new Date().toISOString(),
    session_key: 9999,
  }));
}

export function getMockStints(): StintData[] {
  const compoundIdx = Math.floor(tick / 50) % COMPOUNDS.length;
  return GRID.map((d) => ({
    driver_number: d.driver_number,
    compound: COMPOUNDS[compoundIdx],
    lap_start: Math.max(1, lapNumber - (tick % 50)),
    lap_end: lapNumber,
    tyre_age_at_start: 0,
    session_key: 9999,
  }));
}

export function getMockLaps(): LapData[] {
  if (tick % 15 === 0) lapNumber = Math.min(lapNumber + 1, TOTAL_RACE_LAPS);
  return GRID.map((d) => ({
    driver_number: d.driver_number,
    lap_number: lapNumber,
    lap_duration: 78 + rand(-3, 3),
    duration_sector_1: 25 + rand(-1, 1),
    duration_sector_2: 28 + rand(-1, 1),
    duration_sector_3: 25 + rand(-1, 1),
    is_pit_out_lap: false,
    date_start: new Date().toISOString(),
    session_key: 9999,
  }));
}

export function generateMockSnapshot(): TelemetrySnapshot {
  tick++;
  const drivers: Record<number, DriverTelemetry> = {};

  let globalFastestLap = { driver: "VER", time: Infinity };

  for (let i = 0; i < GRID.length; i++) {
    const d = GRID[i];
    if (!driverPhase.has(d.driver_number)) {
      driverPhase.set(d.driver_number, Math.random() * Math.PI * 2);
    }
    if (!driverPitStops.has(d.driver_number)) {
      driverPitStops.set(d.driver_number, 0);
    }
    const phase = driverPhase.get(d.driver_number)!;

    // Simulate a lap: alternating straights and corners
    const cornerFactor = Math.sin(tick * 0.15 + phase);
    const onStraight = cornerFactor > 0;

    const speed = onStraight
      ? 280 + rand(0, 60) + cornerFactor * 30
      : 80 + rand(0, 60) + (1 + cornerFactor) * 50;

    const throttle = onStraight
      ? simValue(90, 10, 0.05, phase)
      : simValue(20, 20, 0.3, phase);

    const brake = onStraight
      ? simValue(0, 5, 0.1, phase)
      : simValue(70, 30, 0.2, phase);

    const gear = onStraight ? Math.min(8, 5 + Math.floor(rand(0, 3))) : Math.max(1, Math.floor(rand(1, 5)));

    // Lap time + sectors
    const lastLapTime = 76 + i * 0.15 + rand(-1.5, 1.5);
    const s1 = 24.5 + rand(-0.5, 0.5);
    const s2 = 27.0 + rand(-0.5, 0.5);
    const s3 = lastLapTime - s1 - s2;

    // Track best lap
    const prevBest = driverBestLap.get(d.driver_number) ?? Infinity;
    if (lastLapTime < prevBest) {
      driverBestLap.set(d.driver_number, lastLapTime);
    }
    const bestLap = driverBestLap.get(d.driver_number)!;

    if (bestLap < globalFastestLap.time) {
      globalFastestLap = { driver: d.name_acronym, time: bestLap };
    }

    // Track personal best sectors
    const prevBestSectors = driverBestSectors.get(d.driver_number) ?? [Infinity, Infinity, Infinity];
    const newBestSectors: [number, number, number] = [
      Math.min(prevBestSectors[0], s1),
      Math.min(prevBestSectors[1], s2),
      Math.min(prevBestSectors[2], s3),
    ];
    driverBestSectors.set(d.driver_number, newBestSectors);

    // Pit stops (simulate one around lap 20, another around 40)
    const compoundIdx = Math.floor(tick / 50) % COMPOUNDS.length;
    if (compoundIdx > (driverPitStops.get(d.driver_number) ?? 0)) {
      driverPitStops.set(d.driver_number, compoundIdx);
    }

    // Tyre age
    const tyreAge = tick % 50;

    drivers[d.driver_number] = {
      driverNumber: d.driver_number,
      nameAcronym: d.name_acronym,
      fullName: d.full_name,
      broadcastName: d.broadcast_name,
      teamName: d.team_name,
      teamColour: `#${d.team_colour}`,
      speed: Math.round(speed),
      throttle: Math.round(throttle),
      brake: Math.round(brake),
      gear,
      rpm: Math.round(8000 + speed * 15 + rand(-500, 500)),
      drs: onStraight && Math.random() > 0.5 ? 1 : 0,
      position: i + 1,
      lastLapTime,
      bestLapTime: bestLap,
      sectorTimes: [s1, s2, s3],
      bestSectorTimes: driverBestSectors.get(d.driver_number) ?? [null, null, null],
      gap: i === 0 ? "Leader" : `+${(i * 1.2 + rand(-0.5, 0.5)).toFixed(3)}`,
      tyreCompound: COMPOUNDS[compoundIdx],
      tyreAge,
      pitStops: driverPitStops.get(d.driver_number) ?? 0,
      currentLap: lapNumber,
    };
  }

  // Compute overall best sectors across all drivers
  let obS1 = Infinity, obS2 = Infinity, obS3 = Infinity;
  for (const bs of driverBestSectors.values()) {
    if (bs[0] < obS1) obS1 = bs[0];
    if (bs[1] < obS2) obS2 = bs[1];
    if (bs[2] < obS3) obS3 = bs[2];
  }

  // Generate race control messages
  // Fire guaranteed messages at specific ticks
  if (tick === 2) {
    raceControlLog.push({ timestamp: new Date().toISOString(), message: "GREEN LIGHT — PIT LANE OPEN", flag: "GREEN" });
  }
  if (tick === 10) {
    raceControlLog.push({ timestamp: new Date().toISOString(), message: "DRS ENABLED", flag: "GREEN" });
  }
  // Random messages
  for (const tmpl of RC_TEMPLATES) {
    if (tick >= tmpl.minTick && tmpl.chance > 0 && Math.random() < tmpl.chance) {
      const randomDriver = GRID[Math.floor(Math.random() * GRID.length)];
      const msg = tmpl.message.replace("{driver}", `${randomDriver.driver_number} (${randomDriver.name_acronym})`);
      raceControlLog.push({
        timestamp: new Date().toISOString(),
        message: msg,
        flag: tmpl.flag,
        driverNumber: tmpl.message.includes("{driver}") ? randomDriver.driver_number : undefined,
      });
    }
  }
  // Keep only last 30 messages
  while (raceControlLog.length > 30) raceControlLog.shift();

  return {
    timestamp: new Date().toISOString(),
    drivers,
    currentLapGlobal: lapNumber,
    totalLaps: TOTAL_RACE_LAPS,
    fastestLap: globalFastestLap.time < Infinity ? globalFastestLap : undefined,
    overallBestSectors: obS1 < Infinity ? [obS1, obS2, obS3] as [number, number, number] : undefined,
    raceControlMessages: [...raceControlLog],
    weather: {
      trackTemp: Math.round(38 + Math.sin(tick * 0.02) * 5),
      airTemp: Math.round(24 + Math.sin(tick * 0.015) * 3),
      humidity: Math.round(57 + Math.sin(tick * 0.03) * 8),
      rainfall: 0,
      windSpeed: +(3.2 + Math.sin(tick * 0.04) * 1.5).toFixed(1),
      windDirection: ["N", "NE", "E", "SE", "S", "SW", "W", "NW"][Math.floor(tick / 30) % 8],
    },
  };
}
