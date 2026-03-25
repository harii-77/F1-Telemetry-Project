"use client";

import type { TelemetrySnapshot } from "@/lib/types";

interface Props {
  snapshot: TelemetrySnapshot | null;
  driverNumber: number;
}

/**
 * Circular telemetry dial showing Speed, Gear, RPM for a selected driver.
 * Claymorphism: 3D outer shadow with deeply inset circular track.
 */
export default function TelemetryDial({ snapshot, driverNumber }: Props) {
  const driver = snapshot?.drivers[driverNumber];
  const speed = driver?.speed ?? 0;
  const gear = driver?.gear ?? 0;
  const rpm = driver?.rpm ?? 0;
  const drs = driver?.drs ?? 0;
  const name = driver?.nameAcronym ?? "---";
  const teamColour = driver?.teamColour ?? "#c4cdd8";

  // Normalize speed for the arc (0-370 km/h → 0-270° sweep)
  const maxSpeed = 370;
  const speedAngle = (speed / maxSpeed) * 270;
  const startAngle = 135; // arc starts at bottom-left

  // SVG arc math
  const cx = 120, cy = 120, r = 95;
  function polarToCart(angleDeg: number): { x: number; y: number } {
    const rad = (angleDeg * Math.PI) / 180;
    return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
  }

  function describeArc(startDeg: number, endDeg: number): string {
    const start = polarToCart(startDeg);
    const end = polarToCart(endDeg);
    const largeArc = endDeg - startDeg > 180 ? 1 : 0;
    return `M ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} 1 ${end.x} ${end.y}`;
  }

  const bgArc = describeArc(startAngle, startAngle + 270);
  const valueArc = speedAngle > 1 ? describeArc(startAngle, startAngle + Math.min(speedAngle, 270)) : "";

  // Tick marks
  const ticks = [0, 60, 120, 180, 240, 300, 360];

  /** Soften colour */
  function soften(hex: string): string {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    const sr = Math.round(r + (255 - r) * 0.3);
    const sg = Math.round(g + (255 - g) * 0.3);
    const sb = Math.round(b + (255 - b) * 0.3);
    return `#${sr.toString(16).padStart(2, "0")}${sg.toString(16).padStart(2, "0")}${sb.toString(16).padStart(2, "0")}`;
  }

  const pastel = soften(teamColour);

  return (
    <div className="clay-card flex flex-col items-center p-5">
      <h2 className="mb-3 text-[10px] font-bold uppercase tracking-wider text-[#a0aec0]">
        Telemetry
      </h2>

      {/* Dial container — inset circle */}
      <div
        className="relative flex items-center justify-center"
        style={{
          width: 240,
          height: 240,
          borderRadius: "50%",
          background: "#dfe6ee",
          boxShadow:
            "inset 6px 6px 12px rgba(163,177,198,0.6), inset -6px -6px 12px rgba(255,255,255,0.5), 4px 4px 10px rgba(163,177,198,0.4), -3px -3px 8px rgba(255,255,255,0.3)",
        }}
      >
        <svg viewBox="0 0 240 240" width={220} height={220}>
          {/* Background arc track */}
          <path
            d={bgArc}
            fill="none"
            stroke="#c4cdd8"
            strokeWidth={10}
            strokeLinecap="round"
          />
          {/* Value arc */}
          {valueArc && (
            <path
              d={valueArc}
              fill="none"
              stroke={pastel}
              strokeWidth={10}
              strokeLinecap="round"
            />
          )}

          {/* Tick labels */}
          {ticks.map((val) => {
            const angle = startAngle + (val / maxSpeed) * 270;
            const p = polarToCart(angle);
            // Offset label outward
            const rad = (angle * Math.PI) / 180;
            const lx = cx + (r + 16) * Math.cos(rad);
            const ly = cy + (r + 16) * Math.sin(rad);
            return (
              <text
                key={val}
                x={lx}
                y={ly}
                textAnchor="middle"
                dominantBaseline="middle"
                fontSize={9}
                fontWeight={600}
                fill="#a0aec0"
              >
                {val}
              </text>
            );
          })}

          {/* Center info */}
          <text x={cx} y={cy - 18} textAnchor="middle" fontSize={36} fontWeight={800} fill="#2d3748">
            {speed}
          </text>
          <text x={cx} y={cy + 2} textAnchor="middle" fontSize={10} fontWeight={600} fill="#a0aec0">
            km/h
          </text>

          <text x={cx} y={cy + 24} textAnchor="middle" fontSize={11} fontWeight={700} fill="#718096">
            GEAR {gear}
          </text>

          <text x={cx} y={cy + 44} textAnchor="middle" fontSize={13} fontWeight={800} fill={pastel}>
            {name}
          </text>

          <text x={cx} y={cy + 62} textAnchor="middle" fontSize={18} fontWeight={800} fill="#4a5568">
            {Math.round(rpm)}
          </text>
          <text x={cx} y={cy + 76} textAnchor="middle" fontSize={9} fontWeight={600} fill="#a0aec0">
            RPM
          </text>
        </svg>

        {/* DRS indicator */}
        <div
          className="absolute bottom-2 right-2"
          style={{
            padding: "2px 8px",
            borderRadius: 8,
            fontSize: 10,
            fontWeight: 800,
            color: drs ? "#fff" : "#b0b8c4",
            backgroundColor: drs ? "#8bc98e" : "#dfe6ee",
            boxShadow: drs
              ? "2px 2px 4px rgba(163,177,198,0.5), -1px -1px 3px rgba(255,255,255,0.3)"
              : "inset 1px 1px 3px rgba(163,177,198,0.4)",
          }}
        >
          DRS
        </div>
      </div>
    </div>
  );
}
