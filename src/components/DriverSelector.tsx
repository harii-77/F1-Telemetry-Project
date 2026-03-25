"use client";

import type { TelemetrySnapshot } from "@/lib/types";

interface Props {
  label: string;
  selectedDriver: number;
  otherDriver: number;
  snapshot: TelemetrySnapshot | null;
  onChange: (driverNumber: number) => void;
}

export default function DriverSelector({
  label,
  selectedDriver,
  otherDriver,
  snapshot,
  onChange,
}: Props) {
  const drivers = snapshot
    ? Object.values(snapshot.drivers).sort((a, b) => a.position - b.position)
    : [];

  return (
    <div className="flex items-center gap-2">
      <span className="text-[9px] font-bold uppercase tracking-wider text-[#a0aec0]">
        {label}
      </span>
      <select
        value={selectedDriver}
        onChange={(e) => onChange(Number(e.target.value))}
        className="clay-select px-3 py-2 text-[11px]"
      >
        {drivers.map((d) => (
          <option
            key={d.driverNumber}
            value={d.driverNumber}
            disabled={d.driverNumber === otherDriver}
          >
            {d.nameAcronym} — #{d.driverNumber} ({d.teamName})
          </option>
        ))}
      </select>
    </div>
  );
}
