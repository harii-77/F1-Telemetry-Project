"use client";

import { useState } from "react";
import { useTelemetryStream } from "@/hooks/useTelemetryStream";
import StatusBar from "@/components/StatusBar";
import TimingTower from "@/components/TimingTower";
import HeadToHead from "@/components/HeadToHead";
import DriverSelector from "@/components/DriverSelector";
import TrackMap from "@/components/TrackMap";
import TelemetryDial from "@/components/TelemetryDial";
import RaceControlLog from "@/components/RaceControlLog";
import TyreStrategyTimeline from "@/components/TyreStrategyTimeline";
import WeatherPanel from "@/components/WeatherPanel";
import { LECLERC_NUMBER, VERSTAPPEN_NUMBER } from "@/lib/types";

export default function Dashboard() {
  const { latest, history, connected } = useTelemetryStream();

  const [h2hDriver1, setH2hDriver1] = useState(LECLERC_NUMBER);
  const [h2hDriver2, setH2hDriver2] = useState(VERSTAPPEN_NUMBER);

  // Use driver1 from H2H for the telemetry dial
  const dialDriver = h2hDriver1;

  return (
    <div className="flex min-h-screen flex-col pb-6">
      <StatusBar connected={connected} snapshotCount={history.length} snapshot={latest} />

      <main className="flex-1 space-y-5 px-5 pt-5">
        {/* Row 0 — Weather Panel */}
        <WeatherPanel weather={latest?.weather} />

        {/* Row 1 — Live Timing (full width) */}
        <TimingTower snapshot={latest} />

        {/* Row 2 — Telemetry Dial + Race Control + Track Map */}
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          <TelemetryDial snapshot={latest} driverNumber={dialDriver} />
          <RaceControlLog messages={latest?.raceControlMessages ?? []} />
          <TrackMap snapshot={latest} />
        </div>

        {/* Row 3 — Tyre Strategy Timeline (full width) */}
        <TyreStrategyTimeline snapshot={latest} />

        {/* Row 4 — Head-to-Head charts */}
        <div className="space-y-5">
          {/* Driver selection bar */}
          <div className="clay-card flex flex-wrap items-center gap-4 px-5 py-3">
            <h2 className="text-[10px] font-bold uppercase tracking-wider text-[#a0aec0]">
              Head to Head
            </h2>
            <DriverSelector
              label="Driver 1"
              selectedDriver={h2hDriver1}
              otherDriver={h2hDriver2}
              snapshot={latest}
              onChange={setH2hDriver1}
            />
            <span className="text-sm font-bold text-[#c4cdd8]">vs</span>
            <DriverSelector
              label="Driver 2"
              selectedDriver={h2hDriver2}
              otherDriver={h2hDriver1}
              snapshot={latest}
              onChange={setH2hDriver2}
            />
          </div>

          <HeadToHead
            history={history}
            driver1={h2hDriver1}
            driver2={h2hDriver2}
          />
        </div>
      </main>
    </div>
  );
}
