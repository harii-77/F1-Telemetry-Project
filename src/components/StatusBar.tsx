"use client";

import type { TelemetrySnapshot } from "@/lib/types";

interface Props {
  connected: boolean;
  snapshotCount: number;
  snapshot: TelemetrySnapshot | null;
}

const SESSION_TYPE_COLOURS: Record<string, string> = {
  Race: "bg-[#e8837c] text-white",
  Qualifying: "bg-[#e8d06c] text-[#5a4e1a]",
  Practice: "bg-[#7ca5e8] text-white",
  Sprint: "bg-[#d899be] text-white",
  "Sprint Qualifying": "bg-[#d899be] text-white",
};

function formatLapTime(seconds: number | null | undefined): string {
  if (seconds == null) return "—:——.———";
  const mins = Math.floor(seconds / 60);
  const secs = (seconds % 60).toFixed(3);
  return `${mins}:${secs.padStart(6, "0")}`;
}

export default function StatusBar({ connected, snapshotCount, snapshot }: Props) {
  const session = snapshot?.session;
  const sessionLabel = session?.session_name ?? "—";
  const circuit = session?.circuit_short_name ?? "";
  const country = session?.country_name ?? "";
  const year = session?.year ?? "";
  const badgeColour = SESSION_TYPE_COLOURS[session?.session_type ?? ""] ?? "bg-[#c4cdd8] text-[#4a5568]";

  const currentLap = snapshot?.currentLapGlobal ?? 0;
  const totalLaps = snapshot?.totalLaps ?? 0;
  const fastestLap = snapshot?.fastestLap;

  return (
    <header className="clay-card mx-5 mt-5 px-6 py-4">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
        {/* Circuit name + session type */}
        <div className="flex items-center gap-3">
          <div>
            <h1 className="text-xl font-extrabold uppercase tracking-tight text-[#4a5568]">
              {circuit || "F1 TELEMETRY"}
            </h1>
            {totalLaps > 0 && (
              <span className="text-sm font-bold text-[#718096]">
                Lap {currentLap}/{totalLaps}
              </span>
            )}
          </div>
          <span className={`clay-badge px-3 py-1.5 text-[10px] ${badgeColour}`}>
            {sessionLabel}
          </span>
        </div>

        {/* Fastest lap */}
        {fastestLap && (
          <div className="clay-inset flex items-center gap-2 px-4 py-2">
            <span className="text-[9px] font-bold uppercase text-[#a0aec0]">
              Fastest
            </span>
            <span className="font-mono text-sm font-extrabold text-[#6ec5bd]">
              {formatLapTime(fastestLap.time)}
            </span>
            <span className="text-xs font-bold text-[#4a5568]">
              {fastestLap.driver}
            </span>
          </div>
        )}

        {/* Country + year */}
        {country && (
          <span className="text-[10px] font-semibold uppercase tracking-wider text-[#a0aec0]">
            {country} {year}
          </span>
        )}

        {/* Right: connection */}
        <div className="ml-auto flex items-center gap-4 text-[10px] font-semibold uppercase tracking-wider text-[#a0aec0]">
          <span>Snapshots: {snapshotCount}</span>
          <span className="clay-badge flex items-center gap-1.5 px-3 py-1">
            <span
              className={`inline-block h-2.5 w-2.5 rounded-full ${
                connected ? "bg-[#8bc98e]" : "bg-[#e8837c]"
              }`}
            />
            {connected ? "Connected" : "Reconnecting..."}
          </span>
        </div>
      </div>
    </header>
  );
}
