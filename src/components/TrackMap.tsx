"use client";

import { useMemo } from "react";
import type { TelemetrySnapshot, DriverTelemetry } from "@/lib/types";

interface Props {
  snapshot: TelemetrySnapshot | null;
}

// Shanghai International Circuit — accurate outline.
const TRACK_POINTS: [number, number][] = [
  [50, 175],  [90, 178],  [130, 178], [170, 175],
  [198, 165], [218, 150], [232, 132],
  [242, 110], [242, 88],  [232, 72],
  [215, 62],  [198, 64],  [188, 75],
  [186, 90],  [194, 100], [208, 97],
  [216, 85],  [212, 72],
  [198, 58],  [182, 45],  [165, 36],
  [142, 28],  [115, 22],  [85, 22],
  [62, 26],   [48, 35],   [40, 48],
  [34, 65],   [30, 85],   [34, 102],
  [42, 118],  [48, 132],  [44, 148],
  [38, 162],  [40, 172],  [50, 175],
];

function buildTrackPath(): string {
  const pts = TRACK_POINTS;
  const n = pts.length;
  if (n < 3) return "";
  let d = `M ${pts[0][0]} ${pts[0][1]}`;
  for (let i = 0; i < n - 1; i++) {
    const p0 = pts[(i - 1 + n) % n];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const p3 = pts[(i + 2) % n];
    const cp1x = p1[0] + (p2[0] - p0[0]) / 6;
    const cp1y = p1[1] + (p2[1] - p0[1]) / 6;
    const cp2x = p2[0] - (p3[0] - p1[0]) / 6;
    const cp2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += ` C ${cp1x},${cp1y} ${cp2x},${cp2y} ${p2[0]},${p2[1]}`;
  }
  return d + " Z";
}

/** Soften a hex team colour to a pastel version */
function softenColour(hex: string): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  const sr = Math.round(r + (255 - r) * 0.3);
  const sg = Math.round(g + (255 - g) * 0.3);
  const sb = Math.round(b + (255 - b) * 0.3);
  return `#${sr.toString(16).padStart(2, "0")}${sg.toString(16).padStart(2, "0")}${sb.toString(16).padStart(2, "0")}`;
}

function getDriverPosition(
  driver: DriverTelemetry,
  totalDrivers: number
): { x: number; y: number } {
  const baseProgress = (driver.position - 1) / totalDrivers;
  const speedOffset = (driver.speed / 400) * 0.03;
  const progress = (baseProgress + speedOffset) % 1;
  const totalSegments = TRACK_POINTS.length - 1;
  const exactSegment = progress * totalSegments;
  const segIndex = Math.floor(exactSegment);
  const segFraction = exactSegment - segIndex;
  const p1 = TRACK_POINTS[segIndex % TRACK_POINTS.length];
  const p2 = TRACK_POINTS[(segIndex + 1) % TRACK_POINTS.length];
  return {
    x: p1[0] + (p2[0] - p1[0]) * segFraction,
    y: p1[1] + (p2[1] - p1[1]) * segFraction,
  };
}

export default function TrackMap({ snapshot }: Props) {
  const trackPath = useMemo(() => buildTrackPath(), []);
  const drivers = snapshot ? Object.values(snapshot.drivers) : [];

  return (
    <div className="clay-card overflow-hidden p-0">
      {/* Header */}
      <div className="px-5 py-3">
        <h2 className="text-[10px] font-bold uppercase tracking-wider text-[#a0aec0]">
          Track Map
        </h2>
      </div>

      <div className="px-4 pb-4">
        {/* Inset track area */}
        <div className="clay-inset p-3">
          <svg viewBox="0 0 300 200" className="w-full" style={{ maxHeight: 220 }}>
            {/* Track outline — soft clay colours */}
            <path
              d={trackPath}
              fill="none"
              stroke="#c4cdd8"
              strokeWidth={14}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d={trackPath}
              fill="none"
              stroke="#d5dce5"
              strokeWidth={9}
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Start/finish line */}
            <line
              x1={50} y1={168} x2={50} y2={183}
              stroke="#8bc98e"
              strokeWidth={2.5}
              strokeLinecap="round"
            />

            {/* Driver dots — round clay pills */}
            {drivers.map((d) => {
              const pos = getDriverPosition(d, drivers.length);
              const pastel = softenColour(d.teamColour);
              return (
                <g key={d.driverNumber}>
                  {/* Soft shadow */}
                  <circle
                    cx={pos.x + 1}
                    cy={pos.y + 1}
                    r={5}
                    fill="rgba(163,177,198,0.4)"
                  />
                  {/* Dot */}
                  <circle
                    cx={pos.x}
                    cy={pos.y}
                    r={4.5}
                    fill={pastel}
                    stroke="#fff"
                    strokeWidth={1}
                  />
                  {d.position <= 5 && (
                    <text
                      x={pos.x + 7}
                      y={pos.y + 3}
                      fontSize={7}
                      fill="#718096"
                      fontWeight="700"
                    >
                      {d.nameAcronym}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        </div>

        {/* Legend — top 5 */}
        <div className="mt-3 flex flex-wrap gap-3 text-[9px] font-semibold">
          {drivers
            .sort((a, b) => a.position - b.position)
            .slice(0, 5)
            .map((d) => (
              <span key={d.driverNumber} className="flex items-center gap-1">
                <span
                  className="inline-block h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: softenColour(d.teamColour) }}
                />
                <span className="text-[#a0aec0]">
                  P{d.position} {d.nameAcronym}
                </span>
              </span>
            ))}
        </div>
      </div>
    </div>
  );
}
