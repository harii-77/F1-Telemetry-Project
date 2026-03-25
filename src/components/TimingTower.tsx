"use client";

import type { TelemetrySnapshot, DriverTelemetry } from "@/lib/types";

interface Props {
  snapshot: TelemetrySnapshot | null;
}

const COMPOUND_BG: Record<string, string> = {
  SOFT: "bg-[#e8837c]",
  MEDIUM: "bg-[#e8d06c]",
  HARD: "bg-[#c4cdd8]",
  INTERMEDIATE: "bg-[#6ec5bd]",
  WET: "bg-[#7ca5e8]",
  UNKNOWN: "bg-[#c4cdd8]",
};

function formatLapTime(seconds: number | null): string {
  if (seconds === null) return "—";
  const mins = Math.floor(seconds / 60);
  const secs = (seconds % 60).toFixed(3);
  return mins > 0 ? `${mins}:${secs.padStart(6, "0")}` : `${secs}`;
}

function formatSector(seconds: number | null): string {
  if (seconds === null) return "—";
  return seconds.toFixed(3);
}

/** Soften a hex team colour to a pastel version */
function softenColour(hex: string): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  const sr = Math.round(r + (255 - r) * 0.35);
  const sg = Math.round(g + (255 - g) * 0.35);
  const sb = Math.round(b + (255 - b) * 0.35);
  return `#${sr.toString(16).padStart(2, "0")}${sg.toString(16).padStart(2, "0")}${sb.toString(16).padStart(2, "0")}`;
}

/**
 * Determine sector color:
 * - Purple (#a98ce8): overall best across all drivers
 * - Green (#8bc98e): personal best for this driver
 * - Yellow (#e8d06c): not a personal best
 */
function sectorColour(
  value: number | null,
  personalBest: number | null,
  overallBest: number | undefined
): string {
  if (value === null) return "text-[#c4cdd8]";
  if (overallBest !== undefined && Math.abs(value - overallBest) < 0.001) return "text-[#a98ce8]"; // purple = overall best
  if (personalBest !== null && Math.abs(value - personalBest) < 0.001) return "text-[#8bc98e]"; // green = personal best
  return "text-[#e8d06c]"; // yellow = normal
}

function TyrePill({ compound, age }: { compound: string; age: number }) {
  const maxLife = compound === "SOFT" ? 20 : compound === "MEDIUM" ? 30 : 40;
  const pct = Math.min(100, (age / maxLife) * 100);
  const barColour =
    pct > 75 ? "bg-[#e8837c]" : pct > 50 ? "bg-[#e8d06c]" : "bg-[#8bc98e]";

  return (
    <div className="flex items-center gap-1.5">
      <span
        className={`inline-flex h-5 w-5 items-center justify-center rounded-full text-[8px] font-extrabold text-white ${
          COMPOUND_BG[compound] ?? COMPOUND_BG.UNKNOWN
        }`}
        style={{
          boxShadow:
            "2px 2px 4px rgba(163,177,198,0.5), -1px -1px 3px rgba(255,255,255,0.4), inset 1px 1px 2px rgba(255,255,255,0.4)",
        }}
      >
        {compound?.charAt(0) ?? "?"}
      </span>
      <div
        className="h-2 w-10 bg-[#d5dce5]"
        style={{ borderRadius: 6, boxShadow: "inset 1px 1px 3px rgba(163,177,198,0.5)" }}
      >
        <div
          className={`h-full ${barColour}`}
          style={{ width: `${100 - pct}%`, borderRadius: 6 }}
        />
      </div>
      <span className="text-[9px] font-semibold text-[#a0aec0]">{age}L</span>
    </div>
  );
}

/** DRS indicator — inflated clay pill */
function DrsIndicator({ active }: { active: boolean }) {
  return (
    <span
      className={`inline-flex h-5 w-9 items-center justify-center rounded-lg text-[8px] font-extrabold ${
        active
          ? "bg-[#8bc98e] text-white"
          : "bg-[#d5dce5] text-[#b0b8c4]"
      }`}
      style={{
        boxShadow: active
          ? "2px 2px 4px rgba(163,177,198,0.5), -1px -1px 3px rgba(255,255,255,0.4), inset 1px 1px 2px rgba(255,255,255,0.3)"
          : "inset 1px 1px 3px rgba(163,177,198,0.4)",
      }}
    >
      DRS
    </span>
  );
}

export default function TimingTower({ snapshot }: Props) {
  if (!snapshot) {
    return (
      <div className="clay-card p-6">
        <h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-[#a0aec0]">
          Live Timing
        </h2>
        <p className="text-sm font-medium text-[#c4cdd8]">Waiting for data...</p>
      </div>
    );
  }

  const drivers: DriverTelemetry[] = Object.values(snapshot.drivers).sort(
    (a, b) => a.position - b.position
  );

  const allBests = drivers.map((d) => d.bestLapTime).filter((t): t is number => t !== null);
  const overallBest = allBests.length > 0 ? Math.min(...allBests) : null;
  const obs = snapshot.overallBestSectors; // [s1, s2, s3] or undefined

  return (
    <div className="clay-card overflow-hidden p-0" style={{ maxHeight: "55vh", display: "flex", flexDirection: "column" }}>
      {/* Header — stays fixed */}
      <div className="flex-shrink-0 px-5 py-3">
        <h2 className="text-xs font-bold uppercase tracking-wider text-[#a0aec0]">
          Live Timing
        </h2>
      </div>

      {/* Scrollable table area */}
      <div className="flex-1 overflow-auto">
        <table className="w-full border-collapse text-xs" style={{ minWidth: 820 }}>
          <thead className="sticky top-0 z-10" style={{ backgroundColor: "var(--clay-card)", boxShadow: "0 1px 3px rgba(163,177,198,0.3)" }}>
            <tr className="text-[9px] font-bold uppercase tracking-wider text-[#a0aec0]">
              <th className="w-10 px-3 py-2 text-center">P</th>
              <th className="py-2 pl-2 text-left">Driver</th>
              <th className="w-[4.5rem] py-2 text-center">Best</th>
              <th className="w-[4.5rem] py-2 text-center">Last</th>
              <th className="w-12 py-2 text-center">S1</th>
              <th className="w-12 py-2 text-center">S2</th>
              <th className="w-12 py-2 text-center">S3</th>
              <th className="w-[6.5rem] py-2 text-center">Tyre</th>
              <th className="w-8 py-2 text-center">Pit</th>
              <th className="w-10 py-2 text-center">DRS</th>
              <th className="w-14 py-2 text-center">Gap</th>
              <th className="w-12 py-2 text-center">Spd</th>
            </tr>
          </thead>
          <tbody>
            {drivers.map((d, i) => {
              const isFastest = overallBest !== null && d.bestLapTime === overallBest;
              const pastelTeam = softenColour(d.teamColour);

              return (
                <tr
                  key={d.driverNumber}
                  className={`transition-colors hover:bg-[#d8e0ea] ${
                    i % 2 === 0 ? "bg-[#e2e9f1]" : "bg-[#e8eef4]"
                  }`}
                >
                  {/* Position — inflated clay pill */}
                  <td className="px-3 py-2 text-center">
                    <span
                      className="inline-flex h-7 w-7 items-center justify-center rounded-xl text-[10px] font-extrabold"
                      style={{
                        backgroundColor: d.position <= 3 ? pastelTeam : "#d5dce5",
                        color: d.position <= 3 ? "#fff" : "#718096",
                        boxShadow:
                          "2px 2px 5px rgba(163,177,198,0.5), -1px -1px 3px rgba(255,255,255,0.4), inset 1px 1px 2px rgba(255,255,255,0.3)",
                      }}
                    >
                      {d.position}
                    </span>
                  </td>

                  {/* Driver: number + team colour bar + name + team */}
                  <td className="py-2 pl-2">
                    <div className="flex items-center gap-2">
                      {/* Driver number badge */}
                      <span
                        className="inline-flex h-7 w-8 flex-shrink-0 items-center justify-center rounded-lg text-[10px] font-bold text-[#718096]"
                        style={{
                          backgroundColor: "#dfe6ee",
                          boxShadow: "inset 1px 1px 3px rgba(163,177,198,0.4)",
                        }}
                      >
                        {d.driverNumber}
                      </span>
                      {/* Team colour bar */}
                      <span
                        className="inline-block h-9 w-1.5 flex-shrink-0 rounded-full"
                        style={{ backgroundColor: pastelTeam }}
                      />
                      <div className="min-w-0">
                        <span className="block whitespace-nowrap text-xs font-bold text-[#2d3748]">
                          {d.fullName}
                        </span>
                        <span className="block whitespace-nowrap text-[9px] font-medium text-[#a0aec0]">
                          {d.teamName}
                        </span>
                      </div>
                    </div>
                  </td>

                  {/* Best lap */}
                  <td
                    className={`py-2 pr-2 text-right font-mono text-[10px] tabular-nums ${
                      isFastest
                        ? "font-extrabold text-[#a98ce8]"
                        : "font-semibold text-[#a0aec0]"
                    }`}
                  >
                    {formatLapTime(d.bestLapTime)}
                  </td>

                  {/* Last lap */}
                  <td className="py-2 pr-2 text-right font-mono text-[10px] font-semibold tabular-nums text-[#4a5568]">
                    {formatLapTime(d.lastLapTime)}
                  </td>

                  {/* Sector 1 */}
                  <td className={`py-2 text-center font-mono text-[9px] font-bold ${sectorColour(d.sectorTimes[0], d.bestSectorTimes[0], obs?.[0])}`}>
                    {formatSector(d.sectorTimes[0])}
                  </td>

                  {/* Sector 2 */}
                  <td className={`py-2 text-center font-mono text-[9px] font-bold ${sectorColour(d.sectorTimes[1], d.bestSectorTimes[1], obs?.[1])}`}>
                    {formatSector(d.sectorTimes[1])}
                  </td>

                  {/* Sector 3 */}
                  <td className={`py-2 text-center font-mono text-[9px] font-bold ${sectorColour(d.sectorTimes[2], d.bestSectorTimes[2], obs?.[2])}`}>
                    {formatSector(d.sectorTimes[2])}
                  </td>

                  {/* Tyre */}
                  <td className="py-2">
                    <TyrePill compound={d.tyreCompound} age={d.tyreAge} />
                  </td>

                  {/* Pit stops */}
                  <td className="py-2 text-center">
                    <span
                      className="inline-flex h-5 w-5 items-center justify-center rounded-lg text-[9px] font-bold text-[#718096]"
                      style={{
                        backgroundColor: d.pitStops > 0 ? "#dfe6ee" : "transparent",
                        boxShadow: d.pitStops > 0 ? "inset 1px 1px 3px rgba(163,177,198,0.4)" : "none",
                      }}
                    >
                      {d.pitStops}
                    </span>
                  </td>

                  {/* DRS */}
                  <td className="py-2 text-center">
                    <DrsIndicator active={d.drs === 1} />
                  </td>

                  {/* Gap */}
                  <td className="py-2 text-right font-mono text-[10px] font-semibold text-[#a0aec0]">
                    {d.position === 1 ? (
                      <span className="text-[9px] font-bold text-[#6ec5bd]">LDR</span>
                    ) : (
                      d.gap
                    )}
                  </td>

                  {/* Speed */}
                  <td className="py-2 pr-4 text-right font-mono text-[10px] font-medium text-[#b0b8c4]">
                    {d.speed}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
