/**
 * Filesystem Persistence
 *
 * Periodically flushes in-memory telemetry snapshots to local JSON files
 * inside the /data directory. Each flush writes a timestamped file.
 */

import fs from "node:fs";
import path from "node:path";
import type { TelemetrySnapshot } from "./types";

const DATA_DIR = path.join(process.cwd(), "data");

function ensureDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

/**
 * Write an array of snapshots to a timestamped JSON file.
 * Called by the ingestion engine on a 60 s interval.
 */
export function flushToDisk(snapshots: TelemetrySnapshot[]): void {
  if (snapshots.length === 0) return;

  try {
    ensureDir();
    const ts = new Date().toISOString().replace(/[:.]/g, "-");
    const filePath = path.join(DATA_DIR, `telemetry-${ts}.json`);
    fs.writeFileSync(filePath, JSON.stringify(snapshots, null, 2), "utf-8");
    console.log(`[Persistence] Flushed ${snapshots.length} snapshots → ${filePath}`);
  } catch (err) {
    console.error("[Persistence] flush error:", err);
  }
}

/** List persisted files (for the session history API). */
export function listDataFiles(): string[] {
  ensureDir();
  return fs
    .readdirSync(DATA_DIR)
    .filter((f) => f.endsWith(".json"))
    .sort();
}

/** Read a persisted file back into memory. */
export function readDataFile(filename: string): TelemetrySnapshot[] {
  const filePath = path.join(DATA_DIR, filename);
  if (!fs.existsSync(filePath)) return [];
  const raw = fs.readFileSync(filePath, "utf-8");
  return JSON.parse(raw) as TelemetrySnapshot[];
}
