"use client";

import type { TelemetrySnapshot } from "@/lib/types";

interface Props {
  snapshot: TelemetrySnapshot | null;
}

const COMPOUND_COLOURS: Record<string, { bg: string; border: string; label: string }> = {
  SOFT:         { bg: "#e8837c", border: "#c0534c", label: "S" },
  MEDIUM:       { bg: "#e8d06c", border: "#b5a23a", label: "M" },
  HARD:         { bg: "#e8eef4", border: "#c4cdd8", label: "H" },
  INTERMEDIATE: { bg: "#6ec5bd", border: "#4a9990", label: "I" },
  WET:          { bg: "#7ca5e8", border: "#5580c0", label: "W" },
  UNKNOWN:      { bg: "#c4cdd8", border: "#a0aec0", label: "?" },
};

/**
 * Tyre Strategy Timeline
 *
 * Shows horizontal bars per driver with clay pill segments
 * representing each stint (compound + laps). Plotted against
 * a lap timeline axis.
 */
export default function TyreStrategyTimeline({ snapshot }: Props) {
  if (!snapshot) {
    return (
      <div className="clay-card p-5">
        <h2 className="mb-3 text-[10px] font-bold uppercase tracking-wider text-[#a0aec0]">
          Tyre Strategy
        </h2>
        <p className="text-xs font-medium text-[#c4cdd8]">Waiting for data...</p>
      </div>
    );
  }

  const totalLaps = snapshot.totalLaps ?? 56;
  const currentLap = snapshot.currentLapGlobal ?? 1;
  const drivers = Object.values(snapshot.drivers).sort((a, b) => a.position - b.position);

  // Build stint data per driver
  // We simulate stints based on pitStops and tyreAge
  // Each driver: stint 1 = HARD from lap 0 to first pit, stint 2 = current compound from pit to now
  function getStints(d: typeof drivers[0]): { compound: string; startLap: number; endLap: number }[] {
    const stints: { compound: string; startLap: number; endLap: number }[] = [];
    const pits = d.pitStops;
    const age = d.tyreAge;
    const current = d.tyreCompound;
    const lap = Math.min(currentLap, totalLaps);

    if (pits === 0) {
      // Single stint
      stints.push({ compound: current, startLap: 0, endLap: lap });
    } else if (pits === 1) {
      // Two stints
      const pitLap = Math.max(1, lap - age);
      stints.push({ compound: "HARD", startLap: 0, endLap: pitLap });
      stints.push({ compound: current, startLap: pitLap, endLap: lap });
    } else {
      // Three stints
      const pitLap2 = Math.max(1, lap - age);
      const stint1End = Math.floor(pitLap2 * 0.55);
      stints.push({ compound: "HARD", startLap: 0, endLap: stint1End });
      stints.push({ compound: "MEDIUM", startLap: stint1End, endLap: pitLap2 });
      stints.push({ compound: current, startLap: pitLap2, endLap: lap });
    }
    return stints;
  }

  // Show top 10 drivers
  const topDrivers = drivers.slice(0, 10);

  // Tyre stats
  const compounds = topDrivers.map((d) => d.tyreCompound);
  const mostUsed = compounds.sort((a, b) =>
    compounds.filter((c) => c === b).length - compounds.filter((c) => c === a).length
  )[0] ?? "UNKNOWN";
  const avgAge = Math.round(topDrivers.reduce((s, d) => s + d.tyreAge, 0) / topDrivers.length);
  const avgPits = (topDrivers.reduce((s, d) => s + d.pitStops, 0) / topDrivers.length).toFixed(1);

  return (
    <div className="clay-card overflow-hidden p-0">
      {/* Header */}
      <div className="px-5 py-3">
        <h2 className="text-[10px] font-bold uppercase tracking-wider text-[#a0aec0]">
          Tyre Strategy
        </h2>
      </div>

      <div className="overflow-x-auto px-4 pb-4">
        {/* Timeline grid */}
        <div className="space-y-1.5" style={{ minWidth: 500 }}>
          {topDrivers.map((d) => {
            const stints = getStints(d);
            return (
              <div key={d.driverNumber} className="flex items-center gap-2">
                {/* Position + name */}
                <div className="flex w-16 flex-shrink-0 items-center gap-1">
                  <span className="text-[10px] font-bold text-[#718096]">{d.position}</span>
                  <span className="text-[10px] font-bold text-[#4a5568]">{d.nameAcronym}</span>
                </div>

                {/* Stint bars — relative to totalLaps */}
                <div className="relative flex h-6 flex-1 items-center gap-0.5">
                  {stints.map((stint, idx) => {
                    const widthPct = ((stint.endLap - stint.startLap) / totalLaps) * 100;
                    const leftPct = (stint.startLap / totalLaps) * 100;
                    const compInfo = COMPOUND_COLOURS[stint.compound] ?? COMPOUND_COLOURS.UNKNOWN;

                    return (
                      <div
                        key={idx}
                        className="absolute flex h-5 items-center justify-between rounded-xl px-2"
                        style={{
                          left: `${leftPct}%`,
                          width: `${widthPct}%`,
                          minWidth: 20,
                          backgroundColor: compInfo.bg,
                          boxShadow:
                            "2px 2px 5px rgba(163,177,198,0.5), -1px -1px 3px rgba(255,255,255,0.4), inset 1px 1px 2px rgba(255,255,255,0.4), inset -1px -1px 2px rgba(163,177,198,0.2)",
                        }}
                      >
                        {widthPct > 8 && (
                          <>
                            <span className="text-[8px] font-bold text-[#4a5568] opacity-70">
                              {stint.startLap} L
                            </span>
                            <span className="text-[8px] font-bold text-[#4a5568] opacity-70">
                              {stint.endLap} L
                            </span>
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {/* Stats footer */}
        <div className="mt-4 flex justify-around">
          <div className="text-center">
            <span className="block text-[9px] font-bold uppercase text-[#a0aec0]">Most Used</span>
            <span
              className="mt-1 inline-flex h-7 w-7 items-center justify-center rounded-full text-[10px] font-extrabold text-white"
              style={{
                backgroundColor: (COMPOUND_COLOURS[mostUsed] ?? COMPOUND_COLOURS.UNKNOWN).bg,
                boxShadow: "2px 2px 4px rgba(163,177,198,0.5), inset 1px 1px 2px rgba(255,255,255,0.4)",
              }}
            >
              {(COMPOUND_COLOURS[mostUsed] ?? COMPOUND_COLOURS.UNKNOWN).label}
            </span>
          </div>
          <div className="text-center">
            <span className="block text-[9px] font-bold uppercase text-[#a0aec0]">Avg. Lap Age</span>
            <span className="mt-1 block text-lg font-extrabold text-[#4a5568]">{avgAge}</span>
          </div>
          <div className="text-center">
            <span className="block text-[9px] font-bold uppercase text-[#a0aec0]">Avg. Pit Stops</span>
            <span className="mt-1 block text-lg font-extrabold text-[#4a5568]">{avgPits}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
