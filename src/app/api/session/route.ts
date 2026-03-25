/**
 * GET /api/session
 *
 * Returns session metadata, store diagnostics, and persisted file list.
 */

import { NextResponse } from "next/server";
import { store } from "@/lib/store";
import { listDataFiles } from "@/lib/persistence";
import { isRunning, isMockMode } from "@/lib/ingestion";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({
    sessionKey: store.getSessionKey(),
    ingestionRunning: isRunning(),
    mockMode: isMockMode(),
    drivers: store.getAllDrivers().map((d) => ({
      number: d.driver_number,
      name: d.broadcast_name,
      acronym: d.name_acronym,
      team: d.team_name,
    })),
    storeStats: store.stats(),
    persistedFiles: listDataFiles(),
  });
}
